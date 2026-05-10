import { Ionicons } from '@expo/vector-icons';
import React, { useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Svg, { Circle as SvgCircle, G as SvgG } from 'react-native-svg';
import { SafeAreaView } from 'react-native-safe-area-context';

type VehicleDrivingState = 'running' | 'decelerating' | 'stopped';

const BG = '#000000';
const CARD = '#1C1C1E';
const GREEN = '#4CAF50';
const RED_BRIGHT = '#FF0000';
const RED_DARK_FILL = '#1A0505';
const RED_BORDER = '#E53935';
const YELLOW_STATE = '#FFCC00';
const BLUE_STATE = '#0A84FF';
const AI_BULB = '#FFD60A';
const MUTED = '#8E8E93';
const DIVIDER = 'rgba(255,255,255,0.08)';
const CARD_BORDER = 'rgba(255,255,255,0.22)';
const MONITOR_PILL_BG = '#2C2C2E';

function GuardianEyeTitle() {
  return (
    <View style={styles.titleRow}>
      <Text style={styles.titleGuardian}>Guardian</Text>
      <Text style={styles.titleEye}>Eye</Text>
    </View>
  );
}

const GAUGE_TRACK = '#333333';
const GAUGE_MAX_KMH = 80;

function SpeedGaugeDonut({
  speed,
  accentColor,
  size = 128,
}: {
  speed: number;
  accentColor: string;
  size?: number;
}) {
  const stroke = 12;
  const r = (size - stroke) / 2;
  const cx = size / 2;
  const cy = size / 2;
  const c = 2 * Math.PI * r;
  const progress = Math.min(Math.max(speed / GAUGE_MAX_KMH, 0), 1);
  const arcLen = progress * c;
  const gap = Math.max(c - arcLen, 0.001);

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={{ position: 'absolute' }}>
        <SvgG transform={`rotate(-90 ${cx} ${cy})`}>
          <SvgCircle
            cx={cx}
            cy={cy}
            r={r}
            fill="none"
            stroke={GAUGE_TRACK}
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={`${c} ${c}`}
          />
          {speed > 0 ? (
            <SvgCircle
              cx={cx}
              cy={cy}
              r={r}
              fill="none"
              stroke={accentColor}
              strokeWidth={stroke}
              strokeLinecap="round"
              strokeDasharray={`${arcLen} ${gap}`}
            />
          ) : (
            <SvgCircle
              cx={cx}
              cy={cy}
              r={r}
              fill="none"
              stroke={accentColor}
              strokeWidth={stroke}
              strokeLinecap="round"
              strokeOpacity={0.35}
              strokeDasharray={`${c * 0.12} ${c * 0.88}`}
            />
          )}
        </SvgG>
      </Svg>
      <Text style={[styles.gaugeSpeed, { color: accentColor }]}>{speed}</Text>
      <Text style={[styles.gaugeUnit, { color: accentColor }]}>Km</Text>
    </View>
  );
}

