import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import type { BottomTabBarButtonProps } from '@react-navigation/bottom-tabs';
import { PlatformPressable } from '@react-navigation/elements';
import * as Haptics from 'expo-haptics';
import { StyleSheet, View } from 'react-native';

const DIAMOND_COLOR = '#8b5cf6';
const SIZE = 56;

export function TabBarCenterButton(props: BottomTabBarButtonProps) {
  return (
    <View style={styles.wrapper}>
      <PlatformPressable
        {...props}
        style={[styles.diamond, props.style]}
        onPressIn={(ev) => {
          if (process.env.EXPO_OS === 'ios') {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          }
          props.onPressIn?.(ev);
        }}>
        <MaterialIcons name="add" size={32} color="#fff" />
      </PlatformPressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    flex: 1,
    marginTop: -24,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 72,
  },
  diamond: {
    width: SIZE,
    height: SIZE,
    borderRadius: SIZE / 2,
    backgroundColor: DIAMOND_COLOR,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 8,
  },
});
