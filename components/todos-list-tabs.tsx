import { ThemedText } from '@/components/themed-text';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import React from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

const TAB_ACTIVE = '#a78bfa';
const TAB_INACTIVE = '#9BA1A6';
const ICON_COLOR = '#ECEDEE';

export interface ListItem {
  id: string;
  name: string;
  color: string;
}

export interface TodosListTabsProps {
  lists: ListItem[];
  effectiveListId: string;
  setSelectedListId: (id: 'inbox' | string) => void;
  onOpenListSwitcher: () => void;
}

export function TodosListTabs({
  lists,
  effectiveListId,
  setSelectedListId,
  onOpenListSwitcher,
}: TodosListTabsProps) {
  return (
    <View style={styles.tabBar}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.tabScrollContent}>
        <Pressable
          style={[styles.tab, effectiveListId === 'inbox' && styles.tabActive]}
          onPress={() => setSelectedListId('inbox')}
          accessibilityRole="tab"
          accessibilityState={{ selected: effectiveListId === 'inbox' }}
          accessibilityLabel="Inbox">
          <ThemedText
            style={[
              styles.tabLabel,
              effectiveListId === 'inbox' && styles.tabLabelActive,
            ]}>
            Inbox
          </ThemedText>
        </Pressable>
        {lists.map((list) => {
          const isActive = effectiveListId === list.id;
          return (
            <Pressable
              key={list.id}
              style={[styles.tab, isActive && styles.tabActive]}
              onPress={() => setSelectedListId(list.id)}
              accessibilityRole="tab"
              accessibilityState={{ selected: isActive }}
              accessibilityLabel={list.name}>
              <ThemedText
                style={[styles.tabLabel, isActive && styles.tabLabelActive]}
                numberOfLines={1}>
                {list.name}
              </ThemedText>
            </Pressable>
          );
        })}
        <Pressable
          style={styles.trailingButton}
          onPress={onOpenListSwitcher}
          accessibilityRole="button"
          accessibilityLabel="Switch list or add new list">
          <MaterialIcons name="more-vert" size={24} color={ICON_COLOR} />
        </Pressable>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.08)',
  },
  tabScrollContent: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    gap: 4,
  },
  tab: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabActive: {
    borderBottomColor: TAB_ACTIVE,
  },
  tabLabel: {
    fontSize: 15,
    fontWeight: '500',
    color: TAB_INACTIVE,
  },
  tabLabelActive: {
    color: '#ECEDEE',
    fontWeight: '600',
  },
  trailingButton: {
    padding: 8,
    marginLeft: 4,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
