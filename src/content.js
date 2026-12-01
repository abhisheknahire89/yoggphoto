/**
 * Studio Content & Business Configuration — Yog Photography
 *
 * Edit all website copy, studio contact info, city, WhatsApp number,
 * portfolio stories, wedding films, services, starting collections, FAQs,
 * testimonials, SEO metadata, and enquiry webhook keys here without touching code.
 */

export const STUDIO = {
  name: 'Yog Photography',
  wordmark: 'yog.',
  tagline: 'The Book of Life',
  subtitle: 'Indian Wedding & Family Storytelling',
  city: 'Pune',
  region: 'Maharashtra',
  country: 'India',
  serviceAreas: ['Pune', 'Mumbai', 'Nashik', 'Satara', 'Kolhapur', 'Destination Weddings'],
  // Update your live studio phone & WhatsApp number below before publishing:
  phoneDisplay: '+91 98220 48210',
  phoneHref: '+919822048210',
  whatsappNumber: '919822048210', // Country code + digits only (no + or spaces)
  whatsappDefaultMessage:
    'Hello Yog Photography, we would love to check wedding photography & film availability for our dates.',
  email: 'hello@yogphotography.in',
  instagramHandle: '@yog.photography',
  instagramUrl: 'https://instagram.com/yog.photography',
  googleReviewsLabel: '4.9 ★ · 85+ Google Reviews',
  siteUrl: 'https://yogphotography.in',
  priceRange: '₹45,000 – ₹2,75,000'
};

export const SEO = {
  title: 'Yog Photography — Indian Wedding Photography & Films | Pune, Maharashtra',
  description:
    'Warm, authentic Indian & Maharashtrian wedding photography, cinematic wedding films, pre-wedding storytelling, and handcrafted heirloom albums in Pune, Maharashtra.',
  canonicalUrl: 'https://yogphotography.in/',
  ogImage: '/og-share.jpg',
  ogImageAlt: 'Yog Photography — Interactive 3D Indian wedding album and storytelling studio',
  posterImage: '/hero-poster.webp?v=3',
  posterAlt: 'Closed leather-bound Yog Photography wedding album resting on a dark walnut table'
};

export const ANALYTICS = {
  debug: false,
  onEvent: null
};

export const NAV_LINKS = [
  { label: 'The Album', href: '#heroSection' },
  { label: 'Stories', href: '#stories' },
  { label: 'Films', href: '#films' },
  { label: 'Services', href: '#services' },
  { label: 'Pricing & FAQ', href: '#investment' },
  { label: 'About', href: '#about' }
];

export const ABOUT = {
  eyebrow: 'OUR PHILOSOPHY · शुभमंगल',
  heading: 'Photographs meant to be held, passed down, and felt decades later.',
  lead:
    'At Yog Photography, we document Maharashtrian and Indian family celebrations with warmth, restraint, and genuine emotion — never stiff poses, never artificial trends.',
  body:
    'From the quiet blessing of a grandparent during the Antarpat to the laughter of cousins drenched in Haldi, we focus on real moments and print them with archival craft so your wedding feels like a living chapter in your family’s book.',
  founder: {
    name: 'Yogesh (“Yog”)',
    role: 'Founder & Lead Documentary Photographer',
    photo: '/assets/portfolio/founder-yog.webp',
    alt: 'Portrait of Yog, founder and lead wedding photographer at Yog Photography, holding his camera in a sunlit Pune wada courtyard',
    quote:
      '“When we step into your home on a wedding morning, we aren’t looking for a stage — we’re watching how your grandfather adjusts his pheta, and how your mother holds back happy tears behind the Antarpat.”',
    experienceNote: 'Personally leads every wedding alongside a close-knit team of documentary photographers & filmmakers.'
  },
  highlights: [
    { value: '120+', label: 'Indian & Maharashtrian Weddings' },
    { value: '8+ Yrs', label: 'Documenting Family Celebrations' },
    { value: '4.9 ★', label: 'Rated by 85+ Wedding Families' }
  ]
};

