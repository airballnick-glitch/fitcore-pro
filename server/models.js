const mongoose = require('mongoose');

// 1. User Schema (Includes Stats)
const userSchema = new mongoose.Schema({
  username: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  stats: {
    weight: { type: Number, default: 0 },
    height: { type: Number, default: 0 },
    bodyFat: { type: Number, default: 0 },
    muscleMass: { type: Number, default: 0 },
    bmi: { type: Number, default: 0 },
    bmr: { type: Number, default: 0 },
    visceralFat: { type: Number, default: 0 }
  },
  createdAt: { type: Date, default: Date.now }
});

// 2. Training Session Schema
const workoutItemSchema = new mongoose.Schema({
  name: String,
  sets: Number,
  intensity: String
});

const trainingSessionSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  date: { type: String, required: true }, // Format: YYYY-MM-DD
  duration: { type: Number, default: 0 },
  items: [workoutItemSchema]
});

// Compound index to ensure one training session log per day per user (optional, depending on logic)
trainingSessionSchema.index({ userId: 1, date: 1 }, { unique: true });

// 3. Exercise Library Schema
const exerciseSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, // If null, it's a system default exercise
  name: { type: String, required: true },
  categories: [String], // Array of custom category strings
  muscleGroup: String,
  difficulty: { type: String, enum: ['初级', '中级', '高级'], default: '中级' },
  description: String
});

// 4. Personal Record Schema
const personalRecordSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  exerciseName: { type: String, required: true },
  currentIntensity: String,
  maxIntensity: String,
  lastUpdated: String // Could be Date, keeping String to match frontend for now
});

// 5. Booking Schema
const bookingSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  title: String,
  instructor: String,
  time: String,
  date: String,
  status: { type: String, enum: ['confirmed', 'pending', 'completed'], default: 'pending' }
});

module.exports = {
  User: mongoose.model('User', userSchema),
  TrainingSession: mongoose.model('TrainingSession', trainingSessionSchema),
  Exercise: mongoose.model('Exercise', exerciseSchema),
  PersonalRecord: mongoose.model('PersonalRecord', personalRecordSchema),
  Booking: mongoose.model('Booking', bookingSchema)
};
