import { useEffect, useRef, useState } from 'react'
import { Text, View, StyleSheet } from 'react-native'
import { Shell, Panel, Btn, Meta } from './ui'
import { STRINGS } from '../lib/strings'
import { playTick, playReveal } from '../lib/audio'
import type { VocabWord } from '../lib/srs'
import { colors, type } from '../theme'

export default function IntroFlash({
  words,
  revealMs,
  beatMs,
  muted,
  onDone,
  onSkip,
}: {
  words: VocabWord[]
  revealMs: number
  beatMs: number
  muted: boolean
  onDone: () => void
  onSkip: () => void
}) {
  const [index, setIndex] = useState(0)
  const [showDef, setShowDef] = useState(false)
  const [paused, setPaused] = useState(false)
  const onDoneRef = useRef(onDone)
  onDoneRef.current = onDone
  const word = words[index]

  useEffect(() => {
    if (!word || paused) return
    setShowDef(false)
    playTick(muted)
    const revealTimer = setTimeout(() => {
      setShowDef(true)
      playReveal(muted)
    }, revealMs)
    const nextTimer = setTimeout(() => {
      if (index >= words.length - 1) onDoneRef.current()
      else setIndex((i) => i + 1)
    }, beatMs)
    return () => {
      clearTimeout(revealTimer)
      clearTimeout(nextTimer)
    }
  }, [index, paused, word, revealMs, beatMs, muted, words.length])

  if (!word) return null

  return (
    <Shell>
      <View style={styles.row}>
        <Btn
          label={paused ? STRINGS.introResume : STRINGS.introPause}
          ghost
          onPress={() => setPaused((p) => !p)}
        />
        <Btn label={STRINGS.introSkip} ghost onPress={onSkip} />
      </View>
      <Panel style={styles.stage}>
        <Meta style={styles.counter}>
          Intro {index + 1} / {words.length}
        </Meta>

        {/* Absolutely positioned so definition cannot push the word */}
        <View style={styles.wordAnchor} pointerEvents="none">
          <Text style={styles.word}>{word.display}</Text>
        </View>

        <View style={styles.defAnchor} pointerEvents="none">
          {showDef ? (
            <>
              <Text style={styles.def}>{word.definition}</Text>
              <Text style={styles.ex}>{word.example}</Text>
            </>
          ) : null}
        </View>
      </Panel>
    </Shell>
  )
}

const WORD_TOP = 110
const DEF_TOP = 190

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12, gap: 8 },
  stage: {
    flex: 1,
    position: 'relative',
    overflow: 'hidden',
  },
  counter: {
    position: 'absolute',
    top: 16,
    left: 0,
    right: 0,
    textAlign: 'center',
    zIndex: 2,
  },
  wordAnchor: {
    position: 'absolute',
    top: WORD_TOP,
    left: 12,
    right: 12,
    alignItems: 'center',
  },
  word: {
    color: colors.ink,
    fontSize: type.display,
    fontWeight: '700',
    textAlign: 'center',
    lineHeight: 56,
  },
  defAnchor: {
    position: 'absolute',
    top: DEF_TOP,
    left: 12,
    right: 12,
    alignItems: 'center',
    gap: 10,
  },
  def: {
    color: colors.ink,
    fontSize: type.lg,
    textAlign: 'center',
    lineHeight: 30,
  },
  ex: {
    color: colors.inkDim,
    fontStyle: 'italic',
    textAlign: 'center',
    fontSize: type.md,
    lineHeight: 26,
  },
})
