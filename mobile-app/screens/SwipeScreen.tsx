import React, { useState, useEffect, useCallback } from 'react';
import {
    View,
    Text,
    Image,
    TouchableOpacity,
    ActivityIndicator,
    Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
    useSharedValue,
    useAnimatedStyle,
    withSpring,
    withTiming,
    interpolate,
    Extrapolate,
    runOnJS,
} from 'react-native-reanimated';
import { Item } from '../types';

const SCREEN_WIDTH = Dimensions.get('window').width;
const SWIPE_THRESHOLD = SCREEN_WIDTH * 0.25;
const OFFSCREEN_OFFSET = SCREEN_WIDTH * 1.5;

// Imported from constants
import { API_BASE_URL } from '../constants';

type Direction = 'left' | 'right';

export default function SwipeScreen({ route, navigation }: { route: any; navigation: any }) {
    const { gender, styleDesc } = route.params || {};
    const [items, setItems] = useState<Item[]>([]);
    const [currentIndex, setCurrentIndex] = useState(0);
    const [loading, setLoading] = useState(true);

    // Reanimated shared values for the top card
    const translateX = useSharedValue(0);
    const translateY = useSharedValue(0);
    const rotation = useSharedValue(0);

    // MAIN CARD ANIMATED STYLE
    const cardStyle = useAnimatedStyle(() => ({
        transform: [
            { translateX: translateX.value },
            { translateY: translateY.value },
            { rotateZ: `${rotation.value}deg` },
        ],
    }));

    // LIKE / NOPE LABELS
    const likeStyle = useAnimatedStyle(() => {
        const opacity = interpolate(
            translateX.value,
            [0, SWIPE_THRESHOLD],
            [0, 1],
            Extrapolate.CLAMP,
        );
        return { opacity };
    });

    const nopeStyle = useAnimatedStyle(() => {
        const opacity = interpolate(
            translateX.value,
            [-SWIPE_THRESHOLD, 0],
            [1, 0],
            Extrapolate.CLAMP,
        );
        return { opacity };
    });

    // SECOND CARD (BACKGROUND) SCALE / FADE
    const nextCardStyle = useAnimatedStyle(() => {
        const scale = interpolate(
            translateX.value,
            [-SWIPE_THRESHOLD, 0, SWIPE_THRESHOLD],
            [1, 0.96, 1],
            Extrapolate.CLAMP,
        );
        const opacity = interpolate(
            translateX.value,
            [-SWIPE_THRESHOLD, 0, SWIPE_THRESHOLD],
            [1, 0.9, 1],
            Extrapolate.CLAMP,
        );
        return {
            transform: [{ scale }],
            opacity,
        };
    });

    const fetchItems = useCallback(async () => {
        try {
            const genderParam = gender ? `&gender=${gender}` : '';
            const res = await fetch(
                `${API_BASE_URL}/quiz/batch?user_id=mobile_user${genderParam}&limit=10&ts=${Date.now()}`,
            );
            if (res.ok) {
                const data: Item[] = await res.json();

                // Filter Logic (same as before)
                const filteredData = data.filter((item) => {
                    const itemGender = item.features?.gender;
                    if (!gender) return true;
                    if (gender === 'Men' && itemGender === 'Women') return false;
                    if (gender === 'Women' && itemGender === 'Men') return false;
                    return true;
                });

                // Avoid duplicates
                setItems((prev) => {
                    const uniqueNew = filteredData.filter(
                        (d) => !prev.find((existing) => existing.id === d.id),
                    );
                    return [...prev, ...uniqueNew];
                });
            }
        } catch (error) {
            console.error('Fetch items failed:', error);
        } finally {
            setLoading(false);
        }
    }, [gender]);

    useEffect(() => {
        fetchItems();
    }, [fetchItems]);

    const sendVote = (itemId: string | number, liked: boolean) => {
        fetch(`${API_BASE_URL}/quiz/vote`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                user_id: 'mobile_user',
                item_id: itemId,
                liked,
            }),
        }).catch((err) => console.error('Vote failed:', err));
    };

    const resetCardPosition = () => {
        translateX.value = withSpring(0);
        translateY.value = withSpring(0);
        rotation.value = withSpring(0);
    };

    const goToNextCard = (direction: Direction) => {
        const currentItem = items[currentIndex];
        if (!currentItem) return;

        const isLike = direction === 'right';
        sendVote(currentItem.id, isLike);

        const nextIndex = currentIndex + 1;
        const isLimitReached = nextIndex >= 10; // Preserve your "10 swipes → Listing" behavior

        if (isLimitReached || nextIndex >= items.length) {
            navigation.navigate('Listing', {
                userId: 'mobile_user',
                gender,
                styleDesc,
            });
            return;
        }

        // Prefetch more when nearing end
        if (nextIndex >= items.length - 3) {
            fetchItems();
        }

        setCurrentIndex(nextIndex);
        translateX.value = 0;
        translateY.value = 0;
        rotation.value = 0;
    };

    const handleSwipeComplete = (direction: Direction) => {
        'worklet';
        runOnJS(goToNextCard)(direction);
    };

    const panGesture = Gesture.Pan()
        .onUpdate((event: { translationX: any; translationY: any; }) => {
            translateX.value = event.translationX;
            translateY.value = event.translationY;
            rotation.value = interpolate(
                event.translationX,
                [-SCREEN_WIDTH, SCREEN_WIDTH],
                [-15, 15],
                Extrapolate.CLAMP,
            );
        })
        .onEnd((event: { translationX: number; velocityX: number; translationY: number; }) => {
            const totalTranslateX =
                event.translationX + event.velocityX * 0.15; // some flick support

            if (Math.abs(totalTranslateX) > SWIPE_THRESHOLD) {
                const direction: Direction = totalTranslateX > 0 ? 'right' : 'left';
                const targetX = direction === 'right' ? OFFSCREEN_OFFSET : -OFFSCREEN_OFFSET;

                translateX.value = withTiming(targetX, { duration: 220 }, () => {
                    handleSwipeComplete(direction);
                });
                translateY.value = withTiming(event.translationY * 0.5, { duration: 220 });
            } else {
                resetCardPosition();
            }
        });

    if (loading) {
        return (
            <View className="flex-1 bg-[#FDFBF7] items-center justify-center">
                <ActivityIndicator size="large" color="#E94F37" />
                <Text className="text-gray-700 mt-5 text-base">Curating your closet...</Text>
            </View>
        );
    }

    const currentItem = items[currentIndex];
    const nextItem = items[currentIndex + 1];
    const MAX_SWIPES = 10;
    const progress = Math.min(currentIndex + 1, MAX_SWIPES);


    if (!currentItem) {
        return (
            <View className="flex-1 bg-[#FDFBF7] items-center justify-center px-6">
                <Text className="text-[#2C3E50] text-xl text-center mb-4">
                    We ran out of looks for now.
                </Text>
                <TouchableOpacity
                    className="px-6 py-3 bg-[#2C3E50]"
                    onPress={() => navigation.navigate('Listing', { userId: 'mobile_user', gender, styleDesc })}
                >
                    <Text className="text-[#D4AF37] font-semibold tracking-widest uppercase">
                        View Results
                    </Text>
                </TouchableOpacity>
            </View>
        );
    }

    return (
        <View className="flex-1 bg-[#F9F9F9] relative" pointerEvents="box-none">
            <StatusBar style="dark" />

            {/* Header / Progress - Floating */}
            <View className="absolute top-12 left-0 right-0 z-50 items-center" pointerEvents="none">
                <Text className="text-sm font-semibold tracking-[0.2em] text-[#1A1A1A] uppercase opacity-80 mb-2">
                    Style Curation
                </Text>
                <View className="w-16 h-[2px] bg-gray-200 rounded-full overflow-hidden">
                    <View
                        style={{ width: `${(progress / MAX_SWIPES) * 100}%` }}
                        className="h-full bg-[#D4AF37]"
                    />
                </View>
                <Text className="text-[10px] text-gray-400 mt-2 font-medium">
                    LOOK {progress} OF {MAX_SWIPES}
                </Text>
            </View>

            {/* CARD STACK */}
            <View className="flex-1 items-center justify-center -mt-8">

                {/* NEXT CARD (OPTIONAL) — Hidden for now but animation intact */}
                {nextItem && (
                    <Animated.View
                        className="absolute w-[85%] max-w-[350px] aspect-[3/4] rounded-3xl 
                       bg-white opacity-0" // Hide visually but keeps animation behavior smooth
                        style={nextCardStyle}
                    />
                )}

                <GestureDetector gesture={panGesture}>
                    <Animated.View
                        className="bg-white rounded-3xl border-[2px] border-[#D4AF37] 
                       shadow-xl w-[92%] max-w-[400px] aspect-[3/4] overflow-hidden"
                        style={[
                            cardStyle,
                            {
                                shadowOffset: { width: 0, height: 14 },
                                shadowOpacity: 0.18,
                                shadowRadius: 24,
                                elevation: 10, // android shadow boost
                            },
                        ]}
                    >

                        {/* LIKE Badge */}
                        <Animated.View
                            style={[likeStyle]}
                            className="absolute left-8 top-12 z-50 transform -rotate-[15deg]"
                        >
                            <View className="border-[4px] border-[#22C55E] rounded-lg px-2 py-1">
                                <Text className="text-[#22C55E] font-black text-4xl tracking-widest uppercase">
                                    LIKE
                                </Text>
                            </View>
                        </Animated.View>

                        {/* NOPE Badge */}
                        <Animated.View
                            style={[nopeStyle]}
                            className="absolute right-8 top-12 z-50 transform rotate-[15deg]"
                        >
                            <View className="border-[4px] border-[#EF4444] rounded-lg px-2 py-1">
                                <Text className="text-[#EF4444] font-black text-4xl tracking-widest uppercase">
                                    NOPE
                                </Text>
                            </View>
                        </Animated.View>



                        {/* MAIN CONTENT */}
                        <View className="flex h-[420px] w-[275px] justify-between">

                            {/* IMAGE */}
                            <View className="flex-[4] items-center justify-center bg-gray-50 p-3">
                                <Image
                                    source={{
                                        uri: currentItem.image_url.startsWith('http')
                                            ? currentItem.image_url
                                            : `${API_BASE_URL}${currentItem.image_url}`,
                                    }}
                                    className="w-full h-full"
                                    resizeMode="contain"
                                />
                            </View>

                            {/* DETAILS */}
                            <View className="flex-[1.2] bg-white border-t border-gray-300 p-4">
                                <Text
                                    className="text-[#2C2C2C] text-lg font-semibold uppercase tracking-wide mb-2"
                                    numberOfLines={2}
                                >
                                    {currentItem.features?.name || 'Styled Look'}
                                </Text>

                                <View className="flex-row flex-wrap gap-2">
                                    {[
                                        currentItem.features?.gender,
                                        currentItem.features?.style,
                                        currentItem.features?.detailed_category,
                                    ]
                                        .filter(Boolean)
                                        .map((tag, i) => (
                                            <Text
                                                key={i}
                                                className="text-[10px] font-medium bg-[#FDE68A] text-[#2C3E50] px-2 py-1 rounded-full uppercase tracking-wide"
                                            >
                                                {tag}
                                            </Text>
                                        ))}
                                </View>
                            </View>

                        </View>

                    </Animated.View>
                </GestureDetector>

            </View>


            {/* ACTIONS BAR */}
            <View className="flex-row justify-evenly items-center pb-10 pt-5 px-6">
                {/* NOPE */}
                <TouchableOpacity
                    className="w-[64px] h-[64px] bg-white rounded-full items-center justify-center border border-gray-200 shadow-sm"
                    onPress={() => {
                        translateX.value = withTiming(-OFFSCREEN_OFFSET, { duration: 200 }, () => {
                            runOnJS(goToNextCard)('left');
                        });
                    }}
                >
                    <Ionicons name="close" size={30} color="#EF4444" />
                </TouchableOpacity>

                {/* SKIP TO RESULTS */}
                <TouchableOpacity
                    className="px-8 py-4 bg-[#1A1A1A] rounded-full shadow-md"
                    onPress={() =>
                        navigation.navigate('Listing', {
                            userId: 'mobile_user',
                            gender,
                            styleDesc,
                        })
                    }
                >
                    <Text className="text-[#D4AF37] text-xs font-bold tracking-[3px] uppercase">
                        Skip to Results
                    </Text>
                </TouchableOpacity>

                {/* LIKE */}
                <TouchableOpacity
                    className="w-[64px] h-[64px] bg-white rounded-full items-center justify-center border border-gray-200 shadow-sm"
                    onPress={() => {
                        translateX.value = withTiming(OFFSCREEN_OFFSET, { duration: 200 }, () => {
                            runOnJS(goToNextCard)('right');
                        });
                    }}
                >
                    <Ionicons name="heart" size={30} color="#22C55E" />
                </TouchableOpacity>
            </View>
        </View>
    );
}
