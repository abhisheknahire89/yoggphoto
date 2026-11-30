/**
 * Yog Photography — Fast First-Paint Entry Point
 *
 * 1. Hydrates all business sections, SEO schema, WhatsApp/Enquiry flows, and analytics
 *    immediately from `src/content.js` with ZERO Three.js/GSAP blocking the initial paint.
 * 2. Displays the instant hero poster (`public/hero-poster.jpg`) while dynamically loading
 *    `src/albumApp.js` after paint (with automatic Lite 3D tiering on slower mobile devices).
 */

import './style.css';
import {
  STUDIO,
  SEO,
  NAV_LINKS,
  ABOUT,
  PORTFOLIO,
  SERVICES,
  PROCESS,
  TESTIMONIALS,
  ENQUIRY
} from './content.js';
import { trackEvent, getTrackedEvents } from './analytics.js';
import { getAudioController } from './audio.js';

const $ = (id) => document.getElementById(id);
const audio = getAudioController();

function buildWhatsAppUrl(customMessage) {
  const text = encodeURIComponent(customMessage || STUDIO.whatsappDefaultMessage);
  return `https://wa.me/${STUDIO.whatsappNumber}?text=${text}`;
}

/**
 * Detects mobile / slower devices or Save-Data mode to select the optimal 3D tier.
 */
function detectDeviceProfile() {
  const conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
  const saveData = Boolean(conn?.saveData);
  const slowNet = ['slow-2g', '2g'].includes(conn?.effectiveType);
  const lowMem = typeof navigator.deviceMemory === 'number' && navigator.deviceMemory <= 4;
  const lowCpu = typeof navigator.hardwareConcurrency === 'number' && navigator.hardwareConcurrency <= 4;
  const isPhone = matchMedia('(max-width: 700px)').matches;
  const liteMode = saveData || slowNet || (isPhone && (lowMem || lowCpu));
  return { liteMode, saveData, slowNet, isPhone };
}

/**
 * Syncs document title, meta description, Open Graph tags, and LocalBusiness JSON-LD schema
 * directly from `src/content.js` so studio edits update SEO automatically.
 */
function syncSeoAndSchema() {
  document.title = SEO.title;
  const descMeta = document.querySelector('meta[name="description"]');
  if (descMeta) descMeta.setAttribute('content', SEO.description);

  const schemaEl = $('localBusinessSchema');
  if (schemaEl) {
    const schema = {
      '@context': 'https://schema.org',
      '@type': ['LocalBusiness', 'ProfessionalService'],
      name: STUDIO.name,
      description: SEO.description,
      url: STUDIO.siteUrl,
      telephone: STUDIO.phoneHref,
      email: STUDIO.email,
      image: `${STUDIO.siteUrl}${SEO.ogImage}`,
      priceRange: STUDIO.priceRange,
      address: {
        '@type': 'PostalAddress',
        addressLocality: STUDIO.city,
        addressRegion: STUDIO.region,
        addressCountry: STUDIO.country
      },
      areaServed: STUDIO.serviceAreas,
      sameAs: [STUDIO.instagramUrl]
    };
    schemaEl.textContent = JSON.stringify(schema, null, 2);
  }
}

/**
 * Populates all business sections from `src/content.js` without hard-coding studio copy.
 */