export default function HomeScreen() {
  const [driveState, setDriveState] = useState<VehicleDrivingState>('running');

  const stateConfig = useMemo(() => {
    const map = {
      running: {
        statusLabel: 'ĐANG LÁI',
        speedKmh: 40,
        accent: GREEN,
      },
      decelerating: {
        statusLabel: 'GIẢM TỐC',
        speedKmh: 15,
        accent: YELLOW_STATE,
      },
      stopped: {
        statusLabel: 'ĐANG DỪNG',
        speedKmh: 0,
        accent: BLUE_STATE,
      },
    } as const;
    return map[driveState];
  }, [driveState]);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <StatusBar barStyle="light-content" backgroundColor={BG} />
      <View style={styles.root}>
        <View style={styles.header}>
          <Pressable hitSlop={12} accessibilityRole="button">
            <Ionicons name="menu-outline" size={26} color="#FFFFFF" />
          </Pressable>
          <GuardianEyeTitle />
          <Pressable hitSlop={12} accessibilityRole="button">
            <Ionicons name="settings-outline" size={24} color="#FFFFFF" />
          </Pressable>
        </View>

        <View style={styles.monitorPill}>
          <View style={styles.monitorDot} />
          <Text style={styles.monitorText}>Đang giám sát</Text>
        </View>

        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <View style={[styles.card, styles.cardBordered]}>
            <Text style={styles.cardTitle}>Trạng thái hiện tại</Text>
            <StatusRow icon="person-outline" label="Tài xế" value="Nguyễn Văn A" />
            <StatusRow icon="car-outline" label="Phương tiện" value="CAR-001" />
            <StatusRow
              icon="checkmark-circle-outline"
              label="Trạng thái"
              value={stateConfig.statusLabel}
              valueBold
              valueColor={stateConfig.accent}
            />
            <StatusRow
              icon="speedometer-outline"
              label="Tốc độ"
              value={`${stateConfig.speedKmh} km/h`}
              valueColor={stateConfig.accent}
            />
            <StatusRow
              icon="time-outline"
              label="Thời gian giám sát"
              value="00:45:32"
              isLast
            />

            <Pressable style={styles.stopBtn} accessibilityRole="button">
              <Text style={styles.stopBtnText}>DỪNG</Text>
            </Pressable>
          </View>

          <View style={[styles.card, styles.cardBordered]}>
            <Text style={styles.scoreTitle}>Điểm an toàn</Text>
            <View style={styles.scoreValueRow}>
              <Text style={styles.scoreBig}>92</Text>
              <Text style={styles.scoreSuffix}>/100</Text>
            </View>
            <View style={styles.progressTrack}>
              <View style={[styles.progressFill, { width: '92%' }]} />
            </View>
            <View style={styles.scaleRow}>
              <Text style={styles.scaleText}>0</Text>
              <Text style={styles.scaleText}>50</Text>
              <Text style={styles.scaleText}>100</Text>
            </View>
          </View>

          <View style={[styles.detailCard, styles.cardBordered]}>
            <View style={styles.detailColumns}>
              <View style={[styles.detailCol, styles.detailColLeft]}>
                <Text style={[styles.detailColHeading, styles.detailColHeadingLeft]}>TRẠNG THÁI</Text>
                <MiniStateCard
                  icon="car-outline"
                  iconColor={GREEN}
                  dotColor={GREEN}
                  title="XE ĐANG CHẠY"
                  subtitle="Hệ thống đang ghi nhận"
                  selected={driveState === 'running'}
                  onSelect={() => setDriveState('running')}
                />
                <MiniStateCard
                  icon="speedometer-outline"
                  iconColor={YELLOW_STATE}
                  dotColor={YELLOW_STATE}
                  title="XE GIẢM TỐC"
                  subtitle="Hãy chú ý quan sát"
                  selected={driveState === 'decelerating'}
                  onSelect={() => setDriveState('decelerating')}
                />
                <MiniStateCard
                  icon="pause-outline"
                  iconColor={BLUE_STATE}
                  dotColor={BLUE_STATE}
                  title="XE ĐANG DỪNG"
                  subtitle="Vui lòng nghỉ ngơi"
                  selected={driveState === 'stopped'}
                  onSelect={() => setDriveState('stopped')}
                />
              </View>
              <View style={[styles.detailCol, styles.detailColRight]}>
                <Text style={styles.detailColHeading}>TỐC ĐỘ</Text>
                <View style={styles.gaugeWrap}>
                  <SpeedGaugeDonut
                    speed={stateConfig.speedKmh}
                    accentColor={stateConfig.accent}
                  />
                </View>
              </View>
            </View>
          </View>

          <View style={[styles.aiCard, styles.cardBordered]}>
            <View style={styles.aiRow}>
              <Ionicons name="bulb-outline" size={24} color={AI_BULB} />
              <View style={styles.aiTextCol}>
                <Text style={styles.aiTitle}>AI Gợi ý cho bạn</Text>
                <Text style={styles.aiBody}>
                  Bạn nên nghỉ ngơi sau 2 giờ lái xe liên tục. Hãy dừng xe và thư giãn.
                </Text>
              </View>
            </View>
          </View>
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

function MiniStateCard({
  icon,
  iconColor,
  dotColor,
  title,
  subtitle,
  selected,
  onSelect,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  iconColor: string;
  dotColor: string;
  title: string;
  subtitle: string;
  selected: boolean;
  onSelect: () => void;
}) {
  return (
    <Pressable
      onPress={onSelect}
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ selected }}
      style={({ pressed }) => [
        styles.miniState,
        selected && [
          styles.miniStateSelected,
          { borderColor: dotColor },
        ],
        pressed && styles.miniStatePressed,
      ]}
    >
      <View style={styles.miniStateTop}>
        <Ionicons name={icon} size={18} color={iconColor} />
        <View style={[styles.miniStateDot, { backgroundColor: dotColor }]} />
      </View>
      <Text style={styles.miniStateTitle}>{title}</Text>
      <Text style={styles.miniStateSub} numberOfLines={2}>
        {subtitle}
      </Text>
    </Pressable>
  );
}

