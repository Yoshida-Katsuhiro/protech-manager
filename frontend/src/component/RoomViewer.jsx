import { useState } from 'react';
import { ChevronLeft, ChevronRight, ArrowLeft, MapPin, Home, Building2, Trash2, Pencil } from 'lucide-react';
const API_URL = import.meta.env.VITE_API_BASE_URL + '/api';


export default function RoomViewer({ room, onBack, building, user, deleteRoomFromState, roomCompile, }) {
    // 最初に表示する写真のインデックス
    const [currentImgIndex, setCurrentImgIndex] = useState(0);

    if (!room) return <div className="p-10 text-center">物件情報が見つかりません。</div>;

    // 画像配列（DBにない場合のダミーを含む）
    const allImages = [
        ...(building?.image_urls || []),
        ...(room?.image_urls || [])
    ];

    const images = allImages.length > 0
        ? allImages
        : ["https://placehold.jp/24/6366f1/ffffff/800x600.png?text=No%20Image"];

    const nextImage = () => setCurrentImgIndex((prev) => (prev + 1) % images.length);
    const prevImage = () => setCurrentImgIndex((prev) => (prev - 1 + images.length) % images.length);

    const title = `${building.name} ${room.room_number} 号室`;

    const handleDeleteRoom = async () => {
        const ok = window.confirm("本当にこの部屋を削除しますか？\nこの操作は取り消せません。");
        if (!ok) return;

        const token = localStorage.getItem('token');

        console.log("送信するトークン:", token);
        console.log("削除対象ID:", room.id);

        try {
            const res = await fetch(`${API_URL}/rooms/${room.id}`, {
                method: 'DELETE',
                // ここ、user.token が確実に存在するかチェックが必要ですね
                headers: { 'Authorization': `Bearer ${token}` }
            });

            // ここがポイント！
            if (res.ok) {
                alert("削除しました");
                deleteRoomFromState(room.id);
                onBack();
            } else {
                // サーバーからエラーメッセージが返ってきている場合はここ
                const errorData = await res.json().catch(() => ({}));
                alert(`削除に失敗しました: ${errorData.message || 'サーバーエラー'}`);
            }
        } catch (err) {
            // 通信自体が失敗（オフラインなど）した場合はここ
            console.error(err);
            alert("通信エラーが発生しました");
        }
    };

    const handleDeleteBuilding = async () => {
        const ok = window.confirm("本当にこの建物を削除しますか？\nこの操作は取り消せません。");
        if (!ok) return;

        try {
            const res = await fetch(`${API_URL}/buildings/${building.id}`, {
                method: 'DELETE',
                // ここ、user.token が確実に存在するかチェックが必要ですね
                headers: { 'Authorization': `Bearer ${user.token || localStorage.getItem('token')}` }
            });

            // ここがポイント！
            if (res.ok) {
                alert("削除しました");
                deleteBuildingFromState(building.id)
                onBack();
            } else {
                // サーバーからエラーメッセージが返ってきている場合はここ
                const errorData = await res.json().catch(() => ({}));
                alert(`削除に失敗しました: ${errorData.message || 'サーバーエラー'}`);
            }
        } catch (err) {
            // 通信自体が失敗（オフラインなど）した場合はここ
            console.error(err);
            alert("通信エラーが発生しました");
        }
    };


    return (
        <div className="min-h-screen bg-slate-100 pb-20">
            {/* ナビゲーションバー（戻るボタン） */}
            <nav className="bg-white border-b sticky top-0 z-10">
                <div className="max-w-5xl mx-auto px-4 h-16 flex items-center">
                    <button
                        onClick={onBack}
                        className="flex items-center gap-2 text-slate-600 hover:text-indigo-600 transition-colors font-bold"
                    >
                        <ArrowLeft size={20} />
                        一覧へ戻る
                    </button>
                </div>
            </nav>

            <main className="max-w-5xl mx-auto px-4 pt-8 space-y-8">
                {/* 物件タイトルエリア */}
                <div className="bg-white p-6 rounded-3xl shadow-sm">
                    <h1 className="text-3xl font-black text-slate-800 mb-2">{title || "物件名なし"}</h1>
                    <p className="text-slate-500 flex items-center gap-2">
                        <MapPin size={18} /> {building.address || "住所情報なし"}
                    </p>
                </div>

                {/* 写真ギャラリーセクション */}
                <div className="bg-slate-900 rounded-3xl overflow-hidden shadow-2xl">
                    <div className="relative aspect-video flex items-center justify-center">
                        <img
                            src={images[currentImgIndex]}
                            alt="物件写真"
                            className="w-full h-full object-contain"
                        />

                        {/* 左右矢印 */}
                        <button onClick={prevImage} className="absolute left-4 bg-white/20 hover:bg-white/40 backdrop-blur-md text-white p-3 rounded-full transition-all">
                            <ChevronLeft size={32} />
                        </button>
                        <button onClick={nextImage} className="absolute right-4 bg-white/20 hover:bg-white/40 backdrop-blur-md text-white p-3 rounded-full transition-all">
                            <ChevronRight size={32} />
                        </button>

                        {/* 枚数表示 */}
                        <div className="absolute bottom-4 right-6 bg-black/50 text-white px-4 py-1 rounded-full text-sm">
                            {currentImgIndex + 1} / {images.length}
                        </div>
                    </div>

                    {/* サムネイル一覧 */}
                    <div className="p-4 bg-white flex gap-2 overflow-x-auto border-t">
                        {images.map((img, idx) => (
                            <button
                                key={idx}
                                onClick={() => setCurrentImgIndex(idx)}
                                className={`flex-shrink-0 w-24 h-16 rounded-lg overflow-hidden border-2 transition-all ${currentImgIndex === idx ? 'border-indigo-600 ring-2 ring-indigo-100' : 'border-transparent opacity-60'}`}
                            >
                                <img src={img} className="w-full h-full object-cover" />
                            </button>
                        ))}
                    </div>
                </div>


                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-4">
                    <div className="flex justify-center gap-3">
                        {user.id == room.created_by_id && (
                            <>
                                <button onClick={() => roomCompile(room.id)} className="flex-1 max-w-[200px] bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-3 rounded-2xl flex items-center justify-center gap-2 shadow-lg transition-all active:scale-95 font-bold text-sm">
                                    <Pencil size={18} /> 部屋を編集
                                </button>
                                <button onClick={handleDeleteRoom} className="flex-1 max-w-[200px] bg-red-500 hover:bg-red-600 text-white px-4 py-3 rounded-2xl flex items-center justify-center gap-2 shadow-lg transition-all active:scale-95 font-bold text-sm">
                                    <Trash2 size={18} /> 部屋を削除
                                </button>
                            </>
                        )}
                    </div>



                </div>


                {/* 情報テーブルセクション */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    {/* 部屋情報 */}
                    <div className="bg-white p-8 rounded-3xl shadow-sm space-y-6">
                        <div className="flex items-center gap-2  font-bold border-b pb-4">
                            <Home size={24} />
                            <h2 className="text-xl">部屋の情報</h2>
                        </div>
                        <table className="w-full text-sm">
                            <tbody>
                                <tr className="border-b"><th className="py-4 text-left text-slate-400 font-medium w-1/3">賃料</th><td className="py-4 font-bold text-lg ">¥{room.price?.toLocaleString()}</td></tr>
                                <tr className="border-b"><th className="py-4 text-left text-slate-400 font-medium">管理費</th><td className="py-4">¥{room.management_fee?.toLocaleString()}</td></tr>
                                <tr className="border-b"><th className="py-4 text-left text-slate-400 font-medium">敷金</th><td className="py-4">¥{room.deposit_fee?.toLocaleString()}</td></tr>
                                <tr className="border-b"><th className="py-4 text-left text-slate-400 font-medium">礼金</th><td className="py-4">¥{room.gratuity_fee?.toLocaleString()}</td></tr>
                                <tr className="border-b"><th className="py-4 text-left text-slate-400 font-medium">間取り</th><td className="py-4">{room.floor_plan || "---"}</td></tr>
                                <tr className="border-b"><th className="py-4 text-left text-slate-400 font-medium">階</th><td className="py-4">{room.floor}階</td></tr>
                                <tr className="border-b"><th className="py-4 text-left text-slate-400 font-medium">号室</th><td className="py-4">{room.room_number}号室</td></tr>
                                <tr className="border-b"><th className="py-4 text-left text-slate-400 font-medium">専有面積</th><td className="py-4">{room.area_size}㎡</td></tr>
                                <tr className="border-b"><th className="py-4 text-left text-slate-400 font-medium">担当者</th><td className="py-4">{room.created_by_id}さん</td></tr>
                                <tr className="border-b"><th className="py-4 text-left text-slate-400 font-medium">作成日</th><td className="py-4">{room.created_at}</td></tr>
                            </tbody>
                        </table>
                    </div>

                    {/* 建物情報 */}
                    <div className="bg-white p-8 rounded-3xl shadow-sm space-y-6">
                        <div className="flex items-center gap-2 text-slate-600 font-bold border-b pb-4">
                            <Building2 size={24} />
                            <h2 className="text-xl">建物の情報</h2>
                        </div>
                        <table className="w-full text-sm">
                            <tbody>
                                <tr className="border-b"><th className="py-4 text-left text-slate-400 font-medium w-1/3">物件名</th><td className="py-4">{building.name}</td></tr>
                                <tr className="border-b"><th className="py-4 text-left text-slate-400 font-medium w-1/3">住所</th><td className="py-4">{building.address}</td></tr>
                                <tr className="border-b"><th className="py-4 text-left text-slate-400 font-medium w-1/3">築年数</th><td className="py-4">{building.build_year}</td></tr>
                                <tr className="border-b"><th className="py-4 text-left text-slate-400 font-medium">総階数</th><td className="py-4">{building.total_floors}</td></tr>
                                <tr className="border-b"><th className="py-4 text-left text-slate-400 font-medium">最寄り駅</th><td className="py-4">{building.nearest_station}</td></tr>
                                <tr className="border-b"><th className="py-4 text-left text-slate-400 font-medium">徒歩</th><td className="py-4">{building.walking_minutes}</td></tr>
                                <tr className="border-b"><th className="py-4 text-left text-slate-400 font-medium">担当者</th><td className="py-4">{building.created_by_id}さん</td></tr>
                                <tr className="border-b"><th className="py-4 text-left text-slate-400 font-medium">作成日</th><td className="py-4">{building.created_at}</td></tr>
                            </tbody>
                        </table>
                    </div>
                </div>
            </main >
        </div >
    );
}