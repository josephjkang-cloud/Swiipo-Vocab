import { Text, TextInput, View, StyleSheet, Switch } from 'react-native'
import { Shell, Brand, Panel, Btn, Meta } from './ui'
import { STRINGS } from '../lib/strings'
import type { Settings } from '../lib/storage'
import { colors, type } from '../theme'

export default function SettingsScreen({
  settings,
  onChange,
  onBack,
}: {
  settings: Settings
  onChange: (s: Settings) => void
  onBack: () => void
}) {
  return (
    <Shell>
      <Brand />
      <Text style={styles.title}>{STRINGS.settings}</Text>
      <Panel style={{ gap: 16 }}>
        <View style={styles.row}>
          <Meta>{settings.muted ? STRINGS.muteOff : STRINGS.muteOn}</Meta>
          <Switch
            value={!settings.muted}
            onValueChange={(on) => onChange({ ...settings, muted: !on })}
            trackColor={{ true: colors.accent }}
          />
        </View>
        <Field
          label={STRINGS.cooldownSetting}
          value={String(settings.cooldownMinutes)}
          onChange={(v) =>
            onChange({ ...settings, cooldownMinutes: Math.max(5, Number(v) || 30) })
          }
        />
        <Field
          label={STRINGS.revealSetting}
          value={String(settings.introRevealMs)}
          onChange={(v) =>
            onChange({ ...settings, introRevealMs: Math.max(400, Number(v) || 1800) })
          }
        />
        <Field
          label={STRINGS.beatSetting}
          value={String(settings.introBeatMs)}
          onChange={(v) =>
            onChange({ ...settings, introBeatMs: Math.max(1500, Number(v) || 4500) })
          }
        />
        <Btn label="Done" primary onPress={onBack} />
      </Panel>
    </Shell>
  )
}

function Field({
  label,
  value,
  onChange,
}: {
  label: string
  value: string
  onChange: (v: string) => void
}) {
  return (
    <View style={{ gap: 6 }}>
      <Meta>{label}</Meta>
      <TextInput
        keyboardType="number-pad"
        value={value}
        onChangeText={onChange}
        style={styles.input}
        placeholderTextColor={colors.inkDim}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  title: {
    color: colors.ink,
    fontSize: type.xxl,
    fontWeight: '700',
    marginBottom: 12,
  },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  input: {
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 10,
    padding: 12,
    color: colors.ink,
    backgroundColor: colors.bg0,
    fontSize: type.md,
  },
})
