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

function SettingSwitchRow({
  label,
  value,
  onValueChange,
  sub,
}: {
  label: string;
  value: boolean;
  onValueChange: (v: boolean) => void;
  sub?: string;
}) {
  return (
    <View style={styles.row}>
      <View style={{ flex: 1 }}>
        <Text style={styles.rowLabel}>{label}</Text>
        {sub ? <Text style={styles.rowSub}>{sub}</Text> : null}
      </View>
      <Switch
        value={value}
        onValueChange={onValueChange}
        trackColor={{ false: 'rgba(255,255,255,0.18)', true: 'rgba(76,217,100,0.35)' }}
        thumbColor={value ? GREEN : '#F4F4F5'}
      />
    </View>
  );
}

function SettingValueRow({
  label,
  valueText,
  onPress,
}: {
  label: string;
  valueText: string;
  onPress: () => void;
}) {
  return (
    <Pressable style={styles.row} onPress={onPress} accessibilityRole="button">
      <Text style={styles.rowLabel}>{label}</Text>
      <View style={styles.valueRight}>
        <Text style={styles.valueText}>{valueText}</Text>
        <Ionicons name="chevron-forward" size={18} color={MUTED} style={{ marginLeft: 8 }} />
      </View>
    </Pressable>
  );
}

function SettingSliderRow({
  label,
  value,
  unit,
  onCycle,
}: {
  label: string;
  value: number;
  unit: string;
  onCycle: () => void;
}) {
  return (
    <Pressable style={styles.row} onPress={onCycle} accessibilityRole="button">
      <View style={styles.sliderTop}>
        <Text style={styles.rowLabel}>{label}</Text>
        <Text style={styles.valueText}>
          {value}
          {unit}
        </Text>
      </View>
      <View style={styles.sliderTrack}>
        <View style={[styles.sliderFill, { width: `${value}%` }]} />
        <View style={[styles.sliderThumb, { left: `${Math.max(0, Math.min(100, value))}%` }]} />
      </View>
    </Pressable>
  );
}

export default function NightCameraSettingsScreen() {
  const router = useRouter();
  const [autoNight, setAutoNight] = useState(true);
  const [screenBoost, setScreenBoost] = useState(true);
  const [cameraConfidence, setCameraConfidence] = useState(true);
  const [showFaceBox, setShowFaceBox] = useState(true);

  const [luxThreshold, setLuxThreshold] = useState(30);
  const [brightnessPct, setBrightnessPct] = useState(25);
  const [minConfidence, setMinConfidence] = useState(60);

  const luxPresets = useMemo(() => [10, 20, 30, 40, 50], []);
  const brightnessPresets = useMemo(() => [0, 10, 25, 50, 75, 100], []);
  const confidencePresets = useMemo(() => [40, 50, 60, 70, 80], []);

  function cycleValue(current: number, presets: number[], set: (v: number) => void) {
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
          <Text style={styles.headerTitle}>CHẾ ĐỘ BAN ĐÊM & MÁY ẢNH</Text>
          <View style={{ width: 24 }} />
        </View>

        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.card}>
            <SettingSwitchRow
              label="Tự động Night Mode"
              sub="Bật khi ánh sáng yếu"
              value={autoNight}
              onValueChange={setAutoNight}
            />
            <Divider />
            <SettingValueRow
              label="Ngưỡng ánh sáng yếu"
              valueText={`${luxThreshold} lux`}
              onPress={() => cycleValue(luxThreshold, luxPresets, setLuxThreshold)}
            />
            <Divider />
            <SettingSwitchRow
              label="Tăng sáng màn hình"
              sub="Bật lên sáng nhẹ khi Night Mode"
              value={screenBoost}
              onValueChange={setScreenBoost}
            />
            <Divider />
            <SettingSliderRow
              label="Độ sáng màn hình"
              value={brightnessPct}
              unit="%"
              onCycle={() => cycleValue(brightnessPct, brightnessPresets, setBrightnessPct)}
            />
            <Divider />
            <SettingSwitchRow
              label="Cảnh báo độ tin cậy máy ảnh"
              sub="Báo khi độ tin cậy thấp"
              value={cameraConfidence}
              onValueChange={setCameraConfidence}
            />
            <Divider />
            <SettingSwitchRow
              label="Hiển thị viền mặt"
              sub="Hiển thị khung và hướng đầu"
              value={showFaceBox}
              onValueChange={setShowFaceBox}
            />
            <Divider />
            <SettingSliderRow
              label="Độ tin cậy tối thiểu"
              value={minConfidence}
              unit="%"
              onCycle={() => cycleValue(minConfidence, confidencePresets, setMinConfidence)}
            />
          </View>

          <View style={styles.tip}>
            <Ionicons name="bulb-outline" size={18} color={GREEN} style={{ marginRight: 8 }} />
            <Text style={styles.tipText}>
              Mẹo: Tăng cường màn hình nhẹ giúp AI nhận diện tốt hơn trong điều kiện tối
            </Text>
          </View>
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

function Divider() {
  return <View style={styles.divider} />;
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
  headerTitle: { color: '#FFFFFF', fontSize: 14, fontWeight: '900' },
  scroll: { flex: 1 },
  scrollContent: { paddingBottom: 24 },

  card: {
    backgroundColor: CARD,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: DIVIDER,
    overflow: 'hidden',
  },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: DIVIDER },
  row: { paddingHorizontal: 14, paddingVertical: 12 },
  rowLabel: { color: '#FFFFFF', fontSize: 13, fontWeight: '800' },
  rowSub: { color: MUTED, fontSize: 11, marginTop: 4 },
  valueRight: { flexDirection: 'row', alignItems: 'center' },
  valueText: { color: MUTED, fontSize: 12, fontWeight: '700' },

  sliderTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  sliderTrack: {
    marginTop: 10,
    height: 8,
    borderRadius: 6,
    backgroundColor: 'rgba(255,255,255,0.12)',
    overflow: 'hidden',
    justifyContent: 'center',
  },
  sliderFill: { height: '100%', backgroundColor: GREEN, borderRadius: 6 },
  sliderThumb: {
    position: 'absolute',
    width: 14,
    height: 14,
    borderRadius: 7,
    marginLeft: -7,
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: 'rgba(0,0,0,0.25)',
  },

  tip: {
    marginTop: 12,
    backgroundColor: 'rgba(76,217,100,0.10)',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: 'rgba(76,217,100,0.18)',
    flexDirection: 'row',
    alignItems: 'center',
  },
  tipText: { flex: 1, color: 'rgba(255,255,255,0.80)', fontSize: 11, lineHeight: 16 },
});

