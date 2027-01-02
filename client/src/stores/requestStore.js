// src/stores/requestStore.js
// How many requests came in today, for the number beside the menu link.

import { create } from 'zustand';
import { requestAPI } from '../services/requestAPI';

export const useRequestStore = create((set, get) => ({
  todayCount: 0,
  pollingInterval: null,

  fetchTodayCount: async () => {
    try {
      const { count } = (await requestAPI.getTodayCount()).data.data;
      if (get().todayCount !== count) set({ todayCount: count });
    } catch (error) {
      console.warn('The number of requests could not be refreshed:', error);
    }
  },

  startPolling: () => {
    get().stopPolling();
    const pollingInterval = setInterval(() => {
      if (document.visibilityState === 'visible') get().fetchTodayCount();
    }, 60000);
    set({ pollingInterval });
    get().fetchTodayCount();
  },

  stopPolling: () => {
    clearInterval(get().pollingInterval);
    set({ pollingInterval: null });
  }
}));
