import React, { useState } from 'react';
import { signInWithGoogle, signOut } from '../services/authService';
import { User } from 'firebase/auth';

interface AuthButtonProps {
    user: User | null;
    onAuthChange: () => void;
}

const AuthButton: React.FC<AuthButtonProps> = ({ user, onAuthChange }) => {
    const [loading, setLoading] = useState(false);
    const [showMenu, setShowMenu] = useState(false);

    const handleSignIn = async () => {
        try {
            setLoading(true);
            await signInWithGoogle();
            onAuthChange();
        } catch (error: any) {
            alert(error.message || '로그인에 실패했습니다.');
        } finally {
            setLoading(false);
        }
    };

    const handleSignOut = async () => {
        try {
            setLoading(true);
            await signOut();
            setShowMenu(false);
            onAuthChange();
        } catch (error: any) {
            alert(error.message || '로그아웃에 실패했습니다.');
        } finally {
            setLoading(false);
        }
    };

    if (!user) {
        return (
            <button
                onClick={handleSignIn}
                disabled={loading}
                className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 transition-colors disabled:opacity-50 text-sm font-semibold shadow-sm"
            >
                <span className="material-symbols-outlined text-[20px]">login</span>
                {loading ? '로그인 중...' : '로그인'}
            </button>
        );
    }

    return (
        <div className="relative">
            <button
                onClick={() => setShowMenu(!showMenu)}
                className="flex items-center gap-2 px-3 py-2 bg-indigo-50 border border-indigo-200 rounded-xl hover:bg-indigo-100 transition-colors"
            >
                {user.photoURL ? (
                    <img src={user.photoURL} alt="프로필" className="w-6 h-6 rounded-full" />
                ) : (
                    <span className="material-symbols-outlined text-[20px] text-indigo-600">account_circle</span>
                )}
                <span className="text-sm font-semibold text-indigo-700 hidden sm:inline">
                    {user.displayName || user.email}
                </span>
                <span className="material-symbols-outlined text-[16px] text-indigo-600">expand_more</span>
            </button>

            {showMenu && (
                <>
                    <div
                        className="fixed inset-0 z-10"
                        onClick={() => setShowMenu(false)}
                    />
                    <div className="absolute right-0 top-12 z-20 w-48 bg-white rounded-xl shadow-xl border border-slate-200 py-2">
                        <div className="px-4 py-2 border-b border-slate-100">
                            <p className="text-xs text-slate-500">로그인됨</p>
                            <p className="text-sm font-semibold text-slate-800 truncate">{user.email}</p>
                        </div>
                        <button
                            onClick={handleSignOut}
                            disabled={loading}
                            className="w-full px-4 py-2 text-left text-sm text-slate-700 hover:bg-slate-50 flex items-center gap-2 disabled:opacity-50"
                        >
                            <span className="material-symbols-outlined text-[18px]">logout</span>
                            {loading ? '로그아웃 중...' : '로그아웃'}
                        </button>
                    </div>
                </>
            )}
        </div>
    );
};

export default AuthButton;
