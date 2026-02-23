import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Tabs } from 'expo-router';
import React from 'react';
import { View } from 'react-native';

import { AppHeader } from '@/components/app-header';
import { HapticTab } from '@/components/haptic-tab';
import { TabBarCenterButton } from '@/components/tab-bar-center-button';

const TAB_BAR_BG = '#1a1a2e';
const TAB_ACTIVE = '#a78bfa';
const TAB_INACTIVE = '#9BA1A6';

export default function TabLayout() {
  return (
    <View style={{ flex: 1 }}>
      <AppHeader />
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: TAB_ACTIVE,
          tabBarInactiveTintColor: TAB_INACTIVE,
          tabBarStyle: {
            backgroundColor: TAB_BAR_BG,
            borderTopColor: 'rgba(255,255,255,0.08)',
          },
          tabBarButton: HapticTab,
          tabBarShowLabel: true,
        }}>
        <Tabs.Screen
          name="index"
          options={{
            title: 'Habits',
            tabBarIcon: ({ color }) => <MaterialIcons name="repeat" size={24} color={color} />,
            tabBarBadge: 1,
          }}
        />
        <Tabs.Screen
          name="dailies"
          options={{
            title: 'Dailies',
            tabBarIcon: ({ color }) => <MaterialIcons name="calendar-today" size={24} color={color} />,
            tabBarBadge: 1,
          }}
        />
        <Tabs.Screen
          name="add"
          options={{
            title: 'Add',
            tabBarIcon: () => null,
            tabBarLabel: () => null,
            tabBarButton: (props) => <TabBarCenterButton {...props} />,
          }}
        />
        <Tabs.Screen
          name="todos"
          options={{
            title: "To Do's",
            tabBarIcon: ({ color }) => <MaterialIcons name="check-circle" size={24} color={color} />,
            tabBarBadge: 1,
          }}
        />
        <Tabs.Screen
          name="rewards"
          options={{
            title: 'Rewards',
            tabBarIcon: ({ color }) => <MaterialIcons name="card-giftcard" size={24} color={color} />,
            tabBarBadge: 1,
          }}
        />
        <Tabs.Screen
          name="explore"
          options={{
            href: null,
          }}
        />
      </Tabs>
    </View>
  );
}
