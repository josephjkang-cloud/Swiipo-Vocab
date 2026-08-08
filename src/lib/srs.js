import { INTERVALS_MS, MAX_STAGE } from './strings'

/**
 * @param {'correct'|'wrong'|'dontknow'} result
 */
export function nextProgress(prev, result, now = Date.now()) {
  const progress = { ...prev }

  if (result === 'correct') {
    progress.stage = Math.min(MAX_STAGE, (progress.stage || 1) + 1)
    progress.intervalIndex = Math.min(
      INTERVALS_MS.length - 1,
      (progress.intervalIndex || 0) + 1,
    )
    progress.ease = Math.min(3.0, (progress.ease || 2.5) + 0.1)
  } else {
    // wrong / don't know — step back
    progress.stage = 1
    progress.intervalIndex = 0
    progress.ease = Math.max(1.3, (progress.ease || 2.5) - 0.2)
  }

  const base = INTERVALS_MS[progress.intervalIndex]
  // Slight ease multiplier without going full SM-2 complexity
  const scaled = Math.round(base * (0.7 + progress.ease / 5))
  progress.dueAt = now + scaled
  return progress
}

export function formatDuration(ms) {
  if (ms <= 0) return 'now'
  const totalSec = Math.ceil(ms / 1000)
  const m = Math.floor(totalSec / 60)
  const s = totalSec % 60
  if (m >= 60) {
    const h = Math.floor(m / 60)
    const rm = m % 60
    return `${h}h ${rm}m`
  }
  if (m > 0) return `${m}m ${s.toString().padStart(2, '0')}s`
  return `${s}s`
}

/** Pick foil definition from other words in the bank */
export function pickFoil(words, targetId, rng = Math.random) {
  const others = words.filter((w) => w.id !== targetId)
  if (!others.length) return 'an unrelated meaning'
  const idx = Math.floor(rng() * others.length)
  return others[idx].definition
}

export function shufflePair(correct, foil, rng = Math.random) {
  if (rng() < 0.5) {
    return { left: correct, right: foil, correctSide: 'left' }
  }
  return { left: foil, right: correct, correctSide: 'right' }
}

/** Build a simple cloze from example sentence */
export function buildCloze(word) {
  const w = word.display || word.word
  const example = word.example || ''
  const re = new RegExp(`\\b${escapeRegExp(w)}\\b`, 'i')
  if (re.test(example)) {
    return example.replace(re, '______')
  }
  // Morphological soft match (accelerated / abundant etc.)
  const stem = w.slice(0, Math.max(4, w.length - 2))
  const soft = new RegExp(`\\b${escapeRegExp(stem)}[a-z]*\\b`, 'i')
  if (soft.test(example)) {
    return example.replace(soft, '______')
  }
  return `The passage hinges on the idea of ______ (${w.length} letters).`
}

function escapeRegExp(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}
