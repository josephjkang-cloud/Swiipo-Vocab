import { STRINGS } from '../lib/strings'
import { isListLocked, getListMeta } from '../lib/storage'
import { formatDuration } from '../lib/srs'

export default function Home({
  lists,
  state,
  now,
  onStartList,
  onOpenSettings,
  dueCount,
}) {
  return (
    <div className="app-shell">
      <header>
        <p className="badge">Digital SAT · local</p>
        <h1 className="brand">{STRINGS.brand}</h1>
        <p className="tagline">{STRINGS.tagline}</p>
      </header>

      <section className="panel">
        <p className="meta" style={{ marginTop: 0 }}>
          {dueCount > 0
            ? `${dueCount} word${dueCount === 1 ? '' : 's'} due for review across your lessons.`
            : 'Pick a lesson to begin a short spacing session.'}
        </p>
        <div className="btn-row" style={{ marginTop: '0.75rem' }}>
          <button type="button" className="btn btn-ghost" onClick={onOpenSettings}>
            {STRINGS.settings}
          </button>
        </div>
      </section>

      <section>
        <h2 style={{ fontSize: '1.15rem', margin: '0 0 0.6rem', color: 'var(--ink-dim)' }}>
          {STRINGS.homePick}
        </h2>
        <div className="list-grid">
          {lists.map((list) => {
            const locked = isListLocked(state, list.id, now)
            const meta = getListMeta(state, list.id)
            const remaining = meta.lockedUntil - now
            return (
              <button
                key={list.id}
                type="button"
                className="btn list-item"
                disabled={locked}
                onClick={() => onStartList(list.id)}
              >
                <strong>{list.title}</strong>
                <span className="meta">{list.subtitle}</span>
                <span className="meta">
                  {locked
                    ? `${STRINGS.cooldownLocked} · ${formatDuration(remaining)}`
                    : meta.bestWrongs != null
                      ? `${STRINGS.available} · best: ${meta.bestWrongs} wrong`
                      : STRINGS.available}
                </span>
              </button>
            )
          })}
        </div>
      </section>
    </div>
  )
}
