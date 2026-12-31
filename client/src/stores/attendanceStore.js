// src/stores/attendanceStore.js
// Attendance across the college, for the instructor dashboard. The attendance
// pages load their own data.
import { create } from 'zustand';
import { attendanceAPI } from '../services/attendanceAPI';

export const useAttendanceStore = create((set) => ({
  attendanceStats: {},
  loading: false,

  fetchAttendanceStats: async (startDate, endDate) => {
    set({ loading: true });
    try {
      const { data } = await attendanceAPI.getStats(startDate, endDate);
      set({ attendanceStats: data.data });
    } catch (error) {
      console.error('Failed to fetch attendance statistics:', error);
    } finally {
      set({ loading: false });
    }
  }
}));
