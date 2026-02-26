import { ThemedText } from '@/components/themed-text';
import { View } from 'react-native';
import { twMerge } from 'tailwind-merge';

export interface LabelChipProps {
  name: string;
  color: string;
  size?: 'sm' | 'md';
  className?: string;
}

export function LabelChip({ name, color, size = 'sm', className }: LabelChipProps) {
  const isSm = size === 'sm';
  return (
    <View
      className={twMerge(
        'rounded-full flex-row items-center justify-center',
        isSm ? 'px-2 py-0.5' : 'px-2.5 py-1',
        className
      )}
      style={{ backgroundColor: `${color}22` }}
      accessibilityRole="text"
      accessibilityLabel={`Label: ${name}`}>
      <View
        className={twMerge('rounded-full mr-1.5', isSm ? 'w-1.5 h-1.5' : 'w-2 h-2')}
        style={{ backgroundColor: color }}
      />
      <ThemedText
        style={{
          fontSize: isSm ? 12 : 13,
          color,
          fontWeight: '600',
        }}
        numberOfLines={1}>
        {name}
      </ThemedText>
    </View>
  );
}
