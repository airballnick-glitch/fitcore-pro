
export type Tab = 'home' | 'library' | 'schedule' | 'profile';

export interface UserStats {
  weight: number;
  height: number;
  bodyFat: number;
  muscleMass: number;
  bmi: number;
  bmr: number;       // Basal Metabolic Rate
  visceralFat: number; // Visceral Fat Rating
}

export interface WorkoutItem {
    name: string;
    sets: number;
    intensity: string;
}

export interface WorkoutLog {
  day: string;
  totalSets: number;
  calories: number;
  items: WorkoutItem[];
}

export interface TrainingSession {
  date: string; // YYYY-MM-DD
  duration: number; // minutes
  items: WorkoutItem[];
}

export interface Exercise {
  id: string;
  name: string;
  categories: string[]; // Support multiple categories, custom defined
  muscleGroup: string;
  difficulty: '初级' | '中级' | '高级';
  description?: string;
}

export interface Booking {
  id: string;
  title: string;
  instructor: string;
  time: string;
  date: string; // YYYY-MM-DD
  status: 'confirmed' | 'pending' | 'completed';
}

export interface PersonalRecord {
  id: string;
  exerciseName: string;
  currentIntensity: string;
  maxIntensity: string;
  lastUpdated: string;
}

export interface ChatMessage {
  role: 'user' | 'model';
  text: string;
  timestamp: number;
}
