/// <reference path="./app.d.ts" />
import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

// Screens
import OnboardingScreen from './screens/OnboardingScreen';
import ListingScreen from './screens/ListingPage/ListingPage';
import SwipeScreen from './screens/SwipeScreen';
import ProductDetailsScreen from './screens/ProductDetailsScreen';
import CartScreen from './screens/CartScreen';
import FavoritesScreen from './screens/FavoritesScreen';

import { StoreProvider } from './store';

const Stack = createNativeStackNavigator();

export default function App() {
    return (
        <GestureHandlerRootView style={{ flex: 1 }}>
            <StoreProvider>
                <NavigationContainer>
                    <Stack.Navigator screenOptions={{ headerShown: false }} initialRouteName="Onboarding">
                        <Stack.Screen name="Onboarding" component={OnboardingScreen} />
                        <Stack.Screen name="Swipe" component={SwipeScreen} />
                        <Stack.Screen name="Listing" component={ListingScreen} />
                        <Stack.Screen name="ProductDetails" component={ProductDetailsScreen} />
                        <Stack.Screen name="Cart" component={CartScreen} />
                        <Stack.Screen name="Favorites" component={FavoritesScreen} />
                    </Stack.Navigator>
                </NavigationContainer>
            </StoreProvider>
        </GestureHandlerRootView>
    );
}
