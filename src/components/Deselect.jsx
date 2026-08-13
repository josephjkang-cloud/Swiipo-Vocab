import { STRINGS } from '../lib/strings'

export default function Deselect({ words, knownIds, onToggle, onStart }) {
  const activeCount = words.length - knownIds.length
  const sessionCount = Math.min(12, activeCount)

  return (
    <div className="app-shell">
      <header>
        <h1 className="brand" style={{ fontSize: 'clamp(2rem, 5vw, 2.4rem)' }}>
          {STRINGS.deselectTitle}
        </h1>
        <p className="tagline">{STRINGS.deselectHint}</p>
      </header>

      <div className="panel deselect-list">
        {words.map((w) => {
          const known = knownIds.includes(w.id)
          return (
            <label key={w.id} className="deselect-row">
              <input
                type="checkbox"
                checked={!known}
                onChange={() => onToggle(w.id)}
              />
              <span>
                <strong>{w.display}</strong>
                <span className="meta">{w.definition}</span>
              </span>
            </label>
          )
        })}
      </div>

      <p className="meta" style={{ textAlign: 'center' }}>
        Sessions use up to 12 words (~3–5 min).
      </p>

      <button
        type="button"
        className="btn btn-primary"
        disabled={sessionCount === 0}
        onClick={onStart}
      >
        {STRINGS.startGame} ({sessionCount})
      </button>
    </div>
  )
}
