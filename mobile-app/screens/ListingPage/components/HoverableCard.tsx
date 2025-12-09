import React from 'react';
import { View, Text, Image, Pressable, Platform, Dimensions, TouchableOpacity } from 'react-native';
import Animated, { useSharedValue, useAnimatedStyle, withSpring } from 'react-native-reanimated';
import { Item } from '../../../types';

interface HoverableCardProps {
    item: Item;
    isGrid: boolean;
    width?: number;
    onPress: (item: Item) => void;
}

import { API_BASE_URL } from '../../../constants';

import { useStore } from '../../../store';
import { Ionicons } from '@expo/vector-icons';

const HoverableCard = ({ item, isGrid, width, onPress }: HoverableCardProps) => {
    const { toggleFavorite, isFavorite, addToCart } = useStore();
    const favorited = isFavorite(item.id);

    // Determine image aspect ratio. Westside uses ~3:4 (vertical rectangle)
    // We'll stick to a fixed height or aspect ratio container.

    if (!item) return null;

    const imageUrl = item.image_url?.startsWith('http')
        ? item.image_url
        : `${API_BASE_URL}${item.image_url}`;

    const containerStyle = isGrid
        ? { width: width, marginBottom: 30 }
        : { width: 220, marginRight: 20 };

    const handleToggleFavorite = (e: any) => {
        e.stopPropagation(); // Prevent navigating to details
        toggleFavorite({
            id: item.id,
            name: item.features?.name || item.name || "Unknown Product",
            category: item.features?.category || item.category || "General",
            image_url: imageUrl,
            price: item.price || (item.id % 50) * 50 + 999,
            features: item.features,
            reason: item.reason
        });
    };

    const handleAddToCart = (e: any) => {
        e.stopPropagation(); // Prevent navigating to details
        addToCart({
            id: item.id,
            name: item.features?.name || item.name || "Unknown Product",
            category: item.features?.category || item.category || "General",
            image_url: imageUrl,
            price: item.price || (item.id % 50) * 50 + 999,
            features: item.features,
            reason: item.reason
        });
        // Optional: Show toast or feedback?
    };

    return (
        <Pressable
            onPress={() => onPress(item)}
            style={containerStyle}
            className="relative"
        >
            {/* Image Container */}
            <View className="bg-[#F5F5F5] overflow-hidden mb-3 relative rounded-sm">
                {/* New Tag */}
                <View className="absolute top-0 left-0 bg-black z-10 px-2 py-1">
                    <Text className="text-white text-[10px] font-bold uppercase tracking-widest">New</Text>
                </View>

                {/* Heart Icon Overlay */}
                <TouchableOpacity
                    onPress={handleToggleFavorite}
                    className="absolute top-2 right-2 z-10 bg-white/80 p-1.5 rounded-full"
                >
                    <Ionicons
                        name={favorited ? "heart" : "heart-outline"}
                        size={18}
                        color={favorited ? "#D4AF37" : "#1A1A1A"}
                    />
                </TouchableOpacity>

                <Image
                    source={{ uri: imageUrl }}
                    className="w-full aspect-[3/4]"
                    resizeMode="cover"
                />

                {/* Quick Add to Bag (Bottom Right of Image) */}
                <TouchableOpacity
                    onPress={handleAddToCart}
                    className="absolute bottom-2 right-2 z-10 bg-white/90 p-2 rounded-full shadow-sm"
                >
                    <Ionicons name="bag-add-outline" size={16} color="#1A1A1A" />
                </TouchableOpacity>
            </View>

            {/* Minimal Details */}
            <View className="px-1">
                <Text className="text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-1">
                    {item.features?.brand || "Brand"}
                </Text>

                <Text className="text-xs text-black font-normal leading-4 mb-1" numberOfLines={2}>
                    {item.features?.name || item.name}
                </Text>

                <Text className="text-sm font-semibold text-black">
                    ₹ {item.price || (item.id % 50) * 50 + 999}
                </Text>
            </View>
        </Pressable >
    );
};

export default HoverableCard;
