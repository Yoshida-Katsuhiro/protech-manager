import { Plus } from 'lucide-react';

export default function Title({property, user, openForm,  }) {
    return (
        <div className="p-8 max-w-6xl mx-auto flex justify-between items-end mb-10">
            <div>
                <h2 className="text-4xl font-black text-slate-900 tracking-tight">{property}一覧</h2>
                <p className="text-slate-500 mt-2 font-medium">登録済みの{property}情報をリアルタイムで管理します。</p>
            </div>
            <div className="flex gap-3">

                <button
                    onClick={openForm}
                    className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-3 rounded-2xl flex items-center gap-2 ml-auto shadow-xl shadow-indigo-100 transition-all active:scale-95 font-bold"
                >
                    <Plus size={20} strokeWidth={3} /> {property}を登録
                </button>
            </div>
        </div>
   )
};