import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { STRINGS } from '../lib/strings'
import { buildCloze, pickFoil, shufflePair } from '../lib/srs'
import { playCorrect, playWrong } from '../lib/audio'
import { getWordProgress } from '../lib/storage'

const THRESH = 56

export default function Game({
  queue,
  allWords,
  itemsByWord,
  state,
  muted,
  onAnswer,
}) {
  const [feedback, setFeedback] = useState(null)
  const [busy, setBusy] = useState(false)
  const current = queue[0]

  const progress = current ? getWordProgress(state, current.id) : null
  const stage = progress?.stage || 1

  const advanced = current ? itemsByWord[current.id] : null

  if (!current) return null

  // Stage routing
  if (stage >= 5 && advanced?.sat) {
    return (
      <ChoiceRound
        title="SAT context"
        prompt={advanced.sat.passage}
        options={advanced.sat.options}
        correctIndex={advanced.sat.correctIndex}
        muted={muted}
        busy={busy}
        setBusy={setBusy}
        feedback={feedback}
        setFeedback={setFeedback}
        onResolved={(ok) => onAnswer(ok ? 'correct' : 'wrong')}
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
        muted={muted}
        busy={busy}
        setBusy={setBusy}
        feedback={feedback}
        setFeedback={setFeedback}
        onResolved={(ok) => onAnswer(ok ? 'correct' : 'wrong')}
      />
    )
  }

  if (stage >= 3) {
    return (
      <ClozeRound
        word={current}
        allWords={allWords}
        muted={muted}
        busy={busy}
        setBusy={setBusy}
        feedback={feedback}
        setFeedback={setFeedback}
        onResolved={(result) => onAnswer(result)}
      />
    )
  }

  if (stage === 1) {
    return (
      <ReadRound
        word={current}
        muted={muted}
        busy={busy}
        setBusy={setBusy}
        feedback={feedback}
        setFeedback={setFeedback}
        onResolved={() => onAnswer('correct')}
      />
    )
  }

  return (
    <SwipeRound
      word={current}
      allWords={allWords}
      muted={muted}
      busy={busy}
      setBusy={setBusy}
      feedback={feedback}
      setFeedback={setFeedback}
      onResolved={(result) => onAnswer(result)}
    />
  )
}

function Feedback({ feedback }) {
  if (!feedback) return null
  return (
    <div className={`feedback-flash ${feedback.ok ? 'good' : 'bad'}`}>
      {feedback.label}
    </div>
  )
}

function resolveWithFeedback({
  ok,
  muted,
  setBusy,
  setFeedback,
  onResolved,
  result,
  reveal,
}) {
  setBusy(true)
  if (ok) playCorrect(muted)
  else playWrong(muted)
  setFeedback({
    ok,
    label: ok ? STRINGS.correct : reveal || STRINGS.incorrect,
  })
  setTimeout(() => {
    setFeedback(null)
    setBusy(false)
    onResolved(result ?? (ok ? 'correct' : 'wrong'))
  }, 650)
}

