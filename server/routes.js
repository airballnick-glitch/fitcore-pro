const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { User, TrainingSession, Exercise, PersonalRecord, Booking } = require('./models');
const auth = require('./middleware');

const JWT_SECRET = process.env.JWT_SECRET || 'your_jwt_secret_key_123';

// ================= AUTH =================

// @route   POST /api/auth/register
// @desc    Register user
router.post('/auth/register', async (req, res) => {
  const { username, email, password } = req.body;
  try {
    let user = await User.findOne({ email });
    if (user) return res.status(400).json({ msg: '该邮箱已被注册' });

    user = new User({ username, email, password, stats: {} });

    const salt = await bcrypt.genSalt(10);
    user.password = await bcrypt.hash(password, salt);

    await user.save();

    const payload = { user: { id: user.id } };
    jwt.sign(payload, JWT_SECRET, { expiresIn: '30d' }, (err, token) => {
      if (err) throw err;
      res.json({ token, user: { id: user.id, username: user.username } });
    });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// @route   POST /api/auth/login
// @desc    Authenticate user & get token
router.post('/auth/login', async (req, res) => {
  const { email, password } = req.body;
  try {
    let user = await User.findOne({ email });
    if (!user) return res.status(400).json({ msg: '用户不存在' });

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(400).json({ msg: '密码错误' });

    const payload = { user: { id: user.id } };
    jwt.sign(payload, JWT_SECRET, { expiresIn: '30d' }, (err, token) => {
      if (err) throw err;
      res.json({ token, user: { id: user.id, username: user.username, stats: user.stats } });
    });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// ================= USER & STATS =================

// @route   GET /api/user
// @desc    Get user data
router.get('/user', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-password');
    res.json(user);
  } catch (err) {
    res.status(500).send('Server Error');
  }
});

// @route   PUT /api/user/stats
// @desc    Update user stats
router.put('/user/stats', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ msg: 'User not found' });

    user.stats = { ...user.stats, ...req.body };
    await user.save();
    res.json(user.stats);
  } catch (err) {
    res.status(500).send('Server Error');
  }
});

// ================= TRAINING SESSIONS =================

// @route   GET /api/training
// @desc    Get all training sessions (can filter by date range query params)
router.get('/training', auth, async (req, res) => {
  try {
    // Optional: Add logic to filter by start/end date from req.query
    const sessions = await TrainingSession.find({ userId: req.user.id }).sort({ date: -1 });
    res.json(sessions);
  } catch (err) {
    res.status(500).send('Server Error');
  }
});

// @route   POST /api/training
// @desc    Add or Update training session for a specific date
router.post('/training', auth, async (req, res) => {
  const { date, duration, items } = req.body;
  try {
    // Check if session exists for this date
    let session = await TrainingSession.findOne({ userId: req.user.id, date });

    if (session) {
      // Update
      session.duration = duration;
      session.items = items;
      await session.save();
      return res.json(session);
    }

    // Create new
    session = new TrainingSession({
      userId: req.user.id,
      date,
      duration,
      items
    });
    await session.save();
    res.json(session);
  } catch (err) {
    console.error(err);
    res.status(500).send('Server Error');
  }
});

// ================= EXERCISES =================

// @route   GET /api/exercises
// @desc    Get all exercises (system default + user created)
router.get('/exercises', auth, async (req, res) => {
  try {
    const exercises = await Exercise.find({
      $or: [{ userId: req.user.id }, { userId: null }] // null means system default
    });
    res.json(exercises);
  } catch (err) {
    res.status(500).send('Server Error');
  }
});

// @route   POST /api/exercises
// @desc    Add custom exercise
router.post('/exercises', auth, async (req, res) => {
  try {
    const newExercise = new Exercise({
      userId: req.user.id,
      ...req.body
    });
    const exercise = await newExercise.save();
    res.json(exercise);
  } catch (err) {
    res.status(500).send('Server Error');
  }
});

// @route   DELETE /api/exercises/:id
// @desc    Delete custom exercise
router.delete('/exercises/:id', auth, async (req, res) => {
  try {
    const exercise = await Exercise.findById(req.params.id);
    if (!exercise) return res.status(404).json({ msg: 'Exercise not found' });
    
    // Check user
    if (exercise.userId.toString() !== req.user.id) {
      return res.status(401).json({ msg: 'User not authorized' });
    }

    await exercise.deleteOne();
    res.json({ msg: 'Exercise removed' });
  } catch (err) {
    res.status(500).send('Server Error');
  }
});

// ================= PERSONAL RECORDS =================

// @route   GET /api/records
// @desc    Get user records
router.get('/records', auth, async (req, res) => {
  try {
    const records = await PersonalRecord.find({ userId: req.user.id }).sort({ lastUpdated: -1 });
    res.json(records);
  } catch (err) {
    res.status(500).send('Server Error');
  }
});

// @route   POST /api/records
// @desc    Add or Update record
router.post('/records', auth, async (req, res) => {
  const { id, exerciseName, currentIntensity, maxIntensity, lastUpdated } = req.body;
  try {
    if (id) {
        let record = await PersonalRecord.findById(id);
        if (record && record.userId.toString() === req.user.id) {
            record.exerciseName = exerciseName;
            record.currentIntensity = currentIntensity;
            record.maxIntensity = maxIntensity;
            record.lastUpdated = lastUpdated;
            await record.save();
            return res.json(record);
        }
    }

    const newRecord = new PersonalRecord({
      userId: req.user.id,
      exerciseName,
      currentIntensity,
      maxIntensity,
      lastUpdated
    });
    await newRecord.save();
    res.json(newRecord);
  } catch (err) {
    res.status(500).send('Server Error');
  }
});

// ================= BOOKINGS =================
// Simple CRUD for bookings
router.get('/bookings', auth, async (req, res) => {
  try {
    const bookings = await Booking.find({ userId: req.user.id });
    res.json(bookings);
  } catch (err) {
    res.status(500).send('Server Error');
  }
});

router.post('/bookings', auth, async (req, res) => {
  try {
    const newBooking = new Booking({
        userId: req.user.id,
        ...req.body,
        status: 'confirmed'
    });
    await newBooking.save();
    res.json(newBooking);
  } catch (err) {
    res.status(500).send('Server Error');
  }
});

module.exports = router;