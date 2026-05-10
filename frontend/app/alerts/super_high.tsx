import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useState, useEffect } from 'react';
import { Platform, Linking, Pressable, StyleSheet, Text, View, Vibration, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { api } from '@/src/api/client';

const QUERY_TEXT = 'tìm trạm dừng chân, quán ăn, cây xăng, cà phê gần nhất';
const MAPS_WEB_SEARCH_URL = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(QUERY_TEXT)}`;

function InfoRow({ text, color }: { text: string; color: string }) {
  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoText}>{text}</Text>
      <Ionicons name="alert-circle" size={18} color={color} />
    </View>
  );
}

export default function AlertSuperHighScreen() {
  const router = useRouter();
  const [isAcknowledging, setIsAcknowledging] = useState(false);

  useEffect(() => {
    if (Platform.OS !== 'web') {
      Vibration.vibrate([300, 150, 300, 150, 300, 150, 800]); // more urgent pattern
    }
    return () => {
      if (Platform.OS !== 'web') {
        Vibration.cancel();
      }
    };
  }, []);

  const handleAck = async () => {
    if (isAcknowledging) return;

    try {
      setIsAcknowledging(true);
      if (Platform.OS !== 'web') {
        Vibration.cancel();
      }

      const sessionId = await AsyncStorage.getItem("activeSessionId");
      if (sessionId) {
        await api.post(`/api/events/session/${sessionId}/ack`, {
          alertType: "SUPERHIGH",
        });
        console.log('[SuperHigh Alert] ACK sent for session', sessionId);
      }

      router.replace("/(tabs)/monitor");
    } catch (error: any) {
      console.log("[Alert ACK] failed:", error?.response?.data || error);
      router.replace("/(tabs)/monitor");
    } finally {
      setIsAcknowledging(false);
    }
  };

  async function openNearbyStopsInMaps() {
    const googleMapsScheme = `comgooglemaps://?q=${encodeURIComponent(QUERY_TEXT)}`;
    const canOpenGoogleMaps = await Linking.canOpenURL(googleMapsScheme);

    if (canOpenGoogleMaps) {
      await Linking.openURL(googleMapsScheme);
      return;
    }

    await Linking.openURL(MAPS_WEB_SEARCH_URL);
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <ScrollView contentContainerStyle={styles.container} bounces={false}>
        <View style={[styles.card, { backgroundColor: 'rgba(153, 27, 27, 0.2)', borderColor: 'rgba(153, 27, 27, 0.4)' }]}>
          <Ionicons name="warning" size={56} color="#F87171" />

          <Text style={styles.title}>CẢNH BÁO NGUY HIỂM</Text>
          <Text style={styles.subtitle}>Bạn đã có dấu hiệu buồn ngủ kéo dài!</Text>

          <View style={[styles.soundCircle, { backgroundColor: 'rgba(248, 113, 113, 0.2)' }]}>
            <Ionicons name="volume-high" size={56} color="#F87171" />
          </View>

          <View style={[styles.infoBox, { backgroundColor: 'rgba(0,0,0,0.4)' }]}>
            <InfoRow text="Nguy cơ tai nạn rất cao" color="#F87171" />
            <InfoRow text="Hệ thống đã ghi nhận nhiều lần" color="#F87171" />
            <InfoRow text="Hãy tìm nơi đỗ xe gần nhất" color="#F87171" />
          </View>

          <View style={styles.aiHint}>
            <Text style={styles.aiHintTitle}>AI Gợi ý cho bạn</Text>
            <Text style={styles.aiHintText}>💡 Bạn nên nghỉ ngơi sau 2 giờ lái xe liên tục. Hãy dừng xe và thư giãn.</Text>
          </View>

          <Pressable
            style={({ pressed }) => [
              styles.buttonSecondary,
              pressed && { opacity: 0.8 },
              isAcknowledging && { opacity: 0.6 }
            ]}
            accessibilityRole="button"
            onPress={openNearbyStopsInMaps}
          >
            <Ionicons name="map" size={20} color="#FFFFFF" style={{ marginRight: 8 }} />
            <Text style={styles.buttonText}>TÌM CHỖ NGHỈ GẦN NHẤT</Text>
          </Pressable>

          <Pressable
            style={({ pressed }) => [
              styles.button,
              { backgroundColor: '#991B1B' },
              pressed && { opacity: 0.8 },
              isAcknowledging && { opacity: 0.6 }
            ]}
            accessibilityRole="button"
            onPress={handleAck}
            disabled={isAcknowledging}
          >
            <Text style={styles.buttonText}>{isAcknowledging ? 'ĐANG XỬ LÝ...' : 'TÔI SẼ DỪNG XE AN TOÀN'}</Text>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: "#111827",
  },
  container: {
    flexGrow: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 20,
    paddingVertical: 24,
  },
  card: {
    width: "100%",
    maxWidth: 420,
    borderRadius: 28,
    borderWidth: 1,
    padding: 24,
    alignItems: "center",
  },
  title: {
    fontSize: 24,
    fontWeight: "900",
    textAlign: "center",
    color: "#FFFFFF",
    marginTop: 16,
  },
  subtitle: {
    fontSize: 15,
    textAlign: "center",
    marginTop: 8,
    color: "rgba(255,255,255,0.75)",
  },
  soundCircle: {
    width: 104,
    height: 104,
    borderRadius: 52,
    alignItems: "center",
    justifyContent: "center",
    marginVertical: 16,
  },
  infoBox: {
    width: "100%",
    borderRadius: 14,
    padding: 16,
    marginTop: 8,
  },
  infoRow: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    justifyContent: 'space-between', 
    paddingVertical: 8 
  },
  infoText: { 
    color: '#FFFFFF', 
    fontSize: 13, 
    fontWeight: '600' 
  },
  aiHint: {
    marginTop: 12,
    width: "100%",
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  aiHintTitle: { color: '#F87171', fontSize: 13, fontWeight: '700' },
  aiHintText: { color: 'rgba(255,255,255,0.86)', fontSize: 12, marginTop: 4, lineHeight: 18 },
  button: {
    width: "100%",
    height: 56,
    borderRadius: 28,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 12,
  },
  buttonSecondary: {
    width: "100%",
    height: 56,
    borderRadius: 28,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 24,
    backgroundColor: '#DC2626',
    flexDirection: 'row',
  },
  buttonText: {
    fontSize: 15,
    fontWeight: "900",
    color: "#FFFFFF",
    letterSpacing: 0.5,
  },
});
