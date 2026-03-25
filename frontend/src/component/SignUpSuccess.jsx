import React, { useEffect } from 'react';

export default function SignUpSuccess({ onComplete }) {
    useEffect(() => {
        const timer = setTimeout(() => {
            onComplete();
        }, 3000);

        
        return () => clearTimeout(timer);
    }, [onComplete]);

    return (
        <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
            <div className="bg-white p-8 rounded-3xl shadow-2xl w-full max-w-md animate-in fade-in zoom-in duration-300">
                <div className="text-center">
                    
                    <div className="w-20 h-20 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-6">
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={3} stroke="currentColor" className="w-10 h-10">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                        </svg>
                    </div>
                    <h2 className="text-3xl font-black text-slate-900">登録が成功しました！</h2>
                    <p className="text-slate-500 text-sm mt-4 font-medium">
                        アカウントの作成が完了しました。<br />
                        まもなくログイン画面に移動します。
                    </p>
                    
                    
                    <div className="mt-8 h-1 w-full bg-slate-100 rounded-full overflow-hidden">
                        <div className="h-full bg-indigo-600 animate-progress origin-left"></div>
                    </div>
                </div>
            </div>
        </div>
    );
};

