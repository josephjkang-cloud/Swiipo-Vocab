import { useCallback, useMemo, useRef, useState } from 'react'
import { Text, View, StyleSheet, PanResponder, Animated } from 'react-native'
import { Shell, Panel, Btn, Meta } from './ui'
import { STRINGS } from '../lib/strings'
import {
  buildCloze,
  pickFoil,
  shufflePair,
  type AnswerResult,
  type VocabWord,
} from '../lib/srs'
import { getWordProgress, type AppState } from '../lib/storage'
import { playCorrect, playWrong } from '../lib/audio'
import { colors, type } from '../theme'

const THRESH = 56

type Advanced = {
  nuance?: { prompt: string; options: string[]; correctIndex: number }
  sat?: { passage: string; options: string[]; correctIndex: number }
}

export default function Game({
  queue,
  allWords,
  itemsByWord,
  state,
  muted,
  onAnswer,
}: {
  queue: VocabWord[]
  allWords: VocabWord[]
  itemsByWord: Record<string, Advanced>
  state: AppState
  muted: boolean
  onAnswer: (result: AnswerResult) => void
}) {
  const [feedback, setFeedback] = useState<{ ok: boolean; label: string } | null>(null)
  const [busy, setBusy] = useState(false)
  const current = queue[0]
  if (!current) return null

  const progress = getWordProgress(state, current.id)
  const stage = progress.stage || 1
  const advanced = itemsByWord[current.id]

  const resolve = (ok: boolean, result: AnswerResult, reveal?: string) => {
    if (busy) return
    setBusy(true)
    if (ok) playCorrect(muted)
    else playWrong(muted)
    setFeedback({ ok, label: ok ? STRINGS.correct : reveal || STRINGS.incorrect })
    setTimeout(() => {
      setFeedback(null)
      setBusy(false)
      onAnswer(result)
    }, 650)
  }

  if (stage >= 5 && advanced?.sat) {
    return (
      <ChoiceRound
        title="SAT context"
        prompt={advanced.sat.passage}
        options={advanced.sat.options}
        correctIndex={advanced.sat.correctIndex}
        busy={busy}
        feedback={feedback}
        onPick={(i) => {
          const ok = i === advanced.sat!.correctIndex
          resolve(ok, ok ? 'correct' : 'wrong', ok ? undefined : advanced.sat!.options[advanced.sat!.correctIndex])
        }}
      />
    )
  }

  if (stage >= 4 && advanced?.nuance) {
    return (
      <ChoiceRound
        title="Nuance"
        prompt={advanced.nuance.prompt}
        options={advanced.nuance.options}
        correctIndex={advanced.nuance.correctIndex}
        busy={busy}
        feedback={feedback}
        onPick={(i) => {
          const ok = i === advanced.nuance!.correctIndex
          resolve(
            ok,
            ok ? 'correct' : 'wrong',
            ok ? undefined : advanced.nuance!.options[advanced.nuance!.correctIndex],
          )
        }}
      />
    )
  }

  if (stage >= 3) {
    return (
      <ClozeRound
        word={current}
        allWords={allWords}
        busy={busy}
        feedback={feedback}
        onResolve={resolve}
      />
    )
  }

  return (
    <SwipeRound
      word={current}
      allWords={allWords}
      busy={busy}
      feedback={feedback}
      onResolve={resolve}
    />
  )
}

function Feedback({ feedback }: { feedback: { ok: boolean; label: string } | null }) {
  if (!feedback) return null
  return (
    <View style={[styles.flash, feedback.ok ? styles.flashGood : styles.flashBad]}>
      <Text style={styles.flashText}>{feedback.label}</Text>
    </View>
  )
}

function SwipeRound({
  word,
  allWords,
  busy,
  feedback,
  onResolve,
}: {
  word: VocabWord
  allWords: VocabWord[]
  busy: boolean
  feedback: { ok: boolean; label: string } | null
  onResolve: (ok: boolean, result: AnswerResult, reveal?: string) => void
}) {
  const pair = useMemo(() => {
    const foil = pickFoil(allWords, word.id)
    return shufflePair(word.definition, foil)
  }, [word, allWords])

  const pan = useRef(new Animated.ValueXY()).current
  const [hot, setHot] = useState<'left' | 'right' | 'down' | null>(null)

  const commit = useCallback(
    (choice: 'left' | 'right' | 'down') => {
      if (busy) return
      if (choice === 'down') {
        onResolve(false, 'dontknow', word.definition)
        return
      }
      const ok = choice === pair.correctSide
      onResolve(ok, ok ? 'correct' : 'wrong', ok ? undefined : word.definition)
    },
    [busy, onResolve, pair.correctSide, word.definition],
  )

  const responder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderMove: (_, g) => {
        pan.setValue({ x: g.dx, y: g.dy })
        if (g.dy > 40 && Math.abs(g.dy) >= Math.abs(g.dx)) setHot('down')
        else if (g.dx < -40) setHot('left')
        else if (g.dx > 40) setHot('right')
        else setHot(null)
      },
      onPanResponderRelease: (_, g) => {
        const { dx, dy } = g
        pan.setValue({ x: 0, y: 0 })
        setHot(null)
        if (dy > THRESH && Math.abs(dy) >= Math.abs(dx)) commit('down')
        else if (dx <= -THRESH) commit('left')
        else if (dx >= THRESH) commit('right')
      },
    }),
  ).current

  return (
    <Shell>
      <Feedback feedback={feedback} />
      <Meta style={{ textAlign: 'center' }}>Stage 2 · Swipe the meaning</Meta>
      <View style={styles.arena} {...responder.panHandlers}>
        <Text style={styles.word}>{word.display}</Text>
        <View style={styles.board}>
          <View style={[styles.pane, hot === 'left' && styles.paneHot]}>
            <Text style={styles.paneText}>{pair.left}</Text>
          </View>
          <View style={[styles.pane, hot === 'right' && styles.paneHot]}>
            <Text style={styles.paneText}>{pair.right}</Text>
          </View>
        </View>
        <View style={[styles.dontKnow, hot === 'down' && styles.dontKnowHot]}>
          <Text style={styles.dontKnowText}>↓ {STRINGS.dontKnow}</Text>
        </View>
        <Animated.View
          pointerEvents="none"
          style={[styles.ghost, { transform: pan.getTranslateTransform() }]}
        >
          <Text style={styles.ghostText}>SWIPE</Text>
        </Animated.View>
      </View>
      <Meta style={{ textAlign: 'center' }}>{STRINGS.swipeHint}</Meta>
    </Shell>
  )
}

