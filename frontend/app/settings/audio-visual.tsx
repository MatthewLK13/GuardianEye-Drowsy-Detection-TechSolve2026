import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const BG = '#000000';
const CARD = '#1C1C1E';
const MUTED = '#8E8E93';
const DIVIDER = 'rgba(255,255,255,0.08)';
const GREEN = '#4CD964';

function Divider() {
  return <View style={styles.divider} />;
}

function SectionTitle({ children }: { children: string }) {
  return <Text style={styles.sectionTitle}>{children}</Text>;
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

function ValueRow({
  label,
  valueText,
  onPress,
}: {
  label: string;
  valueText: string;
  onPress: () => void;
}) {
  return (
    <Pressable style={styles.rowValue} onPress={onPress} accessibilityRole="button">
      <Text style={styles.rowLabel}>{label}</Text>
      <View style={styles.valueRight}>
        <Text style={styles.valueText}>{valueText}</Text>
        <Ionicons name="chevron-forward" size={18} color={MUTED} style={{ marginLeft: 8 }} />
      </View>
    </Pressable>
  );
}

function SwitchRow({
  label,
  value,
  onValueChange,
}: {
  label: string;
  value: boolean;
  onValueChange: (v: boolean) => void;
}) {
  return (
    <View style={styles.rowValue}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Switch
        value={value}
        onValueChange={onValueChange}
        trackColor={{ false: 'rgba(255,255,255,0.18)', true: 'rgba(76,217,100,0.35)' }}
        thumbColor={value ? GREEN : '#F4F4F5'}
      />
    </View>
  );
}

export default function AudioVisualScreen() {
  const router = useRouter();

  const [volume, setVolume] = useState(80);
  const [brightness, setBrightness] = useState(60);
  const [showOverlay, setShowOverlay] = useState(true);

  const volumePresets = useMemo(() => [0, 20, 40, 60, 80, 100], []);
  const brightPresets = useMemo(() => [0, 20, 40, 60, 80, 100], []);

  const [alertStyle, setAlertStyle] = useState<'Âm thanh + Rung' | 'Âm thanh' | 'Rung'>('Âm thanh + Rung');
  const [voice, setVoice] = useState<'Tiếng Việt (Nữ)' | 'Tiếng Việt (Nam)'>('Tiếng Việt (Nữ)');
  const [theme, setTheme] = useState<'Tối' | 'Sáng'>('Tối');

  function cycle<T>(current: T, presets: T[], set: (v: T) => void) {
    const idx = presets.indexOf(current);
    const next = presets[(idx + 1 + presets.length) % presets.length];
    set(next);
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
          <Text style={styles.headerTitle}>ÂM THANH & HÌNH ẢNH</Text>
          <View style={{ width: 24 }} />
        </View>

        <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          <SectionTitle>CẢNH BÁO</SectionTitle>
          <View style={styles.card}>
            <SliderRow
              label="Âm lượng cảnh báo"
              value={volume}
              valueText={`${volume}%`}
              onCycle={() => cycle(volume, volumePresets, setVolume)}
            />
            <Divider />
            <ValueRow
              label="Kiểu cảnh báo"
              valueText={alertStyle}
              onPress={() => cycle(alertStyle, ['Âm thanh + Rung', 'Âm thanh', 'Rung'], setAlertStyle)}
            />
            <Divider />
            <ValueRow
              label="Giọng cảnh báo"
              valueText={voice}
              onPress={() => cycle(voice, ['Tiếng Việt (Nữ)', 'Tiếng Việt (Nam)'], setVoice)}
            />
          </View>

          <SectionTitle>HÌNH ẢNH</SectionTitle>
          <View style={styles.card}>
            <SliderRow
              label="Độ sáng giao diện"
              value={brightness}
              valueText={`${brightness}%`}
              onCycle={() => cycle(brightness, brightPresets, setBrightness)}
            />
            <Divider />
            <ValueRow
              label="Chủ đề"
              valueText={theme}
              onPress={() => cycle(theme, ['Tối', 'Sáng'], setTheme)}
            />
            <Divider />
            <SwitchRow
              label="Hiển thị thông tin trên camera"
              value={showOverlay}
              onValueChange={setShowOverlay}
            />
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

  sectionTitle: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '900',
    marginTop: 12,
    marginBottom: 8,
    opacity: 0.85,
  },
  card: { backgroundColor: CARD, borderRadius: 14, borderWidth: 1, borderColor: DIVIDER, overflow: 'hidden' },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: DIVIDER },
  row: { paddingHorizontal: 14, paddingVertical: 12 },
  rowValue: {
    paddingHorizontal: 14,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  rowTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 10 },
  rowLabel: { color: '#FFFFFF', fontSize: 13, fontWeight: '800', flex: 1, paddingRight: 10 },
  valueRight: { flexDirection: 'row', alignItems: 'center' },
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
});

