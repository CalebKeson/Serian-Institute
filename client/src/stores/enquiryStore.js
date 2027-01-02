// src/stores/enquiryStore.js
// Sends an enquiry from the website.

import { create } from 'zustand';
import { enquiryAPI } from '../services/enquiryAPI';

export const useEnquiryStore = create((set) => ({
  loading: false,

  submitEnquiry: async (enquiry) => {
    set({ loading: true });
    const { success, message, data } = await enquiryAPI.submitEnquiry(enquiry);
    set({ loading: false });
    return success
      ? { success, message: message || 'Enquiry submitted successfully!', data }
      : { success: false, message: message || 'Failed to submit enquiry' };
  }
}));
