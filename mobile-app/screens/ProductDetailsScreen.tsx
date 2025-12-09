import React, { useState } from 'react';
import { View, Text, Image, ScrollView, TouchableOpacity, SafeAreaView, Dimensions } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { API_BASE_URL } from '../constants';

const { width } = Dimensions.get('window');

import { useStore } from '../store';

export default function ProductDetailsScreen({ route }: { route: any }) {
    const { item } = route.params;
    const navigation = useNavigation<any>();
    const { addToCart, toggleFavorite, isFavorite, cart } = useStore();

    // Check if favorited
    const favorited = isFavorite(item.id);

    // Get Cart Count
    const cartCount = cart.reduce((sum, i) => sum + i.quantity, 0);

    // Ensure full URL
    const imageUrl = item.image_url.startsWith('http')
        ? item.image_url
        : `${API_BASE_URL}${item.image_url}`;

    const handleAddToBag = () => {
        addToCart({
            ...item,
            price: item.price || (item.id % 50) * 50 + 999 // Fallback if API hasn't updated yet
        });
        // navigation.navigate('Cart'); // Optional: go to bag immediately? User preference. 
        // Westside usually keeps you on page but shows a toast. For now, let's just stay or maybe show badge update.
    };

    return (
        <SafeAreaView className="flex-1 bg-white">
            <StatusBar style="dark" />

            {/* Header Icons */}
            <View className="flex-row justify-between items-center px-5 py-4 absolute top-0 left-0 right-0 z-50">
                <TouchableOpacity
                    onPress={() => navigation.goBack()}
                    className="w-10 h-10 bg-white/80 rounded-full items-center justify-center backdrop-blur-md"
                >
                    <Ionicons name="arrow-back" size={24} color="#1A1A1A" />
                </TouchableOpacity>

                <View className="flex-row gap-4">
                    <TouchableOpacity
                        onPress={() => toggleFavorite(item)}
                        className="w-10 h-10 bg-white/80 rounded-full items-center justify-center backdrop-blur-md"
                    >
                        <Ionicons
                            name={favorited ? "heart" : "heart-outline"}
                            size={24}
                            color={favorited ? "#D4AF37" : "#1A1A1A"}
                        />
                    </TouchableOpacity>

                    <TouchableOpacity
                        onPress={() => navigation.navigate('Cart')}
                        className="w-10 h-10 bg-white/80 rounded-full items-center justify-center backdrop-blur-md relative"
                    >
                        <Ionicons name="bag-outline" size={24} color="#1A1A1A" />
                        {cartCount > 0 && (
                            <View className="absolute -top-1 -right-1 bg-[#D4AF37] w-4 h-4 rounded-full items-center justify-center border border-white">
                                <Text className="text-[9px] text-white font-bold">{cartCount}</Text>
                            </View>
                        )}
                    </TouchableOpacity>
                </View>
            </View>

            <ScrollView contentContainerStyle={{ paddingBottom: 100 }}>
                {/* Image Section */}
                <View className="w-full h-[500px] bg-[#F5F5F5] items-center justify-center mb-6">
                    <Image
                        source={{ uri: imageUrl }}
                        className="w-full h-full"
                        resizeMode="contain"
                    />
                    <TouchableOpacity
                        onPress={() => toggleFavorite({
                            ...item,
                            price: item.price || (item.id % 50) * 50 + 999
                        })}
                        className="absolute bottom-4 right-4 bg-white/80 p-3 rounded-full shadow-sm"
                    >
                        <Ionicons name={favorited ? "heart" : "heart-outline"} size={24} color={favorited ? "#D4AF37" : "black"} />
                    </TouchableOpacity>
                </View>

                {/* Info Section */}
                <View className="px-6">
                    {/* Brand & Name */}
                    <Text className="text-sm font-bold text-gray-500 uppercase tracking-widest mb-1">
                        {item.features?.brand || "Brand"}
                    </Text>
                    <Text className="text-2xl font-light text-black mb-2 leading-8">
                        {item.features?.name}
                    </Text>

                    {/* Price */}
                    <Text className="text-xl font-medium text-black mb-6">
                        ₹ {item.price || (item.id % 50) * 50 + 999}
                    </Text>

                    {/* Divider */}
                    <View className="h-[1px] bg-gray-200 w-full mb-6" />

                    {/* Description / AI Reason */}
                    <Text className="text-sm font-bold uppercase tracking-wider mb-3">Why You'll Love It</Text>
                    <Text className="text-base text-gray-600 leading-6 mb-6">
                        {item.features?.reason || item.reason || "Crafted for comfort and designed for style. This piece seamlessly blends modern aesthetics with timeless elegance."}
                    </Text>

                    {/* Product Details Grid */}
                    <View className="flex-row flex-wrap gap-4 mb-20">
                        <View className="w-[45%]">
                            <Text className="text-xs text-gray-400 uppercase">Material</Text>
                            <Text className="text-sm font-medium">Premium Cotton</Text>
                        </View>
                        <View className="w-[45%]">
                            <Text className="text-xs text-gray-400 uppercase">Fit</Text>
                            <Text className="text-sm font-medium">{item.features?.style || 'Regular'}</Text>
                        </View>
                        <View className="w-[45%]">
                            <Text className="text-xs text-gray-400 uppercase">Color</Text>
                            <Text className="text-sm font-medium">{item.features?.color || 'Multi'}</Text>
                        </View>
                        <View className="w-[45%]">
                            <Text className="text-xs text-gray-400 uppercase">Season</Text>
                            <Text className="text-sm font-medium">{item.features?.season || 'All Season'}</Text>
                        </View>
                    </View>

                </View>
            </ScrollView>

            {/* Bottom Action Bar */}
            <View className="absolute bottom-0 w-full bg-white border-t border-gray-100 p-4 px-6 pb-8 shadow-lg">
                <TouchableOpacity
                    onPress={handleAddToBag}
                    activeOpacity={0.8}
                    className="w-full bg-[#1A1A1A] py-4 items-center justify-center shadow-md"
                >
                    <Text className="text-[#D4AF37] font-bold uppercase tracking-widest text-sm">Add to Bag</Text>
                </TouchableOpacity>
            </View>

        </SafeAreaView>
    );
}
