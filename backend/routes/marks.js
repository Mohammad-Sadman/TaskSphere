const express = require('express');
const Mark = require('../models/Mark');
const Student = require('../models/Student');
const { protectTeacher } = require('../middleware/teacherAuth');
const { getOwnedSection } = require('../utils/teacherOwnership');

const router = express.Router();

router.use(protectTeacher);

// GET /api/teacher/marks?sectionId=... - all marks + distinct exam list, organized by student
router.get('/', async (req, res) => {
  try {
    const { sectionId } = req.query;
    const owned = await getOwnedSection(sectionId, req.teacher._id);
    if (!owned) return res.status(404).json({ message: 'Section not found' });

    const marks = await Mark.find({ section: sectionId }).sort({ createdAt: 1 });
    const examMap = new Map();
    marks.forEach((m) => {
      if (!examMap.has(m.examName)) examMap.set(m.examName, m.totalScore);
    });
    const exams = [...examMap.entries()].map(([examName, totalScore]) => ({ examName, totalScore }));

    res.json({ marks, exams });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// POST /api/teacher/marks - save/update a batch of scores for one exam
// body: { sectionId, examName, totalScore, scores: { [studentId]: number } }
router.post('/', async (req, res) => {
  try {
    const { sectionId, examName, totalScore, scores } = req.body;
    if (!sectionId || !examName || totalScore === undefined || !scores) {
      return res.status(400).json({ message: 'sectionId, examName, totalScore, and scores are required' });
    }

    const owned = await getOwnedSection(sectionId, req.teacher._id);
    if (!owned) return res.status(404).json({ message: 'Section not found' });

    const ops = Object.entries(scores)
      .filter(([, score]) => score !== '' && score !== null && score !== undefined)
      .map(([studentId, score]) => ({
        updateOne: {
          filter: { student: studentId, section: sectionId, examName: examName.trim() },
          update: { $set: { scoreObtained: Number(score), totalScore: Number(totalScore) } },
          upsert: true,
        },
      }));

    if (ops.length) {
      await Mark.bulkWrite(ops);
    }

    res.json({ message: 'Marks saved successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// DELETE /api/teacher/marks/exam - delete an entire exam column
router.delete('/exam', async (req, res) => {
  try {
    const { sectionId, examName } = req.body;
    const owned = await getOwnedSection(sectionId, req.teacher._id);
    if (!owned) return res.status(404).json({ message: 'Section not found' });

    await Mark.deleteMany({ section: sectionId, examName });
    res.json({ message: 'Exam removed' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// DELETE /api/teacher/marks/:id - delete a single mark
router.delete('/:id', async (req, res) => {
  try {
    const mark = await Mark.findById(req.params.id);
    if (!mark) return res.status(404).json({ message: 'Mark not found' });

    const owned = await getOwnedSection(mark.section, req.teacher._id);
    if (!owned) return res.status(404).json({ message: 'Mark not found' });

    await mark.deleteOne();
    res.json({ message: 'Mark removed' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// GET /api/teacher/marks/export?sectionId=... - CSV download
router.get('/export/csv', async (req, res) => {
  try {
    const { sectionId } = req.query;
    const owned = await getOwnedSection(sectionId, req.teacher._id);
    if (!owned) return res.status(404).json({ message: 'Section not found' });

    const students = await Student.find({ section: sectionId }).sort({ rollNo: 1 });
    const marks = await Mark.find({ section: sectionId });

    const exams = [...new Set(marks.map((m) => m.examName))].sort();
    const byStudentExam = {};
    marks.forEach((m) => {
      byStudentExam[`${m.student}_${m.examName}`] = `${m.scoreObtained}/${m.totalScore}`;
    });

    const escapeCsv = (val) => `"${String(val).replace(/"/g, '""')}"`;

    const header = ['Roll No', 'Name', ...exams].map(escapeCsv).join(',');
    const rows = students.map((s) => {
      const cells = [s.rollNo, s.name, ...exams.map((e) => byStudentExam[`${s._id}_${e}`] || '')];
      return cells.map(escapeCsv).join(',');
    });

    const csv = [header, ...rows].join('\n');

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="marks_${sectionId}.csv"`);
    res.send(csv);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
