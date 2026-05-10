import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useState, useEffect } from 'react';
import { Platform, Pressable, StyleSheet, Text, View, Vibration, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { api } from '@/src/api/client';

function InfoRow({ text, color }: { text: string; color: string }) {
  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoText}>{text}</Text>
      <Ionicons name="checkmark-circle" size={18} color={color} />
    </View>
  );
}

export default function AlertMediumScreen() {
  const router = useRouter();
  const [isAcknowledging, setIsAcknowledging] = useState(false);

  useEffect(() => {
    if (Platform.OS !== 'web') {
      Vibration.vibrate([300, 150, 300]);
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
          alertType: "MEDIUM",
        });
        console.log('[Medium Alert] ACK sent for session', sessionId);
      }

      router.replace("/(tabs)/monitor");
    } catch (error: any) {
      console.log("[Alert ACK] failed:", error?.response?.data || error);
      router.replace("/(tabs)/monitor");
    } finally {
      setIsAcknowledging(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <ScrollView contentContainerStyle={styles.container} bounces={false}>
        <View style={[styles.card, { backgroundColor: 'rgba(217, 119, 6, 0.15)', borderColor: 'rgba(217, 119, 6, 0.3)' }]}>
          <Ionicons name="warning" size={48} color="#F59E0B" />

          <Text style={styles.title}>NGUY CƠ BUỒN NGỦ!</Text>
          <Text style={styles.subtitle}>Vui lòng tập trung lái xe!</Text>

          <View style={[styles.soundCircle, { backgroundColor: 'rgba(245, 158, 11, 0.2)' }]}>
            <Ionicons name="volume-high" size={48} color="#F59E0B" />
          </View>

          <View style={[styles.infoBox, { backgroundColor: 'rgba(0,0,0,0.3)' }]}>
            <InfoRow text="Mắt nhắm / ngủ gật phát hiện" color="#F59E0B" />
            <InfoRow text="Theo dõi khuôn mặt không ổn định" color="#F59E0B" />
            <InfoRow text="Hệ thống đang theo dõi liên tục" color="#F59E0B" />
          </View>

          <Pressable
            style={({ pressed }) => [
              styles.button,
              { backgroundColor: '#F59E0B' },
              pressed && { opacity: 0.8 },
              isAcknowledging && { opacity: 0.6 }
            ]}
            accessibilityRole="button"
            onPress={handleAck}
            disabled={isAcknowledging}
          >
            <Text style={styles.buttonText}>{isAcknowledging ? 'ĐANG XỬ LÝ...' : 'TÔI ĐÃ ỔN'}</Text>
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
    marginVertical: 24,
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
  button: {
    width: "100%",
    height: 56,
    borderRadius: 28,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 24,
  },
  buttonText: {
    fontSize: 16,
    fontWeight: "900",
    color: "#FFFFFF",
    letterSpacing: 0.5,
  },
});
