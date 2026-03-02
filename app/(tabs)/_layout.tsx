import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Tabs } from 'expo-router';
import React from 'react';
import { View } from 'react-native';

import { GlobalTopBar } from '@/components/global-top-bar';
import { HapticTab } from '@/components/haptic-tab';
import { useAuthContext } from '@/hooks/use-auth-context';
import { useHabits, isDueToday } from '@/hooks/use-habits';
import { usePendingPenalties } from '@/hooks/use-pending-penalties';

const TAB_BAR_BG = '#1a1a2e';
const TAB_ACTIVE = '#a78bfa';
const TAB_INACTIVE = '#9BA1A6';

export default function TabLayout() {
  const { session } = useAuthContext();
  const userId = session?.user?.id;
  const { pendingPenalties } = usePendingPenalties(userId);
  const { habits, isTodayCompleted } = useHabits(userId);
  const penaltyCount = pendingPenalties.length;
  const habitsIncompleteToday = habits.filter(
    (h) => isDueToday(h) && !isTodayCompleted(h.id)
  ).length;

  return (
    <View style={{ flex: 1 }}>
      <GlobalTopBar />
      <View style={{ flex: 1 }}>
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
            tabBarBadge: habitsIncompleteToday > 0 ? habitsIncompleteToday : undefined,
          }}
        />
        <Tabs.Screen
          name="dailies"
          options={{
            href: null,
          }}
        />
        <Tabs.Screen
          name="ai"
          options={{
            title: 'AI',
            tabBarIcon: ({ color }) => <MaterialIcons name="smart-toy" size={24} color={color} />,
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
          name="penalties"
          options={{
            title: 'Penalties',
            tabBarIcon: ({ color }) => <MaterialIcons name="fitness-center" size={24} color={color} />,
            tabBarBadge: penaltyCount > 0 ? penaltyCount : undefined,
          }}
        />
        <Tabs.Screen
          name="rewards"
          options={{
            title: 'Profile',
            tabBarIcon: ({ color }) => <MaterialIcons name="person" size={24} color={color} />,
            href: null,
          }}
        />
        <Tabs.Screen
          name="add"
          options={{
            href: null,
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
    </View>
  );
}
