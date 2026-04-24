import React from 'react';
import { NavigationContainer, DefaultTheme, Theme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { BottomTabNavigator } from './TabNavigator';
import { AddEditProductScreen } from '../screens/AddEditProductScreen';
import { ProductDetailsScreen } from '../screens/ProductDetailsScreen';
import { LoginScreen } from '../screens/LoginScreen';
import { useAuthStore } from '../store/useAuthStore';

export type RootStackParamList = {
  Login: undefined;
  Tabs: undefined;
  AddEditProduct: { productId?: string } | undefined;
  ProductDetails: { productId: string };
};

const Stack = createNativeStackNavigator<RootStackParamList>();

const ZandoTheme: Theme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: '#1877F2',
    background: '#F5F6F7',
    card: '#FFFFFF',
    text: '#050505',
    border: '#E4E6EB',
    notification: '#1877F2',
  },
};

export const RootNavigator = () => {
  const isAuthenticated = useAuthStore((s) => Boolean(s.currentUserPhone));

  return (
    <NavigationContainer theme={ZandoTheme}>
      <Stack.Navigator initialRouteName={isAuthenticated ? 'Tabs' : 'Login'}>
        <Stack.Screen
          name="Login"
          component={LoginScreen}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="Tabs"
          component={BottomTabNavigator}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="AddEditProduct"
          component={AddEditProductScreen}
          options={{ title: 'Produit' }}
        />
        <Stack.Screen
          name="ProductDetails"
          component={ProductDetailsScreen}
          options={{ title: 'Détail du produit' }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
};

