import { Component, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { Text, View, ActivityIndicator, StyleSheet, ScrollView } from 'react-native'
import { StatusBar } from 'expo-status-bar'
import { SafeAreaProvider } from 'react-native-safe-area-context'

import Home from './src/components/Home'
import IntroFlash from './src/components/IntroFlash'
import Deselect from './src/components/Deselect'
import Game from './src/components/Game'
import Summary from './src/components/Summary'
import SettingsScreen from './src/components/Settings'
import {
  loadState,
  saveState,
  getWordProgress,
  isWordDue,
  getListMeta,
  defaultState,
  type AppState,
} from './src/lib/storage'
import { nextProgress, type VocabWord } from './src/lib/srs'
import { colors, type } from './src/theme'

import wordsData from './src/data/words.json'
import listsData from './src/data/lists.json'
import advancedData from './src/data/items/advanced.json'
import lessonsById from './src/data/lessonsById.json'

const SCREENS = {
  HOME: 'home',
  INTRO: 'intro',
  DESELECT: 'deselect',
  GAME: 'game',
  SUMMARY: 'summary',
  SETTINGS: 'settings',
} as const

type Screen = (typeof SCREENS)[keyof typeof SCREENS]

class ErrorBoundary extends Component<
  { children: ReactNode },
  { error: Error | null }
> {
  state = { error: null as Error | null }

  static getDerivedStateFromError(error: Error) {
    return { error }
  }

  render() {
    if (this.state.error) {
      return (
        <View style={styles.boot}>
          <Text style={styles.errorTitle}>Something went wrong</Text>
          <ScrollView style={{ maxHeight: 240, paddingHorizontal: 16 }}>
            <Text style={styles.errorBody}>{this.state.error.message}</Text>
          </ScrollView>
        </View>
      )
    }
    return this.props.children
  }
}

function AppInner() {
  const [ready, setReady] = useState(false)
  const [screen, setScreen] = useState<Screen>(SCREENS.HOME)
  const [state, setState] = useState<AppState>(defaultState())
  const [now, setNow] = useState(Date.now())
  const words = wordsData as VocabWord[]
  const listsIndex = listsData as {
    id: string
    title: string
    subtitle: string
    count: number
  }[]
  const itemsByWord = advancedData as Record<
    string,
    {
      nuance?: { prompt: string; options: string[]; correctIndex: number }
      sat?: { passage: string; options: string[]; correctIndex: number }
    }
  >
  const [activeList, setActiveList] = useState<{
    id: string
    title: string
    subtitle: string
    wordIds: string[]
  } | null>(null)
  const [sessionWords, setSessionWords] = useState<VocabWord[]>([])
  const [knownIds, setKnownIds] = useState<string[]>([])
  const [queue, setQueue] = useState<VocabWord[]>([])
  const [wrongs, setWrongs] = useState(0)
  const [startedAt, setStartedAt] = useState(0)
  const [summary, setSummary] = useState<{
    wrongs: number
    bestWrongs: number | null
    elapsedMs: number
    lockedUntil: number
  } | null>(null)

  const wordsById = useMemo(
    () => Object.fromEntries(words.map((w) => [w.id, w])),
    [words],
  )

  useEffect(() => {
    loadState()
      .then((s) => {
        setState(s)
        setReady(true)
      })
      .catch((err) => {
        console.warn(err)
        setReady(true)
      })
  }, [])

  useEffect(() => {
    if (!ready) return
    void saveState(state)
  }, [state, ready])

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(t)
  }, [])

  const dueCount = useMemo(() => {
    return words.filter((w) => {
      const p = state.words[w.id]
      return p && p.dueAt > 0 && p.dueAt <= now
    }).length
  }, [words, state.words, now])

  const patchState = useCallback((updater: AppState | ((prev: AppState) => AppState)) => {
    setState((prev) => (typeof updater === 'function' ? updater(prev) : updater))
  }, [])

  const loadList = (listId: string) => {
    const lesson = (
      lessonsById as Record<
        string,
        { id: string; title: string; subtitle: string; wordIds: string[] }
      >
    )[listId]
    if (!lesson) return
    const lessonWords = lesson.wordIds.map((id) => wordsById[id]).filter(Boolean)
    setActiveList(lesson)
    setSessionWords(lessonWords)
    setKnownIds(getListMeta(state, listId).knownIds || [])
    setWrongs(0)
    setStartedAt(Date.now())
    setScreen(SCREENS.INTRO)
  }

  const startGame = () => {
    if (!activeList) return
    const active = sessionWords.filter((w) => !knownIds.includes(w.id))
    const due: VocabWord[] = []
    const rest: VocabWord[] = []
    for (const w of active) {
      if (isWordDue(state, w.id) || !state.words[w.id]) due.push(w)
      else rest.push(w)
    }
    setQueue([...due, ...rest].slice(0, 12))
    patchState((prev) => ({
      ...prev,
      lists: {
        ...prev.lists,
        [activeList.id]: { ...getListMeta(prev, activeList.id), knownIds },
      },
    }))
    setScreen(SCREENS.GAME)
  }

  const finishSession = (finalWrongs: number) => {
    if (!activeList) return
    const lockedUntil = Date.now() + state.settings.cooldownMinutes * 60 * 1000
    const prevMeta = getListMeta(state, activeList.id)
    const best =
      prevMeta.bestWrongs == null
        ? finalWrongs
        : Math.min(prevMeta.bestWrongs, finalWrongs)

    patchState((prev) => ({
      ...prev,
      lists: {
        ...prev.lists,
        [activeList.id]: {
          ...getListMeta(prev, activeList.id),
          lockedUntil,
          lastWrongs: finalWrongs,
          bestWrongs: best,
          knownIds,
        },
      },
    }))

    void import('./src/lib/notifications').then((mod) =>
      mod.scheduleLessonUnlock(activeList.id, activeList.title, lockedUntil),
    )

    setSummary({
      wrongs: finalWrongs,
      bestWrongs: best,
      elapsedMs: Date.now() - startedAt,
      lockedUntil,
    })
    setScreen(SCREENS.SUMMARY)
  }

  const onAnswer = (result: 'correct' | 'wrong' | 'dontknow') => {
    const current = queue[0]
    if (!current) return
    const prev = getWordProgress(state, current.id)
    const next = nextProgress(prev, result)
    const nextWrongs = result !== 'correct' ? wrongs + 1 : wrongs

    patchState((s) => ({
      ...s,
      words: { ...s.words, [current.id]: next },
    }))
    if (result !== 'correct') setWrongs(nextWrongs)

    setQueue((q) => {
      const [, ...rest] = q
      if (result === 'correct') {
        if (rest.length === 0) setTimeout(() => finishSession(nextWrongs), 0)
        return rest
      }
      const again = [...rest, current]
      if (again.length === 0) setTimeout(() => finishSession(nextWrongs), 0)
      return again
    })
  }

  if (!ready) {
    return (
      <View style={styles.boot}>
        <ActivityIndicator color={colors.accent} />
        <Text style={styles.bootText}>Loading vocabulary…</Text>
      </View>
    )
  }

  let body = (
    <Home
      lists={listsIndex}
      state={state}
      now={now}
      dueCount={dueCount}
      onStartList={loadList}
      onOpenSettings={() => setScreen(SCREENS.SETTINGS)}
    />
  )

  if (screen === SCREENS.SETTINGS) {
    body = (
      <SettingsScreen
        settings={state.settings}
        onChange={(settings) => patchState((s) => ({ ...s, settings }))}
        onBack={() => setScreen(SCREENS.HOME)}
      />
    )
  } else if (screen === SCREENS.INTRO) {
    body = (
      <IntroFlash
        words={sessionWords}
        revealMs={state.settings.introRevealMs}
        beatMs={state.settings.introBeatMs}
        muted={state.settings.muted}
        onDone={() => setScreen(SCREENS.DESELECT)}
        onSkip={() => setScreen(SCREENS.DESELECT)}
      />
    )
  } else if (screen === SCREENS.DESELECT) {
    body = (
      <Deselect
        words={sessionWords}
        knownIds={knownIds}
        onToggle={(id) =>
          setKnownIds((prev) =>
            prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
          )
        }
        onStart={startGame}
      />
    )
  } else if (screen === SCREENS.GAME) {
    body = (
      <Game
        queue={queue}
        allWords={words}
        itemsByWord={itemsByWord}
        state={state}
        muted={state.settings.muted}
        onAnswer={onAnswer}
      />
    )
  } else if (screen === SCREENS.SUMMARY && summary) {
    body = (
      <Summary
        {...summary}
        now={now}
        onHome={() => {
          setActiveList(null)
          setScreen(SCREENS.HOME)
        }}
      />
    )
  }

  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      {body}
    </SafeAreaProvider>
  )
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppInner />
    </ErrorBoundary>
  )
}

const styles = StyleSheet.create({
  boot: {
    flex: 1,
    backgroundColor: colors.bg0,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    padding: 16,
  },
  bootText: { color: colors.inkDim, fontSize: type.md },
  errorTitle: {
    color: colors.bad,
    fontSize: type.xl,
    fontWeight: '700',
    marginBottom: 8,
  },
  errorBody: { color: colors.ink, fontSize: type.sm, lineHeight: 22 },
})
