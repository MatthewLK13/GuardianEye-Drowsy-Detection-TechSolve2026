import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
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

function SwitchRow({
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

function ValueRow({ label, valueText, onPress }: { label: string; valueText: string; onPress: () => void }) {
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

export default function DataIotScreen() {
  const router = useRouter();

  const [syncServer, setSyncServer] = useState(true);
  const [syncWifi, setSyncWifi] = useState(true);
  const [uploadCellular, setUploadCellular] = useState(true);
  const [uploadCharging, setUploadCharging] = useState(true);

  const [autoDelete, setAutoDelete] = useState(true);
  const [localVideoDays, setLocalVideoDays] = useState(7);
  const [logDays, setLogDays] = useState(30);

  function cycleDays(current: number, presets: number[], set: (v: number) => void) {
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
          <Text style={styles.headerTitle}>DỮ LIỆU & IOT</Text>
          <View style={{ width: 24 }} />
        </View>

        <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          <SectionTitle>ĐỒNG BỘ DỮ LIỆU</SectionTitle>
          <View style={styles.card}>
            <SwitchRow
              label="Tự động đồng bộ lên server"
              sub="Wi‑Fi & 4G/5G"
              value={syncServer}
              onValueChange={setSyncServer}
            />
            <Divider />
            <SwitchRow label="Đồng bộ khi có Wi‑Fi" value={syncWifi} onValueChange={setSyncWifi} />
            <Divider />
            <SwitchRow label="Upload khi dùng 4G/5G" value={uploadCellular} onValueChange={setUploadCellular} />
            <Divider />
            <SwitchRow label="Upload khi đang sạc" value={uploadCharging} onValueChange={setUploadCharging} />
          </View>

          <SectionTitle>LƯU TRỮ</SectionTitle>
          <View style={styles.card}>
            <ValueRow
              label="Lưu video cục bộ"
              valueText={`${localVideoDays} ngày`}
              onPress={() => cycleDays(localVideoDays, [1, 3, 7, 14, 30], setLocalVideoDays)}
            />
            <Divider />
            <ValueRow
              label="Lưu log sự kiện"
              valueText={`${logDays} ngày`}
              onPress={() => cycleDays(logDays, [7, 14, 30, 60, 90], setLogDays)}
            />
            <Divider />
            <SwitchRow label="Xóa dữ liệu cũ tự động" value={autoDelete} onValueChange={setAutoDelete} />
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
  row: {
    paddingHorizontal: 14,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  rowValue: {
    paddingHorizontal: 14,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  rowLabel: { color: '#FFFFFF', fontSize: 13, fontWeight: '800', flex: 1, paddingRight: 10 },
  rowSub: { color: MUTED, fontSize: 11, marginTop: 4 },
  valueRight: { flexDirection: 'row', alignItems: 'center' },
  valueText: { color: MUTED, fontSize: 12, fontWeight: '700' },
});

