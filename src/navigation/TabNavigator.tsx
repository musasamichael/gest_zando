import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { DashboardScreen } from '../screens/DashboardScreen';
import { ProductsScreen } from '../screens/ProductsScreen';
import { SalesScreen } from '../screens/SalesScreen';
import { StatisticsScreen } from '../screens/StatisticsScreen';
import { RestockScreen } from '../screens/RestockScreen';
import { Ionicons } from '@expo/vector-icons';

export type TabParamList = {
  Dashboard: undefined;
  Products: undefined;
  Sales: undefined;
  Restock: undefined;
  Statistics: undefined;
};

const Tab = createBottomTabNavigator<TabParamList>();

export const BottomTabNavigator = () => {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: '#1877F2',
        tabBarInactiveTintColor: '#65676B',
        tabBarStyle: {
          backgroundColor: '#FFFFFF',
          borderTopColor: '#E4E6EB',
          height: 64,
          paddingBottom: 8,
        },
        tabBarIcon: ({ color, size }) => {
          let iconName: React.ComponentProps<typeof Ionicons>['name'] = 'home-outline';
          if (route.name === 'Dashboard') iconName = 'home-outline';
          if (route.name === 'Products') iconName = 'pricetags-outline';
          if (route.name === 'Sales') iconName = 'cart-outline';
          if (route.name === 'Restock') iconName = 'alert-circle-outline';
          if (route.name === 'Statistics') iconName = 'stats-chart-outline';
          return <Ionicons name={iconName} size={size} color={color} />;
        },
      })}
    >
      <Tab.Screen name="Dashboard" component={DashboardScreen} options={{ title: 'Accueil' }} />
      <Tab.Screen name="Products" component={ProductsScreen} options={{ title: 'Produits' }} />
      <Tab.Screen name="Sales" component={SalesScreen} options={{ title: 'Ventes' }} />
      <Tab.Screen name="Restock" component={RestockScreen} options={{ title: 'Ravitaillement' }} />
      <Tab.Screen
        name="Statistics"
        component={StatisticsScreen}
        options={{ title: 'Rapports' }}
      />
    </Tab.Navigator>
  );
};

