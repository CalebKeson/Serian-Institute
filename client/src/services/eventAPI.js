// src/services/eventAPI.js
import api from './api';

export const eventAPI = {
  /** params: { page, limit, eventType, upcoming } */
  getEvents: (params) => api.get('/events', { params }),

  /** Every event touching these days, such as "2026-11-01" and "2026-11-30" */
  getEventsBetween: (start, end) => api.get(`/events/range/${start}/${end}`),

  getEvent: (id) => api.get(`/events/${id}`),

  createEvent: (event) => api.post('/events', event),

  updateEvent: (id, event) => api.put(`/events/${id}`, event),

  deleteEvent: (id) => api.delete(`/events/${id}`)
};
