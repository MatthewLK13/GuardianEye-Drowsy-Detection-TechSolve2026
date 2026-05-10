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
}: {
  label: string;
  value: boolean;
  onValueChange: (v: boolean) => void;
}) {
  return (
    <View style={styles.row}>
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
    <Pressable style={styles.row} onPress={onPress} accessibilityRole="button">
      <Text style={styles.rowLabel}>{label}</Text>
      <View style={styles.valueRight}>
        <Text style={styles.valueText}>{valueText}</Text>
        <Ionicons name="chevron-forward" size={18} color={MUTED} style={{ marginLeft: 8 }} />
      </View>
    </Pressable>
  );
}

function LinkRow({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable style={styles.row} onPress={onPress} accessibilityRole="button">
      <Text style={styles.rowLabel}>{label}</Text>
      <Ionicons name="chevron-forward" size={18} color={MUTED} />
    </Pressable>
  );
}

export default function PrivacySecurityScreen() {
  const router = useRouter();
  const [cameraPerm, setCameraPerm] = useState(true);
  const [micPerm, setMicPerm] = useState(true);
  const [motionPerm, setMotionPerm] = useState(true);
  const [anonData, setAnonData] = useState(true);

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
          <Text style={styles.headerTitle}>QUYỀN RIÊNG TƯ & BẢO MẬT</Text>
          <View style={{ width: 24 }} />
        </View>

        <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          <SectionTitle>QUYỀN TRUY CẬP</SectionTitle>
          <View style={styles.card}>
            <SwitchRow label="Camera" value={cameraPerm} onValueChange={setCameraPerm} />
            <Divider />
            <ValueRow label="Vị trí (GPS)" valueText="Khi dùng ứng dụng" onPress={() => {}} />
            <Divider />
            <SwitchRow label="Micro (âm thanh cảnh báo)" value={micPerm} onValueChange={setMicPerm} />
            <Divider />
            <SwitchRow label="Cảm biến chuyển động" value={motionPerm} onValueChange={setMotionPerm} />
          </View>

          <SectionTitle>BẢO MẬT</SectionTitle>
          <View style={styles.card}>
            <ValueRow label="Mã hóa dữ liệu" valueText="AES-256" onPress={() => {}} />
            <Divider />
            <SwitchRow label="Ẩn danh dữ liệu khi gửi" value={anonData} onValueChange={setAnonData} />
            <Divider />
            <LinkRow label="Xóa dữ liệu khi gỡ cài đặt" onPress={() => {}} />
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
  rowLabel: { color: '#FFFFFF', fontSize: 13, fontWeight: '800', flex: 1, paddingRight: 10 },
  valueRight: { flexDirection: 'row', alignItems: 'center' },
  valueText: { color: MUTED, fontSize: 12, fontWeight: '700' },
});
