import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

// TODO: 请替换为你自己的 Firebase 项目配置
// 1. 访问 https://console.firebase.google.com/
// 2. 创建新项目 -> 添加 Web 应用 (</>)
// 3. 复制 SDK 配置并粘贴到这里
const firebaseConfig = {
  apiKey: "YOUR_API_KEY_HERE",
  authDomain: "your-project.firebaseapp.com",
  projectId: "your-project-id",
  storageBucket: "your-project.appspot.com",
  messagingSenderId: "123456789",
  appId: "1:123456789:web:abcdef"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Services
export const auth = getAuth(app);
export const db = getFirestore(app);

// Collection References Helper
export const COLLECTIONS = {
  USERS: 'users',
  STATS: 'stats',
  EXERCISES: 'exercises',
  RECORDS: 'records',
  BOOKINGS: 'bookings',
  SESSIONS: 'sessions'
};