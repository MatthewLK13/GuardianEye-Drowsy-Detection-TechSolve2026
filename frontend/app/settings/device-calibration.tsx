import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const BG = '#000000';
const CARD = '#1C1C1E';
const MUTED = '#8E8E93';
const DIVIDER = 'rgba(255,255,255,0.08)';
const GREEN = '#4CD964';

function LinkRow({
  label,
  sub,
  onPress,
  showStatus = false,
}: {
  label: string;
  sub?: string;
  onPress: () => void;
  showStatus?: boolean;
}) {
  return (
    <Pressable style={styles.row} onPress={onPress} accessibilityRole="button">
      <View style={{ flex: 1 }}>
        <Text style={styles.rowLabel}>{label}</Text>
        {sub ? <Text style={[styles.rowSub, showStatus && styles.statusSub]}>{sub}</Text> : null}
      </View>
      {showStatus ? (
        <Ionicons name="checkmark-circle-outline" size={18} color={GREEN} />
      ) : (
        <Ionicons name="chevron-forward" size={18} color={MUTED} />
      )}
    </Pressable>
  );
}

function Divider() {
  return <View style={styles.divider} />;
}

export default function DeviceCalibrationScreen() {
  const router = useRouter();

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
          <Text style={styles.headerTitle}>THIẾT BỊ & HIỆU CHUẨN</Text>
          <View style={{ width: 24 }} />
        </View>

        <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          <View style={styles.card}>
            <LinkRow label="Hiệu chuẩn camera" onPress={() => {}} />
            <Divider />
            <LinkRow label="Hiệu chuẩn vị trí gắn điện thoại" sub="Điều chỉnh góc nhìn & độ cao" onPress={() => {}} />
            <Divider />
            <LinkRow label="Kiểm tra cảm biến" sub="Accelerometer, Gyroscope, GPS" onPress={() => {}} />
            <Divider />
            <LinkRow label="Kiểm tra loa cảnh báo" onPress={() => {}} />
            <Divider />
            <LinkRow label="Kiểm tra kết nối Internet" sub="Trạng thái: Tốt" onPress={() => {}} showStatus />
            <Divider />
            <LinkRow label="Hướng dẫn lắp đặt" sub="Gợi ý vị trí gắn tối ưu" onPress={() => {}} />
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
  row: {
    paddingHorizontal: 14,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  rowLabel: { color: '#FFFFFF', fontSize: 13, fontWeight: '800' },
  rowSub: { color: MUTED, fontSize: 11, marginTop: 4 },
  statusSub: { color: GREEN, fontWeight: '700' },
});
