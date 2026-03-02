import { useAuthContext } from '@/hooks/use-auth-context';
import { useTasks } from '@/hooks/use-tasks';
import { CreateTaskForm } from '@/components/create-task-form';
import { ThemedText } from '@/components/themed-text';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const BAR_BG = '#151718';

export default function AddScreen() {
  const insets = useSafeAreaInsets();
  const { session } = useAuthContext();
  const userId = session?.user?.id;
  const { createTask } = useTasks(userId);

  return (
    <View style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
      <View style={styles.main}>
        <ThemedText style={styles.hint}>Tasks for today</ThemedText>
      </View>
      <CreateTaskForm
        onCreate={createTask}
        showError={true}
        userId={userId}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: BAR_BG,
  },
  main: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 16,
  },
  hint: {
    fontSize: 15,
    color: '#9BA1A6',
  },
});
