import { ThemedText } from '@/components/themed-text';
import {
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useEffect, useMemo, useState } from 'react';

const SHEET_BG = '#1f2937';
const ACCENT_ORANGE = '#f97316';
const TEXT_PRIMARY = '#ECEDEE';
const TEXT_MUTED = '#9BA1A6';
const CLEAR_RED = '#f87171';
const BORDER = 'rgba(255,255,255,0.06)';

const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function getDaysInMonth(year: number, month: number): number {
  return new Date(year, month + 1, 0).getDate();
}

function getFirstWeekday(year: number, month: number): number {
  return new Date(year, month, 1).getDay();
}

/** Build 42 cells (6 rows x 7) for the calendar. Each cell is either empty or a day 1-31. */
function getCalendarCells(year: number, month: number): (number | null)[] {
  const daysInMonth = getDaysInMonth(year, month);
  const firstWeekday = getFirstWeekday(year, month);
  const cells: (number | null)[] = [];
  // Leading empty cells
  for (let i = 0; i < firstWeekday; i++) {
    cells.push(null);
  }
  for (let d = 1; d <= daysInMonth; d++) {
    cells.push(d);
  }
  // Pad to 42
  while (cells.length < 42) {
    cells.push(null);
  }
  return cells.slice(0, 42);
}

function formatTime(d: Date): string {
  const h = d.getHours();
  const m = d.getMinutes();
  const am = h < 12;
  const h12 = h % 12 || 12;
  const mm = String(m).padStart(2, '0');
  return `${h12}:${mm}${am ? 'am' : 'pm'}`;
}

export type DatePickerModalProps = {
  visible: boolean;
  initialDate: Date | null;
  onConfirm: (date: Date | null, time?: Date | null) => void;
  onClose: () => void;
};

