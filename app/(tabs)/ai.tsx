import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import {
  useAiGenerateTasks,
  type AiGeneratedTask,
} from '@/hooks/use-ai-generate-tasks';
import { useAuthContext } from '@/hooks/use-auth-context';
import { useTasks } from '@/hooks/use-tasks';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useCallback, useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

type ChatMessage =
  | { id: string; role: 'user'; text: string }
  | { id: string; role: 'assistant'; tasks: AiGeneratedTask[]; error?: string };

const BG = '#151718';
const BUBBLE_USER = '#6366f1';
const BUBBLE_AI = '#1f2937';
const BORDER = 'rgba(255,255,255,0.08)';

function MessageBubble({
  msg,
  onAddTask,
  onAddAll,
}: {
  msg: ChatMessage;
  onAddTask: (task: AiGeneratedTask) => void;
  onAddAll: (tasks: AiGeneratedTask[]) => void;
}) {
  if (msg.role === 'user') {
    return (
      <View className="flex-row justify-end mb-4">
        <View
          style={{ backgroundColor: BUBBLE_USER }}
          className="max-w-[85%] rounded-2xl rounded-tr-md px-4 py-3">
          <ThemedText className="text-white text-[15px]">{msg.text}</ThemedText>
        </View>
      </View>
    );
  }

  if (msg.error) {
    return (
      <View className="flex-row justify-start mb-4">
        <View
          style={{ backgroundColor: '#7f1d1d' }}
          className="max-w-[85%] rounded-2xl rounded-tl-md px-4 py-3">
          <ThemedText className="text-red-200 text-sm">{msg.error}</ThemedText>
        </View>
      </View>
    );
  }

  const tasks = msg.tasks;
  if (!tasks.length) {
    return (
      <View className="flex-row justify-start mb-4">
        <View
          style={{ backgroundColor: BUBBLE_AI }}
          className="max-w-[85%] rounded-2xl rounded-tl-md px-4 py-3">
          <ThemedText className="text-[#9BA1A6] text-sm">
            No tasks could be extracted. Try describing specific to-dos.
          </ThemedText>
        </View>
      </View>
    );
  }

  return (
    <View className="flex-row justify-start mb-4">
      <View
        style={{ backgroundColor: BUBBLE_AI }}
        className="max-w-[85%] rounded-2xl rounded-tl-md overflow-hidden">
        <View className="px-4 pt-3 pb-2 flex-row items-center justify-between">
          <ThemedText className="text-[#a78bfa] text-xs font-semibold">
            Suggested tasks
          </ThemedText>
          <Pressable
            onPress={() => onAddAll(tasks)}
            className="bg-violet-600 rounded-lg px-2.5 py-1"
            hitSlop={8}>
            <ThemedText className="text-white text-xs font-medium">
              Add all
            </ThemedText>
          </Pressable>
        </View>
        {tasks.map((task, i) => (
          <View
            key={i}
            style={{ borderTopWidth: 1, borderTopColor: BORDER }}
            className="flex-row items-center justify-between px-4 py-2.5">
            <View className="flex-1 mr-2">
              <ThemedText className="text-[#ECEDEE] text-[15px]" numberOfLines={2}>
                {task.title}
              </ThemedText>
              {task.due_date ? (
                <ThemedText className="text-[#9BA1A6] text-xs mt-0.5">
                  Due: {task.due_date}
                </ThemedText>
              ) : null}
            </View>
            <Pressable
              onPress={() => onAddTask(task)}
              className="bg-violet-600 rounded-lg px-3 py-1.5"
              hitSlop={8}>
              <ThemedText className="text-white text-sm">Add</ThemedText>
            </Pressable>
          </View>
        ))}
      </View>
    </View>
  );
}

