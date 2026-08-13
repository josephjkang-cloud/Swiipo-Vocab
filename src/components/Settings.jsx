import { STRINGS } from '../lib/strings'

export default function Settings({ settings, onChange, onBack }) {
  return (
    <div className="app-shell">
      <header>
        <h1 className="brand" style={{ fontSize: 'clamp(2rem, 5vw, 2.5rem)' }}>
          {STRINGS.settings}
        </h1>
      </header>

      <form
        className="panel settings-form"
        onSubmit={(e) => {
          e.preventDefault()
          onBack()
        }}
      >
        <label>
          <span>{settings.muted ? STRINGS.muteOff : STRINGS.muteOn}</span>
          <button
            type="button"
            className="btn"
            onClick={() => onChange({ ...settings, muted: !settings.muted })}
          >
            {settings.muted ? 'Unmute' : 'Mute'}
          </button>
        </label>

        <label>
          {STRINGS.cooldownSetting}
          <input
            type="number"
            min={5}
            max={240}
            value={settings.cooldownMinutes}
            onChange={(e) =>
              onChange({
                ...settings,
                cooldownMinutes: Math.max(5, Number(e.target.value) || 30),
              })
            }
          />
        </label>

        <label>
          {STRINGS.revealSetting}
          <input
            type="number"
            min={400}
            max={3000}
            step={100}
            value={settings.introRevealMs}
            onChange={(e) =>
              onChange({
                ...settings,
                introRevealMs: Math.max(400, Number(e.target.value) || 1000),
              })
            }
          />
        </label>

        <label>
          {STRINGS.beatSetting}
          <input
            type="number"
            min={1500}
            max={6000}
            step={100}
            value={settings.introBeatMs}
            onChange={(e) =>
              onChange({
                ...settings,
                introBeatMs: Math.max(1500, Number(e.target.value) || 2800),
              })
            }
          />
        </label>

        <button type="submit" className="btn btn-primary">
          Done
        </button>
      </form>
    </div>
  )
}
