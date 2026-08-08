import { useCallback, useEffect, useMemo, useState } from 'react'
import Home from './components/Home.jsx'
import IntroFlash from './components/IntroFlash.jsx'
import Deselect from './components/Deselect.jsx'
import Game from './components/Game.jsx'
import Summary from './components/Summary.jsx'
import Settings from './components/Settings.jsx'
import {
  loadState,
  saveState,
  getWordProgress,
  isWordDue,
  getListMeta,
} from './lib/storage'
import { nextProgress } from './lib/srs'

const SCREENS = {
  HOME: 'home',
  INTRO: 'intro',
  DESELECT: 'deselect',
  GAME: 'game',
  SUMMARY: 'summary',
  SETTINGS: 'settings',
}

export default function App() {
  const [screen, setScreen] = useState(SCREENS.HOME)
  const [state, setState] = useState(() => loadState())
  const [now, setNow] = useState(Date.now())
  const [listsIndex, setListsIndex] = useState([])
  const [words, setWords] = useState([])
  const [itemsByWord, setItemsByWord] = useState({})
  const [activeList, setActiveList] = useState(null)
  const [sessionWords, setSessionWords] = useState([])
  const [knownIds, setKnownIds] = useState([])
  const [queue, setQueue] = useState([])
  const [cleared, setCleared] = useState(new Set())
  const [wrongs, setWrongs] = useState(0)
  const [startedAt, setStartedAt] = useState(0)
  const [summary, setSummary] = useState(null)

  const wordsById = useMemo(() => {
    const map = Object.fromEntries(words.map((w) => [w.id, w]))
    return map
  }, [words])

  useEffect(() => {
    Promise.all([
      fetch('/data/words.json').then((r) => {
        if (!r.ok) throw new Error('words')
        return r.json()
      }),
      fetch('/data/lists.json').then((r) => {
        if (!r.ok) throw new Error('lists')
        return r.json()
      }),
      fetch('/data/items/advanced.json').then((r) => {
        if (!r.ok) throw new Error('items')
        return r.json()
      }),
    ])
      .then(([w, lists, items]) => {
        setWords(w)
        setListsIndex(lists)
        setItemsByWord(items)
      })
      .catch((err) => {
        console.error('Failed to load vocabulary data', err)
      })
  }, [])

  useEffect(() => {
    saveState(state)
  }, [state])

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

  const patchState = useCallback((updater) => {
    setState((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater
      return next
    })
  }, [])

  const loadList = async (listId) => {
    const res = await fetch(`/data/lists/${listId}.json`)
    const lesson = await res.json()
    const lessonWords = lesson.wordIds
      .map((id) => wordsById[id])
      .filter(Boolean)
    setActiveList(lesson)
    setSessionWords(lessonWords)
    const meta = getListMeta(state, listId)
    setKnownIds(meta.knownIds || [])
    setWrongs(0)
    setCleared(new Set())
    setStartedAt(Date.now())
    setScreen(SCREENS.INTRO)
  }

  const toggleKnown = (id) => {
    setKnownIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    )
  }

  const startGame = () => {
    const active = sessionWords.filter((w) => !knownIds.includes(w.id))
    // Prefer due words first, then the rest — keep sessions short
    const due = []
    const rest = []
    for (const w of active) {
      if (isWordDue(state, w.id, Date.now()) || !state.words[w.id]) due.push(w)
      else rest.push(w)
    }
    const capped = [...due, ...rest].slice(0, 12)
    setQueue(capped)
    patchState((prev) => ({
      ...prev,
      lists: {
        ...prev.lists,
        [activeList.id]: {
          ...getListMeta(prev, activeList.id),
          knownIds,
        },
      },
    }))
    setScreen(SCREENS.GAME)
  }

  const finishSession = (finalWrongs) => {
    const lockedUntil =
      Date.now() + state.settings.cooldownMinutes * 60 * 1000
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

    setSummary({
      wrongs: finalWrongs,
      bestWrongs: best,
      elapsedMs: Date.now() - startedAt,
      lockedUntil,
    })
    setScreen(SCREENS.SUMMARY)
  }

  const onAnswer = (result) => {
    const current = queue[0]
    if (!current) return

    const prev = getWordProgress(state, current.id)
    const next = nextProgress(prev, result, Date.now())
    const nextWrongs = result !== 'correct' ? wrongs + 1 : wrongs

    patchState((s) => ({
      ...s,
      words: {
        ...s.words,
        [current.id]: next,
      },
    }))

    if (result !== 'correct') setWrongs(nextWrongs)
    if (result === 'correct') {
      setCleared((c) => new Set(c).add(current.id))
    }

    // Re-queue misses at end; remove clears
    setQueue((q) => {
      const [, ...rest] = q
      if (result === 'correct') {
        if (rest.length === 0) {
          setTimeout(() => finishSession(nextWrongs), 0)
        }
        return rest
      }
      const again = [...rest, current]
      if (again.length === 0) {
        setTimeout(() => finishSession(nextWrongs), 0)
      }
      return again
    })
  }

  if (!words.length || !listsIndex.length) {
    return (
      <div className="app-shell">
        <p className="tagline">Loading vocabulary…</p>
      </div>
    )
  }

  if (screen === SCREENS.SETTINGS) {
    return (
      <Settings
        settings={state.settings}
        onChange={(settings) => patchState((s) => ({ ...s, settings }))}
        onBack={() => setScreen(SCREENS.HOME)}
      />
    )
  }

  if (screen === SCREENS.INTRO) {
    return (
      <IntroFlash
        words={sessionWords}
        revealMs={state.settings.introRevealMs}
        beatMs={state.settings.introBeatMs}
        muted={state.settings.muted}
        onDone={() => setScreen(SCREENS.DESELECT)}
        onSkip={() => setScreen(SCREENS.DESELECT)}
      />
    )
  }

  if (screen === SCREENS.DESELECT) {
    return (
      <Deselect
        words={sessionWords}
        knownIds={knownIds}
        onToggle={toggleKnown}
        onStart={startGame}
      />
    )
  }

  if (screen === SCREENS.GAME) {
    return (
      <Game
        queue={queue}
        allWords={words}
        itemsByWord={itemsByWord}
        state={state}
        muted={state.settings.muted}
        onAnswer={onAnswer}
      />
    )
  }

  if (screen === SCREENS.SUMMARY && summary) {
    return (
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
    <Home
      lists={listsIndex}
      state={state}
      now={now}
      dueCount={dueCount}
      onStartList={loadList}
      onOpenSettings={() => setScreen(SCREENS.SETTINGS)}
    />
  )
}
