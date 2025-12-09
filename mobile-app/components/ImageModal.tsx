import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import ImageViewing from "react-native-image-viewing";
import { BlurView } from 'expo-blur';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Item } from '../types';

interface ImageModalProps {
    visible: boolean;
    item: Item | null;
    onClose: () => void;
}

export default function ImageModal({ visible, item, onClose }: ImageModalProps) {
    const insets = useSafeAreaInsets();

    if (!item) return null;

    const Footer = () => (
        <View className="w-full overflow-hidden rounded-t-3xl">
            <BlurView intensity={90} tint="dark" style={{ paddingBottom: 40 }}>
                <View className="w-full p-6 items-center">
                    <Text className="text-white text-2xl font-semibold uppercase tracking-widest">
                        {item.features.style}
                    </Text>
                    <Text className="text-amber-400 text-base mt-1.5 italic">
                        {item.features.category}
                    </Text>
                    <Text className="text-white text-sm leading-6 mt-4 text-center italic opacity-90">
                        {item.features.style === "Chic"
                            ? "Perfect for a sophisticated evening."
                            : item.features.style === "Streetwear"
                                ? "Adds a modern edge to your fit."
                                : "Designed to elevate your everyday style."}
                    </Text>
                </View>
            </BlurView>
        </View>
    );

    const Header = () => (
        <TouchableOpacity
            onPress={onClose}
            className="absolute right-5 bg-red-500 w-10 h-10 rounded-full justify-center items-center z-50 shadow-lg"
            style={{ top: insets.top + 12 }}
        >
            <Text className="text-white text-xl font-bold">✕</Text>
        </TouchableOpacity>
    );

    return (
        <ImageViewing
            images={[{ uri: item.image_url }]}
            imageIndex={0}
            visible={visible}
            onRequestClose={onClose}
            FooterComponent={Footer}
            HeaderComponent={Header}
            backgroundColor="#000000D0"
            presentationStyle="overFullScreen"
            animationType="fade"
        />
    );
}
