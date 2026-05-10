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

function SwitchRow({
  label,
  value,
  onValueChange,
  subtle = false,
}: {
  label: string;
  value: boolean;
  onValueChange: (v: boolean) => void;
  subtle?: boolean;
}) {
  return (
    <View style={[styles.row, subtle && { paddingVertical: 10 }]}>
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

function ValueRow({ label, valueText, onPress }: { label: string; valueText: string; onPress: () => void }) {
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

export default function MonitorAlertsSettingsScreen() {
  const router = useRouter();

  const [autoStart, setAutoStart] = useState(true);
  const [pauseWhenStop, setPauseWhenStop] = useState(true);
  const [pauseGpsLost, setPauseGpsLost] = useState(true);
  const [autoStopLowBattery, setAutoStopLowBattery] = useState(true);

  const [alertDrowsy, setAlertDrowsy] = useState(true);
  const [alertFocus, setAlertFocus] = useState(true);
  const [alertLookAway, setAlertLookAway] = useState(true);
  const [alertCameraLost, setAlertCameraLost] = useState(true);
  const [alertSpeedHigh, setAlertSpeedHigh] = useState(true);

  const [delaySec, setDelaySec] = useState(1.5);

  const delayPresets = useMemo(() => [0.5, 1, 1.5, 2, 3], []);

  function cycleDelay() {
    const idx = delayPresets.indexOf(delaySec);
    const next = delayPresets[(idx + 1 + delayPresets.length) % delayPresets.length];
    setDelaySec(next);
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
          <Text style={styles.headerTitle}>GIÁM SÁT & CẢNH BÁO</Text>
          <View style={{ width: 24 }} />
        </View>

        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.card}>
            <SwitchRow label="Tự động bật đầu giám sát" value={autoStart} onValueChange={setAutoStart} />
            <Divider />
            <SwitchRow label="Tạm dừng khi xe dừng" value={pauseWhenStop} onValueChange={setPauseWhenStop} />
            <Divider />
            <SwitchRow
              label="Tạm dừng khi mất kết nối GPS"
              value={pauseGpsLost}
              onValueChange={setPauseGpsLost}
            />
            <Divider />
            <SwitchRow
              label="Tự động dừng khi pin thấp"
              value={autoStopLowBattery}
              onValueChange={setAutoStopLowBattery}
            />
          </View>

          <Text style={styles.sectionTitle}>CẢNH BÁO</Text>

          <View style={styles.card}>
            <SwitchRow label="Cảnh báo buồn ngủ" value={alertDrowsy} onValueChange={setAlertDrowsy} subtle />
            <Divider />
            <SwitchRow label="Cảnh báo mất tập trung" value={alertFocus} onValueChange={setAlertFocus} subtle />
            <Divider />
            <SwitchRow label="Cảnh báo nhìn lệch hướng" value={alertLookAway} onValueChange={setAlertLookAway} subtle />
            <Divider />
            <SwitchRow
              label="Cảnh báo mất khỏi camera"
              value={alertCameraLost}
              onValueChange={setAlertCameraLost}
              subtle
            />
            <Divider />
            <SwitchRow label="Cảnh báo tốc độ cao" value={alertSpeedHigh} onValueChange={setAlertSpeedHigh} subtle />
          </View>

          <View style={styles.card}>
            <ValueRow label="Độ trễ cảnh báo" valueText={`${delaySec} giây`} onPress={cycleDelay} />
            <Text style={styles.rowSubText}>Thời gian xác nhận trước khi cảnh báo</Text>
          </View>
        </ScrollView>
      </View>
    </SafeAreaView>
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
  headerTitle: { color: '#FFFFFF', fontSize: 14, fontWeight: '900' },
  scroll: { flex: 1 },
  scrollContent: { paddingBottom: 24 },

  sectionTitle: { color: '#FFFFFF', fontSize: 12, fontWeight: '900', marginTop: 14, marginBottom: 8, opacity: 0.85 },

  card: {
    backgroundColor: CARD,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: DIVIDER,
    overflow: 'hidden',
    marginBottom: 12,
  },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: DIVIDER },
  row: {
    paddingHorizontal: 14,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  rowLabel: { color: '#FFFFFF', fontSize: 13, fontWeight: '800', flex: 1, paddingRight: 10 },
  valueRight: { flexDirection: 'row', alignItems: 'center' },
  valueText: { color: MUTED, fontSize: 12, fontWeight: '700' },
  rowSubText: { color: MUTED, fontSize: 11, marginTop: -6, paddingHorizontal: 14, paddingBottom: 12 },
});

