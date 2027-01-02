// src/components/Enquiry/SourceTracker.jsx
// Counts a visit to the home page and notes how the visitor found it, for the
// enquiry form and the enquiry analytics.

import { useEffect, useRef } from 'react';
import { analyticsAPI } from '../../services/analyticsAPI';

const SITES = ['google', 'facebook', 'instagram', 'linkedin', 'tiktok', 'twitter', 'youtube'];

const getId = (storage, key, prefix) => {
  let id = storage.getItem(key);
  if (!id) {
    id = `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 11)}`;
    storage.setItem(key, id);
  }
  return id;
};

const getSource = (tag) => {
  if (tag) return tag.toLowerCase();
  if (!document.referrer) return '';
  const host = new URL(document.referrer).hostname;
  if (host === window.location.hostname) return '';
  if (host === 't.co' || host === 'x.com') return 'twitter';
  return SITES.find(site => host.includes(site)) || 'referral';
};

const getDevice = () => {
  const agent = navigator.userAgent;
  if (/tablet|ipad|playbook|silk|android(?!.*mobile)/i.test(agent)) return 'tablet';
  return /mobi|android|iphone|ipod/i.test(agent) ? 'mobile' : 'desktop';
};

// The order matters: Edge and Opera also call themselves Chrome, and Android also calls itself Linux
const findName = (names) => names.find(([pattern]) => pattern.test(navigator.userAgent))?.[1] || 'Other';
const BROWSERS = [[/Edg/, 'Edge'], [/OPR|Opera/, 'Opera'], [/Firefox/, 'Firefox'], [/Chrome|CriOS/, 'Chrome'], [/Safari/, 'Safari']];
const SYSTEMS = [[/Android/, 'Android'], [/iPhone|iPad|iPod/, 'iOS'], [/Windows/, 'Windows'], [/Mac OS/, 'macOS'], [/Linux/, 'Linux']];

const track = () => {
  const tags = new URLSearchParams(window.location.search);
  const [utmSource, utmMedium, utmCampaign, utmTerm, utmContent] =
    ['source', 'medium', 'campaign', 'term', 'content'].map(name => tags.get(`utm_${name}`));

  // Someone who comes back straight to the site keeps how they first found it
  const found = getSource(utmSource);
  if (found) localStorage.setItem('visitorSource', found);
  if (utmSource) {
    localStorage.setItem('utmSource', utmSource);
    localStorage.setItem('utmMedium', utmMedium || '');
    localStorage.setItem('utmCampaign', utmCampaign || '');
  }

  return analyticsAPI.trackPageView({
    visitorId: getId(localStorage, 'visitorId', 'visitor'),
    sessionId: getId(sessionStorage, 'sessionId', 'session'),
    source: found || 'direct',
    sourceUrl: window.location.href,
    referrer: document.referrer || null,
    utmSource, utmMedium, utmCampaign, utmTerm, utmContent,
    page: window.location.pathname,
    pageTitle: 'Home',
    path: window.location.pathname + window.location.search,
    device: getDevice(),
    browser: findName(BROWSERS),
    os: findName(SYSTEMS),
    screenWidth: window.innerWidth,
    screenHeight: window.innerHeight
  });
};

const SourceTracker = () => {
  const isTracked = useRef(false);
  useEffect(() => {
    if (isTracked.current) return;
    isTracked.current = true;
    try {
      track();
    } catch (error) {
      console.warn('The visit could not be counted:', error); // storage may be off
    }
  }, []);
  return null;
};

export default SourceTracker;
