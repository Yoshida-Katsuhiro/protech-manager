import {MapPin,User,LogOut} from 'lucide-react';



export default function Bar({handleLogout,user}){
    return (
        <nav className="bg-white border-b px-8 py-4 flex justify-between items-center sticky top-0 z-40 shadow-sm">
            <div className="flex items-center gap-2 font-black text-2xl text-indigo-600 tracking-tighter">
                <MapPin /> PropTech Pro
            </div>
            <div className="flex items-center gap-6">
                <div className="hidden md:flex items-center gap-2 text-slate-700 bg-slate-100 px-4 py-1.5 rounded-full">
                    <User size={16} />
                    <span className="text-sm font-medium">{user.name || '管理者'}</span>
                </div>
                <button onClick={handleLogout} className="text-slate-400 hover:text-red-500 transition-colors p-1">
                    <LogOut size={22} />
                </button>
            </div>
        </nav>
    )
};