function ReadRound({ word, muted, busy, setBusy, feedback, setFeedback, onResolved }) {
  useEffect(() => {
    const onKey = (e) => {
      if (busy) return
      if (e.code === 'Space' || e.key === 'Enter') {
        e.preventDefault()
        resolveWithFeedback({
          ok: true,
          muted,
          setBusy,
          setFeedback,
          onResolved,
        })
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [busy, muted, onResolved, setBusy, setFeedback])

  return (
    <div className="app-shell">
      <Feedback feedback={feedback} />
      <p className="stage-chip">Stage 1 · Read & confirm</p>
      <div className="panel read-card">
        <h2 className="game-word">{word.display}</h2>
        <p className="flash-def">{word.definition}</p>
        <p className="flash-ex">{word.example}</p>
        <button
          type="button"
          className="btn btn-primary"
          disabled={busy}
          onClick={() =>
            resolveWithFeedback({ ok: true, muted, setBusy, setFeedback, onResolved })
          }
        >
          Got it
        </button>
      </div>
      <p className="meta" style={{ textAlign: 'center' }}>
        {STRINGS.keysHint}
      </p>
    </div>
  )
}

function SwipeRound({
  word,
  allWords,
  muted,
  busy,
  setBusy,
  feedback,
  setFeedback,
  onResolved,
}) {
  const pair = useMemo(() => {
    const foil = pickFoil(allWords, word.id)
    return shufflePair(word.definition, foil)
  }, [word, allWords])

  const [dx, setDx] = useState(0)
  const [dy, setDy] = useState(0)
  const [dragging, setDragging] = useState(false)
  const start = useRef(null)

  const commit = useCallback(
    (choice) => {
      if (busy) return
      if (choice === 'down') {
        resolveWithFeedback({
          ok: false,
          muted,
          setBusy,
          setFeedback,
          onResolved,
          result: 'dontknow',
          reveal: word.definition,
        })
        return
      }
      const ok = choice === pair.correctSide
      resolveWithFeedback({
        ok,
        muted,
        setBusy,
        setFeedback,
        onResolved,
        reveal: ok ? undefined : word.definition,
      })
    },
    [busy, muted, onResolved, pair.correctSide, setBusy, setFeedback, word.definition],
  )

  useEffect(() => {
    const onKey = (e) => {
      if (busy) return
      if (e.key === 'ArrowLeft') commit('left')
      if (e.key === 'ArrowRight') commit('right')
      if (e.key === 'ArrowDown') commit('down')
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [busy, commit])

  const onPointerDown = (e) => {
    if (busy) return
    start.current = { x: e.clientX, y: e.clientY }
    setDragging(true)
    e.currentTarget.setPointerCapture?.(e.pointerId)
  }

  const onPointerMove = (e) => {
    if (!start.current || busy) return
    setDx(e.clientX - start.current.x)
    setDy(e.clientY - start.current.y)
  }

  const onPointerUp = () => {
    if (!start.current || busy) return
    const x = dx
    const y = dy
    start.current = null
    setDragging(false)
    setDx(0)
    setDy(0)
    if (y > THRESH && Math.abs(y) >= Math.abs(x)) commit('down')
    else if (x <= -THRESH) commit('left')
    else if (x >= THRESH) commit('right')
  }

  const hotLeft = dx < -40 && Math.abs(dx) > Math.abs(dy)
  const hotRight = dx > 40 && Math.abs(dx) > Math.abs(dy)
  const hotDown = dy > 40 && Math.abs(dy) >= Math.abs(dx)

  return (
    <div className="app-shell">
      <Feedback feedback={feedback} />
      <p className="stage-chip">Stage 2 · Swipe the meaning</p>
      <div
        className="game-arena"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      >
        <h2 className="game-word">{word.display}</h2>
        <div className="swipe-board">
          <button
            type="button"
            className={`def-pane ${hotLeft ? 'hot-left' : ''}`}
            disabled={busy}
            onClick={(e) => {
              e.stopPropagation()
              commit('left')
            }}
          >
            {pair.left}
          </button>
          <button
            type="button"
            className={`def-pane ${hotRight ? 'hot-right' : ''}`}
            disabled={busy}
            onClick={(e) => {
              e.stopPropagation()
              commit('right')
            }}
          >
            {pair.right}
          </button>
        </div>
        <button
          type="button"
          className={`dont-know-zone ${hotDown ? 'hot' : ''}`}
          disabled={busy}
          onClick={(e) => {
            e.stopPropagation()
            commit('down')
          }}
        >
          ↓ {STRINGS.dontKnow}
        </button>
        <div
          className={`drag-ghost ${dragging ? 'show' : ''}`}
          style={{ transform: `translate(${dx}px, ${dy}px)` }}
        >
          SWIPE
        </div>
      </div>
      <p className="meta" style={{ textAlign: 'center' }}>
        {STRINGS.swipeHint}
      </p>
    </div>
  )
}

function ClozeRound({
  word,
  allWords,
  muted,
  busy,
  setBusy,
  feedback,
  setFeedback,
  onResolved,
}) {
  const cloze = useMemo(() => buildCloze(word), [word])
  const options = useMemo(() => {
    const foils = allWords
      .filter((w) => w.id !== word.id)
      .sort(() => Math.random() - 0.5)
      .slice(0, 3)
      .map((w) => w.display)
    const opts = [word.display, ...foils].sort(() => Math.random() - 0.5)
    return opts
  }, [word, allWords])

  return (
    <div className="app-shell">
      <Feedback feedback={feedback} />
      <p className="stage-chip">Stage 3 · Fill the blank</p>
      <div className="panel cloze-card">
        <p className="cloze-text">{cloze}</p>
        <div className="choice-options">
          {options.map((opt) => (
            <button
              key={opt}
              type="button"
              className="btn"
              disabled={busy}
              onClick={() => {
                const ok = opt.toLowerCase() === word.display.toLowerCase()
                resolveWithFeedback({
                  ok,
                  muted,
                  setBusy,
                  setFeedback,
                  onResolved,
                  reveal: ok ? undefined : word.display,
                })
              }}
            >
              {opt}
            </button>
          ))}
        </div>
        <button
          type="button"
          className="btn btn-ghost"
          disabled={busy}
          onClick={() =>
            resolveWithFeedback({
              ok: false,
              muted,
              setBusy,
              setFeedback,
              onResolved,
              result: 'dontknow',
              reveal: word.display,
            })
          }
        >
          {STRINGS.dontKnow}
        </button>
      </div>
    </div>
  )
}

function ChoiceRound({
  title,
  prompt,
  options,
  correctIndex,
  muted,
  busy,
  setBusy,
  feedback,
  setFeedback,
  onResolved,
}) {
  return (
    <div className="app-shell">
      <Feedback feedback={feedback} />
      <p className="stage-chip">{title}</p>
      <div className="panel choice-card">
        <p className="cloze-text">{prompt}</p>
        <div className="choice-options">
          {options.map((opt, i) => (
            <button
              key={`${opt}-${i}`}
              type="button"
              className="btn"
              disabled={busy}
              onClick={() => {
                const ok = i === correctIndex
                resolveWithFeedback({
                  ok,
                  muted,
                  setBusy,
                  setFeedback,
                  onResolved,
                  reveal: ok ? undefined : options[correctIndex],
                })
              }}
            >
              {opt}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