function ClozeRound({
  word,
  allWords,
  busy,
  feedback,
  onResolve,
}: {
  word: VocabWord
  allWords: VocabWord[]
  busy: boolean
  feedback: { ok: boolean; label: string } | null
  onResolve: (ok: boolean, result: AnswerResult, reveal?: string) => void
}) {
  const cloze = useMemo(() => buildCloze(word), [word])
  const options = useMemo(() => {
    const foils = [...allWords]
      .filter((w) => w.id !== word.id)
      .sort(() => Math.random() - 0.5)
      .slice(0, 3)
      .map((w) => w.display)
    return [word.display, ...foils].sort(() => Math.random() - 0.5)
  }, [word, allWords])

  return (
    <Shell>
      <Feedback feedback={feedback} />
      <Meta style={{ textAlign: 'center' }}>Stage 3 · Fill the blank</Meta>
      <Panel style={{ flex: 1, justifyContent: 'center', gap: 12 }}>
        <Text style={styles.cloze}>{cloze}</Text>
        {options.map((opt) => (
          <Btn
            key={opt}
            label={opt}
            disabled={busy}
            onPress={() => {
              const ok = opt.toLowerCase() === word.display.toLowerCase()
              onResolve(ok, ok ? 'correct' : 'wrong', ok ? undefined : word.display)
            }}
          />
        ))}
        <Btn
          label={STRINGS.dontKnow}
          ghost
          disabled={busy}
          onPress={() => onResolve(false, 'dontknow', word.display)}
        />
      </Panel>
    </Shell>
  )
}

function ChoiceRound({
  title,
  prompt,
  options,
  busy,
  feedback,
  onPick,
}: {
  title: string
  prompt: string
  options: string[]
  correctIndex: number
  busy: boolean
  feedback: { ok: boolean; label: string } | null
  onPick: (i: number) => void
}) {
  return (
    <Shell>
      <Feedback feedback={feedback} />
      <Meta style={{ textAlign: 'center' }}>{title}</Meta>
      <Panel style={{ flex: 1, justifyContent: 'center', gap: 12 }}>
        <Text style={styles.cloze}>{prompt}</Text>
        {options.map((opt, i) => (
          <Btn key={`${opt}-${i}`} label={opt} disabled={busy} onPress={() => onPick(i)} />
        ))}
      </Panel>
    </Shell>
  )
}

const styles = StyleSheet.create({
  arena: { flex: 1, gap: 12, marginTop: 8 },
  word: {
    color: colors.ink,
    fontSize: type.hero,
    fontWeight: '700',
    textAlign: 'center',
  },
  board: { flexDirection: 'row', gap: 10, flex: 1, minHeight: 180 },
  pane: {
    flex: 1,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 16,
    padding: 12,
    backgroundColor: 'rgba(15,20,25,0.55)',
    justifyContent: 'center',
  },
  paneHot: { borderColor: colors.accent },
  paneText: {
    color: colors.ink,
    textAlign: 'center',
    fontSize: type.md,
    lineHeight: 26,
  },
  dontKnow: {
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.line,
    borderRadius: 14,
    padding: 14,
    alignItems: 'center',
  },
  dontKnowHot: { borderColor: colors.bad, backgroundColor: 'rgba(196,92,74,0.12)' },
  dontKnowText: { color: colors.inkDim, fontSize: type.md },
  ghost: {
    position: 'absolute',
    top: '42%',
    left: '50%',
    marginLeft: -36,
    marginTop: -36,
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: 2,
    borderColor: colors.accent,
    backgroundColor: 'rgba(232,165,75,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ghostText: {
    color: colors.accent,
    fontWeight: '800',
    fontSize: type.xs,
    letterSpacing: 1,
  },
  cloze: {
    color: colors.ink,
    fontSize: type.lg,
    lineHeight: 30,
    textAlign: 'center',
  },
  flash: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  flashGood: { backgroundColor: 'rgba(61,155,110,0.4)' },
  flashBad: { backgroundColor: 'rgba(196,92,74,0.42)' },
  flashText: {
    color: colors.ink,
    fontSize: type.xxl,
    fontWeight: '700',
  },
})
