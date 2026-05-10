import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const BG = '#000000';
const CARD = '#1C1C1E';
const MUTED = '#8E8E93';
const DIVIDER = 'rgba(255,255,255,0.08)';

export default function SettingsScreen() {
  const router = useRouter();

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.root}>
        <Text style={styles.title}>Cài đặt</Text>

        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.listCard}>
            <SettingRow icon="person-outline" label="Tài khoản & Phương tiện" />
            <SettingRow
              icon="eye-outline"
              label="Giám sát & Cảnh báo"
              onPress={() => router.push('/settings/monitor-alerts')}
            />
            <SettingRow
              icon="moon-outline"
              label="Chế độ ban đêm & Máy ảnh"
              onPress={() => router.push('/settings/night-camera')}
            />
            <SettingRow icon="shield-checkmark-outline" label="Cảnh báo & An toàn" />
            <SettingRow
              icon="sparkles-outline"
              label="AI & Độ nhạy"
              onPress={() => router.push('/settings/ai-sensitivity')}
            />
            <SettingRow
              icon="image-outline"
              label="Âm thanh & Hình ảnh"
              onPress={() => router.push('/settings/audio-visual')}
            />
            <SettingRow
              icon="cloud-outline"
              label="Dữ liệu & IoT"
              onPress={() => router.push('/settings/data-iot')}
            />
            <SettingRow
              icon="lock-closed-outline"
              label="Quyền riêng tư & Bảo mật"
              onPress={() => router.push('/settings/privacy-security' as never)}
            />
            <SettingRow
              icon="options-outline"
              label="Thiết bị & Hiệu chuẩn"
              onPress={() => router.push('/settings/device-calibration' as never)}
            />
            <SettingRow icon="apps-outline" label="Ứng dụng" />
            <SettingRow icon="information-circle-outline" label="Giới thiệu" isLast />
          </View>

          <Pressable style={styles.logoutBtn} accessibilityRole="button">
            <Text style={styles.logoutText}>Đăng xuất</Text>
          </Pressable>
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

function SettingRow({
  icon,
  label,
  onPress,
  isLast = false,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  onPress?: () => void;
  isLast?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      style={[styles.row, !isLast && styles.rowBorder]}
      accessibilityRole="button"
    >
      <View style={styles.rowLeft}>
        <Ionicons name={icon} size={18} color="#FFFFFF" />
      </View>
      <Text style={styles.rowLabel}>{label}</Text>
      <Ionicons name="chevron-forward" size={18} color={MUTED} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: BG },
  root: { flex: 1, backgroundColor: BG, paddingHorizontal: 16, paddingTop: 10 },
  title: { color: '#FFF', fontSize: 18, fontWeight: '800', marginBottom: 10 },
  scroll: { flex: 1 },
  scrollContent: { paddingBottom: 24 },

  listCard: {
    backgroundColor: CARD,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: DIVIDER,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  rowBorder: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: DIVIDER },
  rowLeft: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.06)',
    marginRight: 12,
  },
  rowLabel: { flex: 1, color: '#FFFFFF', fontSize: 13, fontWeight: '700' },

  logoutBtn: {
    marginTop: 14,
    backgroundColor: 'rgba(255, 59, 48, 0.22)',
    borderWidth: 1,
    borderColor: 'rgba(255, 59, 48, 0.35)',
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  logoutText: { color: '#FF3B30', fontWeight: '900', letterSpacing: 0.2 },
});
