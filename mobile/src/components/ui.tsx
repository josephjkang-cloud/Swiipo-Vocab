import type { ReactNode } from 'react'
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  ScrollView,
  type ViewStyle,
  type TextStyle,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { colors, type } from '../theme'

export function Shell({ children }: { children: ReactNode }) {
  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.shell}>{children}</View>
    </SafeAreaView>
  )
}

export function Brand({ subtitle }: { subtitle?: string }) {
  return (
    <View style={{ marginBottom: 8 }}>
      <Text style={styles.badge}>DIGITAL SAT · LOCAL</Text>
      <Text style={styles.brand}>SAT Spacing</Text>
      {subtitle ? <Text style={styles.tagline}>{subtitle}</Text> : null}
    </View>
  )
}

export function Panel({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  return <View style={[styles.panel, style]}>{children}</View>
}

export function Btn({
  label,
  onPress,
  primary,
  ghost,
  disabled,
  style,
}: {
  label: string
  onPress: () => void
  primary?: boolean
  ghost?: boolean
  disabled?: boolean
  style?: ViewStyle
}) {
  return (
    <Pressable
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.btn,
        primary && styles.btnPrimary,
        ghost && styles.btnGhost,
        disabled && { opacity: 0.45 },
        pressed && { opacity: 0.85 },
        style,
      ]}
    >
      <Text style={[styles.btnText, primary && styles.btnTextPrimary]}>{label}</Text>
    </Pressable>
  )
}

export function Meta({ children, style }: { children: ReactNode; style?: TextStyle }) {
  return <Text style={[styles.meta, style]}>{children}</Text>
}

export { ScrollView }

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg0 },
  shell: {
    flex: 1,
    paddingHorizontal: 16,
    paddingBottom: 20,
    paddingTop: 8,
    maxWidth: 520,
    width: '100%',
    alignSelf: 'center',
  },
  badge: {
    color: colors.accent,
    fontSize: type.xs,
    fontWeight: '700',
    letterSpacing: 1.2,
    marginBottom: 4,
  },
  brand: {
    color: colors.ink,
    fontSize: type.hero,
    fontWeight: '700',
  },
  tagline: { color: colors.inkDim, marginTop: 4, fontSize: type.md },
  panel: {
    backgroundColor: 'rgba(26, 35, 50, 0.85)',
    borderColor: colors.line,
    borderWidth: 1,
    borderRadius: 18,
    padding: 14,
  },
  btn: {
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.bg2,
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 14,
  },
  btnPrimary: {
    backgroundColor: colors.accent,
    borderColor: 'transparent',
  },
  btnGhost: { backgroundColor: 'transparent' },
  btnText: {
    color: colors.ink,
    fontWeight: '700',
    textAlign: 'center',
    fontSize: type.md,
  },
  btnTextPrimary: { color: '#1a1208' },
  meta: { color: colors.inkDim, fontSize: type.sm },
})
