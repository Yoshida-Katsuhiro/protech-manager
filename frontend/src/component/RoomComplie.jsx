import { useState, useEffect } from 'react';

import { X, Loader2, Image as ImageIcon, Plus } from 'lucide-react';

const API_URL = import.meta.env.VITE_API_BASE_URL + '/api';


export default function RoomComplie({ room, building, user, onBack }) {
    const [buildings, setBuildings] = useState([]);
    const [existingImages, setExistingImages] = useState([]);
    const [newFiles, setNewFiles] = useState([]);
    const [previews, setPreviews] = useState([]);
    const [deletedImages, setDeletedImages] = useState([]);

    const [formData, setFormData] = useState({
        building_id: room.building_id || '',
        room_number: room.room_number || '',
        floor: room.floor || '',
        price: room.price || '',
        management_fee: room.management_fee || 0,
        deposit_fee: room.deposit_fee || 0,
        gratuity_fee: room.gratuity_fee || 0,
        floor_plan: room.floor_plan || '',
        area_size: room.area_size || '',
        is_vacant: room.is_vacant ?? true,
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


                }
            } catch (err) {
                console.error("建物リスト取得失敗:", err);
            }
        };
        fetchBuildings();
    }, []);

    useEffect(() => {
        if (room) {
            setFormData({
                building_id: room.building_id || '',
                room_number: room.room_number || '',
                floor: room.floor || '',
                price: room.price || '',
                management_fee: room.management_fee || 0,
                deposit_fee: room.deposit_fee || 0,
                gratuity_fee: room.gratuity_fee || 0,
                floor_plan: room.floor_plan || '',
                area_size: room.area_size || '',
                is_vacant: room.is_vacant ?? true,
            });


            if (room.image_urls) {
                const urls = Array.isArray(room.image_urls) ? room.image_urls : [room.image_urls];
                setExistingImages(urls.filter(url => url));
            }
        }
    }, [room]);


    const fields = [
        { name: 'room_number', label: '部屋番号', type: 'text' },
        { name: 'floor', label: '階数', type: 'number' },
        { name: 'price', label: '賃料', type: 'number' },
        { name: 'management_fee', label: '管理費', type: 'number' },
        { name: 'deposit_fee', label: '敷金', type: 'number' },
        { name: 'gratuity_fee', label: '礼金', type: 'number' },
        { name: 'floor_plan', label: '間取り', type: 'text' },
        { name: 'area_size', label: '面積(㎡)', type: 'text' },
    ];

    const handleRemoveExisting = (index) => {
        const targetUrl = existingImages[index];
        setDeletedImages(prev => [...prev, targetUrl]);
        setExistingImages(prev => prev.filter((_, i) => i !== index));
    };



    const handleRemoveNew = (index) => {
        setNewFiles(prev => prev.filter((_, i) => i !== index));
        setPreviews(prev => prev.filter((_, i) => i !== index));
    };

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
        const files = Array.from(e.target.files);
        if (files.length > 0) {
            setNewFiles(prev => [...prev, ...files]);
            const newPreviews = files.map(file => URL.createObjectURL(file));
            setPreviews(prev => [...prev, ...newPreviews]);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!formData.building_id) {
            setError("建物を選択してください。");
            return;
        }

        const token = localStorage.getItem('token');
        if (!token) {
            setError("認証トークンが見つかりません。再ログインしてください。");
            setLoading(false);
            return;
        }
        setError("");
        setLoading(true);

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

            data.append('remaining_images', JSON.stringify(existingImages));
            data.append('deleted_images', JSON.stringify(deletedImages));
            
            if (newFiles.length > 0) {
                newFiles.forEach(file => {
                    data.append('image', file);
                });
            }

            const response = await fetch(`${API_URL}/rooms/${room.id}`, {
                method: "PUT",
                headers: {
                    "Authorization": `Bearer ${token}`
                },
                body: data,
            });

            const result = await response.json();


            if (response.ok) {
                onBack();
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



    return (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-50 overflow-y-auto">
            <div className="bg-white rounded-3xl p-8 w-full max-w-2xl shadow-2xl my-8 relative">
                <button onClick={onBack} className="absolute top-6 right-6 p-2 text-slate-400 hover:text-slate-600 rounded-full">
                    <X size={32} />
                </button>

                <h2 className="text-2xl font-bold text-slate-800 mb-8">部屋を編集</h2>

                {error && (
                    <div className="bg-red-50 border border-red-200 text-red-600 p-4 rounded-xl mb-6 text-sm font-bold">
                        {error}
                    </div>
                )}


                <div className="mb-8">
                    <label className="text-xs font-bold text-slate-400 uppercase ml-1">出品画像 (最大20枚)</label>
                    <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-3 mt-3">

                        {existingImages.map((url, i) => (
                            <div key={`old-${i}`} className="relative aspect-square rounded-lg overflow-hidden border bg-slate-100 group">
                                <img src={url} className="w-full h-full object-cover" alt="既存画像" />
                                <button
                                    type="button"
                                    onClick={() => handleRemoveExisting(i)}
                                    className="absolute top-1 right-1 bg-black/50 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                                >
                                    <X size={16} />
                                </button>
                            </div>
                        ))}


                        {previews.map((url, i) => (
                            <div key={`new-${i}`} className="relative aspect-square rounded-lg overflow-hidden border bg-indigo-50 group">
                                <img src={url} className="w-full h-full object-cover" alt="新規プレビュー" />
                                <button
                                    type="button"
                                    onClick={() => handleRemoveNew(i)}
                                    className="absolute top-1 right-1 bg-red-500 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                                >
                                    <X size={16} />
                                </button>
                            </div>
                        ))}

                        <label className="flex flex-col items-center justify-center aspect-square border-2 border-dashed border-slate-200 rounded-lg cursor-pointer hover:bg-slate-50 transition-colors">
                            <Plus size={24} className="text-slate-300" />
                            <span className="text-[10px] text-slate-400 font-bold mt-1">追加</span>
                            <input type="file" multiple accept="image/*" onChange={handleFileChange} className="hidden" />
                        </label>
                    </div>
                </div>

                <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">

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


                    {fields.map((field) => (
                        <div key={field.name} className="space-y-1">
                            <label className="text-xs font-bold text-slate-400 uppercase ml-1">{field.label}</label>
                            <input
                                name={field.name}
                                type={field.type}
                                required={field.name === 'room_number'}
                                value={formData[field.name]}
                                onChange={handleChange}
                                className="w-full p-4 bg-slate-50 border-none rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none"
                            />
                        </div>
                    ))}

                    <div className="col-span-2 flex items-center gap-2 p-2">
                        <input name="is_vacant" type="checkbox" checked={formData.is_vacant} onChange={handleChange} id="vacant" className="w-5 h-5" />
                        <label htmlFor="vacant" className="text-sm font-bold text-slate-600 cursor-pointer">公開する</label>
                    </div>

                    <div className="col-span-2 flex gap-3 pt-6 border-t">
                        <button type="button" onClick={onBack} className="flex-1 py-4 font-bold text-slate-500 hover:bg-slate-50 rounded-xl">キャンセル</button>
                        <button type="submit" disabled={loading} className="flex-[2] py-4 bg-indigo-600 text-white rounded-xl font-bold shadow-lg hover:bg-indigo-700">
                            {loading ? <Loader2 className="animate-spin mx-auto" /> : "この内容で保存する"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}