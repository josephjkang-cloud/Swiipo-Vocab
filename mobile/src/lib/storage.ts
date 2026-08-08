import AsyncStorage from '@react-native-async-storage/async-storage'
import type { WordProgress } from './srs'

const STORAGE_KEY = 'sat-spacing-v1'

export type Settings = {
  muted: boolean
  cooldownMinutes: number
  introRevealMs: number
  introBeatMs: number
}

export type ListMeta = {
  lockedUntil: number
  bestWrongs: number | null
  lastWrongs: number | null
  knownIds: string[]
}

export type AppState = {
  settings: Settings
  words: Record<string, WordProgress>
  lists: Record<string, ListMeta>
}

const defaultSettings: Settings = {
  muted: false,
  cooldownMinutes: 30,
  introRevealMs: 1000,
  introBeatMs: 3000,
}

export function defaultState(): AppState {
  return {
    settings: { ...defaultSettings },
    words: {},
    lists: {},
  }
}

export async function loadState(): Promise<AppState> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY)
    if (!raw) return defaultState()
    const parsed = JSON.parse(raw)
    const settings = { ...defaultSettings, ...(parsed.settings || {}) }
    // Keep intro pacing on the current product defaults (3s beat)
    settings.introRevealMs = defaultSettings.introRevealMs
    settings.introBeatMs = defaultSettings.introBeatMs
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

export async function saveState(state: AppState) {
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state))
}

export function getWordProgress(state: AppState, wordId: string): WordProgress {
  return (
    state.words[wordId] || {
      stage: 2,
      intervalIndex: 0,
      dueAt: 0,
      ease: 2.5,
    }
  )
}

export function isWordDue(state: AppState, wordId: string, now = Date.now()) {
  return getWordProgress(state, wordId).dueAt <= now
}

export function getListMeta(state: AppState, listId: string): ListMeta {
  return (
    state.lists[listId] || {
      lockedUntil: 0,
      bestWrongs: null,
      lastWrongs: null,
      knownIds: [],
    }
  )
}

export function isListLocked(state: AppState, listId: string, now = Date.now()) {
  return getListMeta(state, listId).lockedUntil > now
}
