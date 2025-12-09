import React, { useState } from 'react';
import { View, Text, TouchableOpacity, TextInput } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import Animated, { FadeInDown } from 'react-native-reanimated';

export default function OnboardingScreen({ navigation }: { navigation: any }) {
    const [gender, setGender] = useState<string | null>(null);
    const [styleDesc, setStyleDesc] = useState('');

    const handleNext = () => {
        navigation.navigate('Swipe', { gender, styleDesc });
    };

    const isNextDisabled = !gender || !styleDesc;

    return (
        <View className="flex-1 bg-[#FDFBF7] justify-center items-center w-full">
            <View className="w-full max-w-md px-8 flex items-center justify-center gap-2.5">
                <StatusBar style="dark" />

                {/* Title Section - Elegant & Spacious */}
                <Animated.View entering={FadeInDown.delay(300).springify().damping(12)} className="mb-20 px-4">
                    <Text className="text-5xl font-extralight text-[#1A1A1A] text-center mb-6 tracking-[0.15em] uppercase leading-[1.2]">
                        Luxe{'\n'}Style
                    </Text>
                    <View className="h-[1px] w-16 bg-[#D4AF37] self-center mb-6 opacity-60" />
                    <Text className="text-xs text-[#666] text-center tracking-[0.2em] uppercase font-medium leading-6">
                        Curate your wardrobe with{'\n'}unparalleled elegance
                    </Text>
                </Animated.View>

                {/* Gender Section - Sharp & Defined */}
                <Animated.View entering={FadeInDown.delay(500).springify().damping(14)} className="mb-16">
                    <Text className="text-[10px] text-[#999] uppercase tracking-[0.25em] text-center mb-8 font-semibold">
                        Select Your Collection
                    </Text>
                    <View className="flex-row justify-center gap-8">
                        {['Women', 'Men'].map((opt) => (
                            <TouchableOpacity
                                key={opt}
                                onPress={() => setGender(opt)}
                                activeOpacity={0.7}
                                className={`py-5 px-12 border border-[#1A1A1A] min-w-[140px] items-center transition-all duration-300 ${gender === opt
                                    ? 'bg-[#1A1A1A] shadow-md' // Solid Black Active
                                    : 'bg-transparent'
                                    }`}
                            >
                                <Text className={`text-xs font-bold uppercase tracking-[0.2em] ${gender === opt ? 'text-white' : 'text-[#1A1A1A]'
                                    }`}>
                                    {opt}
                                </Text>
                            </TouchableOpacity>
                        ))}
                    </View>
                </Animated.View>

                {/* Aesthetic Section - Minimalist */}
                <Animated.View entering={FadeInDown.delay(700).springify().damping(16)} className="mb-24 px-6">
                    <Text className="text-[10px] text-[#999] uppercase tracking-[0.25em] text-center mb-10 font-semibold">
                        Define Your Aesthetic
                    </Text>
                    <TextInput
                        className="text-m text-[#1A1A1A] py-4 text-center tracking-wider font-light w-full"
                        placeholder="e.g. Minimalist, Casual"
                        placeholderTextColor="#D1D1D1"
                        value={styleDesc}
                        onChangeText={setStyleDesc}
                        selectionColor="#D4AF37"
                    />
                </Animated.View>

                {/* Footer Section - Premium CTA */}
                <Animated.View entering={FadeInDown.delay(900).springify().damping(18)} className="items-center w-full px-6 mb-8">
                    <TouchableOpacity
                        onPress={handleNext}
                        disabled={isNextDisabled}
                        activeOpacity={0.85}
                        className={`
        w-full py-5 px-6 rounded-full 
        items-center justify-center
        ${isNextDisabled
                                ? 'bg-[#E6D5B8] opacity-40'
                                : 'bg-[#E6D5B8]'
                            }
    `}
                    >
                        <Text
                            className={`
            text-center text-sm font-semibold uppercase tracking-normal
            ${isNextDisabled ? 'text-gray-400' : 'text-[#3B5A7A]'}
            px-1  /* slight inner padding around text */
        `}
                        >
                            Begin Curation
                        </Text>
                    </TouchableOpacity>




                </Animated.View>
            </View>
        </View>);
}
