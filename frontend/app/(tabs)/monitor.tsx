import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View, Vibration } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Circle } from 'react-native-svg';
import { api } from '@/src/api/client';

const BG = '#000000';
const CARD = '#1C1C1E';
const CARD_2 = '#161618';
const GREEN = '#4CD964';
const BLUE = '#3B82F6';
const ORANGE = '#FF9500';
const MUTED = '#8E8E93';
const DIVIDER = 'rgba(255,255,255,0.08)';

type Mode = 'day' | 'night';
type DriveMode = 'DRIVING' | 'UNKNOWN' | 'STOPPED';

type AiEventPayload = {
  status: 'NORMAL' | 'WARNING' | 'DROWSY' | 'DISTRACTED';
  eventType: 'NORMAL' | 'EYES_CLOSED' | 'FACE_LOST' | 'EYES_LOST';
  alarm: boolean;
  message: string;
  ear: number | null;
  drowsyTime: number;
  noFaceTime: number;
  alertStage?: 'NONE' | 'FOCUS' | 'MEDIUM' | 'HIGH' | 'SUPERHIGH';
  safetyScore?: number;
  sessionId?: number;
  timestamp?: string;
};

function GuardianEyeTitle() {
  return (
    <View style={styles.titleRow}>
      <Text style={styles.titleGuardian}>Guardian</Text>
      <Text style={styles.titleEye}>Eye</Text>
    </View>
  );
}

function CircularGauge({
  value,
  size = 76,
  strokeWidth = 7,
  color,
}: {
  value: number; // 0..100
  size?: number;
  strokeWidth?: number;
  color: string;
}) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, value));
  const dashOffset = circumference * (1 - clamped / 100);

  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke="rgba(255,255,255,0.12)"
          strokeWidth={strokeWidth}
          fill="transparent"
        />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={color}
          strokeWidth={strokeWidth}
          fill="transparent"
          strokeDasharray={`${circumference} ${circumference}`}
          strokeDashoffset={dashOffset}
          strokeLinecap="round"
          rotation={-90}
          originX={size / 2}
          originY={size / 2}
        />
      </Svg>
      <View style={styles.gaugeCenter}>
        <Text style={styles.gaugeValue}>{value}</Text>
        <Text style={styles.gaugeSuffix}>/100</Text>
      </View>
    </View>
  );
}

