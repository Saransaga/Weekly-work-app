import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';

const isNative = Capacitor.isNativePlatform();

// Create notification channel on Android (required for Android 8+)
async function ensureChannel() {
  if (!isNative) return;
  try {
    await LocalNotifications.createChannel({
      id: 'worklog-reminder',
      name: 'Daily Work Reminder',
      description: 'Reminds you to log your daily work',
      importance: 4,
      visibility: 1,
      sound: 'default',
      vibration: true,
      lights: true
    });
  } catch (e) { /* channel may already exist */ }
}

ensureChannel();

// Listen for notification taps — bring the app to focus
try {
  LocalNotifications.addListener('localNotificationActionPerformed', () => {
    window.focus();
  });
} catch (e) {}

window.CapNotif = {
  isNative,

  async requestPermission() {
    if (!isNative) return false;
    try {
      const result = await LocalNotifications.requestPermissions();
      return result.display === 'granted';
    } catch (e) { return false; }
  },

  async schedule(timeStr) {
    if (!isNative) return false;
    const [h, m] = timeStr.split(':').map(Number);
    const now = new Date();
    let at = new Date(now.getFullYear(), now.getMonth(), now.getDate(), h, m, 0, 0);
    // If the time already passed today, schedule for tomorrow
    if (at.getTime() <= now.getTime()) at.setDate(at.getDate() + 1);

    // Cancel any existing reminder first
    try {
      const { notifications } = await LocalNotifications.getPending();
      if (notifications.length) await LocalNotifications.cancel({ notifications });
    } catch (e) {}

    await LocalNotifications.schedule({
      notifications: [{
        id: 1,
        title: '📋 Work Log',
        body: "Don't forget to log today's work!",
        schedule: {
          at,
          repeats: true,
          every: 'day',
          allowWhileIdle: true
        },
        channelId: 'worklog-reminder',
        smallIcon: 'ic_stat_icon_config_sample',
        sound: 'default',
        ongoing: false,
        autoCancel: true
      }]
    });
    return true;
  },

  async cancel() {
    if (!isNative) return;
    try {
      const { notifications } = await LocalNotifications.getPending();
      if (notifications.length) await LocalNotifications.cancel({ notifications });
    } catch (e) {}
  },

  async isPending() {
    if (!isNative) return false;
    try {
      const { notifications } = await LocalNotifications.getPending();
      return notifications.some(n => n.id === 1);
    } catch (e) { return false; }
  }
};
