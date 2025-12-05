import React, { useState, useEffect } from 'react';
import { BarChart, Bar, XAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { 
  Activity, Calendar as CalendarIcon, Clock, Plus, Trash2, 
  Search, ChevronRight, User as UserIcon, Scale, Flame, Heart, Zap, Trophy, TrendingUp, Edit3, ChevronLeft, X, Tag, Filter, AlertTriangle, Ruler, LogOut, Loader2
} from 'lucide-react';
import { Tab, Exercise, Booking, PersonalRecord, TrainingSession, WorkoutItem, UserStats, WorkoutLog } from './types';
import { INITIAL_STATS, WEEKLY_DATA, INITIAL_EXERCISES } from './constants'; // Keep as defaults/fallbacks
import { suggestExerciseDescription } from './services/geminiService';
import BottomNav from './components/BottomNav';
import MetricCard from './components/MetricCard';
import AuthForm from './components/AuthForm';

// Firebase Imports
import { auth, db, COLLECTIONS } from './services/firebase';
import { onAuthStateChanged, signOut, User } from 'firebase/auth';
import { 
  collection, doc, addDoc, updateDoc, deleteDoc, onSnapshot, query, orderBy, setDoc, getDoc 
} from 'firebase/firestore';

// Custom Tooltip Component for Recharts
const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    const data = payload[0].payload;
    return (
      <div className="bg-slate-900 p-4 rounded-xl border border-slate-700 shadow-xl backdrop-blur-sm z-50 min-w-[180px]">
        <p className="text-white font-bold text-sm mb-2 pb-2 border-b border-slate-800">{data.day}</p>
        
        {data.items && data.items.length > 0 ? (
          <div className="space-y-2 mb-3">
             {data.items.map((item: any, idx: number) => (
                <div key={idx} className="flex justify-between items-center text-xs">
                   <span className="text-slate-300">{item.name}</span>
                   <span className="font-mono text-primary">{item.sets}组 <span className="text-slate-600">x</span> {item.intensity}</span>
                </div>
             ))}
          </div>
        ) : (
          <p className="text-slate-500 text-xs mb-3">休息日</p>
        )}

        <div className="flex gap-4 pt-2 border-t border-slate-800">
           <div className="flex flex-col">
             <span className="text-[10px] text-slate-500 uppercase">总组数</span>
             <span className="text-xs font-mono text-white">{data.totalSets}</span>
           </div>
           <div className="flex flex-col">
             <span className="text-[10px] text-slate-500 uppercase">消耗</span>
             <span className="text-xs font-mono text-white">{data.calories}kcal</span>
           </div>
        </div>
      </div>
    );
  }
  return null;
};

