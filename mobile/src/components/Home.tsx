import { Text, View, StyleSheet, Pressable } from 'react-native'
import { Shell, Brand, Panel, Btn, Meta, ScrollView } from './ui'
import { STRINGS } from '../lib/strings'
import { formatDuration } from '../lib/srs'
import { getListMeta, isListLocked, type AppState } from '../lib/storage'
import { colors, type } from '../theme'

type ListIndex = { id: string; title: string; subtitle: string; count: number }

export default function Home({
  lists,
  state,
  now,
  dueCount,
  onStartList,
  onOpenSettings,
}: {
  lists: ListIndex[]
  state: AppState
  now: number
  dueCount: number
  onStartList: (id: string) => void
  onOpenSettings: () => void
}) {
  return (
    <Shell>
      <Brand subtitle={STRINGS.tagline} />
      <Panel style={{ marginBottom: 14 }}>
        <Meta>
          {dueCount > 0
            ? `${dueCount} word${dueCount === 1 ? '' : 's'} due for review.`
            : 'Pick a lesson to begin a short spacing session.'}
        </Meta>
        <View style={{ height: 10 }} />
        <Btn label={STRINGS.settings} ghost onPress={onOpenSettings} />
      </Panel>

      <Text style={styles.section}>{STRINGS.homePick}</Text>
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ gap: 8, paddingBottom: 24 }}>
        {lists.map((list) => {
          const locked = isListLocked(state, list.id, now)
          const meta = getListMeta(state, list.id)
          const remaining = meta.lockedUntil - now
          return (
            <Pressable
              key={list.id}
              disabled={locked}
              onPress={() => onStartList(list.id)}
              style={[styles.card, locked && { opacity: 0.5 }]}
            >
              <Text style={styles.title}>{list.title}</Text>
              <Meta>{list.subtitle}</Meta>
              <Meta>
                {locked
                  ? `${STRINGS.cooldownLocked} · ${formatDuration(remaining)}`
                  : meta.bestWrongs != null
                    ? `${STRINGS.available} · best: ${meta.bestWrongs} wrong`
                    : STRINGS.available}
              </Meta>
            </Pressable>
          )
        })}
      </ScrollView>
    </Shell>
  )
}

const styles = StyleSheet.create({
  section: {
    color: colors.inkDim,
    marginBottom: 8,
    fontWeight: '600',
    fontSize: type.md,
  },
  card: {
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.bg2,
    borderRadius: 14,
    padding: 14,
    gap: 2,
  },
  title: { color: colors.ink, fontWeight: '700', fontSize: type.md },
})
