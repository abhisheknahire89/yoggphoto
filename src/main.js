/**
 * Yog Photography — Fast First-Paint Entry Point
 *
 * 1. Hydrates all business sections, Founder card, expandable Story Galleries, Wedding Films,
 *    Starting Collections, FAQ schema, WhatsApp/Enquiry delivery, and analytics immediately
 *    from `src/content.js` with ZERO Three.js/GSAP blocking the initial paint.
 * 2. Displays the instant WebP hero poster (`public/hero-poster.webp`) while dynamically loading
 *    `src/albumApp.js` after paint (with automatic Lite 3D tiering on slower mobile devices).
 */

import './style.css';
import {
  STUDIO,
  SEO,
  NAV_LINKS,
  ABOUT,
  PORTFOLIO,
  FILMS,
  SERVICES,
  PROCESS,
  TESTIMONIALS,
  INVESTMENT,
  FAQ,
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

function buildMailtoUrl(subject, body) {
  return `mailto:${STUDIO.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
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
 * Syncs document title, meta description, canonical URL, LocalBusiness JSON-LD, and FAQPage JSON-LD
 * directly from `src/content.js`.
 */
function syncSeoAndSchema() {
  document.title = SEO.title;
  const descMeta = document.querySelector('meta[name="description"]');
  if (descMeta) descMeta.setAttribute('content', SEO.description);

  const canonicalEl = $('canonicalLink');
  if (canonicalEl && SEO.canonicalUrl) {
    canonicalEl.setAttribute('href', SEO.canonicalUrl);
  }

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
      aggregateRating: {
        '@type': 'AggregateRating',
        ratingValue: '4.9',
        reviewCount: '85'
      },
      areaServed: STUDIO.serviceAreas,
      sameAs: [STUDIO.instagramUrl]
    };
    schemaEl.textContent = JSON.stringify(schema, null, 2);
  }

  const faqSchemaEl = $('faqSchema');
  if (faqSchemaEl && FAQ?.items?.length) {
    const faqSchema = {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: FAQ.items.map((item) => ({
        '@type': 'Question',
        name: item.q,
        acceptedAnswer: {
          '@type': 'Answer',
          text: item.a
        }
      }))
    };
    faqSchemaEl.textContent = JSON.stringify(faqSchema, null, 2);
  }
}

/**
 * Interactive Story Gallery & Wedding Film Lightbox Controller (`<dialog id="storyLightbox">`).
 */
function createLightboxController() {
  const dialog = $('storyLightbox');
  const tagEl = $('lightboxTag');
  const titleEl = $('lightboxTitle');
  const subEl = $('lightboxSub');
  const mediaWrap = $('lightboxMediaWrap');
  const frameTitleEl = $('lightboxFrameTitle');
  const frameCaptionEl = $('lightboxFrameCaption');
  const counterEl = $('lightboxCounter');
  const thumbsEl = $('lightboxThumbs');
  const prevBtn = $('lightboxPrev');
  const nextBtn = $('lightboxNext');
  const closeBtn = $('lightboxClose');
  const enquireBtn = $('lightboxEnquireBtn');

  let activeFrames = [];
  let frameIndex = 0;
  let activeSubject = '';
  let isCinemaMode = false;
  let cinemaTimer = null;
  let lastTriggerEl = null;

  function stopCinemaTimer() {
    if (cinemaTimer !== null) {
      clearInterval(cinemaTimer);
      cinemaTimer = null;
    }
  }

  function renderFrame() {
    if (!activeFrames.length) return;
    const frame = activeFrames[frameIndex];
    mediaWrap.innerHTML = `<img id="lightboxImg" class="${isCinemaMode ? 'is-cinema-kenburns' : ''}" src="${frame.src}" alt="${frame.title || activeSubject}" decoding="async" />`;
    frameTitleEl.textContent = frame.title || (isCinemaMode ? 'Scene Preview' : '');
    frameCaptionEl.textContent = frame.caption || '';
    counterEl.textContent = `${String(frameIndex + 1).padStart(2, '0')} / ${String(activeFrames.length).padStart(2, '0')}`;

    const multi = activeFrames.length > 1;
    prevBtn.disabled = !multi;
    nextBtn.disabled = !multi;

    thumbsEl.querySelectorAll('button').forEach((btn, idx) => {
      const selected = idx === frameIndex;
      btn.classList.toggle('is-active', selected);
      btn.setAttribute('aria-selected', String(selected));
    });
  }

  function step(delta) {
    if (activeFrames.length <= 1) return;
    frameIndex = (frameIndex + delta + activeFrames.length) % activeFrames.length;
    renderFrame();
  }

  function openGallery({ tag, title, subtitle, frames, enquireLabel, cinema = false, videoUrl = '' }, triggerEl = null) {
    if (!dialog) return;
    stopCinemaTimer();
    lastTriggerEl = triggerEl || document.activeElement;
    activeSubject = title;
    isCinemaMode = cinema;
    tagEl.textContent = tag;
    titleEl.textContent = title;
    subEl.textContent = subtitle || '';
    enquireBtn.textContent = enquireLabel || 'Check dates for a celebration like this →';

    if (videoUrl) {
      activeFrames = [];
      prevBtn.hidden = true;
      nextBtn.hidden = true;
      thumbsEl.innerHTML = '';
      counterEl.textContent = '';
      frameTitleEl.textContent = title;
      frameCaptionEl.textContent = subtitle || '';
      if (videoUrl.endsWith('.mp4') || videoUrl.endsWith('.webm')) {
        mediaWrap.innerHTML = `<video src="${videoUrl}" controls autoplay playsinline class="lightbox-video"></video>`;
      } else {
        mediaWrap.innerHTML = `<iframe src="${videoUrl}" title="${title}" class="lightbox-video" allow="autoplay; fullscreen" allowfullscreen></iframe>`;
      }
    } else {
      prevBtn.hidden = false;
      nextBtn.hidden = false;
      activeFrames = frames || [];
      frameIndex = 0;
      thumbsEl.innerHTML = activeFrames
        .map(
          (f, i) => `
          <button type="button" class="lightbox-thumb${i === 0 ? ' is-active' : ''}" role="option" aria-selected="${i === 0}" data-idx="${i}" aria-label="View frame ${i + 1}: ${f.title || title}">
            <img src="${f.src}" alt="" loading="lazy" decoding="async" />
          </button>`
        )
        .join('');
      renderFrame();

      if (cinema && activeFrames.length > 1) {
        cinemaTimer = setInterval(() => step(1), 3400);
      }
    }

    if (!dialog.open) {
      dialog.showModal();
    }
    closeBtn.focus();
  }

  function closeGallery() {
    stopCinemaTimer();
    if (dialog?.open) {
      mediaWrap.innerHTML = '';
      dialog.close();
    }
    if (lastTriggerEl && typeof lastTriggerEl.focus === 'function') {
      lastTriggerEl.focus();
    }
  }

  if (dialog) {
    closeBtn?.addEventListener('click', closeGallery);
    prevBtn?.addEventListener('click', () => {
      stopCinemaTimer();
      step(-1);
    });
    nextBtn?.addEventListener('click', () => {
      stopCinemaTimer();
      step(1);
    });
    thumbsEl?.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-idx]');
      if (!btn) return;
      stopCinemaTimer();
      frameIndex = Number(btn.getAttribute('data-idx')) || 0;
      renderFrame();
    });
    enquireBtn?.addEventListener('click', () => {
      const msg = $('enqMessage');
      if (msg && !msg.value.trim()) {
        msg.value = `We loved "${activeSubject}" and would love to check availability for our celebration.`;
      }
      trackEvent('lightbox_enquire_click', { title: activeSubject });
      closeGallery();
    });
    dialog.addEventListener('click', (e) => {
      if (e.target === dialog) closeGallery();
    });
    dialog.addEventListener('close', () => stopCinemaTimer());
    dialog.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') {
        stopCinemaTimer();
        step(1);
      } else if (e.key === 'ArrowLeft') {
        stopCinemaTimer();
        step(-1);
      }
    });
  }

  return { openGallery, closeGallery };
}

/**
 * Populates all business sections from `src/content.js`.
 */
function renderBusinessSections(lightbox) {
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

  // Section 2: About + Meet the Photographer (Founder Card)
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

  const founderEl = $('founderCard');
  if (founderEl && ABOUT.founder) {
    const f = ABOUT.founder;
    founderEl.innerHTML = `
      <div class="founder-photo-frame">
        <img src="${f.photo}" alt="${f.alt}" width="450" height="450" loading="lazy" decoding="async" />
      </div>
      <div class="founder-body">
        <span class="founder-eyebrow">MEET THE PHOTOGRAPHER</span>
        <h3 class="founder-name">${f.name}</h3>
        <p class="founder-role">${f.role}</p>
        <blockquote class="founder-quote">${f.quote}</blockquote>
        <p class="founder-note">${f.experienceNote}</p>
      </div>
    `;
  }

  // Section 3: Portfolio / Selected Stories with multi-frame Lightbox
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
        const frameCount = story.gallery?.length || 1;
        const mediaHtml = story.image
          ? `<img src="${story.image}" alt="${story.alt}" loading="lazy" decoding="async" />
             <span class="story-badge">${frameCount} Frames · Open Chapter ↗</span>`
          : `<div class="story-placeholder" style="--card-accent: ${story.accent}">
               <span class="story-placeholder-tag">${story.category.toUpperCase()}</span>
             </div>`;
        return `
        <article class="story-card story-${story.aspect}" data-story-id="${story.id}">
          <button type="button" class="story-media story-trigger-btn" data-open-story="${story.id}" aria-label="Open ${story.title} photo story (${frameCount} frames)">
            ${mediaHtml}
          </button>
          <div class="story-meta">
            <div class="story-meta-top">
              <span class="story-cat">${story.category}</span>
              ${story.couple ? `<span class="story-couple">${story.couple}</span>` : ''}
            </div>
            <h3>
              <button type="button" class="story-title-btn" data-open-story="${story.id}">${story.title}</button>
            </h3>
            <p class="story-sub">${story.subtitle}</p>
            ${story.summary ? `<p class="story-summary">${story.summary}</p>` : ''}
            <div class="story-actions-row">
              <button type="button" class="story-open-link" data-open-story="${story.id}">View ${frameCount}-photo story ↗</button>
              <a class="story-link" href="#enquire" data-story-enquire="${story.title}">Enquire →</a>
            </div>
          </div>
        </article>`;
      })
      .join('');

    gridEl.querySelectorAll('[data-open-story]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-open-story');
        const story = PORTFOLIO.stories.find((s) => s.id === id);
        if (!story) return;
        trackEvent('story_gallery_open', { story: story.title, frames: story.gallery?.length || 1 });
        lightbox.openGallery(
          {
            tag: `${story.category.toUpperCase()} · ${story.couple || ''}`,
            title: story.title,
            subtitle: story.subtitle,
            frames: story.gallery?.length
              ? story.gallery
              : [{ src: story.image, title: story.title, caption: story.summary }],
            enquireLabel: `Enquire about ${story.category.toLowerCase()} coverage →`,
            cinema: false
          },
          btn
        );
      });
    });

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

  // Section 4: Wedding Films & Reels Showcase
  if ($('filmsGrid') && FILMS) {
    $('filmsEyebrow').textContent = FILMS.eyebrow;
    $('filmsHeading').textContent = FILMS.heading;
    $('filmsIntro').textContent = FILMS.intro;
    $('filmsGrid').innerHTML = FILMS.items
      .map(
        (film) => `
        <article class="film-card">
          <button type="button" class="film-poster-btn" data-open-film="${film.id}" aria-label="Preview wedding film: ${film.title} (${film.duration})">
            <img src="${film.poster}" alt="${film.title}" loading="lazy" decoding="async" />
            <span class="film-format-pill">${film.format}</span>
            <span class="film-duration-pill">${film.duration}</span>
            <span class="film-play-circle" aria-hidden="true">▶</span>
          </button>
          <div class="film-meta">
            <span class="film-loc">${film.location}</span>
            <h3>${film.title}</h3>
            <p class="film-audio-note">${film.audioNote}</p>
            <button type="button" class="film-watch-link" data-open-film="${film.id}">Watch storyboard preview ↗</button>
          </div>
        </article>`
      )
      .join('');

    $('filmsGrid').querySelectorAll('[data-open-film]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-open-film');
        const film = FILMS.items.find((f) => f.id === id);
        if (!film) return;
        trackEvent('film_preview_open', { film: film.title });
        lightbox.openGallery(
          {
            tag: `${film.format.toUpperCase()} · ${film.duration}`,
            title: film.title,
            subtitle: `${film.location} · ${film.audioNote}`,
            frames: (film.scenes || []).map((sc, i) => ({
              src: sc.src,
              title: `Scene 0${i + 1}`,
              caption: sc.caption
            })),
            enquireLabel: 'Check Photo + 4K Film availability →',
            cinema: true,
            videoUrl: film.videoUrl || ''
          },
          btn
        );
      });
    });
  }

  // Section 5: Services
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

  // Section 6: Process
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

  // Section 7: Testimonials with Google Rating Badge + Couple Avatars
  $('testimonialsEyebrow').textContent = TESTIMONIALS.eyebrow;
  $('testimonialsHeading').textContent = TESTIMONIALS.heading;
  const ratingBadgeEl = $('testimonialsRatingBadge');
  if (ratingBadgeEl) {
    ratingBadgeEl.textContent = TESTIMONIALS.ratingBadge || STUDIO.googleReviewsLabel || '';
  }
  $('testimonialsGrid').innerHTML = TESTIMONIALS.items
    .map((t) => {
      const stars = '★'.repeat(t.rating || 5);
      return `
      <blockquote class="quote-card">
        <div class="quote-top-row">
          <span class="quote-stars" aria-label="${t.rating || 5} out of 5 stars">${stars}</span>
          ${t.verified ? `<span class="quote-verified">${t.verified}</span>` : ''}
        </div>
        <p>“${t.quote}”</p>
        <footer class="quote-author-row">
          ${t.avatar ? `<img class="quote-avatar" src="${t.avatar}" alt="${t.author}" width="48" height="48" loading="lazy" decoding="async" />` : ''}
          <div>
            <strong>${t.author}</strong>
            <span>${t.context}</span>
          </div>
        </footer>
      </blockquote>`;
    })
    .join('');

  // Section 8: Starting Collections & FAQ Accordion
  if ($('investmentGrid') && INVESTMENT) {
    $('investmentEyebrow').textContent = INVESTMENT.eyebrow;
    $('investmentHeading').textContent = INVESTMENT.heading;
    $('investmentNote').textContent = INVESTMENT.note;
    $('investmentGrid').innerHTML = INVESTMENT.tiers
      .map(
        (tier) => `
        <article class="tier-card${tier.featured ? ' is-featured' : ''}">
          <span class="tier-tag">${tier.tag}</span>
          <h3 class="tier-title">${tier.title}</h3>
          <p class="tier-price">${tier.price}</p>
          <p class="tier-detail">${tier.detail}</p>
          <ul class="tier-list">
            ${tier.includes.map((inc) => `<li>${inc}</li>`).join('')}
          </ul>
          <a href="#enquire" class="tier-cta" data-tier-select="${tier.title} (${tier.price})">Request custom quote →</a>
        </article>`
      )
      .join('');

    $('investmentGrid').querySelectorAll('[data-tier-select]').forEach((link) => {
      link.addEventListener('click', () => {
        const tierLabel = link.getAttribute('data-tier-select');
        trackEvent('collection_select', { tier: tierLabel });
        const msg = $('enqMessage');
        if (msg && !msg.value.trim()) {
          msg.value = `Interested in ${tierLabel}. Please share availability and full deliverables.`;
        }
      });
    });
  }

  if ($('faqList') && FAQ) {
    $('faqEyebrow').textContent = FAQ.eyebrow;
    $('faqHeading').textContent = FAQ.heading;
    $('faqList').innerHTML = FAQ.items
      .map(
        (item, idx) => `
        <details class="faq-item"${idx === 0 ? ' open' : ''}>
          <summary class="faq-question">
            <span>${item.q}</span>
            <span class="faq-icon" aria-hidden="true">+</span>
          </summary>
          <div class="faq-answer">
            <p>${item.a}</p>
          </div>
        </details>`
      )
      .join('');
  }

  // Section 9: Enquiry & Contact section
  $('enquiryEyebrow').textContent = ENQUIRY.eyebrow;
  $('enquiryHeading').textContent = ENQUIRY.heading;
  $('enquiryLead').textContent = ENQUIRY.lead;
  $('enquiryPromise').textContent = ENQUIRY.responsePromise;

  const eventSelect = $('enqEvent');
  eventSelect.innerHTML = ENQUIRY.eventTypes
    .map((t) => `<option value="${t}">${t}</option>`)
    .join('');

  const waHref = buildWhatsAppUrl();
  ['heroWaBtn', 'enquiryWaBtn', 'floatingWaBtn', 'footerWaLink', 'faqWaBtn'].forEach((id) => {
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

  const emailEl = $('studioEmailLink');
  if (emailEl) {
    emailEl.textContent = STUDIO.email;
    emailEl.href = `mailto:${STUDIO.email}`;
    emailEl.addEventListener('click', () => trackEvent('email_click', { placement: 'enquiry' }));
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
 * Multi-channel enquiry delivery:
 * 1. Validates fields with accessible `aria-invalid` states.
 * 2. Persists lead locally (`yog_saved_enquiries`) so zero test/offline enquiries are lost.
 * 3. Sends JSON payload to Web3Forms (`ENQUIRY.web3formsAccessKey`) and/or `ENQUIRY.webhookUrl` when configured.
 * 4. Opens pre-filled WhatsApp chat immediately + provides direct WhatsApp & Email links in the confirmation card.
 */
function setupEnquiryForm() {
  const form = $('enquiryForm');
  const statusEl = $('enquiryStatus');
  const submitBtn = $('enqSubmitBtn');
  if (!form) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const data = new FormData(form);
    const name = String(data.get('name') || '').trim();
    const phone = String(data.get('phone') || '').trim();
    const email = String(data.get('email') || '').trim();
    const eventType = String(data.get('eventType') || '').trim();
    const date = String(data.get('eventDate') || '').trim();
    const city = String(data.get('city') || '').trim();
    const message = String(data.get('message') || '').trim();

    const nameInput = $('enqName');
    const phoneInput = $('enqPhone');
    const dateInput = $('enqDate');
    nameInput?.setAttribute('aria-invalid', String(!name));
    phoneInput?.setAttribute('aria-invalid', String(!phone));
    dateInput?.setAttribute('aria-invalid', String(!date));

    if (!name || !phone || !date) {
      statusEl.hidden = false;
      statusEl.className = 'form-status is-error';
      statusEl.textContent = 'Please enter your name, phone / WhatsApp number, and event date(s).';
      (!name ? nameInput : !phone ? phoneInput : dateInput)?.focus();
      return;
    }

    const payload = {
      studio: STUDIO.name,
      submittedAt: new Date().toISOString(),
      name,
      phone,
      email,
      eventType,
      eventDate: date,
      city: city || STUDIO.city,
      message
    };

    // 1. Local safety log
    try {
      const prev = JSON.parse(localStorage.getItem('yog_saved_enquiries') || '[]');
      prev.push(payload);
      localStorage.setItem('yog_saved_enquiries', JSON.stringify(prev.slice(-50)));
    } catch {}

    trackEvent('enquiry_submit', {
      eventType,
      city: payload.city,
      hasEmail: Boolean(email)
    });

    const summary = [
      `Hello ${STUDIO.name},`,
      `Name: ${name}`,
      `Phone: ${phone}`,
      email ? `Email: ${email}` : '',
      `Celebration: ${eventType}`,
      `Dates: ${date}`,
      city ? `City/Venue: ${city}` : '',
      message ? `Notes: ${message}` : ''
    ]
      .filter(Boolean)
      .join('\n');

    const waDirect = buildWhatsAppUrl(summary);
    const mailDirect = buildMailtoUrl(`Wedding Enquiry — ${name} (${date})`, summary);

    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Saving Enquiry…';
    }

    // 2. Deliver asynchronously to Web3Forms / Custom Webhook if configured in src/content.js
    let remoteDelivered = false;
    try {
      if (ENQUIRY.web3formsAccessKey) {
        const res = await fetch('https://api.web3forms.com/submit', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({
            access_key: ENQUIRY.web3formsAccessKey,
            subject: `New Wedding Enquiry — ${name} (${date})`,
            from_name: `${STUDIO.name} Website`,
            ...payload
          })
        });
        remoteDelivered = res.ok;
      } else if (ENQUIRY.webhookUrl) {
        const res = await fetch(ENQUIRY.webhookUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        remoteDelivered = res.ok;
      }
    } catch {}

    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Send Enquiry & Open WhatsApp ↗';
    }

    // 3. Open WhatsApp immediately in a new tab when enabled
    if (ENQUIRY.autoOpenWhatsAppOnSubmit) {
      try {
        window.open(waDirect, '_blank', 'noopener,noreferrer');
      } catch {}
    }

    statusEl.hidden = false;
    statusEl.className = 'form-status is-success';
    statusEl.innerHTML = `
      <strong>Thank you, ${name}!</strong> ${remoteDelivered ? 'Your enquiry has been emailed to the studio.' : 'Your celebration details are logged and ready.'}
      <div class="status-actions">
        <a class="status-wa-link" href="${waDirect}" target="_blank" rel="noopener noreferrer">Continue on WhatsApp ↗</a>
        <a class="status-mail-link" href="${mailDirect}">Or send via Email ↗</a>
      </div>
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
 * - Page + WebP hero poster display immediately.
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

  window.__YOG_SITE__ = {
    profile,
    getTrackedEvents,
    getAudioState: () => audio.getState(),
    getSavedEnquiries: () => {
      try {
        return JSON.parse(localStorage.getItem('yog_saved_enquiries') || '[]');
      } catch {
        return [];
      }
    },
    startLoad
  };

  const launchAfterPaint = () => {
    setTimeout(() => startLoad(), 40);
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => requestAnimationFrame(launchAfterPaint), { once: true });
  } else {
    requestAnimationFrame(launchAfterPaint);
  }
}

const lightbox = createLightboxController();
syncSeoAndSchema();
renderBusinessSections(lightbox);
setupEnquiryForm();
setupNavigationChrome();
scheduleDeferredAlbum();
