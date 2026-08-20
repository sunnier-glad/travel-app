import { Capacitor } from "@capacitor/core";
import { LocalNotifications } from "@capacitor/local-notifications";

let permissionChecked = false;

export async function showIncomingMessageNotification(title: string, body: string) {
  try {
    if (!Capacitor.isNativePlatform()) return;

    if (!permissionChecked) {
      const current = await LocalNotifications.checkPermissions();
      if (current.display !== "granted") {
        const next = await LocalNotifications.requestPermissions();
        if (next.display !== "granted") return;
      }
      permissionChecked = true;
    }

    await LocalNotifications.schedule({
      notifications: [
        {
          id: Date.now() % 2147483647,
          title,
          body,
          schedule: { at: new Date(Date.now() + 250) }
        }
      ]
    });
  } catch {
    // Notification permission or OEM notification settings may block local notifications.
  }
}
