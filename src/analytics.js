/**
 * Lightweight, zero-dependency analytics dispatcher for Yog Photography.
 *
 * Automatically forwards tracked events (enquiries, WhatsApp clicks, album interactions)
 * to Google Analytics 4 (`gtag`), Meta/Instagram Pixel (`fbq`), Google Tag Manager (`dataLayer`),
 * a DOM CustomEvent (`yog:analytics`), and any optional `ANALYTICS.onEvent` callback in `src/content.js`.
 */

import { ANALYTICS } from './content.js';

const eventLog = [];

export function trackEvent(name, params = {}) {
  const payload = {
    event: name,
    timestamp: new Date().toISOString(),
    ...params
  };

  eventLog.push(payload);

  if (ANALYTICS.debug) {
    console.info('[Yog Analytics]', name, payload);
  }

  // Google Analytics 4 (gtag.js)
  if (typeof window !== 'undefined' && typeof window.gtag === 'function') {
    window.gtag('event', name, params);
  }

  // Meta / Instagram Pixel (fbq)
  if (typeof window !== 'undefined' && typeof window.fbq === 'function') {
    if (name === 'enquiry_submit') {
      window.fbq('track', 'Lead', params);
    } else if (name === 'whatsapp_click' || name === 'phone_click') {
      window.fbq('track', 'Contact', params);
    } else {
      window.fbq('trackCustom', name, params);
    }
  }

  // Google Tag Manager (dataLayer)
  if (typeof window !== 'undefined' && Array.isArray(window.dataLayer)) {
    window.dataLayer.push(payload);
  }

  // Optional studio callback in src/content.js
  if (typeof ANALYTICS.onEvent === 'function') {
    try {
      ANALYTICS.onEvent(name, payload);
    } catch {
      // Never break UX on analytics callback error
    }
  }

  // Standard DOM event for external scripts & automated verification
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('yog:analytics', { detail: payload }));
  }

  return payload;
}

export function getTrackedEvents() {
  return [...eventLog];
}
