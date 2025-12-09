import React, { useRef, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity } from 'react-native';
import HoverableCard from './HoverableCard';
import { Item } from '../../../types';

interface SectionRowProps {
    title: string;
    reason?: string;
    items: Item[];
    onOpen: (item: Item) => void;
}

export default function SectionRow({ title, reason, items, onOpen }: SectionRowProps) {
    const scrollRef = useRef<ScrollView>(null);
    const [scrollX, setScrollX] = useState(0);

    const handleScroll = (direction: 'left' | 'right') => {
        if (scrollRef.current) {
            const shift = direction === 'right' ? 200 : -200;
            const newPos = Math.max(0, scrollX + shift);
            scrollRef.current.scrollTo({ x: newPos, animated: true });
            setScrollX(newPos);
        }
    };

    if (!items || items.length === 0) return null;

    return (
        <View className="mt-5 mb-4 bg-white py-4">
            <View className="flex-row justify-between items-center px-4 mb-2.5">
                <View>
                    <Text className="text-lg font-bold text-gray-900">{title}</Text>
                    {reason && <Text className="text-xs text-orange-600 font-semibold">{reason}</Text>}
                </View>
                <View className="flex-row gap-2.5">
                    <TouchableOpacity onPress={() => handleScroll('left')} className="w-8 h-8 rounded-full bg-white items-center justify-center border border-gray-200 shadow-sm">
                        <Text className="text-base font-bold text-gray-900">←</Text>
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => handleScroll('right')} className="w-8 h-8 rounded-full bg-white items-center justify-center border border-gray-200 shadow-sm">
                        <Text className="text-base font-bold text-gray-900">→</Text>
                    </TouchableOpacity>
                </View>
            </View>
            <ScrollView
                ref={scrollRef}
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ paddingHorizontal: 10 }}
                onScroll={(e) => setScrollX(e.nativeEvent.contentOffset.x)}
                scrollEventThrottle={16}
            >
                {items.map((item) => (
                    <HoverableCard key={item.id} item={item} isGrid={false} onPress={onOpen} />
                ))}
            </ScrollView>
        </View>
    );
}
