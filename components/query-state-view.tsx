import { ActivityIndicator, Pressable, View } from 'react-native';
import { ThemedText } from '@/components/themed-text';

interface QueryStateViewProps {
  title?: string;
  isLoading: boolean;
  error?: string | null;
  empty?: boolean;
  emptyMessage?: string;
  onRetry?: () => void;
  children?: React.ReactNode;
}

export function QueryStateView({
  title,
  isLoading,
  error,
  empty,
  emptyMessage = 'Nothing to show yet.',
  onRetry,
  children,
}: QueryStateViewProps) {
  if (isLoading) {
    return (
      <View style={{ flex: 1, paddingHorizontal: 20, paddingTop: 16 }}>
        {title ? (
          <ThemedText type="subtitle" style={{ marginBottom: 16 }}>
            {title}
          </ThemedText>
        ) : null}
        <ActivityIndicator style={{ marginVertical: 24 }} color="#a78bfa" />
      </View>
    );
  }

  if (error) {
    return (
      <View style={{ flex: 1, paddingHorizontal: 20, paddingTop: 16 }}>
        {title ? (
          <ThemedText type="subtitle" style={{ marginBottom: 4 }}>
            {title}
          </ThemedText>
        ) : null}
        <ThemedText style={{ fontSize: 14, color: '#f87171', marginBottom: onRetry ? 12 : 0 }}>
          {error}
        </ThemedText>
        {onRetry ? (
          <Pressable
            style={{
              alignSelf: 'flex-start',
              paddingVertical: 10,
              paddingHorizontal: 16,
              backgroundColor: '#1f2937',
              borderRadius: 10,
            }}
            onPress={onRetry}>
            <ThemedText style={{ fontSize: 14, color: '#38bdf8' }}>Retry</ThemedText>
          </Pressable>
        ) : null}
      </View>
    );
  }

  if (empty) {
    return (
      <View
        style={{
          flex: 1,
          paddingHorizontal: 20,
          paddingTop: 16,
          justifyContent: 'center',
          alignItems: 'center',
        }}>
        {title ? (
          <ThemedText type="subtitle" style={{ marginBottom: 8 }}>
            {title}
          </ThemedText>
        ) : null}
        <ThemedText style={{ fontSize: 14, color: '#9BA1A6', textAlign: 'center' }}>
          {emptyMessage}
        </ThemedText>
      </View>
    );
  }

  return <>{children}</>;
}

