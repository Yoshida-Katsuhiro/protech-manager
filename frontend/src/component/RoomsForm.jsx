import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';

import { X, Loader2, Image as ImageIcon } from 'lucide-react';

const API_URL = import.meta.env.VITE_API_BASE_URL + '/api';

export default function RoomsForm({ setIsModalOpen }) {
    const [buildings, setBuildings] = useState([]);
    const [selectedFile, setSelectedFile] = useState(null);
    const [previewUrl, setPreviewUrl] = useState(null);
    const [formData, setFormData] = useState({
        building_id: '',
        room_number: '',
        floor: '',
        price: '',
        management_fee: 0,
        deposit_fee: 0,
        gratuity_fee: 0,
        floor_plan: '',
        area_size: '',
        is_vacant: true,
    });

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        const fetchBuildings = async () => {
            try {
                const response = await fetch(`${API_URL}/buildings`);
                const data = await response.json();
                if (response.ok) {
                    setBuildings(data);
                    // 最初から一つ目の建物を選択状態にする（任意）
                    if (data.length > 0) {
                        setFormData(prev => ({ ...prev, building_id: data[0].id }));
                    }
                }
            } catch (err) {
                console.error("建物リスト取得失敗:", err);
            }
        };
        fetchBuildings();
    }, []);


    const handleChange = (e) => {
        const { name, value, type, checked } = e.target;
        const numericFields = ['building_id', 'floor', 'price', 'management_fee', 'deposit_fee', 'gratuity_fee'];
        let finalValue = type === 'checkbox' ? checked : value;

        if (numericFields.includes(name)) {
            finalValue = value === '' ? 0 : Number(value);
        }

        setFormData(prev => ({
            ...prev,
            [name]: finalValue
        }));
    };

    const handleFileChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            setSelectedFile(file);
            setPreviewUrl(URL.createObjectURL(file));
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!formData.building_id) {
            setError("建物を選択してください。");
            return;
        }
        setLoading(true);
        setError("");

        const token = localStorage.getItem('token');
        if (!token) {
            setError("認証トークンが見つかりません。再ログインしてください。");
            setLoading(false);
            return;
        }

        try {
            const data = new FormData();
            data.append('building_id', formData.building_id);
            data.append('room_number', formData.room_number);
            data.append('floor', formData.floor);
            data.append('price', formData.price);
            data.append('management_fee', formData.management_fee);
            data.append('deposit_fee', formData.deposit_fee);
            data.append('gratuity_fee', formData.gratuity_fee);
            data.append('floor_plan', formData.floor_plan);
            data.append('area_size', formData.area_size === '' ? '' : Number(formData.area_size));
            data.append('is_vacant', formData.is_vacant);

            // 画像があれば追加
            if (selectedFile) {
                data.append('image', selectedFile);
            }

            const response = await fetch(`${API_URL}/rooms`, {
                method: "POST",
                headers: {
                    "Authorization": `Bearer ${token}` // スペースを忘れずに
                },
                body: data,
            });

            const result = await response.json();


            if (response.ok) {
                setIsModalOpen(false);
                window.location.reload();
            } else {
                setError(result.error || "登録に失敗しました。");
            }
        } catch (err) {
            console.error("Fetchエラー:", err);
            setError("サーバーに接続できません");
        } finally {
            setLoading(false);
        }
    };

    return createPortal(
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-50 overflow-y-auto">
            <div className="bg-white rounded-3xl p-8 w-full max-w-2xl shadow-2xl my-8">
                <div className="flex justify-between items-center mb-6">
                    <h2 className="text-2xl font-bold text-slate-800">部屋を新規登録</h2>
                    <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                        <X size={24} />
                    </button>
                </div>

                {error && (
                    <div className="bg-red-50 border border-red-200 text-red-600 p-4 rounded-xl mb-6 text-sm font-bold">
                        {error}
                    </div>
                )}

                <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">

                    <div className="col-span-2 space-y-1">
                        <label className="text-xs font-bold text-slate-400 uppercase ml-1">部屋の画像 (間取り図など)</label>
                        <div className="relative group flex items-center justify-center w-full h-40 bg-slate-50 border-2 border-dashed border-slate-200 rounded-2xl overflow-hidden hover:bg-slate-100 transition-colors">
                            {previewUrl ? (
                                <>
                                    <img src={previewUrl} alt="Preview" className="w-full h-full object-cover" />
                                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                                        <p className="text-white text-sm font-bold">画像を変更</p>
                                    </div>
                                </>
                            ) : (
                                <div className="text-center">
                                    <ImageIcon className="mx-auto text-slate-300 mb-2" size={32} />
                                    <p className="text-xs text-slate-400 font-bold">クリックして画像をアップロード</p>
                                </div>
                            )}
                            <input
                                type="file"
                                accept="image/*"
                                onChange={handleFileChange}
                                className="absolute inset-0 opacity-0 cursor-pointer"
                            />
                        </div>
                    </div>

                    <div className="space-y-1 col-span-2">
                        <label className="text-xs font-bold text-slate-400 uppercase ml-1">対象の建物</label>
                        <select
                            name="building_id"
                            required
                            value={formData.building_id}
                            onChange={handleChange}
                            className="w-full p-4 bg-slate-50 border-none rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none appearance-none"
                        >
                            <option value="">建物を選んでください</option>
                            {buildings.map(b => (
                                <option key={b.id} value={b.id}>{b.name} ({b.address})</option>
                            ))}
                        </select>
                    </div>
                    <div className="space-y-1">
                        <label className="text-xs font-bold text-slate-400 uppercase ml-1">Room Number</label>
                        <input name="room_number" type="text" required value={formData.room_number} onChange={handleChange} className="w-full p-4 bg-slate-50 border-none rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none" />
                    </div>
                    <div className="space-y-1">
                        <label className="text-xs font-bold text-slate-400 uppercase ml-1">Floor</label>
                        <input name="floor" type="number" value={formData.floor} onChange={handleChange} className="w-full p-4 bg-slate-50 border-none rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none" />
                    </div>
                    <div className="space-y-1">
                        <label className="text-xs font-bold text-slate-400 uppercase ml-1">Price</label>
                        <input name="price" type="number" required value={formData.price} onChange={handleChange} className="w-full p-4 bg-slate-50 border-none rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none" />
                    </div>
                    <div className="space-y-1">
                        <label className="text-xs font-bold text-slate-400 uppercase ml-1">Management Fee</label>
                        <input name="management_fee" type="number" value={formData.management_fee} onChange={handleChange} className="w-full p-4 bg-slate-50 border-none rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none" />
                    </div>
                    <div className="space-y-1">
                        <label className="text-xs font-bold text-slate-400 uppercase ml-1">Deposit</label>
                        <input name="deposit_fee" type="number" value={formData.deposit_fee} onChange={handleChange} className="w-full p-4 bg-slate-50 border-none rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none" />
                    </div>
                    <div className="space-y-1">
                        <label className="text-xs font-bold text-slate-400 uppercase ml-1">Gratuity (礼金)</label>
                        <input name="gratuity_fee" type="number" value={formData.gratuity_fee} onChange={handleChange} className="w-full p-4 bg-slate-50 border-none rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none" />
                    </div>
                    <div className="space-y-1">
                        <label className="text-xs font-bold text-slate-400 uppercase ml-1">Floor Plan</label>
                        <input name="floor_plan" type="text" value={formData.floor_plan} onChange={handleChange} className="w-full p-4 bg-slate-50 border-none rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none" />
                    </div>
                    <div className="space-y-1">
                        <label className="text-xs font-bold text-slate-400 uppercase ml-1">Area Size</label>
                        <input name="area_size" type="text" value={formData.area_size} onChange={handleChange} className="w-full p-4 bg-slate-50 border-none rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none" />
                    </div>
                    <div className="col-span-2 flex items-center gap-2 p-2">
                        <input name="is_vacant" type="checkbox" checked={formData.is_vacant} onChange={handleChange} id="vacant" className="w-5 h-5" />
                        <label htmlFor="vacant" className="text-sm font-bold text-slate-600 cursor-pointer">公開する</label>
                    </div>
                    <div className="col-span-2 flex gap-3 pt-4 border-t">
                        <button type="button" onClick={() => setIsModalOpen(false)} className="flex-1 py-4 font-bold text-slate-500 hover:bg-slate-50 rounded-xl">キャンセル</button>
                        <button type="submit" disabled={loading} className="flex-[2] py-4 bg-indigo-600 text-white rounded-xl font-bold shadow-lg hover:bg-indigo-700 disabled:opacity-50">
                            {loading ? <Loader2 className="animate-spin mx-auto" /> : "この内容で登録する"}
                        </button>
                    </div>
                </form>
            </div>
        </div>,
        document.body
    );
}