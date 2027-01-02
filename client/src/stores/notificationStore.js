// src/stores/notificationStore.js
// How many notifications are unread, for the number beside the bell. The
// notifications page tells it when that changes.

import { create } from 'zustand';
import { notificationAPI } from '../services/notificationAPI';

export const useNotificationStore = create((set, get) => ({
  unreadCount: 0,
  pollingInterval: null,

  fetchUnreadCount: async () => {
    try {
      const { count } = (await notificationAPI.getUnreadCount()).data.data;
      if (get().unreadCount !== count) set({ unreadCount: count });
    } catch (error) {
      console.warn('The number of notifications could not be refreshed:', error);
    }
  },

  startPolling: () => {
    get().stopPolling();
    const pollingInterval = setInterval(() => {
      if (document.visibilityState === 'visible') get().fetchUnreadCount();
    }, 30000);
    set({ pollingInterval });
    get().fetchUnreadCount();
  },

  stopPolling: () => {
    clearInterval(get().pollingInterval);
    set({ pollingInterval: null });
  }
}));
