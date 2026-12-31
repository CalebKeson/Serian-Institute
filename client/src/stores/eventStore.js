// src/stores/eventStore.js
// The coming events, for the instructor dashboard. The events pages load their own data.
import { create } from 'zustand';
import { eventAPI } from '../services/eventAPI';

export const useEventStore = create((set) => ({
  events: [],
  loading: false,

  /** params are those of eventAPI.getEvents */
  fetchEvents: async (params) => {
    set({ loading: true });
    try {
      const { data } = await eventAPI.getEvents(params);
      set({ events: data.data });
    } catch (error) {
      console.error('Failed to fetch events:', error);
    } finally {
      set({ loading: false });
    }
  }
}));
