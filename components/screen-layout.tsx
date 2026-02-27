import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { ReactNode } from 'react';
import { ScrollView, ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

interface ScreenLayoutProps {
  title?: string;
  subtitle?: string;
  children: ReactNode;
  scroll?: boolean;
  contentContainerStyle?: ViewStyle;
}

export function ScreenLayout({
  title,
  subtitle,
  children,
  scroll = true,
  contentContainerStyle,
}: ScreenLayoutProps) {
  const insets = useSafeAreaInsets();

  const content = (
    <>
      {title ? (
        <ThemedText type="subtitle" style={{ marginBottom: subtitle ? 4 : 16 }}>
          {title}
        </ThemedText>
      ) : null}
      {subtitle ? (
        <ThemedText style={{ fontSize: 14, color: '#9BA1A6', marginBottom: 16 }}>
          {subtitle}
        </ThemedText>
      ) : null}
      {children}
    </>
  );

  if (!scroll) {
    return (
      <ThemedView
        style={{
          flex: 1,
          backgroundColor: '#151718',
          paddingTop: insets.top + 16,
          paddingHorizontal: 20,
          paddingBottom: insets.bottom + 16,
        }}>
        {content}
      </ThemedView>
    );
  }

  return (
    <ThemedView style={{ flex: 1, backgroundColor: '#151718' }}>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{
          paddingTop: insets.top + 16,
          paddingBottom: insets.bottom + 24,
          paddingHorizontal: 20,
          ...(contentContainerStyle ?? {}),
        }}
        showsVerticalScrollIndicator={false}>
        {content}
      </ScrollView>
    </ThemedView>
  );
}

