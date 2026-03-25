import { useState } from 'react';
import { createPortal } from 'react-dom';
import { X, Camera, Loader2, MapPin, Calendar, Train, Upload, Navigation } from 'lucide-react';

const API_URL = import.meta.env.VITE_API_BASE_URL + '/api';

export default function BuildingForm({ setIsModalOpen }) {
    const [formData, setFormData] = useState({
        name: '',
        address: '',
        build_year: '',
        total_floors: '',
        nearest_station: '',
        walking_minutes: '',
    });

    const [selectedFile, setSelectedFile] = useState(null);
    const [previewUrl, setPreviewUrl] = useState(null);
    const [loading, setLoading] = useState(false);
    const [isLocating, setIsLocating] = useState(false);
    const [error, setError] = useState("");

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: value
        }));
    };

    const handleGetCurrentLocation = () => {
        if (!navigator.geolocation) {
            setError("お使いのブラウザは位置情報に対応していません");
            return;
        }

        setIsLocating(true);
        setError("");

        navigator.geolocation.getCurrentPosition(async (position) => {
            const { latitude, longitude } = position.coords;

            try {
                const response = await fetch(
                    `https://mreversegeocoder.gsi.go.jp/reverse-geocoder/parameter?lat=${latitude}&lon=${longitude}`
                );

                if (!response.ok) throw new Error("APIリクエスト失敗");

                const data = await response.json();

                if (data) {
                    setFormData(prev => ({
                        ...prev,
                        address: `取得座標: ${latitude.toFixed(4)}, ${longitude.toFixed(4)} (住所変換APIを接続してください)`
                    }));
                }
            } catch (err) {
                setError("住所の変換に失敗しました");
            } finally {
                setIsLocating(false);
            }
        }, (err) => {
            setError("位置情報の取得を拒否されました");
            setIsLocating(false);
        });
    };



    const handleFileChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            setSelectedFile(file);
            setPreviewUrl(URL.createObjectURL(file)); // プレビュー用
        }
    };



    const handleSubmit = async (e) => {
        e.preventDefault();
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
            data.append('name', formData.name);
            data.append('address', formData.address);
            data.append('build_year', formData.build_year || "");
            data.append('total_floors', formData.total_floors || "");
            data.append('nearest_station', formData.nearest_station || "");
            data.append('walking_minutes', formData.walking_minutes || "");

            if (selectedFile) {
                data.append('image', selectedFile);
            }


            const response = await fetch(`${API_URL}/buildings`, {
                method: "POST",
                headers: {
                    "Authorization": `Bearer ${token}`
                },
                body: data,
            });

            const result = await response.json();

            if (response.ok) {
                setIsModalOpen(false);
                window.location.reload();
            } else {
                setError(result.message || result.error || "建物の登録に失敗しました");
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
            <div className="bg-white rounded-3xl p-8 w-full max-w-2xl shadow-2xl my-8 animate-in zoom-in-95 duration-200">
                <div className="flex justify-between items-center mb-6">
                    <div className="flex items-center gap-2">
                        <div className="p-2 bg-indigo-50 rounded-lg text-indigo-600">
                            <MapPin size={24} />
                        </div>
                        <h2 className="text-2xl font-bold text-slate-800">建物を新規登録</h2>
                    </div>
                    <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600 transition-colors">
                        <X size={24} />
                    </button>
                </div>

                {error && <p className="bg-red-50 text-red-500 p-3 rounded-xl mb-4 text-sm font-bold">{error}</p>}

                <form onSubmit={handleSubmit} className="space-y-6">
                    <div className="space-y-4">

                        <div className="space-y-1">
                            <label className="text-xs font-bold text-slate-400 uppercase ml-1 flex items-center gap-1">
                                <Camera size={12} /> Building Photo
                            </label>
                            <div className="relative h-40 w-full border-2 border-dashed border-slate-200 rounded-2xl overflow-hidden bg-slate-50 hover:bg-slate-100 transition-all group">
                                {previewUrl ? (
                                    <img src={previewUrl} alt="Preview" className="w-full h-full object-cover" />
                                ) : (
                                    <div className="flex flex-col items-center justify-center h-full text-slate-400">
                                        <Upload size={32} className="mb-2" />
                                        <span className="text-sm">写真を選択してください</span>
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


                        <div className="space-y-1">
                            <label className="text-xs font-bold text-slate-400 uppercase ml-1">Building Name</label>
                            <input name="name" type="text" required value={formData.name} onChange={handleChange} placeholder="例: メゾン・ド・フルール" className="w-full p-4 bg-slate-50 border-none rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none" />
                        </div>

                        <div className="space-y-1">
                            <div className="flex justify-between items-center">
                                <label className="text-xs font-bold text-slate-400 uppercase ml-1">Address</label>
                                <button
                                    type="button"
                                    onClick={handleGetCurrentLocation}
                                    className="text-xs font-bold text-indigo-600 hover:text-indigo-800 flex items-center gap-1"
                                >
                                    {isLocating ? <Loader2 size={12} className="animate-spin" /> : <Navigation size={12} />}
                                    現在地を取得
                                </button>
                            </div>
                            <input name="address" type="text" required value={formData.address} onChange={handleChange} placeholder="例: 東京都渋谷区..." className="w-full p-4 bg-slate-50 border-none rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none" />
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="space-y-1">
                                <label className="text-xs font-bold text-slate-400 uppercase ml-1 flex items-center gap-1"><Calendar size={12} /> Build Year</label>
                                <input name="build_year" type="number" value={formData.build_year} onChange={handleChange} placeholder="例: 2020" className="w-full p-4 bg-slate-50 border-none rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none" />
                            </div>

                            <div className="space-y-1">
                                <label className="text-xs font-bold text-slate-400 uppercase ml-1">Total Floors</label>
                                <input name="total_floors" type="number" value={formData.total_floors} onChange={handleChange} placeholder="例: 5" className="w-full p-4 bg-slate-50 border-none rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none" />
                            </div>

                            <div className="space-y-1">
                                <label className="text-xs font-bold text-slate-400 uppercase ml-1 flex items-center gap-1"><Train size={12} /> Nearest Station</label>
                                <input name="nearest_station" type="text" value={formData.nearest_station} onChange={handleChange} placeholder="例: 渋谷駅" className="w-full p-4 bg-slate-50 border-none rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none" />
                            </div>

                            <div className="space-y-1">
                                <label className="text-xs font-bold text-slate-400 uppercase ml-1">Walking Minutes</label>
                                <input name="walking_minutes" type="number" value={formData.walking_minutes} onChange={handleChange} placeholder="例: 5" className="w-full p-4 bg-slate-50 border-none rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none" />
                            </div>
                        </div>


                    </div>

                    <div className="flex gap-3 pt-4 border-t border-slate-100">
                        <button type="button" onClick={() => setIsModalOpen(false)} className="flex-1 py-4 text-slate-500 font-bold hover:bg-slate-50 rounded-xl transition">
                            キャンセル
                        </button>
                        <button
                            type="submit"
                            disabled={loading}
                            className="flex-[2] py-4 bg-indigo-600 text-white rounded-xl font-bold shadow-lg shadow-indigo-200 hover:bg-indigo-700 transition-all flex items-center justify-center gap-2"
                        >
                            {loading ? <Loader2 className="animate-spin" /> : "建物を登録する"}
                        </button>
                    </div>
                </form>
            </div>
        </div>,
        document.body
    );
}