import React from 'react';
import { View, Text, Modal, Image, Pressable, TouchableOpacity } from 'react-native';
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

    return (
        <Modal
            visible={visible}
            transparent={true}
            animationType="fade"
            onRequestClose={onClose}
        >
            {/* Backdrop & Overlay */}
            <View className="flex-1 bg-black/85 justify-center items-center">
                <Pressable className="absolute inset-0" onPress={onClose} />

                {/* Main Content */}
                <View className="w-full h-full items-center justify-center">
                    <Image
                        source={{ uri: item.image_url }}
                        className="w-[80%] h-[70%]"
                        resizeMode="contain"
                    />

                    {/* Footer Component - Absolute Bottom */}
                    <View className="absolute bottom-0 w-full overflow-hidden rounded-t-3xl">
                        <BlurView intensity={80} tint="dark" style={{ paddingBottom: 40 }}>
                            <View className="w-full p-6 items-center">
                                <Text className="text-white text-2xl font-semibold uppercase tracking-widest">
                                    {item.features.style}
                                </Text>
                                <Text className="text-amber-400 text-base mt-1.5 italic">
                                    {item.features.category}
                                </Text>
                                <Text className="text-white text-sm leading-6 mt-4 text-center italic opacity-90">
                                    This {item.features.style?.toLowerCase()} {item.features.detailed_category?.toLowerCase() || item.features.category?.toLowerCase()} is a curated pick.
                                </Text>
                            </View>
                        </BlurView>
                    </View>
                </View>

                {/* Close Button */}
                <TouchableOpacity
                    onPress={onClose}
                    className="absolute right-8 bg-red-500 w-10 h-10 rounded-full justify-center items-center z-50 shadow-lg cursor-pointer"
                    style={{ top: insets.top + 20 }}
                >
                    <Text className="text-white text-xl font-bold">✕</Text>
                </TouchableOpacity>
            </View>
        </Modal>
    );
}
