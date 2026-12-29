// src/components/Enquiry/MiniEnquiryForm.jsx
// Compact 4-field enquiry form used on the landing page.
// On submit, navigates to /contact and passes the entered data via router state
// so the full enquiry form can pre-fill the visitor's info.

import React, { useState } from 'react';
import { useNavigate } from 'react-router';
import { motion } from 'framer-motion';
import { User, Mail, Phone, MessageSquare, Send, ArrowRight } from 'lucide-react';
import toast from 'react-hot-toast';

const MiniEnquiryForm = () => {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    visitorName: '',
    visitorEmail: '',
    visitorPhone: '',
    message: '',
  });

  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));

    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const handleBlur = (e) => {
    const { name } = e.target;
    setTouched((prev) => ({ ...prev, [name]: true }));
    validateField(name);
  };

  const validateField = (fieldName) => {
    const newErrors = {};

    if (fieldName === 'visitorName' || fieldName === 'all') {
      if (!formData.visitorName.trim()) {
        newErrors.visitorName = 'Full name is required';
      }
    }

    if (fieldName === 'visitorEmail' || fieldName === 'all') {
      if (!formData.visitorEmail.trim()) {
        newErrors.visitorEmail = 'Email is required';
      } else if (
        !/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/.test(
          formData.visitorEmail
        )
      ) {
        newErrors.visitorEmail = 'Please enter a valid email';
      }
    }

    if (fieldName === 'visitorPhone' || fieldName === 'all') {
      if (!formData.visitorPhone.trim()) {
        newErrors.visitorPhone = 'Phone is required';
      } else if (
        !/^\d{10,15}$/.test(formData.visitorPhone.replace(/\D/g, ''))
      ) {
        newErrors.visitorPhone = 'Enter a valid phone (10-15 digits)';
      }
    }

    if (fieldName === 'message' || fieldName === 'all') {
      if (!formData.message.trim()) {
        newErrors.message = 'Message is required';
      } else if (formData.message.length < 10) {
        newErrors.message = 'Message must be at least 10 characters';
      }
    }

    setErrors((prev) => ({ ...prev, ...newErrors }));
    return Object.keys(newErrors).length === 0;
  };

  const validateForm = () => validateField('all');

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!validateForm()) {
      toast.error('Please fix the errors in the form');
      return;
    }

    toast.success('Continue to complete your enquiry');

    // Navigate to /contact and pass the data so the full form can pre-fill it
    navigate('/contact', {
      state: {
        prefill: {
          visitorName: formData.visitorName,
          visitorEmail: formData.visitorEmail,
          visitorPhone: formData.visitorPhone,
          message: formData.message,
        },
      },
    });
  };

  const inputClass = (field) =>
    `w-full pl-10 pr-4 py-2.5 text-sm border rounded-lg outline-none transition-all duration-150 ${
      touched[field] && errors[field]
        ? 'border-red-300 focus:ring-2 focus:ring-red-300/30 focus:border-red-400'
        : 'border-slate-200 bg-slate-50 focus:bg-white focus:ring-2 focus:ring-purple-400/25 focus:border-purple-400'
    }`;

  return (
    <motion.form
      initial={{ opacity: 0, y: 10 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.4 }}
      onSubmit={handleSubmit}
      className="space-y-4"
      noValidate
    >
      {/* Full Name */}
      <div>
        <label
          htmlFor="mini-visitorName"
          className="block text-[11px] sm:text-xs font-semibold text-slate-700 mb-1.5"
        >
          Full Name *
        </label>
        <div className="relative">
          <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
          <input
            id="mini-visitorName"
            type="text"
            name="visitorName"
            value={formData.visitorName}
            onChange={handleChange}
            onBlur={handleBlur}
            placeholder="Enter your full name"
            autoComplete="name"
            className={inputClass('visitorName')}
          />
        </div>
        {touched.visitorName && errors.visitorName && (
          <p className="mt-1 text-[11px] text-red-600">{errors.visitorName}</p>
        )}
      </div>

      {/* Email + Phone — side by side on sm+ */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label
            htmlFor="mini-visitorEmail"
            className="block text-[11px] sm:text-xs font-semibold text-slate-700 mb-1.5"
          >
            Email *
          </label>
          <div className="relative">
            <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
            <input
              id="mini-visitorEmail"
              type="email"
              name="visitorEmail"
              value={formData.visitorEmail}
              onChange={handleChange}
              onBlur={handleBlur}
              placeholder="you@example.com"
              autoComplete="email"
              className={inputClass('visitorEmail')}
            />
          </div>
          {touched.visitorEmail && errors.visitorEmail && (
            <p className="mt-1 text-[11px] text-red-600">
              {errors.visitorEmail}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="mini-visitorPhone"
            className="block text-[11px] sm:text-xs font-semibold text-slate-700 mb-1.5"
          >
            Phone *
          </label>
          <div className="relative">
            <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
            <input
              id="mini-visitorPhone"
              type="tel"
              name="visitorPhone"
              value={formData.visitorPhone}
              onChange={handleChange}
              onBlur={handleBlur}
              placeholder="0712345678"
              autoComplete="tel"
              className={inputClass('visitorPhone')}
            />
          </div>
          {touched.visitorPhone && errors.visitorPhone && (
            <p className="mt-1 text-[11px] text-red-600">
              {errors.visitorPhone}
            </p>
          )}
        </div>
      </div>

      {/* Message */}
      <div>
        <label
          htmlFor="mini-message"
          className="block text-[11px] sm:text-xs font-semibold text-slate-700 mb-1.5"
        >
          Your Message *
        </label>
        <div className="relative">
          <MessageSquare className="absolute left-3 top-3 w-4 h-4 text-slate-400 pointer-events-none" />
          <textarea
            id="mini-message"
            name="message"
            value={formData.message}
            onChange={handleChange}
            onBlur={handleBlur}
            rows={3}
            placeholder="Tell us how we can help you..."
            className={`${inputClass('message')} resize-none`}
          />
        </div>
        {touched.message && errors.message ? (
          <p className="mt-1 text-[11px] text-red-600">{errors.message}</p>
        ) : (
          <p className="mt-1 text-[11px] text-slate-400">
            {formData.message.length}/1000 characters
          </p>
        )}
      </div>

      {/* Submit */}
      <div className="pt-1">
        <motion.button
          whileHover={{ y: -1 }}
          whileTap={{ scale: 0.985 }}
          type="submit"
          className="
            group
            w-full
            h-11
            flex
            items-center
            justify-center
            gap-2
            rounded-lg
            bg-gradient-to-r
            from-purple-600
            to-blue-700
            hover:from-purple-700
            hover:to-blue-800
            text-white
            text-sm
            font-semibold
            shadow-md
            shadow-purple-200
            hover:shadow-lg
            hover:shadow-purple-300
            transition-all
            duration-200
          "
        >
          <Send className="w-4 h-4" />
          Continue to Full Enquiry
          <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
        </motion.button>

        <p className="text-[10px] text-slate-500 text-center mt-2.5">
          You'll be taken to a short form to complete your enquiry.
        </p>
      </div>
    </motion.form>
  );
};

export default MiniEnquiryForm;