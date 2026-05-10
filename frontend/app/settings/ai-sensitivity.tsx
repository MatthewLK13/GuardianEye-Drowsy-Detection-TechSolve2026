import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const BG = '#000000';
const CARD = '#1C1C1E';
const MUTED = '#8E8E93';
const DIVIDER = 'rgba(255,255,255,0.08)';
const GREEN = '#4CD964';

function Divider() {
  return <View style={styles.divider} />;
}

function SliderRow({
  label,
  value,
  valueText,
  onCycle,
}: {
  label: string;
  value: number;
  valueText: string;
  onCycle: () => void;
}) {
  return (
    <Pressable style={styles.row} onPress={onCycle} accessibilityRole="button">
      <View style={styles.rowTop}>
        <Text style={styles.rowLabel}>{label}</Text>
        <Text style={styles.valueText}>{valueText}</Text>
      </View>
      <View style={styles.track}>
        <View style={[styles.fill, { width: `${value}%` }]} />
        <View style={[styles.thumb, { left: `${Math.max(0, Math.min(100, value))}%` }]} />
      </View>
    </Pressable>
  );
}

export default function AiSensitivityScreen() {
  const router = useRouter();

  const [drowsySens, setDrowsySens] = useState(50);
  const [focusSens, setFocusSens] = useState(25);
  const [headYaw, setHeadYaw] = useState(20);
  const [blinkSec, setBlinkSec] = useState(50); // map to 1.5s
  const [nodSens, setNodSens] = useState(70);

  const pctPresets = useMemo(() => [10, 20, 25, 35, 50, 70, 85], []);

  function cyclePct(current: number, set: (v: number) => void) {
    const idx = pctPresets.indexOf(current);
    const next = pctPresets[(idx + 1 + pctPresets.length) % pctPresets.length];
    set(next);
  }

  function labelForDrowsy(v: number) {
    if (v >= 70) return 'Cao';
    if (v >= 40) return 'Trung bình';
    return 'Thấp';
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.root}>
        <View style={styles.header}>
          <Pressable
            hitSlop={12}
            accessibilityRole="button"
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)/settings'))}
          >
            <Ionicons name="chevron-back" size={24} color="#FFFFFF" />
          </Pressable>
          <Text style={styles.headerTitle}>AI & ĐỘ NHẠY</Text>
          <View style={{ width: 24 }} />
        </View>

        <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          <View style={styles.card}>
            <SliderRow
              label="Độ nhạy buồn ngủ"
              value={drowsySens}
              valueText={labelForDrowsy(drowsySens)}
              onCycle={() => cyclePct(drowsySens, setDrowsySens)}
            />
            <Divider />
            <SliderRow
              label="Độ nhạy mất tập trung"
              value={focusSens}
              valueText={`${focusSens}%`}
              onCycle={() => cyclePct(focusSens, setFocusSens)}
            />
            <Divider />
            <SliderRow
              label="Ngưỡng lệch hướng đầu"
              value={headYaw}
              valueText={`${headYaw}%`}
              onCycle={() => cyclePct(headYaw, setHeadYaw)}
            />
            <Divider />
            <SliderRow
              label="Ngưỡng nhắm mắt"
              value={blinkSec}
              valueText="1.5 giây"
              onCycle={() => cyclePct(blinkSec, setBlinkSec)}
            />
            <Divider />
            <SliderRow
              label="Độ nhạy gật đầu"
              value={nodSens}
              valueText={`${nodSens}%`}
              onCycle={() => cyclePct(nodSens, setNodSens)}
            />
          </View>

          <View style={styles.versionCard}>
            <Text style={styles.versionLabel}>Phiên bản</Text>
            <Text style={styles.versionValue}>v2.3.1</Text>
          </View>
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: BG },
  root: { flex: 1, backgroundColor: BG, paddingHorizontal: 16, paddingTop: 10 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 8 },
  headerTitle: { color: '#FFFFFF', fontSize: 14, fontWeight: '900' },
  scroll: { flex: 1 },
  scrollContent: { paddingBottom: 24 },

  card: { backgroundColor: CARD, borderRadius: 14, borderWidth: 1, borderColor: DIVIDER, overflow: 'hidden' },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: DIVIDER },
  row: { paddingHorizontal: 14, paddingVertical: 12 },
  rowTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 10 },
  rowLabel: { color: '#FFFFFF', fontSize: 13, fontWeight: '800' },
  valueText: { color: MUTED, fontSize: 12, fontWeight: '700' },
  track: {
    height: 8,
    borderRadius: 6,
    backgroundColor: 'rgba(255,255,255,0.12)',
    overflow: 'hidden',
    justifyContent: 'center',
  },
  fill: { height: '100%', backgroundColor: GREEN, borderRadius: 6 },
  thumb: {
    position: 'absolute',
    width: 14,
    height: 14,
    borderRadius: 7,
    marginLeft: -7,
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: 'rgba(0,0,0,0.25)',
  },

  versionCard: {
    marginTop: 14,
    backgroundColor: CARD,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: DIVIDER,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  versionLabel: { color: '#FFFFFF', fontSize: 12, fontWeight: '800' },
  versionValue: { color: MUTED, fontSize: 12, fontWeight: '700' },
});

