import { CreateHabitForm } from "@/components/create-habit-form";
import { ThemedText } from "@/components/themed-text";
import { ThemedView } from "@/components/themed-view";
import { useAuthContext } from "@/hooks/use-auth-context";
import { useHabits } from "@/hooks/use-habits";
import { rescheduleReminder, cancelReminder } from "@/lib/notifications";
import type { HabitFrequencyType, Json } from "@/types/supabase";

import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const TEXT_PRIMARY = "#ECEDEE";
const TEXT_MUTED = "#9BA1A6";
const BORDER = "rgba(255,255,255,0.06)";

function normalizeParam(
  value: string | string[] | undefined,
): string | undefined {
  if (value == null) return undefined;
  return Array.isArray(value) ? value[0] : value;
}

function getMonthDays(year: number, month: number): (number | null)[] {
  const first = new Date(year, month, 1);
  const last = new Date(year, month + 1, 0);
  const startPad = first.getDay();
  const daysInMonth = last.getDate();
  const total = startPad + daysInMonth;
  const rows = Math.ceil(total / 7);
  const grid: (number | null)[] = [];
  for (let i = 0; i < startPad; i++) grid.push(null);
  for (let d = 1; d <= daysInMonth; d++) grid.push(d);
  const remainder = rows * 7 - grid.length;
  for (let i = 0; i < remainder; i++) grid.push(null);
  return grid;
}

function getCompletedDatesInMonth(
  habitId: string,
  completions: { habit_id: string; completed_date: string }[],
  year: number,
  month: number,
): Set<number> {
  const prefix = `${year}-${String(month + 1).padStart(2, "0")}-`;
  const set = new Set<number>();
  completions
    .filter(
      (c) => c.habit_id === habitId && c.completed_date.startsWith(prefix),
    )
    .forEach((c) => set.add(parseInt(c.completed_date.slice(8, 10), 10)));
  return set;
}

