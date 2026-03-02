import { BottomSheetModal } from '@/components/bottom-sheet-modal';
import { ThemedText } from '@/components/themed-text';
import { useTopBarContext } from '@/components/top-bar-context';
import { useAuthContext } from '@/hooks/use-auth-context';
import { queryClient } from '@/lib/query-client';
import { supabase } from '@/lib/supabase';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import {
  Alert,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const HEADER_BG = '#1a1a2e';
const ICON_COLOR = '#ECEDEE';

export function GlobalTopBar() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { secondaryContent } = useTopBarContext();
  const [menuVisible, setMenuVisible] = useState(false);

  const handleOpenMenu = useCallback(() => {
    setMenuVisible(true);
  }, []);

  const handleCloseMenu = useCallback(() => {
    setMenuVisible(false);
  }, []);

  const handleProfile = useCallback(() => {
    setMenuVisible(false);
    router.push('/(tabs)/rewards' as const);
  }, [router]);

  const handleLogout = useCallback(() => {
    setMenuVisible(false);
    Alert.alert(
      'Log out',
      'Are you sure you want to log out?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Log out',
          style: 'destructive',
          onPress: async () => {
            await supabase.auth.signOut();
            queryClient.clear();
            router.replace('/(auth)/login');
          },
        },
      ]
    );
  }, [router]);

  const handleSettings = useCallback(() => {
    router.push('/(tabs)/rewards' as const);
  }, [router]);

  return (
    <>
      <View style={[styles.wrapper, { paddingTop: insets.top }]}>
        {/* Row 1 – Nav bar */}
        <View style={styles.navBar}>
          <Pressable
            style={styles.iconButton}
            hitSlop={12}
            onPress={handleOpenMenu}
            accessibilityRole="button"
            accessibilityLabel="Menu">
            <MaterialIcons name="menu" size={24} color={ICON_COLOR} />
          </Pressable>
          <View style={styles.centerSpacer} />
          <Pressable
            style={styles.iconButton}
            hitSlop={12}
            onPress={handleSettings}
            accessibilityRole="button"
            accessibilityLabel="Settings">
            <MaterialIcons name="settings" size={24} color={ICON_COLOR} />
          </Pressable>
        </View>
        {/* Row 2 – Optional from context */}
        {secondaryContent ? (
          <View style={styles.secondaryRow}>{secondaryContent}</View>
        ) : null}
      </View>

      <BottomSheetModal
        visible={menuVisible}
        onClose={handleCloseMenu}
        maxHeightPercent={0.35}>
        <View style={styles.menuContent}>
          <ThemedText style={styles.menuTitle}>Menu</ThemedText>
          <Pressable
            style={styles.menuRow}
            onPress={handleProfile}
            accessibilityRole="button"
            accessibilityLabel="Profile">
            <MaterialIcons name="person" size={24} color={ICON_COLOR} />
            <ThemedText style={styles.menuRowText}>Profile</ThemedText>
            <MaterialIcons name="chevron-right" size={24} color="#9BA1A6" />
          </Pressable>
          <Pressable
            style={styles.menuRow}
            onPress={handleLogout}
            accessibilityRole="button"
            accessibilityLabel="Log out">
            <MaterialIcons name="logout" size={24} color={ICON_COLOR} />
            <ThemedText style={styles.menuRowText}>Log out</ThemedText>
          </Pressable>
        </View>
      </BottomSheetModal>
    </>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    backgroundColor: HEADER_BG,
    flexShrink: 0,
  },
  navBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 56,
    paddingHorizontal: 8,
  },
  iconButton: {
    padding: 8,
    justifyContent: 'center',
    alignItems: 'center',
    minWidth: 40,
  },
  centerSpacer: {
    flex: 1,
  },
  secondaryRow: {
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.08)',
  },
  menuContent: {
    paddingHorizontal: 16,
    paddingBottom: 24,
  },
  menuTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#ECEDEE',
    marginBottom: 12,
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    gap: 12,
  },
  menuRowText: {
    flex: 1,
    fontSize: 16,
    color: '#ECEDEE',
  },
});
