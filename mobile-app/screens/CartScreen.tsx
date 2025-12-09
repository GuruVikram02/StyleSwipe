import React, { useMemo } from 'react';
import { View, Text, FlatList, TouchableOpacity, Image, ScrollView, Alert } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import Constants from 'expo-constants';
import { API_BASE_URL } from '@/constants';
import { useStore } from '@/store';


export default function CartScreen() {
    const navigation = useNavigation<any>();
    const { cart, removeFromCart, updateQuantity, clearCart } = useStore();

    const total = useMemo(() => {
        return cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    }, [cart]);

    const handleCheckout = () => {
        Alert.alert("Checkout", "Proceeding to payment gateway...", [{ text: "OK" }]);
    };

    const renderItem = ({ item }: { item: any }) => (
        <View className="flex-row bg-white p-4 mb-4 border border-gray-100 shadow-sm">
            <Image
                source={{ uri: item.image_url?.startsWith('http') ? item.image_url : `${API_BASE_URL}${item.image_url}` }}
                className="w-24 h-32 bg-gray-100"
                resizeMode="cover"
            />
            <View className="flex-1 ml-4 justify-between py-1">
                <View>
                    <View className="flex-row justify-between items-start">
                        <Text className="text-[10px] text-gray-400 uppercase tracking-widest mb-1 flex-1">
                            {item.category}
                        </Text>
                        <TouchableOpacity onPress={() => removeFromCart(item.id)} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                            <Ionicons name="close" size={20} color="#999" />
                        </TouchableOpacity>
                    </View>
                    <Text className="text-base text-[#1A1A1A] font-medium leading-tight mb-2" numberOfLines={2}>
                        {item.name}
                    </Text>
                    <Text className="text-sm text-[#D4AF37] font-semibold">
                        ₹{item.price}
                    </Text>
                </View>

                <View className="flex-row items-center mt-2">
                    <TouchableOpacity
                        onPress={() => updateQuantity(item.id, item.quantity - 1)}
                        className="w-8 h-8 rounded-full border border-gray-200 items-center justify-center bg-gray-50"
                    >
                        <Ionicons name="remove" size={16} color="#1A1A1A" />
                    </TouchableOpacity>

                    <Text className="text-[#1A1A1A] text-sm font-medium mx-4 w-4 text-center">{item.quantity}</Text>

                    <TouchableOpacity
                        onPress={() => updateQuantity(item.id, item.quantity + 1)}
                        className="w-8 h-8 rounded-full border border-gray-200 items-center justify-center bg-gray-50"
                    >
                        <Ionicons name="add" size={16} color="#1A1A1A" />
                    </TouchableOpacity>
                </View>
            </View>
        </View>
    );

    return (
        <View className="flex-1 bg-[#FDFBF7]">
            <StatusBar style="dark" />

            {/* Header */}
            <View className="px-6 pt-14 pb-4 bg-white border-b border-gray-100 flex-row items-center justify-between">
                <TouchableOpacity onPress={() => navigation.goBack()} className="p-2 -ml-2">
                    <Ionicons name="arrow-back" size={24} color="#1A1A1A" />
                </TouchableOpacity>
                <Text className="text-lg font-light tracking-[0.2em] uppercase text-[#1A1A1A]">
                    My Bag ({cart.length})
                </Text>
                <TouchableOpacity onPress={clearCart} disabled={cart.length === 0}>
                    <Text className={`text-[10px] uppercase tracking-widest ${cart.length === 0 ? 'text-gray-300' : 'text-red-400'}`}>
                        Clear
                    </Text>
                </TouchableOpacity>
            </View>

            {cart.length === 0 ? (
                <View className="flex-1 items-center justify-center">
                    <Ionicons name="bag-outline" size={48} color="#E5E7EB" />
                    <Text className="text-gray-400 text-sm mt-4 tracking-wider uppercase">
                        Your bag is empty
                    </Text>
                    <TouchableOpacity
                        onPress={() => navigation.navigate('Listing')}
                        className="mt-8 px-8 py-3 bg-[#1A1A1A]"
                    >
                        <Text className="text-white text-xs font-bold uppercase tracking-widest">
                            Continue Shopping
                        </Text>
                    </TouchableOpacity>
                </View>
            ) : (
                <>
                    <FlatList
                        data={cart}
                        renderItem={renderItem}
                        keyExtractor={(item) => item.id.toString()}
                        contentContainerStyle={{ padding: 24, paddingBottom: 120 }}
                        showsVerticalScrollIndicator={false}
                    />

                    {/* Checkout Footer */}
                    <View className="absolute bottom-0 left-0 right-0 bg-white border-t border-gray-100 p-6 shadow-lg safe-area-pb">
                        <View className="flex-row justify-between mb-4">
                            <Text className="text-gray-500 text-sm uppercase tracking-wide">Total</Text>
                            <Text className="text-[#1A1A1A] text-lg font-bold">₹{total.toFixed(2)}</Text>
                        </View>
                        <TouchableOpacity
                            onPress={handleCheckout}
                            className="w-full bg-[#1A1A1A] py-4 items-center"
                        >
                            <Text className="text-[#D4AF37] text-sm font-bold uppercase tracking-[0.2em]">
                                Checkout
                            </Text>
                        </TouchableOpacity>
                    </View>
                </>
            )}
        </View>
    );
}