export const PORTFOLIO = {
  eyebrow: 'SELECTED STORIES',
  heading: 'Full wedding stories, told with honesty and warmth.',
  intro:
    'Open any celebration below to browse a multi-frame chapter from morning rituals to quiet portraits.',
  categories: ['All', 'Weddings', 'Pre-Wedding', 'Family'],
  stories: [
    {
      id: 'story-maharashtrian-lagna',
      category: 'Weddings',
      title: 'Morning Antarpat & Saptapadi',
      couple: 'Sneha & Rohan',
      subtitle: 'Traditional Maharashtrian Wedding · Pune',
      image: '/assets/portfolio/wedding-varmala.webp',
      alt: 'Joyful Maharashtrian bride and groom exchanging marigold and rose garlands under the mandap',
      accent: '#9e432b',
      aspect: 'wide',
      summary:
        'An intimate morning lagna at an ancestral courtyard in Pune — pearl mundavalya, sacred chants during Mangalashtak, and three generations showering rose petals.',
      gallery: [
        {
          src: '/assets/portfolio/wedding-varmala.webp',
          title: 'The Varmala Exchange',
          caption: 'Fresh marigold and crimson rose garlands beneath the morning mandap.'
        },
        {
          src: '/assets/portfolio/wedding-antarpat.webp',
          title: 'Lowering the Antarpat',
          caption: 'Hands folded in namaskar as the first gaze meets across the sacred cloth.'
        },
        {
          src: '/assets/portfolio/wedding-mangalashtak.webp',
          title: 'Mangalashtak Akshata & Petals',
          caption: 'Elders and cousins showering blessings as the auspicious verses conclude.'
        },
        {
          src: '/assets/portfolio/wedding-couple.webp',
          title: 'First Quiet Portrait Together',
          caption: 'Five unhurried minutes away from the crowd right after Saptapadi.'
        },
        {
          src: '/assets/portfolio/family-parents.webp',
          title: 'Parents of the Bride',
          caption: 'Quiet pride and relief shared from the front row of the mandap.'
        }
      ]
    },
    {
      id: 'story-before-forever',
      category: 'Pre-Wedding',
      title: 'Golden Hour in the Gardens',
      couple: 'Aditi & Pranav',
      subtitle: 'Intimate Pre-Wedding Session · Mulshi',
      image: '/assets/portfolio/prewedding-golden.webp',
      alt: 'Couple walking hand-in-hand through sunlit botanical gardens at golden hour',
      accent: '#5a6845',
      aspect: 'portrait',
      summary:
        'An unhurried late-afternoon walk from golden sunlight into warm string-lit dusk — no dramatic props, just conversation and easy laughter.',
      gallery: [
        {
          src: '/assets/portfolio/prewedding-golden.webp',
          title: 'Late-Afternoon Light',
          caption: 'Walking through quiet garden paths an hour before sunset.'
        },
        {
          src: '/assets/portfolio/prewedding-dusk.webp',
          title: 'Under Warm String Lights',
          caption: 'As twilight settled in, soft tungsten bulbs lit the banyan canopy.'
        },
        {
          src: '/assets/portfolio/prewedding-portrait.webp',
          title: 'Editorial Close Portrait',
          caption: 'Natural warmth in handloom silk and pastel linen.'
        }
      ]
    },
    {
      id: 'story-haldi-sangeet',
      category: 'Weddings',
      title: 'Turmeric, Marigolds & Laughter',
      couple: 'Meera & Siddharth',
      subtitle: 'Courtyard Haldi & Sangeet · Nashik',
      image: '/assets/portfolio/haldi-celebration.webp',
      alt: 'Laughing bride and groom showered with marigold petals during courtyard Haldi ceremony',
      accent: '#b67326',
      aspect: 'portrait',
      summary:
        'Brass urlis overflowing with marigolds, cousins plotting surprise haldi ambushes, and an evening Sangeet filled with family performances.',
      gallery: [
        {
          src: '/assets/portfolio/haldi-celebration.webp',
          title: 'Shower of Marigolds',
          caption: 'No one leaves a courtyard Haldi without turmeric on their cheeks.'
        },
        {
          src: '/assets/sangeet-left.webp',
          title: 'Sangeet Evening Arrivals',
          caption: 'Siblings and closest friends dressed in jewel-toned silk as music begins.'
        },
        {
          src: '/assets/sangeet-right.webp',
          title: 'Between Performances',
          caption: 'A quiet breath backstage before stepping onto the dance floor.'
        },
        {
          src: '/assets/portfolio/family-children.webp',
          title: 'The Youngest VIPs',
          caption: 'Front-row giggles from nieces and nephews all morning.'
        }
      ]
    },
    {
      id: 'story-family-heirloom',
      category: 'Family',
      title: 'Three Generations Together',
      couple: 'The Kulkarni Family',
      subtitle: 'Ancestral Wada Milestone · Pune',
      image: '/assets/portfolio/family-three-gen.webp',
      alt: 'Three-generation Indian family portrait in an ancestral Pune courtyard flanked by brass samai lamps',
      accent: '#7c5540',
      aspect: 'wide',
      summary:
        'Grandparents, parents, and grandchildren gathered in their 90-year-old Pune wada — photographed patiently so every generation has a portrait to treasure.',
      gallery: [
        {
          src: '/assets/portfolio/family-three-gen.webp',
          title: 'The Wada Courtyard Portrait',
          caption: 'Three generations framed between lit brass samai lamps under mango leaves.'
        },
        {
          src: '/assets/portfolio/family-parents.webp',
          title: 'Grace & Continuity',
          caption: 'Portraits of the elders who built the family home.'
        },
        {
          src: '/assets/portfolio/family-relatives.webp',
          title: 'Cousins Reunited',
          caption: 'Every aunt, uncle, and cousin together in one frame.'
        },
        {
          src: '/assets/portfolio/family-children.webp',
          title: 'Next Chapter',
          caption: 'Unscripted joy from the youngest generation.'
        }
      ]
    }
  ]
};

