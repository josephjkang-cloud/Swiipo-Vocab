import { useEffect, useRef, useState } from 'react'
import { STRINGS } from '../lib/strings'
import { playTick, playReveal } from '../lib/audio'

export default function IntroFlash({
  words,
  revealMs,
  beatMs,
  muted,
  onDone,
  onSkip,
}) {
  const [index, setIndex] = useState(0)
  const [showDef, setShowDef] = useState(false)
  const [paused, setPaused] = useState(false)
  const timers = useRef([])

  const word = words[index]

  const onDoneRef = useRef(onDone)
  onDoneRef.current = onDone

  useEffect(() => {
    timers.current.forEach(clearTimeout)
    timers.current = []
    if (!word || paused) return

    setShowDef(false)
    playTick(muted)

    const revealTimer = setTimeout(() => {
      setShowDef(true)
      playReveal(muted)
    }, revealMs)

    const nextTimer = setTimeout(() => {
      if (index >= words.length - 1) {
        onDoneRef.current()
      } else {
        setIndex((i) => i + 1)
      }
    }, beatMs)

    timers.current = [revealTimer, nextTimer]
    return () => timers.current.forEach(clearTimeout)
  }, [index, paused, word, revealMs, beatMs, muted, words.length])

  if (!word) return null

  return (
    <div className="app-shell">
      <div className="btn-row" style={{ justifyContent: 'space-between' }}>
        <button
          type="button"
          className="btn btn-ghost"
          onClick={() => setPaused((p) => !p)}
        >
          {paused ? STRINGS.introResume : STRINGS.introPause}
        </button>
        <button type="button" className="btn btn-ghost" onClick={onSkip}>
          {STRINGS.introSkip}
        </button>
      </div>

      <div className="flash-stage panel">
        <p className="meta">
          Intro {index + 1} / {words.length}
        </p>
        <h2 className="flash-word">{word.display}</h2>
        <div className="flash-def-slot">
          {showDef && (
            <>
              <p className="flash-def">{word.definition}</p>
              <p className="flash-ex">{word.example}</p>
            </>
          )}
        </div>
      </div>

      <div className="progress-dots" aria-hidden>
        {words.map((w, i) => (
          <span key={w.id} className={i <= index ? 'on' : ''} />
        ))}
      </div>
    </div>
  )
}