export default function MonitorScreen() {
  const [mode, setMode] = useState<Mode>('day');
  const [driveMode, setDriveMode] = useState<DriveMode>('DRIVING');
  const [speed, setSpeed] = useState(40);
  const [aiEvent, setAiEvent] = useState<AiEventPayload | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [sessionId, setSessionId] = useState<number | null>(null);
  const [isStopping, setIsStopping] = useState(false);
  const router = useRouter();
  const lastAlertRef = useRef<number>(0);
  const lastAlertTypeRef = useRef<string>('');
  const isNavigatingToAlertRef = useRef<boolean>(false);

  // Load sessionId from AsyncStorage on mount; fallback to GET /api/sessions/active
  useEffect(() => {
    const loadSession = async () => {
      try {
        const stored = await AsyncStorage.getItem('activeSessionId');
        if (stored) {
          console.log('[Monitor] Loaded sessionId from storage:', stored);
          setSessionId(Number(stored));
        } else {
          console.log('[Monitor] No stored sessionId, fetching active session...');
          const res = await api.get('/api/sessions/active');
          const sid = res.data?.id ?? res.data?.sessionId;
          if (sid) {
            await AsyncStorage.setItem('activeSessionId', String(sid));
            await AsyncStorage.setItem('activeSession', JSON.stringify(res.data));
            setSessionId(Number(sid));
            console.log('[Monitor] Got active session from backend:', sid);
          }
        }
      } catch (err: any) {
        console.log('[Monitor] Failed to load session:', err?.message);
      }
    };
    void loadSession();
  }, []);

  const handleStopSession = async () => {
    if (!sessionId) {
      Alert.alert('No session', 'Session ID is missing.');
      return;
    }
    if (isStopping) return;
    setIsStopping(true);

    try {
      // 1. ACK ALL to clear in-memory state on backend
      await api.post(`/api/events/session/${sessionId}/ack`, { alertType: 'ALL' });
    } catch (e: any) {
      console.log('[Monitor] ACK ALL error:', e?.message);
    }

    try {
      // 2. Stop the session
      await api.post(`/api/sessions/${sessionId}/stop`, {});
      console.log('[Monitor] Session stopped:', sessionId);
    } catch (error: any) {
      console.log('[Monitor] Stop session error:', error?.response?.data ?? error?.message);
      // Continue cleanup even on error so demo can proceed
    }

    // 3. Clear all local state
    await AsyncStorage.removeItem('activeSessionId');
    await AsyncStorage.removeItem('activeSession');
    Vibration.cancel();
    setAiEvent(null);
    setIsConnected(false);
    lastAlertRef.current = 0;
    lastAlertTypeRef.current = '';
    isNavigatingToAlertRef.current = false;
    setIsStopping(false);
    router.replace('/setup' as any);
  };

  const drivingLabel = driveMode === 'DRIVING'
    ? 'ĐANG LÁI'
    : driveMode === 'STOPPED'
      ? 'ĐANG DỪNG'
      : 'KHÔNG RÕ';

  const speedLabel = `${speed} km/h`;

  // Polling every 500ms
  useEffect(() => {
    if (!sessionId) return;
    let intervalId: NodeJS.Timeout;

    const fetchEvent = async () => {
      try {
        const res = await api.get(`/api/events/session/${sessionId}`);
        const payload = res.data as AiEventPayload & { speedKmh?: number; vehicleState?: string };
        setAiEvent(payload);
        setIsConnected(true);

        if (payload.speedKmh !== undefined && payload.speedKmh !== null) {
          setSpeed(payload.speedKmh);
          setDriveMode(payload.speedKmh > 0 ? (payload.speedKmh >= 40 ? 'DRIVING' : 'UNKNOWN') : 'STOPPED');
        }

        if (payload.alarm) {
          Vibration.vibrate([0, 500, 300, 500]);
        }

        // Alert navigation with 5s cooldown, type dedup, and single-navigation guard
        const now = Date.now();
        const stage = payload.alertStage || 'NONE';

        if (stage === 'NONE') {
          // Reset suppression so next real alert is fresh
          lastAlertTypeRef.current = '';
          isNavigatingToAlertRef.current = false;
        } else if (!isNavigatingToAlertRef.current) {
          if (stage === lastAlertTypeRef.current && now - lastAlertRef.current < 5000) {
            // Same stage and cooldown hasn't passed, do nothing
          } else {
            lastAlertTypeRef.current = stage;
            lastAlertRef.current = now;
            isNavigatingToAlertRef.current = true;

            let alertRoute = '';
            if (stage === 'FOCUS') alertRoute = '/alerts/focus';
            else if (stage === 'MEDIUM') alertRoute = '/alerts/medium';
            else if (stage === 'HIGH') alertRoute = '/alerts/high';
            else if (stage === 'SUPERHIGH') alertRoute = '/alerts/super_high';

            if (alertRoute) {
              router.push(alertRoute as any);
            }
          }
        }
      } catch (error: any) {
        console.log('[Monitor] Polling error:', error?.message);
      }
    };

    intervalId = setInterval(fetchEvent, 500);
    return () => {
      clearInterval(intervalId);
      setIsConnected(false);
    };
  }, [sessionId, router]);

  const handleDriveModeChange = async (nextMode: DriveMode) => {
    let newSpeed = 0;
    if (nextMode === 'DRIVING') newSpeed = 40;
    else if (nextMode === 'UNKNOWN') newSpeed = 8;
    else newSpeed = 0;

    setDriveMode(nextMode);
    setSpeed(newSpeed);

    if (sessionId) {
      try {
        const resp = await api.post(`/api/sessions/${sessionId}/demo-speed`, { speedKmh: newSpeed });
        console.log('[Demo Speed] response:', resp.data);
      } catch (err) {
        console.log('[Monitor] Failed to update demo speed');
      }
    }
  };

  const eventTypeLabel = (eventType?: AiEventPayload['eventType']) => {
    switch (eventType) {
      case 'EYES_CLOSED':
        return 'Mắt nhắm / buồn ngủ';
      case 'FACE_LOST':
        return 'Không phát hiện khuôn mặt';
      case 'EYES_LOST':
        return 'Không phát hiện mắt';
      default:
        return 'Bình thường';
    }
  };

  const aiBanner = (() => {
    if (!aiEvent) {
      return null;
    }
    const status = aiEvent.status;
    if (status === 'NORMAL') {
      return {
        type: 'safe' as const,
        title: 'Bình thường',
        sub: eventTypeLabel(aiEvent.eventType),
      };
    }
    if (status === 'WARNING') {
      return {
        type: 'warn' as const,
        title: 'Cảnh báo',
        sub: eventTypeLabel(aiEvent.eventType),
      };
    }
    if (status === 'DROWSY') {
      return {
        type: 'warn' as const,
        title: 'Buồn ngủ',
        sub: aiEvent.message,
      };
    }
    return {
      type: 'warn' as const,
      title: 'Mất tập trung',
      sub: aiEvent.message,
    };
  })();

  const data = useMemo(() => {
    let gaugeVal = aiEvent?.safetyScore ?? (mode === 'day' ? 92 : 72);
    let gaugeColor = GREEN;
    if (gaugeVal < 50) gaugeColor = '#FF3B30';
    else if (gaugeVal < 80) gaugeColor = ORANGE;

    if (mode === 'day') {
      return {
        modeLabel: 'Chế độ ban ngày',
        modeIcon: 'sunny-outline' as const,
        faceBorder: GREEN,
        facePct: 92,
        gauge: gaugeVal,
        gaugeColor,
        bannerType: 'safe' as const,
        bannerTitle: 'Không phát hiện rủi ro',
        bannerSub: 'Lái xe an toàn!',
        counterLeft: 1,
        counterRight: 2,
      };
    }

    return {
      modeLabel: 'Chế độ ban đêm',
      modeIcon: 'moon-outline' as const,
      faceBorder: '#3B5BDB',
      facePct: 68,
      gauge: gaugeVal,
      gaugeColor,
      bannerType: 'warn' as const,
      bannerTitle: 'Nguy cơ buồn ngủ (mức trung bình)',
      bannerSub: 'Vui lòng tập trung lái xe!',
      counterLeft: 3,
      counterRight: 1,
    };
  }, [mode, aiEvent?.safetyScore]);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.root}>
        <View style={styles.headerRow}>
          <Pressable hitSlop={12} accessibilityRole="button">
            <Ionicons name="menu-outline" size={26} color="#FFFFFF" />
          </Pressable>
          <GuardianEyeTitle />
          <Pressable hitSlop={12} accessibilityRole="button">
            <Ionicons name="settings-outline" size={24} color="#FFFFFF" />
          </Pressable>
        </View>

        <ScrollView
          style={styles.body}
          contentContainerStyle={styles.bodyContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Camera / preview card */}
          <View style={styles.cameraCard}>
            <View style={styles.pillsRow}>
              <Pressable
                onPress={() => setMode((m) => (m === 'day' ? 'night' : 'day'))}
                style={styles.pill}
                accessibilityRole="button"
              >
                <Ionicons
                  name={data.modeIcon}
                  size={14}
                  color={MUTED}
                  style={{ marginRight: 6 }}
                />
                <Text style={styles.pillText}>{data.modeLabel}</Text>
              </Pressable>

              <View style={styles.pill}>
                <View style={styles.activeDot} />
                <Text style={styles.pillText}>
                  {isConnected ? 'Polling active' : 'Đang kết nối'}
                </Text>
              </View>
            </View>

            <View style={styles.driveModeRow}>
              <Pressable
                onPress={() => handleDriveModeChange('DRIVING')}
                style={[
                  styles.driveModeButton,
                  driveMode === 'DRIVING' && styles.driveModeButtonActive,
                ]}
              >
                <Text style={styles.driveModeText}>40 km/h</Text>
              </Pressable>
              <Pressable
                onPress={() => handleDriveModeChange('UNKNOWN')}
                style={[
                  styles.driveModeButton,
                  driveMode === 'UNKNOWN' && styles.driveModeButtonActive,
                ]}
              >
                <Text style={styles.driveModeText}>8 km/h</Text>
              </Pressable>
              <Pressable
                onPress={() => handleDriveModeChange('STOPPED')}
                style={[
                  styles.driveModeButton,
                  driveMode === 'STOPPED' && styles.driveModeButtonActive,
                ]}
              >
                <Text style={styles.driveModeText}>0 km/h</Text>
              </Pressable>
            </View>

            <View style={styles.faceWrap}>
              <View style={[styles.faceBox, { borderColor: data.faceBorder }]} />
            </View>

            <Text style={styles.faceLabel}>Nhận diện khuôn mặt: {data.facePct}%</Text>
            <View style={styles.faceTrack}>
              <View style={[styles.faceFill, { width: `${data.facePct}%` }]} />
              <View style={styles.faceRest} />
            </View>
          </View>

          {/* Night-only auto light */}
          {mode === 'night' ? (
            <View style={styles.autoLightBanner}>
              <Ionicons name="flashlight-outline" size={18} color={BLUE} style={{ marginRight: 8 }} />
              <View style={{ flex: 1 }}>
                <Text style={styles.autoLightTitle}>Ánh sáng tự động: Đang bật</Text>
                <Text style={styles.autoLightSub}>Đang sử dụng ánh sáng từ tín hiệu</Text>
              </View>
            </View>
          ) : null}

          {/* Safety score */}
          <View style={styles.scoreCard}>
            <Text style={styles.scoreTitle}>Điểm An Toàn</Text>
            <CircularGauge value={data.gauge} color={data.gaugeColor} />
          </View>

          {/* Indicators */}
          <View style={styles.indicatorCard}>
            <IndicatorRow icon="eye-outline" label="Mắt" value="MỞ" valueColor={GREEN} />
            <IndicatorRow icon="navigate-circle-outline" label="Hướng đầu" value="PHÍA TRƯỚC" valueColor={GREEN} />
            <IndicatorRow icon="car-outline" label="Trạng thái" value={drivingLabel} valueColor={GREEN} />
            <IndicatorRow icon="speedometer-outline" label="Tốc độ" value={speedLabel} valueColor="#FFFFFF" isLast />
          </View>

          {/* Banner */}
          {(aiBanner?.type ?? data.bannerType) === 'safe' ? (
            <Pressable style={styles.safeBanner} accessibilityRole="button">
              <View style={styles.bannerIconSafe}>
                <Ionicons name="shield-checkmark-outline" size={20} color="#FFFFFF" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.bannerTitleSafe}>{aiBanner?.title ?? data.bannerTitle}</Text>
                <Text style={styles.bannerSubSafe}>{aiBanner?.sub ?? data.bannerSub}</Text>
              </View>
            </Pressable>
          ) : (
            <Pressable
              style={styles.warnBanner}
              accessibilityRole="button"
              onPress={() => router.push('/alerts/medium')}
            >
              <View style={styles.bannerIconWarn}>
                <Ionicons name="warning-outline" size={20} color="#2B1A00" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.bannerTitleWarn}>{aiBanner?.title ?? data.bannerTitle}</Text>
                <Text style={styles.bannerSubWarn}>{aiBanner?.sub ?? data.bannerSub}</Text>
              </View>
            </Pressable>
          )}

          <Pressable
            style={[styles.stopSessionButton, isStopping && { opacity: 0.5 }]}
            onPress={handleStopSession}
            disabled={isStopping}
          >
            <Ionicons name="stop-circle-outline" size={18} color="#FFFFFF" />
            <Text style={styles.stopSessionText}>
              {isStopping ? 'Đang dừng...' : 'Dừng phiên giám sát'}
            </Text>
          </Pressable>

          {/* Counters */}
          <View style={styles.counterCard}>
            <View style={[styles.counterCol, { borderRightColor: DIVIDER }]}>
              <Text style={styles.counterCaption}>Sự kiện buồn ngủ</Text>
              <View style={styles.counterBottomRow}>
                <Ionicons name="sad-outline" size={20} color="#FF3B30" style={{ marginRight: 10 }} />
                <Text style={styles.counterNum}>{data.counterLeft}</Text>
              </View>
            </View>
            <View style={styles.counterColLast}>
              <Text style={styles.counterCaption}>Sự kiện mất tập trung</Text>
              <View style={styles.counterBottomRow}>
                <Ionicons name="body-outline" size={20} color={ORANGE} style={{ marginRight: 10 }} />
                <Text style={styles.counterNum}>{data.counterRight}</Text>
              </View>
            </View>
          </View>
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

