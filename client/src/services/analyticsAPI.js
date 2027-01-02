// src/services/analyticsAPI.js
import api from './api';

const API_URL = `${import.meta.env.VITE_REACT_APP_BACKEND_BASE_URL}/api`;

export const analyticsAPI = {
  /** Sent from the website by people who are not signed in */
  trackPageView: async (view) => {
    try {
      const response = await fetch(`${API_URL}/analytics/track`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(view)
      });
      return await response.json();
    } catch (error) {
      console.error('Track page view error:', error);
      return { success: false, message: error.message };
    }
  },

  /** Takes { startDate, endDate } */
  getReport: (params) => api.get('/analytics/report', { params })
};
