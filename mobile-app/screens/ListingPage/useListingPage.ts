// useListingPage.ts
import { useState, useEffect, useCallback } from 'react';
import * as Location from 'expo-location';
import { Item, UserContext } from '../../types';
import { API_BASE_URL } from '../../constants';
import { useNavigation } from '@react-navigation/native';

interface ListingPageState {
    outfitItems: Item[];
    suggestedItems: Item[];
    collectionItems: Item[];
    userSeason: string | null;
    loading: boolean;
    loadingMoreCollections: boolean;
    loadingMoreSuggested: boolean;
    userContext: UserContext;
    collectionPage: number;
    collectionHasMore: boolean;
    suggestedPage: number;
    suggestedHasMore: boolean;
}

export function useListingPage({ route }: { route: any }) {
    const { gender, styleDesc } = route.params || {};
    const navigation = useNavigation<any>();

    const [state, setState] = useState<ListingPageState>({
        outfitItems: [],
        suggestedItems: [],
        collectionItems: [],
        userSeason: null,
        loading: true,
        loadingMoreCollections: false,
        loadingMoreSuggested: false,
        userContext: {},
        collectionPage: 1,
        collectionHasMore: true,
        suggestedPage: 1,
        suggestedHasMore: true,
    });

    // 1. Determine Season
    useEffect(() => {
        (async () => {
            let season = "Summer";
            try {
                let { status } = await Location.requestForegroundPermissionsAsync();
                if (status === 'granted') {
                    let location = await Location.getCurrentPositionAsync({});
                    const lat = location.coords.latitude;
                    const month = new Date().getMonth();
                    const isNorth = lat > 0;
                    if (month >= 5 && month <= 7) season = isNorth ? "Summer" : "Winter";
                    else if (month >= 11 || month <= 1) season = isNorth ? "Winter" : "Summer";
                    else if (month >= 2 && month <= 4) season = isNorth ? "Spring" : "Fall";
                    else season = isNorth ? "Fall" : "Spring";
                }
            } catch (e) {
                console.log("Loc error:", e);
            }
            setState(prev => ({ ...prev, userSeason: season }));
            fetchInitialData(season);
        })();
    }, []);

    // 2. Fetch Initial Data
    const fetchInitialData = async (season: string) => {
        setState(prev => ({ ...prev, loading: true }));
        try {
            const genderParam = gender ? `&gender=${gender}` : '';
            const seasonParam = season ? `&season=${season}` : '';
            const userIdParam = `user_id=mobile_user`;

            // Parallel Fetch
            const [outfitRes, suggestedRes, collectionRes] = await Promise.all([
                fetch(`${API_BASE_URL}/api/recommendations/outfit?${userIdParam}${genderParam}${seasonParam}`),
                fetch(`${API_BASE_URL}/api/recommendations/suggested?page=1&limit=10&${userIdParam}${genderParam}${seasonParam}`),
                fetch(`${API_BASE_URL}/api/collections?page=1&limit=20&${userIdParam}${genderParam}`)
            ]);

            const outfitData = await outfitRes.json();
            const suggestedData = await suggestedRes.json();
            const collectionData = await collectionRes.json();

            // Transform Outfit Object to Array
            const outfitArr: Item[] = [];
            if (outfitData.outfit) {
                if (outfitData.outfit.Top) outfitArr.push(outfitData.outfit.Top);
                if (outfitData.outfit.Bottom) outfitArr.push(outfitData.outfit.Bottom);
                if (outfitData.outfit.Shoe) outfitArr.push(outfitData.outfit.Shoe);
                if (outfitData.outfit.Accessory) outfitArr.push(outfitData.outfit.Accessory);
            }

            setState(prev => ({
                ...prev,
                outfitItems: outfitArr,
                suggestedItems: suggestedData.items || [],
                collectionItems: collectionData.items || [],
                userContext: outfitData.context || {},
                loading: false,
                collectionPage: 1,
                collectionHasMore: (collectionData.items?.length || 0) >= 20,
                suggestedPage: 1,
                suggestedHasMore: suggestedData.has_more
            }));

        } catch (e) {
            console.error("Initial Fetch Error:", e);
            setState(prev => ({ ...prev, loading: false }));
        }
    };

    // 3. Load More Suggested (Horizontal)
    const loadMoreSuggested = async () => {
        if (state.loadingMoreSuggested || !state.suggestedHasMore) return;

        setState(prev => ({ ...prev, loadingMoreSuggested: true }));
        try {
            const nextPage = state.suggestedPage + 1;
            const genderParam = gender ? `&gender=${gender}` : '';
            const seasonParam = state.userSeason ? `&season=${state.userSeason}` : '&season=Summer';
            const url = `${API_BASE_URL}/api/recommendations/suggested?page=${nextPage}&limit=10&user_id=mobile_user${genderParam}${seasonParam}`;

            const res = await fetch(url);
            const data = await res.json();
            const newItems = data.items || [];

            setState(prev => ({
                ...prev,
                suggestedItems: [...prev.suggestedItems, ...newItems],
                suggestedPage: nextPage,
                suggestedHasMore: data.has_more,
                loadingMoreSuggested: false
            }));

        } catch (e) {
            console.error("Load More Suggested Error:", e);
            setState(prev => ({ ...prev, loadingMoreSuggested: false }));
        }
    };

    // 4. Load More Collections (Vertical)
    const loadMoreCollections = async () => {
        if (state.loadingMoreCollections || !state.collectionHasMore) return;

        setState(prev => ({ ...prev, loadingMoreCollections: true }));
        try {
            const nextPage = state.collectionPage + 1;
            const genderParam = gender ? `&gender=${gender}` : '';
            const url = `${API_BASE_URL}/api/collections?page=${nextPage}&limit=20&user_id=mobile_user${genderParam}`;

            const res = await fetch(url);
            const data = await res.json();
            const newItems = data.items || [];

            setState(prev => ({
                ...prev,
                collectionItems: [...prev.collectionItems, ...newItems],
                collectionPage: nextPage,
                collectionHasMore: newItems.length >= 20,
                loadingMoreCollections: false
            }));

        } catch (e) {
            console.error("Load More Collections Error:", e);
            setState(prev => ({ ...prev, loadingMoreCollections: false }));
        }
    };

    const navigateToDetails = (item: Item) => {
        navigation.navigate('ProductDetails', { item });
    };

    return {
        ...state,
        styleDesc,
        loadMoreCollections,
        loadMoreSuggested,
        navigateToDetails
    };
}
