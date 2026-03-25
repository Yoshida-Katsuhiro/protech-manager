import { useState } from 'react';


import { Camera, MapPin, JapaneseYen, Loader2, } from 'lucide-react';

export default function Buildings({ loading, error, buildingView, buildings, fetchBuildings }) {
    const [sortType, setSortType] = useState('newest');

    const handleSortChange = (e) => {
        const selectedSort = e.target.value;
        setSortType(selectedSort);
        fetchBuildings(selectedSort);
    };




    if (loading) {
        return (
            <div className="flex justify-center py-24"><Loader2 className="animate-spin text-indigo-600" size={48} /></div>
        )
    }

    if (error) {
        return (
            <div className="w-[70%] mx-auto py-24 text-center space-y-4">
                <div className="bg-red-50 text-red-600 p-6 rounded-3xl inline-block">
                    <p className="font-bold text-lg">エラーが発生しました</p>
                    <p className="text-sm">{error}</p>
                </div>
            </div>
        );
    }


    return (
        <>
            <div className="w-[70%] mx-auto flex justify-end items-center gap-2 px-4 mb-2">
                <label className="text-sm font-bold text-slate-600">並び替え:</label>
                <select
                    value={sortType}
                    onChange={handleSortChange}
                    className="p-2 bg-white border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-indigo-500"
                >
                    <option value="newest">登録新しい順</option>
                    <option value="oldest">登録古い順</option>
                    <option value="walking_minutes">駅近順</option>
                    <option value="build_year_asc">建築古い順</option>
                </select>
            </div>
            <div className="w-[70%] mx-auto py-8 grid grid-cols-2 md:grid-cols-2 lg:grid-cols-3 gap-8">
                {buildings.map((building) => {

                    const displayImage = building.image_urls?.[0] || null;

                    return <div key={building.id} onClick={() => buildingView(building.id)} className="bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden hover:shadow-xl transition-all cursor-pointer group">
                        <div className="h-48 bg-slate-200 relative flex items-center justify-center text-slate-400">
                            {displayImage ? (
                                <img
                                    src={displayImage}
                                    alt={building.name}
                                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                                />
                            ) : (
                                <Camera size={40} />
                            )}
                        </div>
                        <div className="p-6">
                            <h3 className="font-bold text-xl mb-1 text-slate-800">{building.name}</h3>
                            <div className="flex justify-between items-center">
                                <p className="text-indigo-600 font-black text-2xl flex items-center">
                                    <MapPin size={14} /> {building.address}
                                </p>
                            </div>
                        </div>
                    </div>
                })}
            </div>
        </>
    )
};

