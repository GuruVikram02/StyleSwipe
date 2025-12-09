import React, { useState } from 'react';
import { View, Text, FlatList, TouchableOpacity, Image, TextInput, Dimensions, SafeAreaView, Pressable } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import Constants from 'expo-constants';
import { useStore } from '@/store';
import { API_BASE_URL } from '@/constants';

const { width } = Dimensions.get('window');
const GAP = 16; // Consistent gap
const PADDING = 20;
// We subtract the total horizontal padding and the gap between columns
const COLUMN_WIDTH = (width - (PADDING * 2) - GAP) / 2;

export default function FavoritesScreen() {
    const navigation = useNavigation<any>();
    const { favorites, clearFavorites } = useStore();
    const [searchQuery, setSearchQuery] = useState('');

    const filteredFavorites = favorites.filter((item) =>
        item.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.category?.toLowerCase().includes(searchQuery.toLowerCase())
    );

    const renderItem = ({ item }: { item: any }) => (
        <Pressable
            onPress={() => navigation.navigate('ProductDetails', { item })}
            className="mb-6 relative"
            style={{ width: COLUMN_WIDTH }}
        >
            <View className="relative shadow-sm rounded-sm overflow-hidden bg-white">
                <Image
                    source={{ uri: item.image_url?.startsWith('http') ? item.image_url : `${API_BASE_URL}${item.image_url}` }}
                    className="w-full h-[240px] bg-gray-100" // Taller image for vertical feel
                    resizeMode="cover"
                />

                {/* Overlay Gradient or Icon could go here */}
            </View>

            <View className="mt-3 px-1">
                <Text className="text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-1">
                    {item.features?.brand || "Brand"}
                </Text>
                <Text className="text-xs text-[#1A1A1A] font-medium leading-4 mb-1" numberOfLines={1}>
                    {item.name}
                </Text>
                <Text className="text-sm font-semibold text-[#1A1A1A]">
                    ₹ {item.price}
                </Text>
            </View>
        </Pressable>
    );

    return (
        <SafeAreaView className="flex-1 bg-white">
            <StatusBar style="dark" />

            <View className="px-6 pt-2 pb-4 flex-row items-center justify-between z-10 bg-white">
                <TouchableOpacity onPress={() => navigation.goBack()} className="p-2 -ml-2">
                    <Ionicons name="arrow-back" size={24} color="#1A1A1A" />
                </TouchableOpacity>
                <Text className="text-lg font-light tracking-[0.2em] uppercase text-[#1A1A1A]">
                    Wishlist
                </Text>
                <TouchableOpacity onPress={clearFavorites} disabled={favorites.length === 0}>
                    <Text className={`text-[10px] uppercase tracking-widest ${favorites.length === 0 ? 'text-gray-300' : 'text-red-400'}`}>
                        Clear
                    </Text>
                </TouchableOpacity>
            </View>

            {/* Search Bar */}
            <View className="px-5 mb-4">
                <View className="flex-row items-center bg-gray-50 px-4 py-3 rounded-md border border-gray-100">
                    <Ionicons name="search" size={18} color="#999" />
                    <TextInput
                        className="flex-1 ml-3 text-sm text-[#1A1A1A] font-medium"
                        placeholder="Search your favorites..."
                        placeholderTextColor="#999"
                        value={searchQuery}
                        onChangeText={setSearchQuery}
                    />
                </View>
            </View>

            <FlatList
                data={filteredFavorites}
                renderItem={renderItem}
                keyExtractor={(item) => item.id.toString()}
                numColumns={3}
                columnWrapperStyle={{ gap: GAP }}
                contentContainerStyle={{ paddingHorizontal: PADDING, paddingBottom: 40, paddingTop: 10 }}
                showsVerticalScrollIndicator={true} // Explicitly show scrollbar
                ListEmptyComponent={
                    <View className="items-center justify-center mt-20">
                        <Ionicons name="heart-outline" size={48} color="#E5E5E5" />
                        <Text className="text-gray-400 mt-4 text-xs tracking-widest uppercase">No favorites yet</Text>
                    </View>
                }
            />
        </SafeAreaView>
    );
}