function renderBusinessSections() {
  // Poster image
  const poster = $('heroPoster');
  if (poster) {
    poster.src = SEO.posterImage;
    poster.alt = SEO.posterAlt;
  }

  // Primary navigation links
  const navList = $('siteNavLinks');
  if (navList) {
    navList.innerHTML = NAV_LINKS.map(
      (link) => `<a href="${link.href}" class="nav-link">${link.label}</a>`
    ).join('');
  }

  // About / Philosophy section
  $('aboutEyebrow').textContent = ABOUT.eyebrow;
  $('aboutHeading').textContent = ABOUT.heading;
  $('aboutLead').textContent = ABOUT.lead;
  $('aboutBody').textContent = ABOUT.body;
  $('aboutStats').innerHTML = ABOUT.highlights
    .map(
      (item) => `
      <div class="stat-item">
        <span class="stat-value">${item.value}</span>
        <span class="stat-label">${item.label}</span>
      </div>`
    )
    .join('');

  // Portfolio / Selected Stories with category filter
  $('storiesEyebrow').textContent = PORTFOLIO.eyebrow;
  $('storiesHeading').textContent = PORTFOLIO.heading;
  $('storiesIntro').textContent = PORTFOLIO.intro;

  const filtersEl = $('storyFilters');
  const gridEl = $('storyGrid');
  let activeCategory = 'All';

  const drawStories = () => {
    const filtered =
      activeCategory === 'All'
        ? PORTFOLIO.stories
        : PORTFOLIO.stories.filter((s) => s.category === activeCategory);

    gridEl.innerHTML = filtered
      .map((story) => {
        const mediaHtml = story.image
          ? `<img src="${story.image}" alt="${story.alt}" loading="lazy" decoding="async" />`
          : `<div class="story-placeholder" style="--card-accent: ${story.accent}">
               <span class="story-placeholder-tag">${story.category.toUpperCase()} · STUDIO SLOT</span>
               <span class="story-placeholder-note">Add client photo in src/content.js</span>
             </div>`;
        return `
        <article class="story-card story-${story.aspect}" data-story-id="${story.id}">
          <div class="story-media">${mediaHtml}</div>
          <div class="story-meta">
            <span class="story-cat">${story.category}</span>
            <h3>${story.title}</h3>
            <p>${story.subtitle}</p>
            <a class="story-link" href="#enquire" data-story-enquire="${story.title}">Enquire for similar coverage →</a>
          </div>
        </article>`;
      })
      .join('');

    gridEl.querySelectorAll('[data-story-enquire]').forEach((anchor) => {
      anchor.addEventListener('click', () => {
        const storyTitle = anchor.getAttribute('data-story-enquire');
        trackEvent('story_select', { story: storyTitle });
        const msg = $('enqMessage');
        if (msg && !msg.value.trim()) {
          msg.value = `We loved "${storyTitle}" and would love to check availability for our celebration.`;
        }
      });
    });
  };

  filtersEl.innerHTML = PORTFOLIO.categories
    .map(
      (cat) =>
        `<button type="button" class="filter-pill${cat === 'All' ? ' is-active' : ''}" data-cat="${cat}" aria-pressed="${cat === 'All'}">${cat}</button>`
    )
    .join('');

  filtersEl.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-cat]');
    if (!btn) return;
    activeCategory = btn.getAttribute('data-cat');
    filtersEl.querySelectorAll('button').forEach((b) => {
      const on = b === btn;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-pressed', String(on));
    });
    drawStories();
  });
  drawStories();

  // Services
  $('servicesEyebrow').textContent = SERVICES.eyebrow;
  $('servicesHeading').textContent = SERVICES.heading;
  $('servicesGrid').innerHTML = SERVICES.items
    .map(
      (srv) => `
      <article class="service-card">
        <div class="service-top">
          <span class="service-num">${srv.number}</span>
          <span class="service-marathi">${srv.marathi}</span>
        </div>
        <h3>${srv.title}</h3>
        <p class="service-desc">${srv.description}</p>
        <p class="service-deliv">${srv.deliverables}</p>
      </article>`
    )
    .join('');

  // Process
  $('processEyebrow').textContent = PROCESS.eyebrow;
  $('processHeading').textContent = PROCESS.heading;
  $('processGrid').innerHTML = PROCESS.steps
    .map(
      (st) => `
      <div class="process-step">
        <span class="process-num">${st.num}</span>
        <h3>${st.title}</h3>
        <p>${st.text}</p>
      </div>`
    )
    .join('');

  // Testimonials
  $('testimonialsEyebrow').textContent = TESTIMONIALS.eyebrow;
  $('testimonialsHeading').textContent = TESTIMONIALS.heading;
  $('testimonialsGrid').innerHTML = TESTIMONIALS.items
    .map(
      (t) => `
      <blockquote class="quote-card">
        <p>“${t.quote}”</p>
        <footer>
          <strong>${t.author}</strong>
          <span>${t.context}</span>
        </footer>
      </blockquote>`
    )
    .join('');

  // Enquiry & Contact section
  $('enquiryEyebrow').textContent = ENQUIRY.eyebrow;
  $('enquiryHeading').textContent = ENQUIRY.heading;
  $('enquiryLead').textContent = ENQUIRY.lead;
  $('enquiryPromise').textContent = ENQUIRY.responsePromise;

  const eventSelect = $('enqEvent');
  eventSelect.innerHTML = ENQUIRY.eventTypes
    .map((t) => `<option value="${t}">${t}</option>`)
    .join('');

  const waHref = buildWhatsAppUrl();
  ['heroWaBtn', 'enquiryWaBtn', 'floatingWaBtn', 'footerWaLink'].forEach((id) => {
    const el = $(id);
    if (!el) return;
    el.href = waHref;
    el.addEventListener('click', () => {
      trackEvent('whatsapp_click', { placement: id, city: STUDIO.city });
    });
  });

  const phoneEl = $('studioPhoneLink');
  if (phoneEl) {
    phoneEl.textContent = STUDIO.phoneDisplay;
    phoneEl.href = `tel:${STUDIO.phoneHref}`;
    phoneEl.addEventListener('click', () => trackEvent('phone_click', { placement: 'enquiry' }));
  }

  const igEl = $('studioInstaLink');
  if (igEl) {
    igEl.textContent = STUDIO.instagramHandle;
    igEl.href = STUDIO.instagramUrl;
    igEl.addEventListener('click', () => trackEvent('instagram_click', { placement: 'enquiry' }));
  }

  $('studioCityText').textContent = `${STUDIO.city}, ${STUDIO.region} · Serving ${STUDIO.serviceAreas.slice(0, 4).join(', ')} & Destinations`;
  $('footerStudioMeta').textContent = `${STUDIO.name} · ${STUDIO.city}, ${STUDIO.region} · ${STUDIO.phoneDisplay}`;
  $('footerYear').textContent = `© ${new Date().getFullYear()} ${STUDIO.name}. All rights reserved.`;
}