function StatusRow({
  icon,
  label,
  value,
  valueColor = '#FFFFFF',
  valueBold = false,
  isLast = false,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value: string;
  valueColor?: string;
  valueBold?: boolean;
  isLast?: boolean;
}) {
  return (
    <View style={[styles.statusRow, !isLast && styles.statusRowBorder]}>
      <Ionicons name={icon} size={20} color={MUTED} />
      <Text style={styles.statusLabel}>{label}</Text>
      <Text
        style={[
          styles.statusValue,
          { color: valueColor },
          valueBold && styles.statusValueBold,
        ]}
      >
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: BG,
  },
  root: {
    flex: 1,
    backgroundColor: BG,
    paddingHorizontal: 16,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  titleGuardian: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '700',
  },
  titleEye: {
    color: GREEN,
    fontSize: 20,
    fontWeight: '700',
  },
  monitorPill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: MONITOR_PILL_BG,
    marginBottom: 12,
  },
  monitorDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: GREEN,
    marginRight: 8,
  },
  monitorText: {
    color: GREEN,
    fontSize: 13,
    fontWeight: '600',
  },
  scroll: {
    flex: 1,
    backgroundColor: BG,
  },
  scrollContent: {
    paddingBottom: 24,
    flexGrow: 1,
  },
  card: {
    backgroundColor: CARD,
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  detailCard: {
    backgroundColor: CARD,
    borderRadius: 12,
    padding: 14,
    marginBottom: 16,
  },
  cardBordered: {
    borderWidth: 1,
    borderColor: CARD_BORDER,
  },
  aiCard: {
    backgroundColor: CARD,
    borderRadius: 12,
    padding: 16,
    marginBottom: 8,
  },
  cardTitle: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 16,
    marginBottom: 12,
  },
  scoreTitle: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 16,
    marginBottom: 8,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
  },
  statusRowBorder: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: DIVIDER,
  },
  statusLabel: {
    color: MUTED,
    fontSize: 13,
    marginLeft: 10,
    width: 130,
  },
  statusValue: {
    flex: 1,
    textAlign: 'right',
    fontSize: 14,
    fontWeight: '600',
  },
  statusValueBold: {
    fontWeight: '800',
  },
  stopBtn: {
    marginTop: 16,
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: RED_BORDER,
    backgroundColor: RED_DARK_FILL,
    alignItems: 'center',
  },
  stopBtnText: {
    color: RED_BRIGHT,
    fontWeight: '800',
    fontSize: 16,
    letterSpacing: 2,
  },
  scoreValueRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginBottom: 8,
  },
  scoreBig: {
    color: GREEN,
    fontSize: 34,
    fontWeight: '800',
  },
  scoreSuffix: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '500',
    marginLeft: 4,
  },
  progressTrack: {
    height: 10,
    borderRadius: 999,
    backgroundColor: '#333333',
    overflow: 'hidden',
    marginBottom: 6,
  },
  progressFill: {
    height: '100%',
    borderRadius: 999,
    backgroundColor: GREEN,
  },
  scaleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  scaleText: {
    color: MUTED,
    fontSize: 11,
  },
  detailColumns: {
    flexDirection: 'row',
    alignItems: 'stretch',
  },
  detailCol: {
    flex: 1,
  },
  detailColLeft: {
    paddingRight: 10,
    borderRightWidth: StyleSheet.hairlineWidth,
    borderRightColor: DIVIDER,
  },
  detailColRight: {
    paddingLeft: 10,
    alignItems: 'center',
  },
  detailColHeading: {
    color: MUTED,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.5,
    marginBottom: 10,
    textAlign: 'center',
  },
  detailColHeadingLeft: {
    textAlign: 'left',
  },
  miniState: {
    backgroundColor: 'rgba(0,0,0,0.25)',
    borderRadius: 10,
    padding: 10,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
  },
  miniStateSelected: {
    borderWidth: 2,
    backgroundColor: 'rgba(255,255,255,0.06)',
  },
  miniStatePressed: {
    opacity: 0.88,
  },
  miniStateTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  miniStateDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  miniStateTitle: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
    marginBottom: 4,
  },
  miniStateSub: {
    color: MUTED,
    fontSize: 10,
    lineHeight: 14,
  },
  gaugeWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
    minHeight: 140,
  },
  gaugeSpeed: {
    fontSize: 28,
    fontWeight: '800',
    marginTop: 4,
  },
  gaugeUnit: {
    fontSize: 11,
    fontWeight: '700',
    marginTop: 0,
    opacity: 0.92,
    letterSpacing: 0.3,
  },
  aiRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  aiTextCol: {
    marginLeft: 12,
    flex: 1,
  },
  aiTitle: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
    marginBottom: 6,
  },
  aiBody: {
    color: MUTED,
    fontSize: 13,
    lineHeight: 19,
  },
});
