const STORAGE_KEY = 'sat-spacing-v1'

const defaultSettings = {
  muted: false,
  cooldownMinutes: 30,
  introRevealMs: 1800,
  introBeatMs: 4500,
}

const defaultState = () => ({
  settings: { ...defaultSettings },
  /** @type {Record<string, { stage: number, intervalIndex: number, dueAt: number, ease: number }>} */
  words: {},
  /** @type {Record<string, { lockedUntil: number, bestWrongs: number|null, lastWrongs: number|null, knownIds: string[] }>} */
  lists: {},
})

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return defaultState()
    const parsed = JSON.parse(raw)
    const settings = { ...defaultSettings, ...(parsed.settings || {}) }
    // Bump older shorter intro timings so existing installs pick up the slower pace
    if (settings.introRevealMs <= 1000) settings.introRevealMs = defaultSettings.introRevealMs
    if (settings.introBeatMs <= 2800) settings.introBeatMs = defaultSettings.introBeatMs
    return {
      ...defaultState(),
      ...parsed,
      settings,
      words: parsed.words || {},
      lists: parsed.lists || {},
    }
  } catch {
    return defaultState()
  }
}

export function saveState(state) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
}

export function getWordProgress(state, wordId) {
  return (
    state.words[wordId] || {
      // Intro already covered a read pass — start game on active recall
      stage: 2,
      intervalIndex: 0,
      dueAt: 0,
      ease: 2.5,
    }
  )
}

export function isWordDue(state, wordId, now = Date.now()) {
  const p = getWordProgress(state, wordId)
  return p.dueAt <= now
}

export function getListMeta(state, listId) {
  return (
    state.lists[listId] || {
      lockedUntil: 0,
      bestWrongs: null,
      lastWrongs: null,
      knownIds: [],
    }
  )
}

export function isListLocked(state, listId, now = Date.now()) {
  return getListMeta(state, listId).lockedUntil > now
}
