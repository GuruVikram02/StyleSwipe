import React, { useState, useEffect, useMemo } from 'react';
import { View, Text, ScrollView, ActivityIndicator, useWindowDimensions, FlatList, TextInput, TouchableOpacity } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';

// Logic & Config
import { useListingPage } from './useListingPage';

// Components
import Header from './components/Header';
import HoverableCard from './components/HoverableCard';

export default function ListingPage({ route }: { route: any }) {
    const { width: windowWidth } = useWindowDimensions();
    const insets = useSafeAreaInsets();

    // Custom Hook
    const {
        outfitItems, suggestedItems, collectionItems,
        loading, loadingMoreCollections, loadingMoreSuggested,
        loadMoreCollections, loadMoreSuggested,
        navigateToDetails, styleDesc
    } = useListingPage({ route });

    // Search State
    const [isSearchVisible, setIsSearchVisible] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [debouncedQuery, setDebouncedQuery] = useState('');

    // Debounce
    useEffect(() => {
        const timer = setTimeout(() => setDebouncedQuery(searchQuery), 500);
        return () => clearTimeout(timer);
    }, [searchQuery]);

    // Filter Logic
    const filteredCollections = useMemo(() => {
        if (!debouncedQuery) return collectionItems;
        const q = debouncedQuery.toLowerCase();
        return collectionItems.filter(item =>
            (item.features?.name || "").toLowerCase().includes(q) ||
            (item.features?.category || "").toLowerCase().includes(q) ||
            (item.features?.color || "").toLowerCase().includes(q) ||
            (item.features?.style || "").toLowerCase().includes(q)
        );
    }, [collectionItems, debouncedQuery]);


    // Grid Config
    const isMobile = windowWidth < 768;
    const numColumns = isMobile ? 2 : 4;
    const gap = 12;
    const padding = 20;
    const itemWidth = (windowWidth - padding - padding - gap) / 2;
    const suggestedItemWidth = 160;

    // Render Collection Item (Vertical Grid)
    const renderCollectionItem = ({ item }: { item: any }) => (
        <View style={{ width: itemWidth, marginBottom: 20 }}>
            <HoverableCard
                item={item}
                isGrid={true}
                width={itemWidth}
                onPress={navigateToDetails}
            />
        </View>
    );

    // Render Suggested Item (Horizontal)
    const renderSuggestedItem = ({ item }: { item: any }) => (
        <View style={{ width: suggestedItemWidth, marginRight: 15 }}>
            <HoverableCard
                item={item}
                isGrid={true}
                width={suggestedItemWidth}
                onPress={navigateToDetails}
            />
            <Text className="text-[10px] text-gray-500 mt-2 font-medium italic" numberOfLines={2}>
                {item.reason || "Recommended for your style"}
            </Text>
        </View>
    );

    // List Header
    const ListHeader = () => (
        <View>
            {/* Search Bar (Collapsible) */}
            {isSearchVisible && (
                <View className="px-5 mb-6">
                    <View className="flex-row items-center bg-white border border-gray-300 px-4 py-3 shadow-sm">
                        <Ionicons name="search" size={20} color="#9CA3AF" />
                        <TextInput
                            placeholder="Search collections..."
                            className="flex-1 ml-3 text-base text-[#1A1A1A]"
                            placeholderTextColor="#9CA3AF"
                            value={searchQuery}
                            onChangeText={setSearchQuery}
                            autoFocus
                        />
                        {searchQuery.length > 0 && (
                            <TouchableOpacity onPress={() => setSearchQuery('')}>
                                <Ionicons name="close-circle" size={20} color="#CCC" />
                            </TouchableOpacity>
                        )}
                    </View>
                </View>
            )}

            {/* Hide Recommendations if Searching */}
            {!debouncedQuery && (
                <>
                    {/* 1. Complete The Look */}
                    {outfitItems.length > 0 && (
                        <View className="mb-10 mt-6">
                            <Text className="px-5 text-sm font-bold uppercase tracking-widest text-[#9CA3AF] mb-5">
                                Complete The Look
                            </Text>
                            <ScrollView
                                horizontal
                                showsHorizontalScrollIndicator={false}
                                contentContainerStyle={{ paddingHorizontal: 20, gap: 15 }}
                            >
                                {outfitItems.map((item) => (
                                    <HoverableCard
                                        key={item.id}
                                        item={item}
                                        isGrid={false}
                                        onPress={navigateToDetails}
                                    />
                                ))}
                            </ScrollView>
                        </View>
                    )}

                    {/* 2. Suggested For You */}
                    <View className="mb-10">
                        <Text className="px-5 text-sm font-bold uppercase tracking-widest text-[#9CA3AF] mb-5">
                            Suggested For You
                        </Text>
                        <FlatList
                            data={suggestedItems}
                            renderItem={renderSuggestedItem}
                            keyExtractor={(item) => item.id.toString()}
                            horizontal
                            showsHorizontalScrollIndicator={false}
                            contentContainerStyle={{ paddingHorizontal: 20 }}
                            onEndReached={loadMoreSuggested}
                            onEndReachedThreshold={0.5}
                            ListFooterComponent={
                                loadingMoreSuggested ? (
                                    <View className="w-[50px] items-center justify-center">
                                        <ActivityIndicator size="small" color="black" />
                                    </View>
                                ) : null
                            }
                        />
                    </View>
                </>
            )}

            {/* 3. Our Collection Header */}
            <View className="px-5 mb-5 mt-4">
                <Text className="text-sm font-bold uppercase tracking-widest text-[#9CA3AF]">
                    {debouncedQuery ? `Results for "${debouncedQuery}"` : "Our Collections"}
                </Text>
            </View>
        </View>
    );

    const ListFooter = () => (
        <View className="py-10 items-center">
            {loadingMoreCollections && !debouncedQuery ? <ActivityIndicator color="black" /> : null}
            {debouncedQuery && filteredCollections.length === 0 && (
                <Text className="text-gray-400 text-sm tracking-wider uppercase">No items match your search</Text>
            )}
        </View>
    );

    if (loading) {
        return (
            <View className="flex-1 bg-[#FDFBF7] items-center justify-center">
                <ActivityIndicator size="large" color="#D4AF37" />
            </View>
        );
    }

    return (
        <View className="flex-1 bg-[#FDFBF7]">
            <StatusBar style="dark" />
            <View style={{ zIndex: 100 }}>
                <Header
                    styleDesc={styleDesc}
                    onSearchPress={() => setIsSearchVisible(!isSearchVisible)}
                />
            </View>

            <FlatList
                data={filteredCollections}
                renderItem={renderCollectionItem}
                keyExtractor={(item) => item.id.toString()}
                numColumns={2}
                columnWrapperStyle={{ justifyContent: 'space-between', paddingHorizontal: 20 }}
                contentContainerStyle={{ paddingBottom: 50, paddingTop: 10 }}
                ListHeaderComponent={ListHeader}
                ListFooterComponent={ListFooter}
                onEndReached={!debouncedQuery ? loadMoreCollections : null} // Disable infinite scroll during search for now
                onEndReachedThreshold={0.5}
                showsVerticalScrollIndicator={false}
            />
        </View>
    );
}
