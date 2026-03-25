import { useState, useEffect } from 'react';

import { X, Loader2, Image as ImageIcon, Plus } from 'lucide-react';

const API_URL = import.meta.env.VITE_API_BASE_URL + '/api';


export default function BuildingsComplie({ building, user, onBack }) {
    const [existingImages, setExistingImages] = useState([]);
    const [newFiles, setNewFiles] = useState([]);
    const [previews, setPreviews] = useState([]);
    const [deletedImages, setDeletedImages] = useState([]);

    const [formData, setFormData] = useState({
        name: building.name || "",
        address: building.address || "",
        build_year: building.build_year || 0,
        total_floors: building.total_floors || 0,
        nearest_station: building.nearest_station || "",
        walking_minutes: building.walking_minutes || 0,
    });

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        if (building) {
            setFormData({
                name: building.name || "",
                address: building.address || "",
                build_year: building.build_year || 0,
                total_floors: building.total_floors || 0,
                nearest_station: building.nearest_station || "",
                walking_minutes: building.walking_minutes || 0,
            });


            if (building.image_urls) {
                const urls = Array.isArray(building.image_urls) ? building.image_urls : [building.image_urls];
                setExistingImages(urls.filter(url => url));
            }
        }
    }, [building]);


    const fields = [
        { name: 'address', label: '住所', type: 'text' },
        { name: 'name', label: '建物名', type: 'text' },
        { name: 'build_year', label: '築年', type: 'number' },
        { name: 'total_floors', label: '総階数', type: 'number' },
        { name: 'nearest_station', label: '最寄り駅', type: 'text' },
        { name: 'walking_minutes', label: '歩分', type: 'number' },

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
        const numericFields = ['build_year', 'total_floors', 'walking_minutes'];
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

        if (!building?.id) {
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
            data.append('name', formData.name);
            data.append('address', formData.address);
            data.append('build_year', formData.build_year);
            data.append('total_floors', formData.total_floors);
            data.append('nearest_station', formData.nearest_station);
            data.append('walking_minutes', formData.walking_minutes);

            data.append('remaining_images', JSON.stringify(existingImages));
            data.append('deleted_images', JSON.stringify(deletedImages));

            if (newFiles.length > 0) {
                newFiles.forEach(file => {
                    data.append('image', file);
                });
            }

            const response = await fetch(`${API_URL}/buildings/${building.id}`, {
                method: "PUT",
                headers: {
                    "Authorization": `Bearer ${token}`
                },
                body: data,
            });


            if (!response.ok) {
                const errorText = await response.text();
                try {
                    const errorJson = JSON.parse(errorText);
                    throw new Error(errorJson.error || "更新に失敗しました。");
                } catch {
                    throw new Error(`サーバーエラーが発生しました (${response.status})`);
                }
            }


            const result = await response.json();
            onBack();
            window.location.reload();


        } catch (err) {
            console.error("Fetchエラー:", err);
            setError(err.message || "サーバーに接続できません");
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

                <h2 className="text-2xl font-bold text-slate-800 mb-8">建物を編集</h2>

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