export const FILMS = {
  eyebrow: 'WEDDING FILMS & REELS · चलचित्र',
  heading: 'Moving stories with real vows, ambient laughter, and timeless pacing.',
  intro:
    'Alongside still photography, our in-house cinema team crafts 4K wedding films and vertical reels — blending live mantras, speeches, and natural family moments without loud, over-edited tropes.',
  items: [
    {
      id: 'film-sneha-rohan',
      title: 'Sneha & Rohan — “Saptapadi at Dawn”',
      location: 'Pune · 4K Signature Wedding Film',
      duration: '04:18',
      format: '16:9 Cinema Film',
      poster: '/assets/portfolio/wedding-antarpat.webp',
      videoUrl: '', // Optional: paste an MP4 or YouTube/Vimeo embed URL here anytime
      audioNote: 'Recorded live: शहनाई (Shehnai), Mangalashtak chants & parents’ blessings',
      scenes: [
        {
          src: '/assets/portfolio/wedding-antarpat.webp',
          caption: '00:34 — “The courtyard woke at 5:30 AM to the sound of Shehnai and fresh mogra…”'
        },
        {
          src: '/assets/portfolio/wedding-varmala.webp',
          caption: '01:52 — Laughter erupts as friends lift the groom during the Varmala exchange.'
        },
        {
          src: '/assets/portfolio/wedding-mangalashtak.webp',
          caption: '03:10 — Shower of akshata and rose petals across three generations.'
        },
        {
          src: '/assets/portfolio/wedding-couple.webp',
          caption: '04:02 — Quiet golden-hour walk as husband and wife.'
        }
      ]
    },
    {
      id: 'film-haldi-reel',
      title: 'Meera & Siddharth — “Yellow & Marigold”',
      location: 'Nashik · Instagram Story Reel',
      duration: '00:54',
      format: 'Vertical Reel Cut',
      poster: '/assets/portfolio/haldi-celebration.webp',
      videoUrl: '',
      audioNote: 'Delivered within 48 hours for sharing on Instagram & family WhatsApp',
      scenes: [
        {
          src: '/assets/portfolio/haldi-celebration.webp',
          caption: '00:08 — Brass urlis,folk dhol beats, and the first handful of turmeric.'
        },
        {
          src: '/assets/portfolio/family-children.webp',
          caption: '00:26 — Cousins leading the marigold petal shower.'
        },
        {
          src: '/assets/sangeet-left.webp',
          caption: '00:44 — Transition from sunlit yellow into sparkling Sangeet night.'
        }
      ]
    },
    {
      id: 'film-mulshi-teaser',
      title: 'Aditi & Pranav — “Before the Mandap”',
      location: 'Mulshi · Save-the-Date Teaser',
      duration: '01:36',
      format: 'Cinema Teaser',
      poster: '/assets/portfolio/prewedding-dusk.webp',
      videoUrl: '',
      audioNote: 'Acoustic sitar & ambient evening breeze in the Western Ghats',
      scenes: [
        {
          src: '/assets/portfolio/prewedding-golden.webp',
          caption: '00:18 — Golden hour footsteps along the quiet garden trail.'
        },
        {
          src: '/assets/portfolio/prewedding-dusk.webp',
          caption: '00:58 — String lights flickering on at dusk.'
        },
        {
          src: '/assets/portfolio/prewedding-portrait.webp',
          caption: '01:24 — Save the Date · 14 December.'
        }
      ]
    }
  ]
};

