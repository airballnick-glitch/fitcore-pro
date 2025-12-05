
import { Exercise, UserStats, WorkoutLog, Booking, PersonalRecord, TrainingSession } from './types';

export const INITIAL_STATS: UserStats = {
  weight: 72.5,
  height: 178,
  bodyFat: 14.2,
  muscleMass: 63.4,
  bmi: 22.9,
  bmr: 1750,
  visceralFat: 4,
};

export const WEEKLY_DATA: WorkoutLog[] = [
  { 
      day: '周一', 
      totalSets: 12, 
      calories: 320, 
      items: [
          { name: '平板卧推', sets: 4, intensity: '80kg' },
          { name: '哑铃飞鸟', sets: 4, intensity: '15kg' },
          { name: '三头下压', sets: 4, intensity: '25kg' }
      ]
  },
  { 
      day: '周二', 
      totalSets: 14, 
      calories: 450, 
      items: [
          { name: '引体向上', sets: 4, intensity: '自重' },
          { name: '杠铃划船', sets: 5, intensity: '60kg' },
          { name: '二头弯举', sets: 5, intensity: '12kg' }
      ] 
  },
  { day: '周三', totalSets: 0, calories: 0, items: [] },
  { 
      day: '周四', 
      totalSets: 8, 
      calories: 380, 
      items: [
          { name: '波比跳', sets: 4, intensity: '高强度' },
          { name: '战绳', sets: 4, intensity: '30s/组' }
      ] 
  },
  { 
      day: '周五', 
      totalSets: 16, 
      calories: 510, 
      items: [
          { name: '深蹲', sets: 5, intensity: '100kg' },
          { name: '腿举', sets: 5, intensity: '120kg' },
          { name: '腿屈伸', sets: 6, intensity: '40kg' }
      ] 
  },
  { 
      day: '周六', 
      totalSets: 6, 
      calories: 200, 
      items: [
          { name: '平板支撑', sets: 3, intensity: '60s' },
          { name: '卷腹', sets: 3, intensity: '20次' }
      ] 
  },
  { day: '周日', totalSets: 0, calories: 0, items: [] },
];

// Helper to get today's date parts for consistent mock data
const now = new Date();
const currentYear = now.getFullYear();
const currentMonth = now.getMonth() + 1;
const pad = (n: number) => n.toString().padStart(2, '0');
const YM = `${currentYear}-${pad(currentMonth)}`;

export const INITIAL_TRAINING_HISTORY: TrainingSession[] = [
  {
    date: `${YM}-02`,
    duration: 45,
    items: [
      { name: '深蹲', sets: 5, intensity: '90kg' },
      { name: '弓步蹲', sets: 3, intensity: '15kg' }
    ]
  },
  {
    date: `${YM}-05`,
    duration: 60,
    items: [
      { name: '卧推', sets: 5, intensity: '75kg' },
      { name: '推举', sets: 4, intensity: '40kg' },
      { name: '侧平举', sets: 4, intensity: '10kg' }
    ]
  },
  {
    date: `${YM}-08`,
    duration: 30,
    items: [
      { name: '跑步机', sets: 1, intensity: '30mins' }
    ]
  },
  {
    date: `${YM}-12`,
    duration: 55,
    items: [
      { name: '硬拉', sets: 5, intensity: '100kg' },
      { name: '引体向上', sets: 4, intensity: '自重' }
    ]
  },
  {
    date: `${YM}-15`,
    duration: 50,
    items: [
      { name: '深蹲', sets: 5, intensity: '100kg' },
      { name: '腿屈伸', sets: 4, intensity: '40kg' }
    ]
  },
  {
    date: `${YM}-20`,
    duration: 65,
    items: [
      { name: '卧推', sets: 5, intensity: '80kg' },
      { name: '飞鸟', sets: 4, intensity: '12kg' },
      { name: '三头下压', sets: 4, intensity: '20kg' }
    ]
  }
];

export const INITIAL_EXERCISES: Exercise[] = [
  { id: '1', name: '卧推', categories: ['力量', '杠铃', '胸部'], muscleGroup: '胸部', difficulty: '中级' },
  { id: '2', name: '深蹲', categories: ['力量', '自由重量', '下肢'], muscleGroup: '腿部', difficulty: '高级' },
  { id: '3', name: '硬拉', categories: ['力量', '复合动作', '背部'], muscleGroup: '背部', difficulty: '高级' },
  { id: '4', name: '跑步机', categories: ['有氧', '热身', '耐力'], muscleGroup: '全身', difficulty: '初级' },
  { id: '5', name: '瑜伽', categories: ['柔韧', '恢复', '伸展'], muscleGroup: '全身', difficulty: '初级' },
  { id: '6', name: '平板支撑', categories: ['核心', '静态', '自重'], muscleGroup: '腹部', difficulty: '初级' },
  { id: '7', name: '引体向上', categories: ['力量', '自重', '背部'], muscleGroup: '背部', difficulty: '中级' },
  { id: '8', name: '推举', categories: ['力量', '哑铃', '肩部'], muscleGroup: '肩部', difficulty: '中级' },
];

export const INITIAL_BOOKINGS: Booking[] = [
  { id: 'b1', title: '高强度间歇 (HIIT)', instructor: 'Alex教练', time: '18:00', date: `${YM}-24`, status: 'confirmed' },
  { id: 'b2', title: '力量举基础', instructor: 'Sarah教练', time: '14:00', date: `${YM}-26`, status: 'pending' },
];

export const INITIAL_RECORDS: PersonalRecord[] = [
  { id: '1', exerciseName: '卧推', currentIntensity: '80kg', maxIntensity: '95kg', lastUpdated: '10-20' },
  { id: '2', exerciseName: '深蹲', currentIntensity: '100kg', maxIntensity: '120kg', lastUpdated: '10-18' },
  { id: '3', exerciseName: '硬拉', currentIntensity: '110kg', maxIntensity: '130kg', lastUpdated: '10-15' },
];
