import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const BG = '#000000';
const CARD = '#1C1C1E';
const CARD_2 = '#161618';
const MUTED = '#8E8E93';
const DIVIDER = 'rgba(255,255,255,0.08)';

type Filter = 'all' | 'drowsy' | 'focus';
type Level = 'high' | 'medium' | 'low';
type Item = {
  id: string;
  time: string;
  date: string;
  typeLabel: string;
  type: 'drowsy' | 'focus' | 'safe';
  speedLabel: string;
  level: Level;
};

const LEVEL_META: Record<Level, { label: string; bg: string; text: string }> = {
  high: { label: 'Cao', bg: '#FF3B30', text: '#FFFFFF' },
  medium: { label: 'Trung bình', bg: '#FF9500', text: '#000000' },
  low: { label: 'Thấp', bg: '#4CD964', text: '#FFFFFF' },
};

const TYPE_COLOR: Record<Item['type'], string> = {
  drowsy: '#FF3B30',
  focus: '#FF9500',
  safe: '#4CD964',
};

export default function HistoryScreen() {
  const router = useRouter();
  const [filter, setFilter] = useState<Filter>('all');

  const items: Item[] = useMemo(
    () => [
      {
        id: '1',
        time: '15:30:00',
        date: '27/04/2026',
        typeLabel: 'Buồn ngủ',
        type: 'drowsy',
        speedLabel: '28 km/h',
        level: 'high',
      },
      {
        id: '2',
        time: '15:35:28',
        date: '27/04/2026',
        typeLabel: 'Mất tập trung',
        type: 'focus',
        speedLabel: '32 km/h',
        level: 'medium',
      },
      {
        id: '3',
        time: '15:42:10',
        date: '27/04/2026',
        typeLabel: 'An toàn',
        type: 'safe',
        speedLabel: '25 km/h',
        level: 'low',
      },
      {
        id: '4',
        time: '15:50:45',
        date: '27/04/2026',
        typeLabel: 'Mất tập trung',
        type: 'focus',
        speedLabel: '30 km/h',
        level: 'medium',
      },
      {
        id: '5',
        time: '15:55:12',
        date: '27/04/2026',
        typeLabel: 'Buồn ngủ',
        type: 'drowsy',
        speedLabel: '26 km/h',
        level: 'high',
      },
      {
        id: '6',
        time: '16:17:15',
        date: '27/04/2026',
        typeLabel: 'Mất tập trung',
        type: 'focus',
        speedLabel: '28 km/h',
        level: 'medium',
      },
      {
        id: '7',
        time: '16:30:00',
        date: '27/04/2026',
        typeLabel: 'Buồn ngủ',
        type: 'drowsy',
        speedLabel: '35 km/h',
        level: 'high',
      },
      {
        id: '8',
        time: '17:04:28',
        date: '27/04/2026',
        typeLabel: 'Mất tập trung',
        type: 'focus',
        speedLabel: '32 km/h',
        level: 'medium',
      },
      {
        id: '9',
        time: '17:24:10',
        date: '27/04/2026',
        typeLabel: 'An toàn',
        type: 'safe',
        speedLabel: '25 km/h',
        level: 'low',
      },
      {
        id: '10',
        time: '17:50:45',
        date: '27/04/2026',
        typeLabel: 'Mất tập trung',
        type: 'focus',
        speedLabel: '30 km/h',
        level: 'medium',
      },
    ],
    [],
  );

  const filtered = useMemo(() => {
    if (filter === 'all') return items;
    return items.filter((it) => it.type === filter);
  }, [filter, items]);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.root}>
        <View style={styles.header}>
          <Pressable
            hitSlop={12}
            accessibilityRole="button"
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)'))}
          >
            <Ionicons name="chevron-back" size={24} color="#FFFFFF" />
          </Pressable>
          <Text style={styles.headerTitle}>Lịch sử cảnh báo</Text>
          <View style={{ width: 24 }} />
        </View>

        <View style={styles.filters}>
          <FilterPill label="Tất cả" active={filter === 'all'} onPress={() => setFilter('all')} />
          <FilterPill
            label="Buồn ngủ"
            active={filter === 'drowsy'}
            onPress={() => setFilter('drowsy')}
          />
          <FilterPill
            label="Mất tập trung"
            active={filter === 'focus'}
            onPress={() => setFilter('focus')}
          />
        </View>

        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {filtered.map((it) => (
            <HistoryRow key={it.id} item={it} />
          ))}
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

function FilterPill({
  label,
  active,
  onPress,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={[styles.pill, active ? styles.pillActive : styles.pillInactive]}
      accessibilityRole="button"
    >
      <Text style={[styles.pillText, active ? styles.pillTextActive : styles.pillTextInactive]}>
        {label}
      </Text>
    </Pressable>
  );
}

function HistoryRow({ item }: { item: Item }) {
  const level = LEVEL_META[item.level];
  const color = TYPE_COLOR[item.type];

  return (
    <View style={styles.rowCard}>
      <View style={styles.rowLeft}>
        <Text style={styles.rowTime}>{item.time}</Text>
        <Text style={styles.rowDate}>{item.date}</Text>
      </View>

      <View style={styles.rowMid}>
        <Text style={[styles.rowType, { color }]}>{item.typeLabel}</Text>
        <Text style={styles.rowSpeed}>{item.speedLabel}</Text>
      </View>

      <View style={[styles.levelPill, { backgroundColor: level.bg }]}>
        <Text style={[styles.levelText, { color: level.text }]}>{level.label}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: BG },
  root: { flex: 1, backgroundColor: BG, paddingHorizontal: 16, paddingTop: 10 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
  },
  headerTitle: { color: '#FFF', fontSize: 16, fontWeight: '800' },

  filters: { flexDirection: 'row', marginTop: 8, marginBottom: 12 },
  pill: {
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginRight: 10,
    borderWidth: 1,
  },
  pillActive: { backgroundColor: '#4CD964', borderColor: 'rgba(0,0,0,0.2)' },
  pillInactive: { backgroundColor: CARD_2, borderColor: 'rgba(255,255,255,0.10)' },
  pillText: { fontSize: 12, fontWeight: '700' },
  pillTextActive: { color: '#000000' },
  pillTextInactive: { color: '#FFFFFF' },

  scroll: { flex: 1 },
  scrollContent: { paddingBottom: 24 },

  rowCard: {
    backgroundColor: CARD,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: DIVIDER,
    flexDirection: 'row',
    alignItems: 'center',
  },
  rowLeft: { width: 76 },
  rowTime: { color: '#FFFFFF', fontSize: 12, fontWeight: '800' },
  rowDate: { color: MUTED, fontSize: 10, marginTop: 2 },
  rowMid: { flex: 1, paddingHorizontal: 10 },
  rowType: { fontSize: 13, fontWeight: '900' },
  rowSpeed: { color: MUTED, fontSize: 11, marginTop: 2 },
  levelPill: { borderRadius: 10, paddingHorizontal: 10, paddingVertical: 6 },
  levelText: { fontSize: 11, fontWeight: '900' },
});