export function DatePickerModal({
  visible,
  initialDate,
  onConfirm,
  onClose,
}: DatePickerModalProps) {
  const today = useMemo(() => {
    const t = new Date();
    t.setHours(0, 0, 0, 0);
    return t;
  }, []);

  const [viewMonth, setViewMonth] = useState(() => {
    const d = initialDate ?? new Date();
    return { year: d.getFullYear(), month: d.getMonth() };
  });
  const [selectedDate, setSelectedDate] = useState<Date | null>(() => {
    if (!initialDate) return null;
    const d = new Date(initialDate.getFullYear(), initialDate.getMonth(), initialDate.getDate());
    return d;
  });
  const [time, setTime] = useState<Date | null>(() => {
    if (!initialDate) return null;
    const h = initialDate.getHours();
    const m = initialDate.getMinutes();
    if (h === 0 && m === 0) return null;
    const t = new Date();
    t.setHours(h, m, 0, 0);
    return t;
  });
  const [reminder, setReminder] = useState<string>('On time');
  const [repeat, setRepeat] = useState<string>('None');
  const [showTimePicker, setShowTimePicker] = useState(false);

  useEffect(() => {
    if (visible) {
      const d = initialDate ?? new Date();
      setViewMonth({ year: d.getFullYear(), month: d.getMonth() });
      setSelectedDate(initialDate ? new Date(initialDate.getFullYear(), initialDate.getMonth(), initialDate.getDate()) : null);
      if (initialDate) {
        const h = initialDate.getHours();
        const m = initialDate.getMinutes();
        if (h !== 0 || m !== 0) {
          const t = new Date();
          t.setHours(h, m, 0, 0);
          setTime(t);
        } else {
          setTime(null);
        }
      } else {
        setTime(null);
      }
      setReminder('On time');
      setRepeat('None');
    } else {
      setShowTimePicker(false);
    }
  }, [visible, initialDate]);

  const cells = useMemo(
    () => getCalendarCells(viewMonth.year, viewMonth.month),
    [viewMonth.year, viewMonth.month]
  );

  const handlePrevMonth = () => {
    if (viewMonth.month === 0) {
      setViewMonth({ year: viewMonth.year - 1, month: 11 });
    } else {
      setViewMonth({ year: viewMonth.year, month: viewMonth.month - 1 });
    }
  };

  const handleNextMonth = () => {
    if (viewMonth.month === 11) {
      setViewMonth({ year: viewMonth.year + 1, month: 0 });
    } else {
      setViewMonth({ year: viewMonth.year, month: viewMonth.month + 1 });
    }
  };

  const handleSelectDay = (day: number) => {
    setSelectedDate(new Date(viewMonth.year, viewMonth.month, day));
  };

  const handleConfirm = () => {
    if (!selectedDate) {
      onConfirm(null);
    } else {
      const result = new Date(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate());
      if (time) {
        result.setHours(time.getHours(), time.getMinutes(), 0, 0);
      }
      onConfirm(selectedDate, time ?? undefined);
    }
    onClose();
  };

  const handleClear = () => {
    setSelectedDate(null);
    setTime(null);
    setReminder('On time');
    setRepeat('None');
    onConfirm(null);
    onClose();
  };

  const onTimeChange = (_: unknown, d?: Date) => {
    if (Platform.OS === 'android') setShowTimePicker(false);
    if (d) setTime(d);
  };

  if (!visible) return null;

  return (
    <Modal visible transparent animationType="slide">
      <View style={styles.overlay}>
        <Pressable style={styles.backdrop} onPress={onClose} />
        <View style={styles.sheet}>
          {/* Header */}
          <View style={styles.header}>
            <Pressable onPress={onClose} hitSlop={12} style={styles.headerBtn}>
              <MaterialIcons name="close" size={24} color={TEXT_PRIMARY} />
            </Pressable>
            <ThemedText style={styles.headerTitle}>Date</ThemedText>
            <Pressable onPress={handleConfirm} hitSlop={12} style={styles.headerBtn}>
              <MaterialIcons name="check" size={24} color={ACCENT_ORANGE} />
            </Pressable>
          </View>

          {/* Calendar */}
          <View style={styles.calendarSection}>
            <View style={styles.monthRow}>
              <ThemedText style={styles.monthLabel}>
                {MONTH_NAMES[viewMonth.month]}
              </ThemedText>
              <View style={styles.arrowRow}>
                <Pressable onPress={handlePrevMonth} style={styles.arrowBtn}>
                  <MaterialIcons name="chevron-left" size={28} color={TEXT_PRIMARY} />
                </Pressable>
                <Pressable onPress={handleNextMonth} style={styles.arrowBtn}>
                  <MaterialIcons name="chevron-right" size={28} color={TEXT_PRIMARY} />
                </Pressable>
              </View>
            </View>
            <View style={styles.weekdayRow}>
              {WEEKDAYS.map((w) => (
                <View key={w} style={styles.weekdayCell}>
                  <ThemedText style={styles.weekdayText}>{w}</ThemedText>
                </View>
              ))}
            </View>
            <View style={styles.grid}>
              {cells.map((day, i) => {
                if (day === null) {
                  return <View key={i} style={styles.dayCell} />;
                }
                const isSelected =
                  selectedDate &&
                  selectedDate.getFullYear() === viewMonth.year &&
                  selectedDate.getMonth() === viewMonth.month &&
                  selectedDate.getDate() === day;
                return (
                  <Pressable
                    key={i}
                    style={[styles.dayCell, isSelected && styles.dayCellSelected]}
                    onPress={() => handleSelectDay(day)}>
                    <ThemedText
                      style={[
                        styles.dayText,
                        isSelected && styles.dayTextSelected,
                      ]}>
                      {day}
                    </ThemedText>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* Time row */}
          <Pressable
            style={styles.optionRow}
            onPress={() => setShowTimePicker(true)}>
            <MaterialIcons
              name="schedule"
              size={22}
              color={time ? ACCENT_ORANGE : TEXT_MUTED}
            />
            <ThemedText style={styles.optionLabel}>Time</ThemedText>
            <ThemedText
              style={[styles.optionValue, time && styles.optionValueSet]}>
              {time ? formatTime(time) : 'None'}
            </ThemedText>
            {time ? (
              <Pressable
                hitSlop={8}
                onPress={(e) => {
                  e.stopPropagation();
                  setTime(null);
                }}>
                <MaterialIcons name="close" size={20} color={TEXT_MUTED} />
              </Pressable>
            ) : (
              <View style={{ width: 20 }} />
            )}
          </Pressable>

          {/* Reminder row */}
          <View style={styles.optionRow}>
            <MaterialIcons
              name="alarm"
              size={22}
              color={reminder !== 'None' ? ACCENT_ORANGE : TEXT_MUTED}
            />
            <ThemedText style={styles.optionLabel}>Reminder</ThemedText>
            <ThemedText
              style={[
                styles.optionValue,
                reminder !== 'None' && styles.optionValueSet,
              ]}>
              {reminder}
            </ThemedText>
            {reminder !== 'None' ? (
              <Pressable
                hitSlop={8}
                onPress={() => setReminder('None')}>
                <MaterialIcons name="close" size={20} color={TEXT_MUTED} />
              </Pressable>
            ) : (
              <View style={{ width: 20 }} />
            )}
          </View>

          {/* Repeat row */}
          <View style={styles.optionRow}>
            <MaterialIcons name="repeat" size={22} color={TEXT_MUTED} />
            <ThemedText style={styles.optionLabel}>Repeat</ThemedText>
            <ThemedText style={styles.optionValueMuted}>{repeat}</ThemedText>
            <MaterialIcons name="chevron-right" size={20} color={TEXT_MUTED} />
          </View>

          {/* Clear */}
          <Pressable style={styles.clearWrap} onPress={handleClear}>
            <ThemedText style={styles.clearText}>Clear</ThemedText>
          </Pressable>
        </View>
      </View>

      {showTimePicker && (
        <DateTimePicker
          value={time ?? new Date()}
          mode="time"
          display="default"
          onChange={onTimeChange}
        />
      )}
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  sheet: {
    backgroundColor: SHEET_BG,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    paddingBottom: 24,
    paddingHorizontal: 16,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: BORDER,
  },
  headerBtn: {
    width: 40,
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: TEXT_PRIMARY,
  },
  calendarSection: {
    paddingVertical: 16,
  },
  monthRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  monthLabel: {
    fontSize: 18,
    fontWeight: '600',
    color: TEXT_PRIMARY,
  },
  arrowRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  arrowBtn: {
    padding: 4,
  },
  weekdayRow: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  weekdayCell: {
    flex: 1,
    alignItems: 'center',
  },
  weekdayText: {
    fontSize: 12,
    color: TEXT_MUTED,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  dayCell: {
    width: '14.28%',
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayCellSelected: {
    backgroundColor: ACCENT_ORANGE,
    borderRadius: 999,
  },
  dayText: {
    fontSize: 16,
    color: TEXT_PRIMARY,
  },
  dayTextSelected: {
    color: '#fff',
    fontWeight: '600',
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    gap: 10,
    borderBottomWidth: 1,
    borderBottomColor: BORDER,
  },
  optionLabel: {
    fontSize: 16,
    color: TEXT_PRIMARY,
    flex: 1,
  },
  optionValue: {
    fontSize: 16,
    color: TEXT_MUTED,
  },
  optionValueSet: {
    color: ACCENT_ORANGE,
  },
  optionValueMuted: {
    fontSize: 16,
    color: TEXT_MUTED,
  },
  clearWrap: {
    alignItems: 'center',
    paddingTop: 16,
  },
  clearText: {
    fontSize: 16,
    color: CLEAR_RED,
    fontWeight: '500',
  },
});