/**
 * Wires enquiry form submission + WhatsApp pre-fill + analytics tracking.
 */
function setupEnquiryForm() {
  const form = $('enquiryForm');
  const statusEl = $('enquiryStatus');
  if (!form) return;

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const data = new FormData(form);
    const name = String(data.get('name') || '').trim();
    const phone = String(data.get('phone') || '').trim();
    const eventType = String(data.get('eventType') || '').trim();
    const date = String(data.get('eventDate') || '').trim();
    const city = String(data.get('city') || '').trim();
    const message = String(data.get('message') || '').trim();

    if (!name || !phone) {
      statusEl.hidden = false;
      statusEl.className = 'form-status is-error';
      statusEl.textContent = 'Please enter your name and phone / WhatsApp number.';
      return;
    }

    // Track enquiry submission via analytics hook
    trackEvent('enquiry_submit', {
      eventType,
      city: city || STUDIO.city,
      hasDate: Boolean(date)
    });

    const summary = [
      `Hello ${STUDIO.name},`,
      `Name: ${name}`,
      `Phone: ${phone}`,
      `Celebration: ${eventType}`,
      date ? `Dates: ${date}` : '',
      city ? `City/Venue: ${city}` : '',
      message ? `Notes: ${message}` : ''
    ]
      .filter(Boolean)
      .join('\n');

    const waDirect = buildWhatsAppUrl(summary);
    statusEl.hidden = false;
    statusEl.className = 'form-status is-success';
    statusEl.innerHTML = `
      <strong>Thank you, ${name}.</strong> Your enquiry details are ready.
      <a class="status-wa-link" href="${waDirect}" target="_blank" rel="noopener noreferrer">Send directly on WhatsApp ↗</a>
    `;

    statusEl.querySelector('.status-wa-link')?.addEventListener('click', () => {
      trackEvent('whatsapp_click', { placement: 'enquiry_confirmation', eventType });
    });
  });
}

