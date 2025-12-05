import React, { useState } from 'react';
import { createUserWithEmailAndPassword, signInWithEmailAndPassword } from 'firebase/auth';
import { auth, db } from '../services/firebase';
import { doc, setDoc } from 'firebase/firestore';
import { INITIAL_STATS, INITIAL_EXERCISES } from '../constants';
import { Dumbbell, Loader2, AlertTriangle } from 'lucide-react';

const AuthForm: React.FC = () => {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (isLogin) {
        await signInWithEmailAndPassword(auth, email, password);
      } else {
        // Register flow
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        const user = userCredential.user;

        // Initialize user data in Firestore
        // 1. Set Initial Stats
        await setDoc(doc(db, 'users', user.uid), {
          stats: INITIAL_STATS,
          email: user.email,
          createdAt: new Date().toISOString()
        });

        // 2. We could optionally copy initial exercises here, but for now we'll just let them start fresh or use global defaults in a real app
        // For this demo, let's just initialize the user doc.
      }
    } catch (err: any) {
      console.error(err);
      if (err.code === 'auth/invalid-api-key') {
         setError('请在 services/firebase.ts 中配置有效的 Firebase API Key');
      } else if (err.code === 'auth/invalid-credential' || err.code === 'auth/user-not-found') {
         setError('邮箱或密码错误');
      } else if (err.code === 'auth/email-already-in-use') {
         setError('该邮箱已被注册');
      } else if (err.code === 'auth/weak-password') {
         setError('密码太弱，请至少使用6位字符');
      } else {
         setError('登录失败: ' + err.message);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-dark flex flex-col items-center justify-center p-6 animate-fade-in">
      <div className="w-full max-w-sm">
        <div className="flex justify-center mb-8">
          <div className="w-16 h-16 bg-primary rounded-2xl flex items-center justify-center shadow-lg shadow-primary/20">
            <Dumbbell size={32} className="text-dark" />
          </div>
        </div>
        
        <h1 className="text-3xl font-bold text-white text-center mb-2">FitCore Pro</h1>
        <p className="text-slate-400 text-center mb-8">专业的健身追踪与管理助手</p>

        <div className="bg-surface border border-slate-800 rounded-2xl p-6 shadow-xl">
          <h2 className="text-xl font-bold text-white mb-6 text-center">
            {isLogin ? '欢迎回来' : '创建新账号'}
          </h2>

          {error && (
            <div className="bg-red-500/10 border border-red-500/50 rounded-xl p-3 mb-4 flex gap-2 items-start">
               <AlertTriangle className="text-red-500 shrink-0" size={18} />
               <p className="text-red-500 text-xs">{error}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="text-xs text-slate-500 mb-1 block">电子邮箱</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-xl p-3 text-white placeholder-slate-600 focus:outline-none focus:border-primary transition-colors"
                placeholder="name@example.com"
              />
            </div>
            <div>
              <label className="text-xs text-slate-500 mb-1 block">密码</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-xl p-3 text-white placeholder-slate-600 focus:outline-none focus:border-primary transition-colors"
                placeholder="••••••••"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-primary text-dark font-bold py-3 rounded-xl shadow-lg shadow-primary/20 hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 transition-all active:scale-95"
            >
              {loading && <Loader2 size={18} className="animate-spin" />}
              {isLogin ? '登录' : '注册'}
            </button>
          </form>

          <div className="mt-6 text-center">
            <button
              onClick={() => {
                  setIsLogin(!isLogin);
                  setError('');
              }}
              className="text-sm text-slate-400 hover:text-white transition-colors"
            >
              {isLogin ? '还没有账号？点击注册' : '已有账号？点击登录'}
            </button>
          </div>
        </div>
        
        <p className="text-[10px] text-slate-600 text-center mt-8">
           注意：请确保已在 services/firebase.ts 中配置了您的 Firebase 项目信息。
        </p>
      </div>
    </div>
  );
};

export default AuthForm;