export default function HabitDetailScreen() {
  const params = useLocalSearchParams<{ id: string }>();
  const id = normalizeParam(params.id);
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { session } = useAuthContext();
  const userId = session?.user?.id;
  const {
    habits,
    completions,
    loading,
    updateHabit,
    deleteHabit,
    getStreakForHabit,
  } = useHabits(userId);

  const [editModalVisible, setEditModalVisible] = useState(false);
  const [menuVisible, setMenuVisible] = useState(false);
  const [viewDate, setViewDate] = useState(() => new Date());

  const habit = id ? habits.find((h) => h.id === id) : null;
  const { current: currentStreak, longest: longestStreak } = habit
    ? getStreakForHabit(habit.id, completions, habit)
    : { current: 0, longest: 0 };
  const totalCompletions = useMemo(
    () =>
      habit ? completions.filter((c) => c.habit_id === habit.id).length : 0,
    [habit, completions],
  );

  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();
  const monthDays = useMemo(() => getMonthDays(year, month), [year, month]);
  const completedInMonth = useMemo(
    () =>
      habit
        ? getCompletedDatesInMonth(habit.id, completions, year, month)
        : new Set<number>(),
    [habit, completions, year, month],
  );

  const monthLabel = useMemo(() => {
    const names = [
      "January",
      "February",
      "March",
      "April",
      "May",
      "June",
      "July",
      "August",
      "September",
      "October",
      "November",
      "December",
    ];
    return `${names[month]} ${year}`;
  }, [month, year]);

  const handleEditSubmit = useCallback(
    async (input: {
      title: string;
      description?: string | null;
      frequency_type: HabitFrequencyType;
      frequency_value: Json | null;
      color: string | null;
      icon: string | null;
    }) => {
      if (!habit) return { error: "Habit not found" };
      return updateHabit(habit.id, {
        title: input.title,
        description: input.description,
        frequency_type: input.frequency_type,
        frequency_value: input.frequency_value,
        color: input.color,
        icon: input.icon,
      });
    },
    [habit, updateHabit],
  );

  const handleDelete = useCallback(() => {
    if (!habit || !userId) return;
    Alert.alert(
      "Delete habit?",
      "This will remove the habit and all its completion history.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            const result = await deleteHabit(habit.id);
            if (result.error) Alert.alert("Error", result.error);
            else router.back();
          },
        },
      ],
    );
  }, [habit, userId, deleteHabit, router]);

  const prevMonth = () => {
    setViewDate((d) => new Date(d.getFullYear(), d.getMonth() - 1));
  };
  const nextMonth = () => {
    setViewDate((d) => new Date(d.getFullYear(), d.getMonth() + 1));
  };

  const handleReminderPress = useCallback(() => {
    if (!habit) return;
    const hasReminder = habit.remind_at != null;
    if (!hasReminder) {
      const now = new Date();
      const inFiveMinutes = new Date(now.getTime() + 5 * 60 * 1000);
      Alert.alert(
        "Set reminder",
        "Set a one-time reminder for this habit in 5 minutes? (You can change this behavior later.)",
        [
          { text: "Cancel", style: "cancel" },
          {
            text: "Set",
            onPress: async () => {
              const scheduledId = await rescheduleReminder(
                habit.reminder_notification_id,
                {
                  id: habit.id,
                  title: habit.title,
                  body: "Time to do your habit",
                  triggerAt: inFiveMinutes,
                },
              );
              if (scheduledId) {
                await updateHabit(habit.id, {
                  remind_at: inFiveMinutes.toISOString(),
                  reminder_notification_id: scheduledId,
                });
              }
            },
          },
        ],
      );
    } else {
      Alert.alert(
        "Remove reminder?",
        "This will cancel the existing reminder for this habit.",
        [
          { text: "Keep", style: "cancel" },
          {
            text: "Remove",
            style: "destructive",
            onPress: async () => {
              if (habit.reminder_notification_id) {
                await cancelReminder(habit.reminder_notification_id);
              }
              await updateHabit(habit.id, {
                remind_at: null,
                reminder_notification_id: null,
              });
            },
          },
        ],
      );
    }
  }, [habit, updateHabit]);

  if (!id) {
    router.back();
    return null;
  }

  if (loading || !habit) {
    return (
      <ThemedView style={{ flex: 1, backgroundColor: "#151718" }}>
        <ThemedText style={{ color: TEXT_MUTED, padding: 24 }}>
          {loading ? "Loading..." : "Habit not found"}
        </ThemedText>
      </ThemedView>
    );
  }

  return (
    <ThemedView
      style={{
        flex: 1,
        backgroundColor: "#151718",
        paddingTop: insets.top,
        paddingBottom: insets.bottom,
      }}
    >
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          paddingHorizontal: 8,
          paddingVertical: 12,
          borderBottomWidth: 1,
          borderBottomColor: BORDER,
        }}
      >
        <Pressable
          onPress={() => router.back()}
          style={{ padding: 8 }}
          hitSlop={12}
        >
          <MaterialIcons name="arrow-back" size={24} color={TEXT_PRIMARY} />
        </Pressable>
        <ThemedText
          style={{
            fontSize: 18,
            fontWeight: "600",
            color: TEXT_PRIMARY,
            flex: 1,
            textAlign: "center",
          }}
          numberOfLines={1}
        >
          {habit.title}
        </ThemedText>
        <View style={{ flexDirection: "row", alignItems: "center" }}>
          <Pressable
            onPress={() => setMenuVisible((v) => !v)}
            style={{ padding: 8 }}
            hitSlop={12}
          >
            <MaterialIcons name="more-vert" size={24} color={TEXT_PRIMARY} />
          </Pressable>
        </View>
      </View>

      <Pressable
        onPress={handleReminderPress}
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          paddingHorizontal: 16,
          paddingVertical: 12,
          borderBottomWidth: 1,
          borderBottomColor: BORDER,
        }}
      >
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <MaterialIcons
            name="notifications-active"
            size={20}
            color={habit.remind_at ? "#a78bfa" : TEXT_MUTED}
          />
          <ThemedText style={{ fontSize: 14, color: TEXT_MUTED }}>
            {habit.remind_at
              ? `Reminder set for ${new Date(
                  habit.remind_at,
                ).toLocaleString()}`
              : "Tap to set a one-time reminder (5 minutes from now)"}
          </ThemedText>
        </View>
      </Pressable>

      {menuVisible && (
        <View
          style={{
            position: "absolute",
            top: insets.top + 56,
            right: 12,
            backgroundColor: "#1f2937",
            borderRadius: 12,
            paddingVertical: 8,
            minWidth: 140,
            zIndex: 10,
            shadowColor: "#000",
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.25,
            shadowRadius: 4,
            elevation: 5,
          }}
        >
          <Pressable
            onPress={() => {
              setEditModalVisible(true);
              setMenuVisible(false);
            }}
            style={{
              flexDirection: "row",
              alignItems: "center",
              paddingVertical: 10,
              paddingHorizontal: 16,
            }}
          >
            <MaterialIcons name="edit" size={20} color={TEXT_PRIMARY} />
            <ThemedText
              style={{ fontSize: 15, color: TEXT_PRIMARY, marginLeft: 12 }}
            >
              Edit
            </ThemedText>
          </Pressable>
          <Pressable
            onPress={() => {
              handleDelete();
              setMenuVisible(false);
            }}
            style={{
              flexDirection: "row",
              alignItems: "center",
              paddingVertical: 10,
              paddingHorizontal: 16,
            }}
          >
            <MaterialIcons name="delete-outline" size={20} color="#f87171" />
            <ThemedText
              style={{ fontSize: 15, color: "#f87171", marginLeft: 12 }}
            >
              Delete
            </ThemedText>
          </Pressable>
        </View>
      )}

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingTop: 20,
          paddingBottom: 24,
        }}
        showsVerticalScrollIndicator={false}
      >
        <View
          style={{
            flexDirection: "row",
            justifyContent: "space-between",
            marginBottom: 24,
            gap: 12,
          }}
        >
          <View
            style={{
              flex: 1,
              backgroundColor: "#1f2937",
              borderRadius: 12,
              padding: 16,
              alignItems: "center",
            }}
          >
            <ThemedText
              style={{ fontSize: 12, color: TEXT_MUTED, marginBottom: 4 }}
            >
              Current streak
            </ThemedText>
            <ThemedText
              style={{ fontSize: 24, fontWeight: "700", color: "#a78bfa" }}
            >
              {currentStreak}
            </ThemedText>
          </View>
          <View
            style={{
              flex: 1,
              backgroundColor: "#1f2937",
              borderRadius: 12,
              padding: 16,
              alignItems: "center",
            }}
          >
            <ThemedText
              style={{ fontSize: 12, color: TEXT_MUTED, marginBottom: 4 }}
            >
              Longest streak
            </ThemedText>
            <ThemedText
              style={{ fontSize: 24, fontWeight: "700", color: "#22c55e" }}
            >
              {longestStreak}
            </ThemedText>
          </View>
          <View
            style={{
              flex: 1,
              backgroundColor: "#1f2937",
              borderRadius: 12,
              padding: 16,
              alignItems: "center",
            }}
          >
            <ThemedText
              style={{ fontSize: 12, color: TEXT_MUTED, marginBottom: 4 }}
            >
              Total
            </ThemedText>
            <ThemedText
              style={{ fontSize: 24, fontWeight: "700", color: TEXT_PRIMARY }}
            >
              {totalCompletions}
            </ThemedText>
          </View>
        </View>

        <ThemedText
          style={{
            fontSize: 14,
            fontWeight: "600",
            color: TEXT_MUTED,
            marginBottom: 12,
          }}
        >
          Calendar
        </ThemedText>
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: 12,
          }}
        >
          <Pressable onPress={prevMonth} style={{ padding: 8 }}>
            <MaterialIcons name="chevron-left" size={28} color={TEXT_PRIMARY} />
          </Pressable>
          <ThemedText
            style={{ fontSize: 16, fontWeight: "600", color: TEXT_PRIMARY }}
          >
            {monthLabel}
          </ThemedText>
          <Pressable onPress={nextMonth} style={{ padding: 8 }}>
            <MaterialIcons
              name="chevron-right"
              size={28}
              color={TEXT_PRIMARY}
            />
          </Pressable>
        </View>
        <View style={{ marginBottom: 8 }}>
          <View style={{ flexDirection: "row", marginBottom: 8 }}>
            {["S", "M", "T", "W", "T", "F", "S"].map((d, i) => (
              <View key={i} style={{ flex: 1, alignItems: "center" }}>
                <ThemedText style={{ fontSize: 12, color: TEXT_MUTED }}>
                  {d}
                </ThemedText>
              </View>
            ))}
          </View>
          {Array.from({ length: Math.ceil(monthDays.length / 7) }, (_, row) => (
            <View key={row} style={{ flexDirection: "row", marginBottom: 4 }}>
              {monthDays.slice(row * 7, row * 7 + 7).map((day, col) => (
                <View
                  key={col}
                  style={{
                    flex: 1,
                    alignItems: "center",
                    justifyContent: "center",
                    height: 40,
                  }}
                >
                  {day !== null ? (
                    <View
                      style={{
                        width: 32,
                        height: 32,
                        borderRadius: 16,
                        alignItems: "center",
                        justifyContent: "center",
                        backgroundColor: completedInMonth.has(day)
                          ? "#22c55e"
                          : "transparent",
                      }}
                    >
                      <ThemedText
                        style={{
                          fontSize: 14,
                          color: completedInMonth.has(day)
                            ? "#fff"
                            : TEXT_PRIMARY,
                          fontWeight: "500",
                        }}
                      >
                        {day}
                      </ThemedText>
                    </View>
                  ) : null}
                </View>
              ))}
            </View>
          ))}
        </View>
      </ScrollView>

      <Modal
        visible={editModalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setEditModalVisible(false)}
      >
        <Pressable
          style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.5)" }}
          onPress={() => setEditModalVisible(false)}
        />
        <View style={{ flex: 1, justifyContent: "flex-end" }}>
          <KeyboardAvoidingView
            behavior={Platform.OS === "ios" ? "padding" : "height"}
            keyboardVerticalOffset={insets.top}
          >
            <Pressable
              style={{
                backgroundColor: "#151718",
                borderTopLeftRadius: 20,
                borderTopRightRadius: 20,
                paddingBottom: insets.bottom,
                maxHeight: "90%",
              }}
              onPress={(e) => e.stopPropagation()}
            >
              <View
                style={{
                  flexDirection: "row",
                  justifyContent: "flex-end",
                  paddingHorizontal: 16,
                  paddingTop: 8,
                  paddingBottom: 4,
                }}
              >
                <Pressable
                  onPress={() => setEditModalVisible(false)}
                  hitSlop={12}
                >
                  <MaterialIcons name="close" size={24} color={TEXT_PRIMARY} />
                </Pressable>
              </View>
              <ScrollView showsVerticalScrollIndicator={false}>
                <CreateHabitForm
                  onSubmit={handleEditSubmit}
                  onSuccess={() => setEditModalVisible(false)}
                  showError
                  keyboardManagedByParent
                  initialValues={{
                    title: habit.title,
                    description: habit.description,
                    frequency_type: habit.frequency_type as HabitFrequencyType,
                    frequency_value: habit.frequency_value,
                    color: habit.color,
                    icon: habit.icon,
                  }}
                />
              </ScrollView>
            </Pressable>
          </KeyboardAvoidingView>
        </View>
      </Modal>
    </ThemedView>
  );
}
