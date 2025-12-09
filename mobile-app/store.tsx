import React, { createContext, useContext, useReducer, useEffect, ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

// --- Types ---

export interface Product {
    id: number;
    name: string;
    category: string;
    image_url: string;
    price: number;
    description?: string;
    features?: any;
    reason?: string;
}

export interface CartItem extends Product {
    quantity: number;
}

interface AppState {
    cart: CartItem[];
    favorites: Product[];
}

// Define Actions
type Action =
    | { type: 'ADD_TO_CART'; payload: Product }
    | { type: 'REMOVE_FROM_CART'; payload: number }
    | { type: 'UPDATE_QUANTITY'; payload: { id: number; quantity: number } }
    | { type: 'CLEAR_CART' }
    | { type: 'TOGGLE_FAVORITE'; payload: Product }
    | { type: 'CLEAR_FAVORITES' }
    | { type: 'SET_STATE'; payload: AppState };

// Initial State
const initialState: AppState = {
    cart: [],
    favorites: [],
};

// --- Reducer ---

function appReducer(state: AppState, action: Action): AppState {
    switch (action.type) {
        case 'ADD_TO_CART': {
            const product = action.payload;
            const existing = state.cart.find((p) => p.id === product.id);
            if (existing) {
                return {
                    ...state,
                    cart: state.cart.map((p) =>
                        p.id === product.id ? { ...p, quantity: p.quantity + 1 } : p
                    ),
                };
            }
            return { ...state, cart: [...state.cart, { ...product, quantity: 1 }] };
        }
        case 'REMOVE_FROM_CART':
            return {
                ...state,
                cart: state.cart.filter((p) => p.id !== action.payload),
            };
        case 'UPDATE_QUANTITY': {
            const { id, quantity } = action.payload;
            if (quantity <= 0) {
                return {
                    ...state,
                    cart: state.cart.filter((p) => p.id !== id),
                };
            }
            return {
                ...state,
                cart: state.cart.map((p) =>
                    p.id === id ? { ...p, quantity } : p
                ),
            };
        }
        case 'CLEAR_CART':
            return { ...state, cart: [] };
        case 'TOGGLE_FAVORITE': {
            const product = action.payload;
            const isFav = state.favorites.some((p) => p.id === product.id);
            if (isFav) {
                return { ...state, favorites: state.favorites.filter((p) => p.id !== product.id) };
            }
            return { ...state, favorites: [...state.favorites, product] };
        }
        case 'CLEAR_FAVORITES':
            return { ...state, favorites: [] };
        case 'SET_STATE':
            return action.payload;
        default:
            return state;
    }
}

// --- Context ---

interface StoreContextType extends AppState {
    addToCart: (product: Product) => void;
    removeFromCart: (productId: number) => void;
    updateQuantity: (id: number, quantity: number) => void;
    clearCart: () => void;
    toggleFavorite: (product: Product) => void;
    clearFavorites: () => void;
    isFavorite: (productId: number) => boolean;
    getCartTotal: () => number;
}

const StoreContext = createContext<StoreContextType | undefined>(undefined);

// --- Provider ---

const STORAGE_KEY = 'app-storage-context-v1';

export function StoreProvider({ children }: { children: ReactNode }) {
    const [state, dispatch] = useReducer(appReducer, initialState);

    // Load from Storage on Mount
    useEffect(() => {
        const loadState = async () => {
            try {
                const stored = await AsyncStorage.getItem(STORAGE_KEY);
                if (stored) {
                    dispatch({ type: 'SET_STATE', payload: JSON.parse(stored) });
                }
            } catch (e) {
                console.error("Failed to load state", e);
            }
        };
        loadState();
    }, []);

    // Save to Storage on Change
    useEffect(() => {
        const saveState = async () => {
            try {
                await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state));
            } catch (e) {
                console.error("Failed to save state", e);
            }
        };
        saveState();
    }, [state]);

    // Helpers
    const addToCart = (product: Product) => dispatch({ type: 'ADD_TO_CART', payload: product });
    const removeFromCart = (id: number) => dispatch({ type: 'REMOVE_FROM_CART', payload: id });
    const updateQuantity = (id: number, quantity: number) => dispatch({ type: 'UPDATE_QUANTITY', payload: { id, quantity } });
    const clearCart = () => dispatch({ type: 'CLEAR_CART' });
    const toggleFavorite = (product: Product) => dispatch({ type: 'TOGGLE_FAVORITE', payload: product });
    const clearFavorites = () => dispatch({ type: 'CLEAR_FAVORITES' });
    const isFavorite = (id: number) => state.favorites.some((p) => p.id === id);
    const getCartTotal = () => state.cart.reduce((total, item) => total + (item.price * item.quantity), 0);

    const value: StoreContextType = {
        ...state,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
        toggleFavorite,
        clearFavorites,
        isFavorite,
        getCartTotal,
    };

    return (
        <StoreContext.Provider value={value} >
            {children}
        </StoreContext.Provider>
    );
}

// --- Hook ---

export function useStore() {
    const context = useContext(StoreContext);
    if (context === undefined) {
        throw new Error('useStore must be used within a StoreProvider');
    }
    return context;
}
