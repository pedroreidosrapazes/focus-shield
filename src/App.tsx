import React from 'react';
import { DarkTheme, NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';

import { HistoryScreen } from './screens/HistoryScreen';
import { HomeScreen } from './screens/HomeScreen';
import { SetupGuideScreen } from './screens/SetupGuideScreen';

type RootTabParamList = {
  Home: undefined;
  History: undefined;
  SetupGuide: undefined;
};

const Tab = createBottomTabNavigator<RootTabParamList>();

const AppTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    background: '#0B0F19',
    card: '#111827',
    text: '#F8FAFC',
    border: '#1E293B',
    primary: '#38BDF8',
  },
};

export default function App() {
  return (
    <SafeAreaProvider>
      <NavigationContainer theme={AppTheme}>
        <StatusBar style="light" />
        <Tab.Navigator
          screenOptions={({ route }) => ({
            headerStyle: {
              backgroundColor: '#111827',
            },
            headerTintColor: '#F8FAFC',
            tabBarStyle: {
              backgroundColor: '#111827',
              borderTopColor: '#1E293B',
            },
            tabBarActiveTintColor: '#38BDF8',
            tabBarInactiveTintColor: '#94A3B8',
            tabBarIcon: ({ color, size, focused }) => {
              let iconName: keyof typeof Ionicons.glyphMap = 'shield-outline';

              if (route.name === 'Home') {
                iconName = focused ? 'shield-checkmark' : 'shield-outline';
              } else if (route.name === 'History') {
                iconName = focused ? 'bar-chart' : 'bar-chart-outline';
              } else if (route.name === 'SetupGuide') {
                iconName = focused ? 'phone-portrait' : 'phone-portrait-outline';
              }

              return <Ionicons name={iconName} size={size} color={color} />;
            },
          })}
        >
          <Tab.Screen
            name="Home"
            component={HomeScreen}
            options={{ title: 'Início' }}
          />
          <Tab.Screen
            name="History"
            component={HistoryScreen}
            options={{ title: 'Histórico' }}
          />
          <Tab.Screen
            name="SetupGuide"
            component={SetupGuideScreen}
            options={{ title: 'Configuração iOS' }}
          />
        </Tab.Navigator>
      </NavigationContainer>
    </SafeAreaProvider>
  );
}
