import * as Notifications from 'expo-notifications'
import { Platform } from 'react-native'

try {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
      shouldShowBanner: true,
      shouldShowList: true,
    }),
  })
} catch {
  /* ignore */
}

export async function ensureNotificationPermissions() {
  try {
    const settings = await Notifications.getPermissionsAsync()
    if (
      settings.granted ||
      settings.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL
    ) {
      return true
    }
    const req = await Notifications.requestPermissionsAsync()
    return (
      req.granted || req.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL
    )
  } catch {
    return false
  }
}

export async function scheduleLessonUnlock(
  listId: string,
  title: string,
  unlockAt: number,
) {
  try {
    const ok = await ensureNotificationPermissions()
    if (!ok) return null

    const seconds = Math.max(1, Math.round((unlockAt - Date.now()) / 1000))
    if (seconds < 2) return null

    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('cooldowns', {
        name: 'Lesson cooldowns',
        importance: Notifications.AndroidImportance.DEFAULT,
      })
    }

    return await Notifications.scheduleNotificationAsync({
      content: {
        title: 'SAT Spacing',
        body: `${title} is ready again. Keep the spacing streak going.`,
        data: { listId },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
        seconds,
      },
    })
  } catch (err) {
    console.warn('scheduleLessonUnlock failed', err)
    return null
  }
}
