import { Text, View, StyleSheet, Pressable } from 'react-native'
import { Shell, Brand, Panel, Btn, Meta, ScrollView } from './ui'
import { STRINGS } from '../lib/strings'
import type { VocabWord } from '../lib/srs'
import { colors, type } from '../theme'

export default function Deselect({
  words,
  knownIds,
  onToggle,
  onStart,
}: {
  words: VocabWord[]
  knownIds: string[]
  onToggle: (id: string) => void
  onStart: () => void
}) {
  const activeCount = words.length - knownIds.length
  const sessionCount = Math.min(12, activeCount)

  return (
    <Shell>
      <Brand subtitle={STRINGS.deselectHint} />
      <Text style={styles.title}>{STRINGS.deselectTitle}</Text>
      <Panel style={{ flex: 1, paddingVertical: 4 }}>
        <ScrollView>
          {words.map((w) => {
            const known = knownIds.includes(w.id)
            const checked = !known
            return (
              <Pressable key={w.id} onPress={() => onToggle(w.id)} style={styles.row}>
                <View style={[styles.box, checked && styles.boxOn]}>
                  {checked ? <Text style={styles.check}>✓</Text> : null}
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.word}>{w.display}</Text>
                  <Meta>{w.definition}</Meta>
                </View>
              </Pressable>
            )
          })}
        </ScrollView>
      </Panel>
      <Meta style={{ textAlign: 'center', marginVertical: 8 }}>
        Sessions use up to 12 words (~3–5 min).
      </Meta>
      <Btn
        label={`${STRINGS.startGame} (${sessionCount})`}
        primary
        disabled={sessionCount === 0}
        onPress={onStart}
      />
    </Shell>
  )
}

const styles = StyleSheet.create({
  title: {
    color: colors.ink,
    fontSize: type.xl,
    fontWeight: '700',
    marginBottom: 10,
  },
  row: {
    flexDirection: 'row',
    gap: 10,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  box: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: colors.line,
    marginTop: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  boxOn: { backgroundColor: colors.accent, borderColor: colors.accent },
  check: { color: '#1a1208', fontWeight: '800', fontSize: type.xs },
  word: { color: colors.ink, fontWeight: '700', fontSize: type.md },
})
