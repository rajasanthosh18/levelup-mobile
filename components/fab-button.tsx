import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Pressable, StyleProp, ViewStyle } from 'react-native';

interface FabButtonProps {
  onPress: () => void;
  bottomInset: number;
  color?: string;
  iconName?: keyof typeof MaterialIcons.glyphMap;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}

export function FabButton({
  onPress,
  bottomInset,
  color = '#a78bfa',
  iconName = 'add',
  accessibilityLabel = 'Primary action',
  style,
}: FabButtonProps) {
  return (
    <Pressable
      style={[
        {
          position: 'absolute',
          right: 20,
          bottom: bottomInset + 72,
          width: 56,
          height: 56,
          borderRadius: 28,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: color,
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: 0.3,
          shadowRadius: 4,
          elevation: 8,
        },
        style,
      ]}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}>
      <MaterialIcons name={iconName} size={32} color="#fff" />
    </Pressable>
  );
}

