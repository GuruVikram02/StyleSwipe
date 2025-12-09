import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useNavigation } from '@react-navigation/native';
import { useStore } from '../../../store';

export default function Header({ styleDesc, onSearchPress }: { styleDesc: string; onSearchPress?: () => void }) {
    const insets = useSafeAreaInsets();
    const navigation = useNavigation<any>();
    const { cart, favorites } = useStore();

    const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

    return (
        <View className="bg-[#FDFBF7] z-50 shadow-sm" style={{ paddingTop: insets.top }}>
            {/* Top Bar: Logo & Icons */}
            <View className="flex-row items-center justify-between px-5 py-4">
                {/* Left: Search (Minimal) */}
                <TouchableOpacity onPress={onSearchPress}>
                    <Ionicons name="search-outline" size={24} color="#D4AF37" />
                </TouchableOpacity>

                {/* Center: LOGO */}
                <Text className="text-2xl font-light tracking-[4px] text-[#111827] uppercase">
                    Luxe Style
                </Text>

                {/* Right: Icons */}
                <View className="flex-row gap-4">
                    <TouchableOpacity onPress={() => navigation.navigate('Favorites')} className="relative">
                        <Ionicons name="heart-outline" size={24} color="#2C3E50" />
                        {favorites.length > 0 && (
                            <View className="absolute -top-1 -right-1 bg-[#D4AF37] w-4 h-4 rounded-full items-center justify-center">
                                <Text className="text-[9px] text-white font-bold">{favorites.length}</Text>
                            </View>
                        )}
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => navigation.navigate('Cart')} className="relative">
                        <Ionicons name="bag-outline" size={24} color="#2C3E50" />
                        {cartCount > 0 && (
                            <View className="absolute -top-1 -right-1 bg-[#1A1A1A] w-4 h-4 rounded-full items-center justify-center">
                                <Text className="text-[9px] text-white font-bold">{cartCount}</Text>
                            </View>
                        )}
                    </TouchableOpacity>
                </View>
            </View>
        </View>
    );
}