export const SERVICES = {
  eyebrow: 'WHAT WE DOCUMENT',
  heading: 'Photography, cinema, and archival print under one roof.',
  items: [
    {
      number: '01',
      title: 'Documentary Wedding Photography',
      marathi: 'लग्न सोहळा छायाचित्रण',
      description:
        'Full-day candid and traditional coverage across Sakshagandha, Haldi, Seemant Pujan, Antarpat, and Reception — capturing both intimate rituals and poised family portraits.',
      deliverables: '48-hr preview highlights · Colour-graded high-res gallery · Zero watermarks'
    },
    {
      number: '02',
      title: 'Cinematic Wedding Films & Reels',
      marathi: 'लग्न चलचित्र व रील्स',
      description:
        '4K storytelling films cut to real vows, family toasts, and classical Indian instrumentation — paired with fast-turnaround vertical reels ready for Instagram and WhatsApp.',
      deliverables: '3–5 min signature teaser · 25–40 min full ceremony edit · 2–3 vertical reels'
    },
    {
      number: '03',
      title: 'Pre-Wedding & Family Milestones',
      marathi: 'प्री-वेडिंग व कौटुंबिक सोहळे',
      description:
        'Relaxed sessions at heritage wadas, gardens, or ancestral homes — plus warm coverage for engagements, naming ceremonies (Barse), and landmark anniversaries.',
      deliverables: 'Location & styling guidance · 75+ edited frames · Save-the-date clip'
    },
    {
      number: '04',
      title: 'Handcrafted Heirloom Albums',
      marathi: 'आठवणींचा ग्रंथ',
      description:
        'Thick lay-flat cotton-rag wedding books bound in genuine leather or heritage linen with debossed gold foil — custom-designed in-house to last generations.',
      deliverables: 'Bespoke layout proof · Archival matte pigment prints · Parents’ mini-copies'
    }
  ]
};

export const PROCESS = {
  eyebrow: 'HOW WE WORK',
  heading: 'Calm, organised, and unobtrusive from first hello to final print.',
  steps: [
    {
      num: '01',
      title: 'Quick Date Check',
      text: 'Share your wedding dates and ceremonies on WhatsApp or the form below. Within hours we confirm availability and send a clear, custom quote.'
    },
    {
      num: '02',
      title: 'Ritual & Family Walkthrough',
      text: 'Two weeks prior, we map every Maharashtrian/family ritual, key elders to prioritise, and gentle 15-minute portrait windows that never delay your vidhi.'
    },
    {
      num: '03',
      title: 'Unobtrusive Coverage',
      text: 'On the wedding days we blend in like family — directing group portraits warmly and quickly while letting real emotions unfold untouched.'
    },
    {
      num: '04',
      title: '48-Hr Previews & Heirloom Book',
      text: 'Receive 30+ curated preview frames within 48 hours to share with loved ones, followed by your complete gallery, 4K film, and printed album.'
    }
  ]
};

export const TESTIMONIALS = {
  eyebrow: 'KIND WORDS',
  heading: 'Trusted by families across Maharashtra.',
  ratingBadge: '4.9 ★ Average · 85+ Verified Wedding Families on Google',
  items: [
    {
      quote:
        'Every time our parents open our wedding album, they point to moments they didn’t even realise were being photographed. Nothing felt staged — both the photos and the 4-minute film feel completely like us.',
      author: 'Sneha & Rohan Deshmukh',
      context: 'Maharashtrian Wedding · Pune',
      avatar: '/assets/portfolio/avatar-sneha-rohan.webp',
      rating: 5,
      verified: 'Photo + Film + Heirloom Book'
    },
    {
      quote:
        'Our grandparents and elders were so comfortable around Yog and his team. We got our Haldi reel and preview photos the very next evening while relatives were still home!',
      author: 'Aditi & Pranav Joshi',
      context: '2-Day Wedding & Pre-Wedding · Nashik',
      avatar: '/assets/portfolio/avatar-aditi-pranav.webp',
      rating: 5,
      verified: '2-Day Wedding Coverage'
    },
    {
      quote:
        'The printed album quality is unlike any glossy wedding book we’ve ever seen. Warm archival tones, thick matte pages, and every single aunt, uncle, and cousin thoughtfully included.',
      author: 'The Kulkarni Family',
      context: 'Family Celebration · Mumbai & Pune',
      avatar: '/assets/portfolio/avatar-kulkarni.webp',
      rating: 5,
      verified: 'Family Milestone & Print Book'
    }
  ]
};

