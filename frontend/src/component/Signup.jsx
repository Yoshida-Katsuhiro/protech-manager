import { useState } from 'react';
import SignUpSuccess from './SignUpSuccess'; // 成功画面をインポート

const API_URL = import.meta.env.VITE_API_BASE_URL + '/api';

export default function Signup({ onSwitch }) {
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    try {
      const response = await fetch(`${API_URL}/signup`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, email, password }),
      });
      const data = await response.json();
      if (response.ok) {
        setSuccess(true);
        // 3秒後にログイン画面に切り替える
        setTimeout(() => onSwitch(), 3000);
      } else {
        setError(data.message || "登録に失敗しました");
      }
    } catch (err) {
      setError("サーバーに接続できません");
    }
  };

  // 成功時は成功コンポーネントを表示
  if (success) {
    return <SignUpSuccess onComplete={onSwitch} />
  }

  return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
      <div className="bg-white p-8 rounded-3xl shadow-2xl w-full max-w-md">
        <div className="text-center mb-8">
          <h2 className="text-3xl font-black text-slate-900">新規アカウント登録</h2>
          <p className="text-slate-500 text-sm mt-2 font-medium">PropTech Pro 管理システム</p>
        </div>

        {error && (
          <div className="bg-red-50 text-red-600 p-4 rounded-xl text-sm mb-6 border border-red-100 font-bold">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-xs font-bold text-slate-400 uppercase ml-1">User Name</label>
            <input
              type="text"
              required
              placeholder="お名前"
              className="w-full p-4 bg-slate-50 border-none rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none text-slate-800"
              value={username}
              onChange={e => setUsername(e.target.value)}
            />
          </div>
          <div>
            <label className="text-xs font-bold text-slate-400 uppercase ml-1">Email Address</label>
            <input
              type="email"
              required
              placeholder="admin@example.com"
              className="w-full p-4 bg-slate-50 border-none rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none text-slate-800"
              value={email}
              onChange={e => setEmail(e.target.value)}
            />
          </div>
          <div>
            <label className="text-xs font-bold text-slate-400 uppercase ml-1">Password</label>
            <input
              type="password"
              required
              placeholder="••••••••"
              className="w-full p-4 bg-slate-50 border-none rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none text-slate-800"
              value={password}
              onChange={e => setPassword(e.target.value)}
            />
          </div>
          <button
            type="submit"
            className="w-full py-4 bg-indigo-600 text-white rounded-xl font-black shadow-lg shadow-indigo-200 hover:bg-indigo-700 transition-all active:scale-95 mt-4"
          >
            アカウントを作成する
          </button>
        </form>

        <div className="mt-6 text-center">
          <button
            onClick={onSwitch}
            className="text-indigo-600 text-sm font-bold hover:underline"
          >
            すでにアカウントをお持ちの方
          </button>
        </div>
      </div>
    </div>
  );
}