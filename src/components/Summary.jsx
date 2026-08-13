import { STRINGS } from '../lib/strings'
import { formatDuration } from '../lib/srs'

export default function Summary({
  wrongs,
  bestWrongs,
  elapsedMs,
  lockedUntil,
  now,
  onHome,
}) {
  const unlockIn = Math.max(0, lockedUntil - now)

  return (
    <div className="app-shell">
      <header>
        <h1 className="brand" style={{ fontSize: 'clamp(2.1rem, 5vw, 2.6rem)' }}>
          {STRINGS.summaryTitle}
        </h1>
        <p className="tagline">Efficiency = fewer misses to clear the list.</p>
      </header>

      <div className="stat-grid">
        <div className="stat">
          <span className="meta">{STRINGS.wrongsLabel}</span>
          <strong>{wrongs}</strong>
        </div>
        <div className="stat">
          <span className="meta">Time</span>
          <strong>{formatDuration(elapsedMs)}</strong>
        </div>
        <div className="stat">
          <span className="meta">{STRINGS.bestLabel}</span>
          <strong>{bestWrongs == null ? '—' : bestWrongs}</strong>
        </div>
        <div className="stat">
          <span className="meta">{STRINGS.nextUnlock}</span>
          <strong style={{ fontSize: '1.35rem' }}>{formatDuration(unlockIn)}</strong>
        </div>
      </div>

      <button type="button" className="btn btn-primary" onClick={onHome}>
        {STRINGS.backHome}
      </button>
    </div>
  )
}