const App: React.FC = () => {
  // Auth State
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [loadingAuth, setLoadingAuth] = useState(true);

  // App State
  const [activeTab, setActiveTab] = useState<Tab>('home');
  const [userStats, setUserStats] = useState<UserStats>(INITIAL_STATS);
  const [exercises, setExercises] = useState<Exercise[]>([]); // Empty initially, loaded from DB
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [records, setRecords] = useState<PersonalRecord[]>([]);
  
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('全部');
  
  // Calendar State
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<string>(new Date().toISOString().slice(0, 10));
  const [trainingHistory, setTrainingHistory] = useState<TrainingSession[]>([]);

  // Weekly Data (Calculated from trainingHistory)
  const [weeklyData, setWeeklyData] = useState<WorkoutLog[]>(WEEKLY_DATA);

  // Modal States
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newExerciseName, setNewExerciseName] = useState('');
  const [newExerciseCategories, setNewExerciseCategories] = useState<string[]>(['力量']);
  const [categoryInput, setCategoryInput] = useState('');
  const [isGeneratingDesc, setIsGeneratingDesc] = useState(false);

  const [isStatsModalOpen, setIsStatsModalOpen] = useState(false);
  const [editingStats, setEditingStats] = useState<UserStats>(INITIAL_STATS);

  const [isRecordModalOpen, setIsRecordModalOpen] = useState(false);
  const [recordForm, setRecordForm] = useState<Partial<PersonalRecord>>({});

  const [isTrainingModalOpen, setIsTrainingModalOpen] = useState(false);
  const [sessionForm, setSessionForm] = useState<Partial<TrainingSession>>({});

  const [deleteConfirmation, setDeleteConfirmation] = useState<{ type: 'exercise' | 'record' | 'booking', id: string } | null>(null);

  // --- Auth & Data Subscriptions ---

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
      setLoadingAuth(false);
    });
    return () => unsubscribe();
  }, []);

  // Fetch Data when User Logs in
  useEffect(() => {
    if (!currentUser) return;

    const uid = currentUser.uid;

    // 1. Subscribe to User Stats
    const userDocRef = doc(db, 'users', uid);
    const unsubStats = onSnapshot(userDocRef, (docSnap) => {
        if (docSnap.exists() && docSnap.data().stats) {
            setUserStats(docSnap.data().stats);
        } else {
            // First time setup if missing
            setDoc(userDocRef, { stats: INITIAL_STATS }, { merge: true });
        }
    });

    // 2. Subscribe to Exercises
    const exercisesQuery = query(collection(db, 'users', uid, 'exercises'), orderBy('name'));
    const unsubExercises = onSnapshot(exercisesQuery, (snapshot) => {
        const loadedExercises: Exercise[] = [];
        snapshot.forEach(doc => loadedExercises.push({ id: doc.id, ...doc.data() } as Exercise));
        
        // If empty, user might want default exercises. For now, we show what's in DB.
        // If truly empty (new user), we could potentially seed it, but let's keep it clean.
        // Combining with INITIAL_EXERCISES for demo purposes if DB is empty?
        if (loadedExercises.length === 0 && snapshot.metadata.hasPendingWrites === false) {
           // Optional: Seed initial data
           // INITIAL_EXERCISES.forEach(ex => addDoc(collection(db, 'users', uid, 'exercises'), { ...ex, id: undefined }));
           setExercises(INITIAL_EXERCISES); // Fallback for UI if empty
        } else {
           setExercises(loadedExercises);
        }
    });

    // 3. Subscribe to Bookings
    const bookingsQuery = query(collection(db, 'users', uid, 'bookings'), orderBy('date'));
    const unsubBookings = onSnapshot(bookingsQuery, (snapshot) => {
        const loadedBookings: Booking[] = [];
        snapshot.forEach(doc => loadedBookings.push({ id: doc.id, ...doc.data() } as Booking));
        setBookings(loadedBookings);
    });

    // 4. Subscribe to Records
    const recordsQuery = query(collection(db, 'users', uid, 'records'), orderBy('lastUpdated', 'desc'));
    const unsubRecords = onSnapshot(recordsQuery, (snapshot) => {
        const loadedRecords: PersonalRecord[] = [];
        snapshot.forEach(doc => loadedRecords.push({ id: doc.id, ...doc.data() } as PersonalRecord));
        setRecords(loadedRecords);
    });

    // 5. Subscribe to Training Sessions
    const sessionsQuery = query(collection(db, 'users', uid, 'sessions'));
    const unsubSessions = onSnapshot(sessionsQuery, (snapshot) => {
        const loadedSessions: TrainingSession[] = [];
        snapshot.forEach(doc => loadedSessions.push({ ...doc.data() } as TrainingSession));
        setTrainingHistory(loadedSessions);
        
        // TODO: Ideally, we would recalculate WEEKLY_DATA here based on loadedSessions
    });

    return () => {
        unsubStats();
        unsubExercises();
        unsubBookings();
        unsubRecords();
        unsubSessions();
    };
  }, [currentUser]);

  // --- Handlers (Modified for Firestore) ---

  const handleSignOut = () => {
      signOut(auth);
      // State clear handled by onAuthStateChanged -> null
  };

  const requestDeleteExercise = (id: string) => setDeleteConfirmation({ type: 'exercise', id });
  const requestDeleteRecord = (id: string) => setDeleteConfirmation({ type: 'record', id });
  const requestDeleteBooking = (id: string) => setDeleteConfirmation({ type: 'booking', id });

  const performDelete = async () => {
      if (!deleteConfirmation || !currentUser) return;
      const { type, id } = deleteConfirmation;

      try {
          if (type === 'exercise') {
              // Only delete if it's a real document (check if ID looks like Firestore ID, typically length 20)
              // For fallback initial data (id='1', '2'), we can't delete from DB easily unless we synced them first.
              // Assuming all data visible is in DB for this implementation.
              await deleteDoc(doc(db, 'users', currentUser.uid, 'exercises', id));
          } else if (type === 'record') {
              await deleteDoc(doc(db, 'users', currentUser.uid, 'records', id));
              setIsRecordModalOpen(false);
          } else if (type === 'booking') {
              await deleteDoc(doc(db, 'users', currentUser.uid, 'bookings', id));
          }
      } catch (e) {
          console.error("Error deleting document: ", e);
          alert("删除失败，可能是系统默认数据无法删除");
      }
      
      setDeleteConfirmation(null);
  };

  const handleAddCategory = (categoryToAdd: string) => {
    const trimmed = categoryToAdd.trim();
    if (trimmed && !newExerciseCategories.includes(trimmed)) {
      setNewExerciseCategories([...newExerciseCategories, trimmed]);
    }
    setCategoryInput('');
  };

  const handleRemoveCategory = (catToRemove: string) => {
    setNewExerciseCategories(newExerciseCategories.filter(c => c !== catToRemove));
  };

  const handleAddExercise = async () => {
    if (!newExerciseName.trim() || !currentUser) return;
    
    setIsGeneratingDesc(true);
    const description = await suggestExerciseDescription(newExerciseName);
    setIsGeneratingDesc(false);

    const newExercise = {
      name: newExerciseName,
      categories: newExerciseCategories.length > 0 ? newExerciseCategories : ['未分类'],
      muscleGroup: '自定义',
      difficulty: '中级',
      description
    };

    await addDoc(collection(db, 'users', currentUser.uid, 'exercises'), newExercise);

    setNewExerciseName('');
    setNewExerciseCategories(['力量']);
    setCategoryInput('');
    setIsAddModalOpen(false);
  };

  // --- Stats Handlers ---
  const handleOpenStatsModal = () => {
    setEditingStats({ ...userStats });
    setIsStatsModalOpen(true);
  };

  const handleUpdateStats = (field: keyof UserStats, value: number) => {
    const newStats = { ...editingStats, [field]: value };
    if (field === 'weight' || field === 'height') {
      const heightInMeters = newStats.height / 100;
      if (heightInMeters > 0) {
        newStats.bmi = parseFloat((newStats.weight / (heightInMeters * heightInMeters)).toFixed(1));
      }
    }
    setEditingStats(newStats);
  };

  const handleSaveStats = async () => {
    if (!currentUser) return;
    await updateDoc(doc(db, 'users', currentUser.uid), { stats: editingStats });
    setIsStatsModalOpen(false);
  };

  // --- Record Handlers ---
  const handleOpenRecordModal = (record?: PersonalRecord) => {
    if (record) {
      setRecordForm({ ...record });
    } else {
      setRecordForm({ exerciseName: '', currentIntensity: '', maxIntensity: '' });
    }
    setIsRecordModalOpen(true);
  };

  const handleSaveRecord = async () => {
    if (!recordForm.exerciseName || !recordForm.currentIntensity || !recordForm.maxIntensity || !currentUser) return;
    
    const now = new Date();
    const dateString = `${now.getMonth() + 1}-${now.getDate()}`;
    const recordData = {
        exerciseName: recordForm.exerciseName,
        currentIntensity: recordForm.currentIntensity,
        maxIntensity: recordForm.maxIntensity,
        lastUpdated: dateString
    };

    if (recordForm.id) {
       await updateDoc(doc(db, 'users', currentUser.uid, 'records', recordForm.id), recordData);
    } else {
       await addDoc(collection(db, 'users', currentUser.uid, 'records'), recordData);
    }
    setIsRecordModalOpen(false);
  };

  // --- Training Session Handlers ---
  const handleOpenTrainingModal = () => {
    const existingSession = trainingHistory.find(t => t.date === selectedDate);
    if (existingSession) {
      setSessionForm(JSON.parse(JSON.stringify(existingSession)));
    } else {
      setSessionForm({ date: selectedDate, duration: 0, items: [] });
    }
    setIsTrainingModalOpen(true);
  };

  const handleSaveSession = async () => {
    if (!sessionForm.date || !currentUser) return;
    
    const sessionRef = doc(db, 'users', currentUser.uid, 'sessions', sessionForm.date); // Use date as ID for simplicity in 1:1 mapping

    // If empty, delete
    if ((!sessionForm.items || sessionForm.items.length === 0) && (!sessionForm.duration || sessionForm.duration === 0)) {
       await deleteDoc(sessionRef);
    } else {
       await setDoc(sessionRef, sessionForm as TrainingSession);
    }
    
    setIsTrainingModalOpen(false);
  };

  const addSessionItem = () => {
    const newItems = [...(sessionForm.items || []), { name: '', sets: 0, intensity: '' }];
    setSessionForm({ ...sessionForm, items: newItems });
  };

  const updateSessionItem = (index: number, field: keyof WorkoutItem, value: any) => {
    const newItems = [...(sessionForm.items || [])];
    newItems[index] = { ...newItems[index], [field]: value };
    setSessionForm({ ...sessionForm, items: newItems });
  };

  const removeSessionItem = (index: number) => {
    const newItems = [...(sessionForm.items || [])];
    newItems.splice(index, 1);
    setSessionForm({ ...sessionForm, items: newItems });
  };


  // --- Render Helpers ---
  const getDaysInMonth = (year: number, month: number) => new Date(year, month + 1, 0).getDate();
  const getFirstDayOfMonth = (year: number, month: number) => {
    const day = new Date(year, month, 1).getDay();
    return day === 0 ? 6 : day - 1;
  };

  // --- Main Render Conditions ---

  if (loadingAuth) {
      return (
          <div className="min-h-screen bg-dark flex items-center justify-center text-primary">
              <Loader2 className="animate-spin" size={32} />
          </div>
      );
  }

  if (!currentUser) {
      return <AuthForm />;
  }

  // --- View Renders (Same as before, using state) ---

  const renderCalendar = () => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const daysInMonth = getDaysInMonth(year, month);
    const firstDay = getFirstDayOfMonth(year, month);
    const days = Array.from({ length: daysInMonth }, (_, i) => i + 1);
    const blanks = Array.from({ length: firstDay }, (_, i) => i);
    const monthNames = ["1月", "2月", "3月", "4月", "5月", "6月", "7月", "8月", "9月", "10月", "11月", "12月"];
    const todayStr = new Date().toISOString().slice(0, 10);

    return (
      <div className="bg-surface rounded-2xl border border-slate-800 p-4 mb-6">
        <div className="flex justify-between items-center mb-4">
           <h2 className="font-bold text-white text-lg">{year}年 {monthNames[month]}</h2>
           <div className="flex gap-2">
             <button onClick={() => setCurrentDate(new Date(year, month - 1))} className="p-2 hover:bg-slate-800 rounded active:scale-95 transition-transform">
               <ChevronLeft size={20} className="text-slate-400" />
             </button>
             <button onClick={() => setCurrentDate(new Date(year, month + 1))} className="p-2 hover:bg-slate-800 rounded active:scale-95 transition-transform">
               <ChevronRight size={20} className="text-slate-400" />
             </button>
           </div>
        </div>
        
        <div className="grid grid-cols-7 gap-1 mb-2">
          {['一', '二', '三', '四', '五', '六', '日'].map(d => (
            <div key={d} className="text-center text-xs text-slate-500 font-medium py-1">{d}</div>
          ))}
        </div>
        
        <div className="grid grid-cols-7 gap-1">
          {blanks.map(b => <div key={`blank-${b}`} />)}
          {days.map(d => {
            const dateStr = `${year}-${(month + 1).toString().padStart(2, '0')}-${d.toString().padStart(2, '0')}`;
            const hasTraining = trainingHistory.some(t => t.date === dateStr);
            const isSelected = selectedDate === dateStr;
            const isToday = todayStr === dateStr;

            return (
              <div 
                key={d} 
                onClick={() => setSelectedDate(dateStr)}
                className={`
                  aspect-square rounded-lg flex flex-col items-center justify-center relative cursor-pointer transition-colors active:scale-95
                  ${isSelected ? 'bg-primary text-dark font-bold' : 'text-slate-300 hover:bg-slate-800'}
                  ${isToday && !isSelected ? 'border border-primary/30' : ''}
                `}
              >
                <span className="text-sm">{d}</span>
                {hasTraining && (
                   <div className={`w-1 h-1 rounded-full mt-1 ${isSelected ? 'bg-dark' : 'bg-primary'}`}></div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  const renderTrainingDetails = () => {
    const session = trainingHistory.find(t => t.date === selectedDate);
    
    if (!session) {
      return (
        <div 
          onClick={handleOpenTrainingModal}
          className="bg-surface rounded-2xl border border-dashed border-slate-700 p-6 flex flex-col items-center justify-center text-center space-y-2 mb-6 min-h-[160px] cursor-pointer hover:bg-slate-800/50 transition-colors group active:scale-95"
        >
           <div className="w-12 h-12 rounded-full bg-slate-800 group-hover:bg-primary group-hover:text-dark transition-colors flex items-center justify-center mb-1">
              <Plus size={24} className="text-slate-500 group-hover:text-dark" />
           </div>
           <p className="text-slate-400 text-sm group-hover:text-white">记录 {selectedDate} 的训练</p>
        </div>
      );
    }

    return (
      <div className="bg-surface rounded-2xl border border-slate-800 p-5 mb-6 animate-fade-in relative">
         <div className="absolute top-4 right-4">
            <button 
              onClick={handleOpenTrainingModal}
              className="p-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg transition-colors active:scale-95"
            >
              <Edit3 size={16} />
            </button>
         </div>
         
         <div className="flex justify-between items-center mb-4 pb-3 border-b border-slate-800 pr-12">
            <div>
               <h3 className="font-bold text-white text-lg">训练详情</h3>
               <p className="text-xs text-slate-400 mt-1">{selectedDate}</p>
            </div>
            <div className="flex flex-col items-end">
               <span className="text-xl font-mono font-bold text-primary">{session.duration}<span className="text-xs text-primary/70 ml-1">mins</span></span>
               <span className="text-[10px] text-slate-500 uppercase">总时长</span>
            </div>
         </div>
         
         <div className="space-y-3">
            {session.items.map((item, idx) => (
               <div key={idx} className="flex justify-between items-center bg-slate-900/50 p-3 rounded-xl">
                  <span className="text-slate-200 font-medium text-sm">{item.name}</span>
                  <div className="flex items-center gap-3">
                     <span className="text-xs text-slate-400 bg-slate-800 px-2 py-1 rounded">{item.sets} 组</span>
                     <span className="text-xs text-primary font-mono bg-primary/10 px-2 py-1 rounded border border-primary/20">{item.intensity}</span>
                  </div>
               </div>
            ))}
         </div>
      </div>
    );
  };

  const renderHome = () => {
    const totalWeeklySets = weeklyData.reduce((acc, curr) => acc + curr.totalSets, 0);

    return (
    <div className="space-y-6 pb-24 animate-fade-in">
      {/* Header */}
      <header className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-white">早安, {currentUser?.email?.split('@')[0] || 'User'}</h1>
          <p className="text-slate-400 text-sm">今天也要全力以赴！</p>
        </div>
        <div 
            onClick={() => setActiveTab('profile')}
            className="h-10 w-10 rounded-full bg-slate-800 flex items-center justify-center border border-slate-700 hover:border-primary transition-colors cursor-pointer active:scale-95">
          <UserIcon size={20} className="text-primary" />
        </div>
      </header>

      {/* Metrics Grid */}
      <div>
        <div className="flex justify-between items-center mb-3">
          <div className="flex items-center gap-2">
             <h2 className="font-semibold text-white">身体数据</h2>
             <button 
               onClick={handleOpenStatsModal}
               className="p-1 rounded-full bg-slate-800 hover:bg-primary hover:text-dark text-slate-400 transition-colors active:scale-90"
             >
                <Edit3 size={14} />
             </button>
          </div>
          <span className="text-xs text-slate-500">更新于今日</span>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <MetricCard 
            label="体重" 
            value={userStats.weight} 
            unit="kg" 
            change="-0.5" 
            trend="up" 
            icon={<Scale size={18}/>} 
          />
          <MetricCard 
            label="BMI" 
            value={userStats.bmi} 
            unit="" 
            trend="neutral" 
            icon={<Activity size={18}/>}
          />
          <MetricCard 
            label="体脂率" 
            value={userStats.bodyFat} 
            unit="%" 
            change="-0.2" 
            trend="up" 
            icon={<Flame size={18}/>}
          />
          <MetricCard 
            label="骨骼肌" 
            value={userStats.muscleMass} 
            unit="kg" 
            change="+0.1" 
            trend="up" 
            icon={<Zap size={18}/>}
          />
           <MetricCard 
            label="基础代谢" 
            value={userStats.bmr} 
            unit="kcal" 
            trend="neutral" 
            icon={<Heart size={18}/>}
          />
           <MetricCard 
            label="内脏脂肪" 
            value={userStats.visceralFat} 
            unit="等级" 
            trend="neutral" 
            icon={<Activity size={18}/>}
          />
        </div>
      </div>

      {/* Weekly Chart */}
      <div className="bg-surface p-5 rounded-2xl border border-slate-800">
        <div className="flex justify-between items-center mb-4">
          <h2 className="font-semibold text-white">本周训练强度</h2>
          <span className="text-xs text-primary bg-primary/10 px-2 py-1 rounded-full border border-primary/20">Total: {totalWeeklySets} Sets</span>
        </div>
        <div className="h-48 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={weeklyData}>
              <XAxis 
                dataKey="day" 
                axisLine={false} 
                tickLine={false} 
                tick={{ fill: '#64748b', fontSize: 10 }} 
                dy={10}
              />
              <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(255,255,255,0.03)', radius: 4 }} />
              <Bar dataKey="totalSets" radius={[4, 4, 4, 4]} maxBarSize={40}>
                {weeklyData.map((entry, index) => (
                  <Cell 
                    key={`cell-${index}`} 
                    fill={entry.totalSets > 0 ? '#a3e635' : '#334155'} 
                    className="transition-all duration-300 hover:opacity-80"
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
    );
  };

  const renderLibrary = () => {
    const availableCategories = ['全部', ...Array.from(new Set(exercises.flatMap(ex => ex.categories)))];
    
    const filteredExercises = exercises.filter(ex => {
      const matchesSearch = ex.name.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesCategory = selectedCategory === '全部' || ex.categories.includes(selectedCategory);
      const matchesCategoriesSearch = ex.categories.some(c => c.toLowerCase().includes(searchQuery.toLowerCase()));
      return (matchesSearch || matchesCategoriesSearch) && matchesCategory;
    });

    return (
      <div className="space-y-4 pb-24 h-full flex flex-col">
        <header className="flex justify-between items-center mb-2">
          <h1 className="text-2xl font-bold text-white">训练动作库</h1>
          <button 
            onClick={() => setIsAddModalOpen(true)}
            className="h-9 w-9 bg-primary text-dark rounded-full flex items-center justify-center shadow-lg shadow-primary/20 hover:scale-105 transition-transform active:scale-95"
          >
            <Plus size={20} />
          </button>
        </header>

        {/* Search & Filter */}
        <div className="sticky top-0 bg-dark z-10 space-y-3 pb-2 pt-1">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" size={18} />
            <input 
              type="text" 
              placeholder="搜索动作或分类..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-surface border border-slate-800 rounded-xl py-3 pl-10 pr-4 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
            />
          </div>
          <div className="flex space-x-2 overflow-x-auto no-scrollbar">
            {availableCategories.map(cat => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-4 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-colors ${
                  selectedCategory === cat 
                    ? 'bg-white text-dark' 
                    : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* List converted to Grid of Squares */}
        <div className="flex-1 overflow-y-auto no-scrollbar">
          {filteredExercises.length === 0 ? (
             <div className="text-center py-10 text-slate-500">
               <p>没有找到相关动作</p>
             </div>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              {filteredExercises.map(ex => (
                <div key={ex.id} className="bg-surface p-4 rounded-2xl border border-slate-800 flex flex-col justify-between aspect-square group relative hover:border-slate-600 transition-colors">
                  <button 
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      e.nativeEvent.stopImmediatePropagation();
                      requestDeleteExercise(ex.id);
                    }}
                    className="absolute top-2 right-2 z-30 flex items-center justify-center w-8 h-8 bg-slate-900/90 text-slate-400 hover:text-red-500 rounded-full border border-slate-700 shadow-sm transition-colors cursor-pointer active:scale-95"
                    title="删除动作"
                  >
                    <Trash2 size={16} className="pointer-events-none" />
                  </button>
                  
                  <div className="flex flex-col items-start w-full pr-8">
                    <h3 className="font-bold text-white text-lg leading-tight line-clamp-1 mb-1">{ex.name}</h3>
                    <p className="text-xs text-slate-400 line-clamp-1">{ex.muscleGroup}</p>
                    
                    <div className="flex flex-wrap gap-1 mt-2 w-full overflow-hidden h-[36px]">
                        {ex.categories.slice(0, 4).map((cat, idx) => (
                          <span key={idx} className={`text-[9px] px-1.5 py-0.5 rounded border ${
                            ['力量', '有氧', '柔韧', '核心'].includes(cat) 
                                ? 'bg-primary/10 text-primary border-primary/20' 
                                : 'bg-slate-900 text-slate-400 border-slate-800/50'
                          }`}>
                            {cat}
                          </span>
                        ))}
                    </div>
                  </div>
                  
                  <div className="mt-2">
                     <div className="flex justify-between items-end">
                       <span className="text-[10px] text-slate-500 bg-slate-900 px-2 py-1 rounded">
                         {ex.difficulty}
                       </span>
                     </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  };

  const renderSchedule = () => {
    return (
      <div className="space-y-6 pb-24 animate-fade-in">
         <header>
            <h1 className="text-2xl font-bold text-white">日程与预约</h1>
         </header>

         {renderCalendar()}
         {renderTrainingDetails()}

         <div>
            <h2 className="font-bold text-white mb-4">我的预约</h2>
            <div className="space-y-4">
              {bookings.map(booking => (
                <div key={booking.id} className="bg-surface p-4 rounded-2xl border border-slate-800 relative group">
                   <div className="flex justify-between items-start mb-2">
                      <div>
                        <h3 className="font-bold text-white">{booking.title}</h3>
                        <p className="text-primary text-xs font-bold mt-0.5">{booking.instructor}</p>
                      </div>
                      {booking.status === 'confirmed' ? (
                        <span className="text-[10px] bg-green-500/20 text-green-500 px-2 py-0.5 rounded">已预约</span>
                      ) : (
                        <span className="text-[10px] bg-yellow-500/20 text-yellow-500 px-2 py-0.5 rounded">排队中</span>
                      )}
                   </div>
                   
                   <div className="flex items-center gap-4 text-sm text-slate-400 mb-4">
                      <div className="flex items-center gap-1">
                         <CalendarIcon size={14} />
                         <span>{booking.date}</span>
                      </div>
                      <div className="flex items-center gap-1">
                         <Clock size={14} />
                         <span>{booking.time}</span>
                      </div>
                   </div>

                   <div className="flex justify-between items-center pt-3 border-t border-slate-800">
                      <span className="text-xs text-slate-500">还有 3 个名额</span>
                      <div className="flex gap-2">
                         <button 
                           onClick={() => requestDeleteBooking(booking.id)}
                           className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs rounded-lg transition-colors active:scale-95"
                         >
                            {booking.status === 'confirmed' ? '取消预约' : '取消排队'}
                         </button>
                      </div>
                   </div>
                </div>
              ))}

              <div className="border border-dashed border-slate-800 rounded-2xl p-6 flex flex-col items-center justify-center space-y-2 hover:bg-slate-800/30 transition-colors cursor-pointer active:scale-95" onClick={() => alert('预约新课程功能开发中')}>
                 <Plus size={24} className="text-slate-500" />
                 <p className="text-sm text-slate-500">预约新课程</p>
              </div>
            </div>
         </div>
      </div>
    );
  };

  const renderProfile = () => {
    return (
      <div className="space-y-6 pb-24 animate-fade-in">
        <header className="flex items-center justify-between">
           <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-full bg-slate-800 flex items-center justify-center border-2 border-primary text-primary">
                  <UserIcon size={32} />
              </div>
              <div>
                  <h1 className="text-2xl font-bold text-white">{currentUser?.email?.split('@')[0]}</h1>
                  <p className="text-slate-400 text-sm">{currentUser?.email}</p>
              </div>
           </div>
           <button onClick={handleSignOut} className="p-2 bg-slate-800 rounded-full text-slate-400 hover:text-red-500 transition-colors">
              <LogOut size={20} />
           </button>
        </header>

        <div>
           <div className="flex justify-between items-center mb-4">
              <h2 className="font-bold text-white">个人最佳记录 (PR)</h2>
              <button 
                onClick={() => handleOpenRecordModal()}
                className="flex items-center gap-1 text-xs text-primary bg-primary/10 px-3 py-1.5 rounded-full hover:bg-primary/20 active:scale-95 transition-colors"
              >
                <Plus size={12} />
                <span>记录新成绩</span>
              </button>
           </div>
           
           <div className="space-y-3">
              {records.map(record => (
                <div 
                  key={record.id} 
                  onClick={() => handleOpenRecordModal(record)}
                  className="bg-surface p-4 rounded-2xl border border-slate-800 flex justify-between items-center cursor-pointer hover:border-slate-600 group relative"
                >
                   <div>
                      <h3 className="font-bold text-white">{record.exerciseName}</h3>
                      <p className="text-xs text-slate-500 mt-1">上次更新: {record.lastUpdated}</p>
                   </div>
                   <div className="flex items-center gap-6">
                      <div className="text-right">
                         <span className="block text-[10px] text-slate-500 uppercase">当前</span>
                         <span className="font-mono font-bold text-white">{record.currentIntensity}</span>
                      </div>
                      <div className="text-right">
                         <span className="block text-[10px] text-slate-500 uppercase text-primary">最大 (PR)</span>
                         <span className="font-mono font-bold text-primary">{record.maxIntensity}</span>
                      </div>
                      <ChevronRight size={16} className="text-slate-600 group-hover:text-white" />
                   </div>
                   
                   <button 
                      onClick={(e) => {
                        e.stopPropagation();
                        requestDeleteRecord(record.id);
                      }}
                      className="absolute -top-2 -right-2 p-1.5 bg-slate-800 text-slate-400 rounded-full opacity-0 group-hover:opacity-100 transition-opacity hover:text-red-500 hover:bg-slate-700 shadow-sm z-10"
                   >
                      <Trash2 size={14} />
                   </button>
                </div>
              ))}
           </div>
        </div>
      </div>
    )
  }

  return (
    <div className="bg-dark min-h-screen text-slate-200 font-sans flex flex-col h-screen overflow-hidden">
      {/* Main Content Area */}
      <main className="flex-1 overflow-y-auto no-scrollbar p-6">
        {activeTab === 'home' && renderHome()}
        {activeTab === 'library' && renderLibrary()}
        {activeTab === 'schedule' && renderSchedule()}
        {activeTab === 'profile' && renderProfile()}
      </main>

      {/* Bottom Navigation */}
      <BottomNav activeTab={activeTab} setActiveTab={setActiveTab} />

      {/* Stats Edit Modal */}
      {isStatsModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
           <div className="bg-surface border border-slate-700 rounded-2xl p-6 w-full max-w-sm shadow-2xl relative">
              <button onClick={() => setIsStatsModalOpen(false)} className="absolute top-4 right-4 text-slate-400 hover:text-white"><X size={20}/></button>
              <h2 className="text-xl font-bold text-white mb-6">修改身体数据</h2>
              <div className="space-y-4">
                 <div className="grid grid-cols-2 gap-4">
                   <div>
                     <label className="text-xs text-slate-500 mb-1 block">体重 (kg)</label>
                     <input type="number" className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-white" value={editingStats.weight} onChange={(e) => handleUpdateStats('weight', parseFloat(e.target.value))} />
                   </div>
                   <div>
                     <label className="text-xs text-slate-500 mb-1 block">身高 (cm)</label>
                     <input type="number" className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-white" value={editingStats.height} onChange={(e) => handleUpdateStats('height', parseFloat(e.target.value))} />
                   </div>
                   <div>
                     <label className="text-xs text-slate-500 mb-1 block">体脂率 (%)</label>
                     <input type="number" className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-white" value={editingStats.bodyFat} onChange={(e) => handleUpdateStats('bodyFat', parseFloat(e.target.value))} />
                   </div>
                   <div>
                     <label className="text-xs text-slate-500 mb-1 block">骨骼肌 (kg)</label>
                     <input type="number" className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-white" value={editingStats.muscleMass} onChange={(e) => handleUpdateStats('muscleMass', parseFloat(e.target.value))} />
                   </div>
                   <div>
                     <label className="text-xs text-slate-500 mb-1 block">基础代谢 (kcal)</label>
                     <input type="number" className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-white" value={editingStats.bmr} onChange={(e) => handleUpdateStats('bmr', parseFloat(e.target.value))} />
                   </div>
                    <div>
                     <label className="text-xs text-slate-500 mb-1 block">内脏脂肪</label>
                     <input type="number" className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-white" value={editingStats.visceralFat} onChange={(e) => handleUpdateStats('visceralFat', parseFloat(e.target.value))} />
                   </div>
                 </div>
                 <div className="pt-2">
                    <p className="text-xs text-slate-500 text-center mb-2">BMI 将自动计算: <span className="text-primary font-bold">{editingStats.bmi}</span></p>
                    <button onClick={handleSaveStats} className="w-full py-3 bg-primary text-dark font-bold rounded-xl hover:opacity-90">保存修改</button>
                 </div>
              </div>
           </div>
        </div>
      )}

      {/* Add Exercise Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-surface border border-slate-700 rounded-2xl p-6 w-full max-w-sm shadow-2xl relative">
            <button onClick={() => setIsAddModalOpen(false)} className="absolute top-4 right-4 text-slate-400 hover:text-white"><X size={20}/></button>
            <h2 className="text-xl font-bold text-white mb-6">添加新动作</h2>
            
            <div className="space-y-4">
              <div>
                <label className="text-xs text-slate-500 mb-1 block">动作名称</label>
                <input 
                  type="text" 
                  value={newExerciseName}
                  onChange={(e) => setNewExerciseName(e.target.value)}
                  placeholder="例如：杠铃深蹲"
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl p-3 text-white placeholder-slate-600 focus:outline-none focus:border-primary"
                />
              </div>

              <div>
                <label className="text-xs text-slate-500 mb-1 block">分类 (支持多选)</label>
                <div className="flex flex-wrap gap-2 mb-2">
                   {newExerciseCategories.map(cat => (
                     <span key={cat} className="inline-flex items-center gap-1 bg-primary/20 text-primary text-xs px-2 py-1 rounded border border-primary/30">
                        {cat}
                        <button onClick={() => handleRemoveCategory(cat)}><X size={10} /></button>
                     </span>
                   ))}
                </div>
                <div className="flex gap-2 mb-2">
                  <input 
                    type="text" 
                    value={categoryInput}
                    onChange={(e) => setCategoryInput(e.target.value)}
                    onKeyDown={(e) => {
                       if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddCategory(categoryInput);
                       }
                    }}
                    placeholder="输入分类后回车"
                    className="flex-1 bg-slate-900 border border-slate-700 rounded-xl p-2 text-sm text-white placeholder-slate-600 focus:outline-none focus:border-primary"
                  />
                  <button onClick={() => handleAddCategory(categoryInput)} className="bg-slate-800 px-3 rounded-xl text-slate-300"><Plus size={16}/></button>
                </div>
                <div className="flex flex-wrap gap-2">
                   {['力量', '有氧', '柔韧', '核心', '胸部', '背部', '腿部', '肩部', '手臂'].map(cat => (
                      <button 
                        key={cat} 
                        onClick={() => handleAddCategory(cat)}
                        disabled={newExerciseCategories.includes(cat)}
                        className={`text-[10px] px-2 py-1 rounded border ${newExerciseCategories.includes(cat) ? 'bg-slate-800 text-slate-500 border-slate-700 cursor-default' : 'bg-slate-900 text-slate-400 border-slate-800 hover:border-slate-600'}`}
                      >
                         {cat}
                      </button>
                   ))}
                </div>
              </div>

              <div className="pt-4">
                <button 
                  onClick={handleAddExercise}
                  disabled={!newExerciseName.trim() || isGeneratingDesc}
                  className="w-full bg-primary text-dark font-bold py-3 rounded-xl shadow-lg shadow-primary/20 hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {isGeneratingDesc ? <span className="animate-pulse">AI 生成描述中...</span> : <><Plus size={20} /> 添加动作</>}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add/Edit Record Modal */}
      {isRecordModalOpen && (
         <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
           <div className="bg-surface border border-slate-700 rounded-2xl p-6 w-full max-w-sm shadow-2xl relative">
              <button onClick={() => setIsRecordModalOpen(false)} className="absolute top-4 right-4 text-slate-400 hover:text-white"><X size={20}/></button>
              <h2 className="text-xl font-bold text-white mb-6">{recordForm.id ? '更新记录' : '记录新成绩'}</h2>
              <div className="space-y-4">
                 <div>
                    <label className="text-xs text-slate-500 mb-1 block">动作名称</label>
                    <input type="text" className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-white" value={recordForm.exerciseName || ''} onChange={(e) => setRecordForm({...recordForm, exerciseName: e.target.value})} placeholder="例如: 深蹲" />
                 </div>
                 <div className="grid grid-cols-2 gap-4">
                    <div>
                        <label className="text-xs text-slate-500 mb-1 block">当前强度 (组/重)</label>
                        <input type="text" className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-white" value={recordForm.currentIntensity || ''} onChange={(e) => setRecordForm({...recordForm, currentIntensity: e.target.value})} placeholder="100kg" />
                    </div>
                    <div>
                        <label className="text-xs text-slate-500 mb-1 block">最大强度 (PR)</label>
                        <input type="text" className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-white" value={recordForm.maxIntensity || ''} onChange={(e) => setRecordForm({...recordForm, maxIntensity: e.target.value})} placeholder="120kg" />
                    </div>
                 </div>
                 <button onClick={handleSaveRecord} className="w-full py-3 bg-primary text-dark font-bold rounded-xl mt-4 hover:opacity-90">保存记录</button>
              </div>
           </div>
         </div>
      )}

      {/* Edit Training Session Modal */}
      {isTrainingModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-surface border border-slate-700 rounded-2xl p-6 w-full max-w-sm shadow-2xl relative flex flex-col max-h-[85vh]">
             <div className="flex justify-between items-center mb-4">
                <h2 className="text-xl font-bold text-white">编辑训练 {sessionForm.date}</h2>
                <button onClick={() => setIsTrainingModalOpen(false)} className="text-slate-400 hover:text-white"><X size={20}/></button>
             </div>
             
             <div className="flex-1 overflow-y-auto no-scrollbar space-y-4 pr-1">
                <div>
                   <label className="text-xs text-slate-500 mb-1 block">总时长 (分钟)</label>
                   <input 
                      type="number" 
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-white" 
                      value={sessionForm.duration || 0} 
                      onChange={(e) => setSessionForm({...sessionForm, duration: parseInt(e.target.value) || 0})} 
                   />
                </div>
                
                <div className="space-y-3">
                   <div className="flex justify-between items-center border-b border-slate-800 pb-2">
                      <span className="text-sm text-slate-400 font-bold">训练动作列表</span>
                      <button onClick={addSessionItem} className="text-xs text-primary flex items-center gap-1"><Plus size={12}/> 添加动作</button>
                   </div>
                   {sessionForm.items?.map((item, idx) => (
                      <div key={idx} className="bg-slate-900 p-3 rounded-xl border border-slate-800 relative group">
                         <div className="grid grid-cols-1 gap-2 mb-2">
                            <input 
                               type="text" 
                               placeholder="动作名称" 
                               className="bg-transparent border-b border-slate-700 text-sm text-white focus:outline-none focus:border-primary pb-1"
                               value={item.name}
                               onChange={(e) => updateSessionItem(idx, 'name', e.target.value)}
                            />
                         </div>
                         <div className="grid grid-cols-2 gap-3">
                            <div className="flex items-center gap-1">
                               <span className="text-xs text-slate-500">组数</span>
                               <input 
                                  type="number" 
                                  className="w-full bg-slate-800 rounded px-2 py-1 text-xs text-white"
                                  value={item.sets}
                                  onChange={(e) => updateSessionItem(idx, 'sets', parseInt(e.target.value) || 0)}
                               />
                            </div>
                             <div className="flex items-center gap-1">
                               <span className="text-xs text-slate-500">强度</span>
                               <input 
                                  type="text" 
                                  className="w-full bg-slate-800 rounded px-2 py-1 text-xs text-white"
                                  value={item.intensity}
                                  onChange={(e) => updateSessionItem(idx, 'intensity', e.target.value)}
                               />
                            </div>
                         </div>
                         <button 
                            onClick={() => removeSessionItem(idx)}
                            className="absolute -top-2 -right-2 bg-slate-800 text-slate-400 rounded-full p-1 shadow hover:text-red-500"
                         >
                            <X size={12}/>
                         </button>
                      </div>
                   ))}
                   {(!sessionForm.items || sessionForm.items.length === 0) && (
                      <p className="text-xs text-slate-600 text-center py-4">暂无动作，点击上方添加</p>
                   )}
                </div>
             </div>

             <div className="pt-4 mt-2 border-t border-slate-800">
                <button onClick={handleSaveSession} className="w-full py-3 bg-primary text-dark font-bold rounded-xl hover:opacity-90">保存记录</button>
             </div>
          </div>
        </div>
      )}

      {/* Global Delete Confirmation Modal */}
      {deleteConfirmation && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
           <div className="bg-surface border border-slate-700 rounded-2xl p-6 w-full max-w-sm shadow-2xl scale-100 animate-scale-in">
              <div className="flex items-center gap-3 mb-4 text-red-500">
                 <AlertTriangle size={24} />
                 <h3 className="text-lg font-bold text-white">确认操作</h3>
              </div>
              <p className="text-slate-300 mb-6">
                {deleteConfirmation.type === 'exercise' && "确定要删除这个训练动作吗？此操作无法撤销。"}
                {deleteConfirmation.type === 'record' && "确定要删除这条记录吗？"}
                {deleteConfirmation.type === 'booking' && "确定要取消这个预约吗？"}
              </p>
              <div className="flex gap-3">
                 <button 
                   onClick={() => setDeleteConfirmation(null)}
                   className="flex-1 py-3 rounded-xl bg-slate-800 text-slate-300 font-bold active:scale-95 transition-transform"
                 >
                   取消
                 </button>
                 <button 
                   onClick={performDelete}
                   className="flex-1 py-3 rounded-xl bg-red-500/10 text-red-500 border border-red-500/50 hover:bg-red-500 hover:text-white font-bold active:scale-95 transition-all"
                 >
                   确认
                 </button>
              </div>
           </div>
        </div>
      )}

    </div>
  );
};

export default App;