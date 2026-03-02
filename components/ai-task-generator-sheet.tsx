import { BottomSheetModal } from '@/components/bottom-sheet-modal';
import { ThemedText } from '@/components/themed-text';
import { useAiGenerateTasks, type AiGeneratedTask } from '@/hooks/use-ai-generate-tasks';
import { useTasks } from '@/hooks/use-tasks';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  TextInput,
  View,
} from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useCallback, useEffect, useState } from 'react';

export interface AiTaskGeneratorSheetProps {
  visible: boolean;
  onClose: () => void;
  userId: string;
  listId: string | null;
}

export function AiTaskGeneratorSheet({
  visible,
  onClose,
  userId,
  listId,
}: AiTaskGeneratorSheetProps) {
  const insets = useSafeAreaInsets();
  const [prompt, setPrompt] = useState('');
  const [generatedTasks, setGeneratedTasks] = useState<AiGeneratedTask[]>([]);
  const { generateTasksAsync, isPending, error, reset } = useAiGenerateTasks();
  const { createTask } = useTasks(userId, listId);

  useEffect(() => {
    if (!visible) {
      setPrompt('');
      setGeneratedTasks([]);
      reset();
    }
  }, [visible, reset]);

  const handleGenerate = useCallback(async () => {
    const trimmed = prompt.trim();
    if (!trimmed) return;
    try {
      const { tasks } = await generateTasksAsync(trimmed, listId);
      setGeneratedTasks(tasks);
      setPrompt(''); // clear so input is ready for next time
    } catch {
      // error already set in hook
    }
  }, [prompt, listId, generateTasksAsync]);

  const handleAddTask = useCallback(
    async (task: AiGeneratedTask) => {
      const { error: createError } = await createTask({
        title: task.title,
        description: task.description ?? null,
        due_date: task.due_date ?? null,
        priority: task.priority ?? null,
        list_id: listId,
      });
      if (!createError) {
        setGeneratedTasks((prev) => prev.filter((t) => t !== task));
      }
    },
    [createTask, listId]
  );

  const handleAddAll = useCallback(async () => {
    for (const task of generatedTasks) {
      await createTask({
        title: task.title,
        description: task.description ?? null,
        due_date: task.due_date ?? null,
        priority: task.priority ?? null,
        list_id: listId,
      });
    }
    setGeneratedTasks([]);
    onClose(); // close sheet after adding all tasks
  }, [createTask, listId, generatedTasks, onClose]);

  return (
    <BottomSheetModal visible={visible} onClose={onClose}>
      <View className="px-4 pt-2" style={{ paddingTop: insets.top || 12 }}>
        <View className="flex-row items-center justify-between mb-3">
          <ThemedText className="text-lg font-semibold">Generate tasks with AI</ThemedText>
          <Pressable
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel="Close">
            <MaterialIcons name="close" size={24} color="#9BA1A6" />
          </Pressable>
        </View>

        <TextInput
          className="bg-[#1c1e20] text-[#ECEDEE] rounded-xl px-4 py-3 text-base min-h-[44]"
          placeholder="Describe what tasks you need..."
          placeholderTextColor="#687076"
          value={prompt}
          onChangeText={setPrompt}
          editable={!isPending}
          multiline
        />

        {error ? (
          <ThemedText className="text-red-500 mt-2 text-sm">{error}</ThemedText>
        ) : null}

        <Pressable
          onPress={handleGenerate}
          disabled={isPending || !prompt.trim()}
          className="mt-3 bg-violet-500 rounded-xl py-3 flex-row items-center justify-center disabled:opacity-50">
          {isPending ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <>
              <MaterialIcons name="auto-awesome" size={20} color="#fff" />
              <ThemedText className="text-white font-medium ml-2">Generate</ThemedText>
            </>
          )}
        </Pressable>

        {generatedTasks.length > 0 ? (
          <View className="mt-4">
            <View className="flex-row items-center justify-between mb-2">
              <ThemedText className="text-base font-medium">
                Generated ({generatedTasks.length})
              </ThemedText>
              <Pressable
                onPress={handleAddAll}
                className="bg-emerald-600 rounded-lg px-3 py-1.5">
                <ThemedText className="text-white text-sm font-medium">Add all</ThemedText>
              </Pressable>
            </View>
            <ScrollView className="max-h-48" nestedScrollEnabled>
              {generatedTasks.map((task, i) => (
                <View
                  key={i}
                  className="flex-row items-center justify-between py-2 border-b border-[#2a2d30]">
                  <View className="flex-1 mr-2">
                    <ThemedText numberOfLines={2}>{task.title}</ThemedText>
                    {task.due_date ? (
                      <ThemedText className="text-sm text-[#9BA1A6]">
                        Due: {task.due_date}
                      </ThemedText>
                    ) : null}
                  </View>
                  <Pressable
                    onPress={() => handleAddTask(task)}
                    className="bg-violet-500 rounded-lg px-3 py-1.5">
                    <ThemedText className="text-white text-sm">Add</ThemedText>
                  </Pressable>
                </View>
              ))}
            </ScrollView>
          </View>
        ) : null}
      </View>
    </BottomSheetModal>
  );
}
