import { InboxStyleTaskPage } from '@/components/inbox-style-task-page';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { View } from 'react-native';

export default function DailiesScreen() {
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, paddingTop: insets.top }}>
      <InboxStyleTaskPage title="Dailies" fabColor="#a78bfa" />
    </View>
  );
}
