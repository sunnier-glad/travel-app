export function getMessageBadgeCount(notifications: Array<{ read: boolean }>, conversations: Array<{ unreadCount: number }>) {
  const unreadNotifications = notifications.filter((notification) => !notification.read).length;
  const unreadMessages = conversations.reduce((sum, conversation) => sum + Math.max(0, conversation.unreadCount), 0);
  return unreadNotifications + unreadMessages;
}