export const INVESTMENT = {
  eyebrow: 'TRANSPARENT STARTING COLLECTIONS',
  heading: 'Clear starting points, tailored to your ceremonies.',
  note: 'Every family celebration has its own rhythm. We customise team size and deliverables around your exact guest count and events — with zero hidden add-ons.',
  tiers: [
    {
      tag: 'INTIMATE & PRE-WEDDING',
      title: 'Single-Session Stories',
      price: 'From ₹45,000',
      detail: 'Ideal for Pre-Wedding stories, Sakshagandha / Engagement, or Naming Ceremonies (4–6 hrs).',
      includes: ['Lead photographer + assistant', '75–120 colour-graded high-res photos', '48-hour preview set for family sharing']
    },
    {
      tag: 'MOST POPULAR · PHOTO + FILM',
      title: 'Single-Day Wedding Collection',
      price: 'From ₹1,25,000',
      detail: 'Complete candid + traditional photo & cinematography from morning vidhi through reception.',
      includes: ['4-member Photo + 4K Cinema team', '400+ edited frames + 4-min wedding film + reel', 'Handcrafted 35-spread lay-flat heirloom album'],
      featured: true
    },
    {
      tag: 'MULTI-DAY CELEBRATION',
      title: '2–3 Day Signature Wedding',
      price: 'From ₹2,10,000',
      detail: 'End-to-end storytelling across Mehendi, Haldi, Sangeet, Wedding, and Reception anywhere in India.',
      includes: ['5–6 specialist artists led personally by Yog', '750+ frames + signature teaser + full documentary edit', 'Leather/linen master album + 2 parents’ keepsake copies']
    }
  ]
};

export const FAQ = {
  eyebrow: 'COMMON QUESTIONS',
  heading: 'Everything families ask before booking.',
  items: [
    {
      q: 'How far in advance should we book auspicious muhurat dates?',
      a: 'Peak Maharashtrian and winter wedding muhurats (November–February and April–May) typically book 4 to 8 months ahead. Because Yog personally leads a limited number of weddings each season, we recommend checking your dates on WhatsApp as soon as your venue is finalised.'
    },
    {
      q: 'How quickly do we receive preview photos, the full gallery, and wedding films?',
      a: 'You receive a curated set of 30–40 highlight photographs within 48 hours of your wedding so you can share them while the celebration is still fresh. Your complete edited photo gallery is delivered in 3–4 weeks, and your 4K wedding film + custom album layout arrive within 6–8 weeks.'
    },
    {
      q: 'Do we need to hire separate teams for traditional rituals and candid photography?',
      a: 'No — our team handles both seamlessly under one roof. Our candid photographers focus on unscripted emotion while dedicated traditional photographers & videographers ensure every ritual, stage greeting, and family group portrait is documented thoroughly for elders.'
    },
    {
      q: 'Do you travel outside Pune to Mumbai, Nashik, Kolhapur, Konkan, or destination venues?',
      a: 'Yes, over half of our weddings take place outside Pune — across Mumbai, Mulshi, Nashik, Satara, Kolhapur, Goa, Udaipur, and ancestral hometowns. Outstation travel and stay are billed simply at actuals with complete transparency.'
    },
    {
      q: 'Can we choose which photographs go into our printed wedding album?',
      a: 'Absolutely. Once your online gallery is ready, you can favourite the moments and family portraits dearest to you. We design a clean, narrative spread-by-spread digital proof for your review and unlimited text/photo tweaks before sending the book to bindery.'
    },
    {
      q: 'How do we reserve our dates and what is the payment schedule?',
      a: 'Dates are confirmed with a signed booking agreement and a 35% retainer. Follow-up milestones are split comfortably: 45% during the wedding week and the remaining 20% upon final gallery and film preview.'
    }
  ]
};

export const ENQUIRY = {
  eyebrow: 'CHECK AVAILABILITY',
  heading: 'Let’s craft your chapter together.',
  lead:
    'We take on a limited number of weddings each season so every family receives our full attention. Submit your dates below to log your enquiry and open an instant WhatsApp chat with Yog.',
  // Optional zero-backend delivery hooks:
  // 1) Paste a Web3Forms key (https://web3forms.com — free, sends straight to your email), OR
  // 2) Paste any Formspree / Google Apps Script / Make / Zapier webhook URL in `webhookUrl`.
  web3formsAccessKey: '',
  webhookUrl: '',
  autoOpenWhatsAppOnSubmit: true,
  eventTypes: [
    'Wedding Photography + 4K Film (Most Popular)',
    'Multi-Day Wedding Celebration (2–3 Days)',
    'Wedding Photography Only',
    'Pre-Wedding Story + Save-the-Date',
    'Engagement / Haldi / Family Function'
  ],
  responsePromise: 'Personal reply from Yog within 2–4 hours on WhatsApp & phone.'
};
