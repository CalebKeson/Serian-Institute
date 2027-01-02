// src/services/enquiryAPI.js
// Sent from the website by people who are not signed in. requestAPI has the rest.

const API_URL = `${import.meta.env.VITE_REACT_APP_BACKEND_BASE_URL}/api`;

export const enquiryAPI = {
  submitEnquiry: async (enquiry) => {
    try {
      const response = await fetch(`${API_URL}/requests/enquiry`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(enquiry)
      });
      return await response.json();
    } catch (error) {
      console.error('Submit enquiry error:', error);
      return { success: false, message: 'We could not send your message. Check your connection and try again.' };
    }
  }
};