function IndicatorRow({
  icon,
  label,
  value,
  valueColor,
  isLast = false,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value: string;
  valueColor: string;
  isLast?: boolean;
}) {
  return (
    <View style={[styles.indicatorRow, !isLast && styles.indicatorRowBorder]}>
      <View style={styles.indicatorLeft}>
        <Ionicons name={icon} size={18} color={GREEN} />
        <Text style={styles.indicatorLabel}>{label}</Text>
      </View>
      <View style={styles.indicatorRight}>
        <Text style={[styles.indicatorValue, { color: valueColor }]}>{value}</Text>
        <Ionicons name="checkmark-circle" size={18} color={GREEN} style={{ marginLeft: 10 }} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: BG },
  root: { flex: 1, backgroundColor: BG, paddingHorizontal: 16 },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
  },
  titleRow: { flexDirection: 'row', alignItems: 'center' },
  titleGuardian: { color: '#FFFFFF', fontSize: 20, fontWeight: '700' },
  titleEye: { color: GREEN, fontSize: 20, fontWeight: '700' },
  body: { flex: 1, backgroundColor: BG },
  bodyContent: { paddingBottom: 24 },

  cameraCard: {
    backgroundColor: CARD,
    borderRadius: 14,
    padding: 14,
    marginTop: 8,
  },
  pillsRow: { flexDirection: 'row', justifyContent: 'space-between' },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: CARD_2,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.10)',
  },
  pillText: { color: '#C7C7CC', fontSize: 11, fontWeight: '600' },
  activeDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: GREEN, marginRight: 8 },
  driveModeRow: {
    flexDirection: 'row',
    marginTop: 12,
    gap: 8,
  },
  driveModeButton: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: CARD_2,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.10)',
  },
  driveModeButtonActive: {
    borderColor: GREEN,
    backgroundColor: 'rgba(76, 217, 100, 0.15)',
  },
  driveModeText: { color: '#FFFFFF', fontSize: 11, fontWeight: '700' },

  faceWrap: { alignItems: 'center', justifyContent: 'center', height: 170, marginTop: 8 },
  faceBox: {
    width: 92,
    height: 92,
    borderRadius: 10,
    borderWidth: 2,
    backgroundColor: 'rgba(255,255,255,0.04)',
  },
  faceLabel: { color: '#FFFFFF', fontSize: 11, fontWeight: '600', marginTop: 10, marginBottom: 6 },
  faceTrack: {
    height: 8,
    borderRadius: 5,
    backgroundColor: 'rgba(255,255,255,0.08)',
    overflow: 'hidden',
    flexDirection: 'row',
  },
  faceFill: { height: '100%', backgroundColor: GREEN, borderRadius: 5 },
  faceRest: { flex: 1, height: '100%', backgroundColor: 'rgba(255,255,255,0.20)' },

  autoLightBanner: {
    marginTop: 10,
    backgroundColor: 'rgba(59,130,246,0.18)',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: 'rgba(59,130,246,0.25)',
    flexDirection: 'row',
    alignItems: 'center',
  },
  autoLightTitle: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  autoLightSub: { color: 'rgba(255,255,255,0.72)', fontSize: 10, marginTop: 2 },

  scoreCard: {
    marginTop: 12,
    backgroundColor: CARD,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  scoreTitle: { color: '#FFFFFF', fontSize: 16, fontWeight: '800' },
  gaugeCenter: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gaugeValue: { color: '#FFFFFF', fontSize: 22, fontWeight: '800', lineHeight: 24 },
  gaugeSuffix: { color: MUTED, fontSize: 10, marginTop: 2 },

  indicatorCard: {
    marginTop: 12,
    backgroundColor: CARD,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  indicatorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
  },
  indicatorRowBorder: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: DIVIDER,
  },
  indicatorLeft: { flexDirection: 'row', alignItems: 'center' },
  indicatorLabel: { color: '#FFFFFF', fontSize: 13, fontWeight: '600', marginLeft: 10 },
  indicatorRight: { flexDirection: 'row', alignItems: 'center' },
  indicatorValue: { fontSize: 12, fontWeight: '800' },

  safeBanner: {
    marginTop: 12,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(76, 217, 100, 0.22)',
    borderWidth: 1,
    borderColor: 'rgba(76, 217, 100, 0.25)',
  },
  warnBanner: {
    marginTop: 12,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 149, 0, 0.26)',
    borderWidth: 1,
    borderColor: 'rgba(255, 149, 0, 0.25)',
  },
  bannerIconSafe: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: 'rgba(0,0,0,0.25)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  bannerIconWarn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  bannerTitleSafe: { color: '#FFFFFF', fontSize: 13, fontWeight: '800' },
  bannerSubSafe: { color: 'rgba(255,255,255,0.80)', fontSize: 11, marginTop: 2 },
  bannerTitleWarn: { color: '#2B1A00', fontSize: 13, fontWeight: '900' },
  bannerSubWarn: { color: 'rgba(43,26,0,0.75)', fontSize: 11, marginTop: 2 },

  stopSessionButton: {
    marginTop: 12,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 59, 48, 0.26)',
    borderWidth: 1,
    borderColor: 'rgba(255, 59, 48, 0.35)',
    gap: 8,
  },
  stopSessionText: { color: '#FFFFFF', fontSize: 12, fontWeight: '800' },

  counterCard: {
    marginTop: 12,
    backgroundColor: CARD,
    borderRadius: 14,
    paddingVertical: 10,
    flexDirection: 'row',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  counterCol: {
    flex: 1,
    paddingHorizontal: 14,
    borderRightWidth: StyleSheet.hairlineWidth,
  },
  counterColLast: { flex: 1, paddingHorizontal: 14 },
  counterCaption: { color: MUTED, fontSize: 11, fontWeight: '600' },
  counterBottomRow: { flexDirection: 'row', alignItems: 'center', marginTop: 10 },
  counterNum: { color: '#FFFFFF', fontSize: 18, fontWeight: '800' },
});
