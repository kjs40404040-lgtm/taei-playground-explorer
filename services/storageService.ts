
import { SavedItem } from '../types';
import {
    collection,
    doc,
    setDoc,
    getDoc,
    getDocs,
    deleteDoc,
    query,
    orderBy,
    limit,
    Timestamp
} from 'firebase/firestore';
import { db } from './firebase';
import { getCurrentUser } from './authService';

const STORAGE_KEYS = {
    SAVED_ITEMS: 'taei_saved_items',
    SEARCH_HISTORY: 'taei_search_history',
    USER_PREFERENCES: 'taei_user_preferences',
};

// Helper: 현재 사용자 ID 가져오기
const getUserId = (): string | null => {
    const user = getCurrentUser();
    return user?.uid || null;
};

// Helper: localStorage fallback
const useLocalStorage = (): boolean => {
    return getUserId() === null;
};

// ==================== 저장된 항목 관리 ====================

export const getSavedItems = async (): Promise<SavedItem[]> => {
    try {
        // 로그인 상태 확인
        if (useLocalStorage()) {
            // localStorage 사용
            const items = localStorage.getItem(STORAGE_KEYS.SAVED_ITEMS);
            return items ? JSON.parse(items) : [];
        }

        // Firestore 사용
        const userId = getUserId()!;
        const savedItemsRef = collection(db, 'users', userId, 'savedItems');
        const q = query(savedItemsRef, orderBy('savedAt', 'desc'));
        const snapshot = await getDocs(q);

        return snapshot.docs.map(doc => ({
            ...doc.data(),
            id: doc.id,
        } as SavedItem));
    } catch (error) {
        console.error('Failed to load saved items:', error);
        return [];
    }
};

export const saveItem = async (item: SavedItem): Promise<void> => {
    try {
        if (useLocalStorage()) {
            // localStorage 사용
            const items = await getSavedItems();
            const exists = items.some(i => i.id === item.id);
            if (!exists) {
                items.unshift(item);
                localStorage.setItem(STORAGE_KEYS.SAVED_ITEMS, JSON.stringify(items));
            }
            return;
        }

        // Firestore 사용
        const userId = getUserId()!;
        const itemRef = doc(db, 'users', userId, 'savedItems', item.id);
        await setDoc(itemRef, {
            ...item,
            savedAt: Date.now(),
        });
    } catch (error) {
        console.error('Failed to save item:', error);
        throw error;
    }
};

export const removeSavedItem = async (id: string): Promise<void> => {
    try {
        if (useLocalStorage()) {
            const items = await getSavedItems();
            const filtered = items.filter(i => i.id !== id);
            localStorage.setItem(STORAGE_KEYS.SAVED_ITEMS, JSON.stringify(filtered));
            return;
        }

        const userId = getUserId()!;
        const itemRef = doc(db, 'users', userId, 'savedItems', id);
        await deleteDoc(itemRef);
    } catch (error) {
        console.error('Failed to remove item:', error);
        throw error;
    }
};

export const isItemSaved = async (id: string): Promise<boolean> => {
    const items = await getSavedItems();
    return items.some(i => i.id === id);
};

// ==================== 검색 히스토리 관리 ====================

export interface SearchHistoryEntry {
    query: string;
    region: string;
    childAges: number[];
    timestamp: number;
}

export const getSearchHistory = async (): Promise<SearchHistoryEntry[]> => {
    try {
        if (useLocalStorage()) {
            const history = localStorage.getItem(STORAGE_KEYS.SEARCH_HISTORY);
            return history ? JSON.parse(history) : [];
        }

        const userId = getUserId()!;
        const historyRef = collection(db, 'users', userId, 'searchHistory');
        const q = query(historyRef, orderBy('timestamp', 'desc'), limit(10));
        const snapshot = await getDocs(q);

        return snapshot.docs.map(doc => doc.data() as SearchHistoryEntry);
    } catch (error) {
        console.error('Failed to load search history:', error);
        return [];
    }
};

export const addToSearchHistory = async (entry: Omit<SearchHistoryEntry, 'timestamp'>): Promise<void> => {
    try {
        const timestamp = Date.now();
        const newEntry = { ...entry, timestamp };

        if (useLocalStorage()) {
            let history = await getSearchHistory();
            history = history.filter(h => !(h.query === entry.query && h.region === entry.region));
            history.unshift(newEntry);
            if (history.length > 10) {
                history = history.slice(0, 10);
            }
            localStorage.setItem(STORAGE_KEYS.SEARCH_HISTORY, JSON.stringify(history));
            return;
        }

        const userId = getUserId()!;
        const historyRef = doc(db, 'users', userId, 'searchHistory', String(timestamp));
        await setDoc(historyRef, newEntry);
    } catch (error) {
        console.error('Failed to add search history:', error);
    }
};

export const removeSearchHistoryItem = async (timestamp: number): Promise<void> => {
    try {
        if (useLocalStorage()) {
            const history = await getSearchHistory();
            const filtered = history.filter(h => h.timestamp !== timestamp);
            localStorage.setItem(STORAGE_KEYS.SEARCH_HISTORY, JSON.stringify(filtered));
            return;
        }

        const userId = getUserId()!;
        const historyRef = doc(db, 'users', userId, 'searchHistory', String(timestamp));
        await deleteDoc(historyRef);
    } catch (error) {
        console.error('Failed to remove search history item:', error);
    }
};

export const clearSearchHistory = async (): Promise<void> => {
    try {
        if (useLocalStorage()) {
            localStorage.setItem(STORAGE_KEYS.SEARCH_HISTORY, JSON.stringify([]));
            return;
        }

        const userId = getUserId()!;
        const historyRef = collection(db, 'users', userId, 'searchHistory');
        const snapshot = await getDocs(historyRef);
        const deletePromises = snapshot.docs.map(doc => deleteDoc(doc.ref));
        await Promise.all(deletePromises);
    } catch (error) {
        console.error('Failed to clear search history:', error);
    }
};

// ==================== 사용자 설정 관리 ====================

export interface UserPreferences {
    defaultRegionL1?: string;
    defaultRegionL2?: string;
    defaultAges?: number[];
    theme?: 'light' | 'dark';
}

export const getUserPreferences = async (): Promise<UserPreferences> => {
    try {
        if (useLocalStorage()) {
            const prefs = localStorage.getItem(STORAGE_KEYS.USER_PREFERENCES);
            return prefs ? JSON.parse(prefs) : {};
        }

        const userId = getUserId()!;
        const prefRef = doc(db, 'users', userId, 'settings', 'preferences');
        const snapshot = await getDoc(prefRef);
        return snapshot.exists() ? (snapshot.data() as UserPreferences) : {};
    } catch (error) {
        console.error('Failed to load user preferences:', error);
        return {};
    }
};

export const saveUserPreferences = async (preferences: UserPreferences): Promise<void> => {
    try {
        if (useLocalStorage()) {
            const current = await getUserPreferences();
            const updated = { ...current, ...preferences };
            localStorage.setItem(STORAGE_KEYS.USER_PREFERENCES, JSON.stringify(updated));
            return;
        }

        const userId = getUserId()!;
        const prefRef = doc(db, 'users', userId, 'settings', 'preferences');
        const current = await getUserPreferences();
        const updated = { ...current, ...preferences };
        await setDoc(prefRef, updated);
    } catch (error) {
        console.error('Failed to save user preferences:', error);
    }
};