export default function AiChatScreen() {
  const insets = useSafeAreaInsets();
  const scrollRef = useRef<ScrollView>(null);
  const { session } = useAuthContext();
  const userId = session?.user?.id ?? null;
  const { generateTasksAsync, isPending, reset } = useAiGenerateTasks();
  const { createTask } = useTasks(userId, null);

  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);

  const handleSend = useCallback(async () => {
    const text = input.trim();
    if (!text || isPending) return;

    setInput('');
    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text,
    };
    setMessages((prev) => [...prev, userMsg]);

    try {
      reset();
      const { tasks } = await generateTasksAsync(text, null);
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          tasks,
        },
      ]);
    } catch (e) {
      const errMsg =
        e instanceof Error ? e.message : 'Something went wrong. Try again.';
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          tasks: [],
          error: errMsg,
        },
      ]);
    }
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 100);
  }, [input, isPending, generateTasksAsync, reset, error]);

  const handleAddTask = useCallback(
    async (task: AiGeneratedTask) => {
      if (!userId) return;
      await createTask({
        title: task.title,
        description: task.description ?? null,
        due_date: task.due_date ?? null,
        priority: task.priority ?? null,
        list_id: null,
      });
      setMessages((prev) =>
        prev.map((m) => {
          if (m.role !== 'assistant' || !m.tasks) return m;
          const next = m.tasks.filter((t) => t !== task);
          return next.length ? { ...m, tasks: next } : { ...m, tasks: [] };
        })
      );
    },
    [userId, createTask]
  );

  const handleAddAll = useCallback(
    async (tasks: AiGeneratedTask[]) => {
      if (!userId) return;
      for (const task of tasks) {
        await createTask({
          title: task.title,
          description: task.description ?? null,
          due_date: task.due_date ?? null,
          priority: task.priority ?? null,
          list_id: null,
        });
      }
      setMessages((prev) =>
        prev.map((m) => {
          if (m.role !== 'assistant' || !m.tasks) return m;
          return { ...m, tasks: [] };
        })
      );
    },
    [userId, createTask]
  );

  return (
    <ThemedView style={{ flex: 1, backgroundColor: BG }} className="flex-1">
      <View
        style={{ paddingTop: insets.top + 12, paddingBottom: 12 }}
        className="px-4 border-b border-white/10">
        <ThemedText className="text-lg font-semibold">AI Task Assistant</ThemedText>
        <ThemedText className="text-sm text-[#9BA1A6] mt-0.5">
          Describe what you need to do — I&apos;ll suggest tasks you can add to your list.
        </ThemedText>
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0}
        style={{ flex: 1 }}>
        <ScrollView
          ref={scrollRef}
          className="flex-1"
          contentContainerStyle={{
            paddingHorizontal: 16,
            paddingTop: 16,
            paddingBottom: 24,
          }}
          showsVerticalScrollIndicator={false}
          onContentSizeChange={() =>
            scrollRef.current?.scrollToEnd({ animated: true })
          }>
          {messages.length === 0 ? (
            <View className="items-center py-12">
              <View className="w-14 h-14 rounded-full bg-violet-500/20 items-center justify-center mb-4">
                <MaterialIcons name="auto-awesome" size={28} color="#a78bfa" />
              </View>
              <ThemedText className="text-[#9BA1A6] text-center text-base">
                e.g. &quot;Buy groceries, call mom tomorrow, finish report by Friday&quot;
              </ThemedText>
            </View>
          ) : (
            messages.map((msg) => (
              <MessageBubble
                key={msg.id}
                msg={msg}
                onAddTask={handleAddTask}
                onAddAll={handleAddAll}
              />
            ))
          )}
          {isPending ? (
            <View className="flex-row justify-start mb-4">
              <View
                style={{ backgroundColor: BUBBLE_AI }}
                className="rounded-2xl rounded-tl-md px-4 py-3">
                <ActivityIndicator size="small" color="#a78bfa" />
              </View>
            </View>
          ) : null}
        </ScrollView>

        <View
          style={{
            paddingHorizontal: 16,
            paddingTop: 12,
            paddingBottom: insets.bottom + 12,
            backgroundColor: BG,
            borderTopWidth: 1,
            borderTopColor: BORDER,
          }}>
          <View className="flex-row items-end bg-[#1c1e20] rounded-2xl border border-[#2a2d30]">
            <TextInput
              className="flex-1 text-[#ECEDEE] text-base px-4 py-3 max-h-32"
              placeholder="Describe tasks..."
              placeholderTextColor="#687076"
              value={input}
              onChangeText={setInput}
              multiline
              editable={!isPending}
              onSubmitEditing={handleSend}
              returnKeyType="send"
            />
            <Pressable
              onPress={handleSend}
              disabled={!input.trim() || isPending}
              className="p-3 rounded-xl disabled:opacity-40">
              <MaterialIcons
                name="send"
                size={24}
                color={input.trim() && !isPending ? '#a78bfa' : '#6b7280'}
              />
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </ThemedView>
  );
}
