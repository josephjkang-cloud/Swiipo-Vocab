import { Text, View, StyleSheet } from 'react-native'
import { Shell, Brand, Btn, Meta } from './ui'
import { STRINGS } from '../lib/strings'
import { formatDuration } from '../lib/srs'
import { colors, type } from '../theme'

export default function Summary({
  wrongs,
  bestWrongs,
  elapsedMs,
  lockedUntil,
  now,
  onHome,
}: {
  wrongs: number
  bestWrongs: number | null
  elapsedMs: number
  lockedUntil: number
  now: number
  onHome: () => void
}) {
  const unlockIn = Math.max(0, lockedUntil - now)
  return (
    <Shell>
      <Brand subtitle="Efficiency = fewer misses to clear the list." />
      <Text style={styles.title}>{STRINGS.summaryTitle}</Text>
      <View style={styles.grid}>
        <Stat label={STRINGS.wrongsLabel} value={String(wrongs)} />
        <Stat label="Time" value={formatDuration(elapsedMs)} />
        <Stat label={STRINGS.bestLabel} value={bestWrongs == null ? '—' : String(bestWrongs)} />
        <Stat label={STRINGS.nextUnlock} value={formatDuration(unlockIn)} />
      </View>
      <Btn label={STRINGS.backHome} primary onPress={onHome} />
    </Shell>
  )
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.stat}>
      <Meta>{label}</Meta>
      <Text style={styles.value}>{value}</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  title: {
    color: colors.ink,
    fontSize: type.xxl,
    fontWeight: '700',
    marginBottom: 14,
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 18 },
  stat: {
    width: '47%',
    backgroundColor: 'rgba(15,20,25,0.45)',
    borderRadius: 14,
    padding: 12,
  },
  value: {
    color: colors.ink,
    fontSize: type.xl,
    fontWeight: '700',
    marginTop: 4,
  },
})
