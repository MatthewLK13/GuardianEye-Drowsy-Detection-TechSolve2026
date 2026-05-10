import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const BG = '#000000';
const CARD = '#1C1C1E';
const MUTED = '#8E8E93';

export default function StatsScreen() {
  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.root}>
        <Text style={styles.title}>Thống kê</Text>
        <Text style={styles.sub}>Biểu đồ và tổng hợp theo tuần/tháng.</Text>
        <View style={styles.card}>
          <Text style={styles.placeholder}>Đang phát triển</Text>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: BG },
  root: { flex: 1, backgroundColor: BG, paddingHorizontal: 16, paddingTop: 12 },
  title: { color: '#FFF', fontSize: 22, fontWeight: '700', marginBottom: 8 },
  sub: { color: MUTED, fontSize: 14, marginBottom: 16 },
  card: {
    backgroundColor: CARD,
    borderRadius: 14,
    padding: 24,
    alignItems: 'center',
  },
  placeholder: { color: MUTED, fontSize: 15 },
});