/**
 * Header scroll state, mobile navigation drawer, and floating mobile WhatsApp visibility.
 */
function setupNavigationChrome() {
  const header = $('siteHeader');
  const hero = $('heroSection');
  const floatingWa = $('floatingWaBtn');
  const menuBtn = $('mobileMenuBtn');
  const navDrawer = $('siteNavLinks');

  if (menuBtn && navDrawer) {
    menuBtn.addEventListener('click', () => {
      const open = navDrawer.classList.toggle('is-open');
      menuBtn.setAttribute('aria-expanded', String(open));
    });
    navDrawer.addEventListener('click', (e) => {
      if (e.target.closest('a')) {
        navDrawer.classList.remove('is-open');
        menuBtn.setAttribute('aria-expanded', 'false');
      }
    });
  }

  audio.bindHeaderButton();

  const updateScrollChrome = () => {
    const heroBottom = hero ? hero.offsetTop + hero.offsetHeight - 120 : 500;
    const pastHero = window.scrollY > Math.min(220, heroBottom * 0.4);
    header?.classList.toggle('is-scrolled', pastHero);
    const inAlbum = hero ? window.scrollY <= hero.offsetTop + hero.offsetHeight - window.innerHeight * 0.55 : window.scrollY < 450;
    audio.setInAlbumSection(inAlbum);
    if (floatingWa) {
      const revealAt = hero ? Math.max(320, hero.offsetTop + hero.offsetHeight - window.innerHeight * 0.65) : 500;
      floatingWa.classList.toggle('is-visible', window.scrollY > revealAt);
    }
  };
  window.addEventListener('scroll', updateScrollChrome, { passive: true });
  updateScrollChrome();
}

/**
 * Deferred 3D Album Loader:
 * - Page + hero poster display immediately.
 * - Three.js + GSAP load lazily after First Paint.
 * - Slow/mobile devices receive Lite 3D settings automatically.
 */
function scheduleDeferredAlbum() {
  const siteOpenedAt = performance.now();
  const profile = detectDeviceProfile();
  const statusPill = $('albumLoadStatus');
  let albumPromise = null;

  if (statusPill) {
    statusPill.textContent = profile.liteMode
      ? 'Opening lighter mobile 3D album…'
      : 'Preparing interactive 3D album…';
  }

  const startLoad = () => {
    if (albumPromise) return albumPromise;
    albumPromise = import('./albumApp.js')
      .then((mod) => mod.mountAlbum({ liteMode: profile.liteMode, siteOpenedAt }))
      .then((api) => {
        if (statusPill) statusPill.hidden = true;
        return api;
      })
      .catch((err) => {
        console.error('Deferred 3D album failed to load:', err);
        if (statusPill) {
          statusPill.textContent = '3D unavailable on this device — explore our stories below.';
        }
      });
    return albumPromise;
  };

  // Expose site-level diagnostics for QA verification
  window.__YOG_SITE__ = {
    profile,
    getTrackedEvents,
    getAudioState: () => audio.getState(),
    startLoad
  };

  // Defer Three.js/GSAP bundle until right after first paint so LCP is the instant poster image,
  // then auto-open the album 1.5s after website open!
  const launchAfterPaint = () => {
    setTimeout(() => startLoad(), 40);
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => requestAnimationFrame(launchAfterPaint), { once: true });
  } else {
    requestAnimationFrame(launchAfterPaint);
  }
}

syncSeoAndSchema();
renderBusinessSections();
setupEnquiryForm();
setupNavigationChrome();
scheduleDeferredAlbum();
