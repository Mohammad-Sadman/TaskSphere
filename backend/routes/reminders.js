const express = require('express');
const Reminder = require('../models/Reminder');
const { protectTeacher } = require('../middleware/teacherAuth');

const router = express.Router();

router.use(protectTeacher);

// GET /api/teacher/reminders - active reminders (soonest due first)
router.get('/', async (req, res) => {
  try {
    const reminders = await Reminder.find({ teacher: req.teacher._id, isCompleted: false }).sort({
      dueDate: 1,
    });
    res.json(reminders);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// POST /api/teacher/reminders
router.post('/', async (req, res) => {
  try {
    const { title, dueDate } = req.body;
    if (!title) return res.status(400).json({ message: 'Title is required' });

    const reminder = await Reminder.create({
      teacher: req.teacher._id,
      title: title.trim(),
      dueDate: dueDate || null,
    });
    res.status(201).json(reminder);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// PUT /api/teacher/reminders/:id/complete
router.put('/:id/complete', async (req, res) => {
  try {
    const reminder = await Reminder.findOne({ _id: req.params.id, teacher: req.teacher._id });
    if (!reminder) return res.status(404).json({ message: 'Reminder not found' });

    reminder.isCompleted = true;
    await reminder.save();
    res.json(reminder);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// DELETE /api/teacher/reminders/:id
router.delete('/:id', async (req, res) => {
  try {
    const reminder = await Reminder.findOne({ _id: req.params.id, teacher: req.teacher._id });
    if (!reminder) return res.status(404).json({ message: 'Reminder not found' });

    await reminder.deleteOne();
    res.json({ message: 'Reminder removed' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
