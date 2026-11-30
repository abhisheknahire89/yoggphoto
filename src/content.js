/**
 * Studio Content & Business Configuration — Yog Photography
 *
 * Edit all website copy, studio contact info, city, WhatsApp number,
 * portfolio stories, services, testimonials, SEO metadata, and analytics
 * flags here without touching application code.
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
  phoneDisplay: '+91 98220 00000',
  phoneHref: '+919822000000',
  whatsappNumber: '919822000000', // Country code + number, digits only (no + or spaces)
  whatsappDefaultMessage:
    'Hello Yog Photography, we would love to enquire about wedding photography availability.',
  email: 'hello@yogphotography.in',
  instagramHandle: '@yogphotography',
  instagramUrl: 'https://instagram.com/yogphotography',
  siteUrl: 'https://yogphotography.in',
  priceRange: '₹₹–₹₹₹'
};

export const SEO = {
  title: 'Yog Photography — Indian Wedding & Family Photography | Pune, Maharashtra',
  description:
    'Warm, authentic Indian & Maharashtrian wedding photography, pre-wedding storytelling, and handcrafted family albums by Yog Photography in Pune, Maharashtra.',
  ogImage: '/og-share.jpg',
  ogImageAlt: 'Yog Photography — The Book of Life interactive 3D pop-up Indian wedding album',
  posterImage: '/hero-poster.jpg?v=2',
  posterAlt: 'Closed cloth-bound Yog Photography wedding album resting on a warm wooden table'
};

export const ANALYTICS = {
  // Set debug: true to log every tracked event in the browser console during testing
  debug: false,
  // Optional custom callback: (eventName, payload) => { ... }
  onEvent: null
};

export const NAV_LINKS = [
  { label: 'The Album', href: '#heroSection' },
  { label: 'Stories', href: '#stories' },
  { label: 'Services', href: '#services' },
  { label: 'Process', href: '#process' },
  { label: 'About', href: '#about' }
];

export const ABOUT = {
  eyebrow: 'OUR PHILOSOPHY · शुभमंगल',
  heading: 'Photographs meant to be held, passed down, and felt decades later.',
  lead:
    'At Yog Photography, we document Maharashtrian and Indian family celebrations with warmth, restraint, and genuine emotion — never stiff poses, never artificial trends.',
  body:
    'From the quiet blessing of a grandparent during the Antarpat to the laughter of cousins during Haldi, we focus on real moments and print them with archival craft so your wedding feels like a living chapter in your family’s book.',
  highlights: [
    { value: '120+', label: 'Indian & Maharashtrian Weddings' },
    { value: '8+ Yrs', label: 'Documenting Family Celebrations' },
    { value: '100%', label: 'Handcrafted Archival Albums' }
  ]
};

export const PORTFOLIO = {
  eyebrow: 'SELECTED STORIES',
  heading: 'Real moments, told with honesty and warmth.',
  intro:
    'A glimpse into the weddings, pre-wedding afternoons, and family milestones we photograph across Maharashtra.',
  categories: ['All', 'Weddings', 'Pre-Wedding', 'Family'],
  stories: [
    {
      id: 'story-maharashtrian-lagna',
      category: 'Weddings',
      title: 'Morning Antarpat & Saptapadi',
      subtitle: 'Traditional Maharashtrian Wedding · Pune',
      image: '', // e.g. '/assets/portfolio/wedding-antarpat.jpg'
      alt: 'Traditional Maharashtrian wedding ceremony under a marigold-draped mandap',
      accent: '#9e432b',
      aspect: 'wide'
    },
    {
      id: 'story-before-forever',
      category: 'Pre-Wedding',
      title: 'Golden Hour in the Courtyard',
      subtitle: 'Intimate Pre-Wedding Session · Mulshi',
      image: '', // e.g. '/assets/portfolio/prewedding-courtyard.jpg'
      alt: 'Couple pre-wedding portrait in warm late-afternoon light',
      accent: '#5a6845',
      aspect: 'portrait'
    },
    {
      id: 'story-haldi-sangeet',
      category: 'Weddings',
      title: 'Turmeric, Marigolds & Laughter',
      subtitle: 'Haldi & Family Sangeet · Nashik',
      image: '', // e.g. '/assets/portfolio/haldi-celebration.jpg'
      alt: 'Joyful Indian Haldi ceremony surrounded by family and marigolds',
      accent: '#b67326',
      aspect: 'portrait'
    },
    {
      id: 'story-family-heirloom',
      category: 'Family',
      title: 'Three Generations Together',
      subtitle: 'Family Function & Naming Ceremony · Pune',
      image: '', // e.g. '/assets/portfolio/family-portraits.jpg'
      alt: 'Warm multi-generational Indian family portrait at home',
      accent: '#7c5540',
      aspect: 'wide'
    }
  ]
};

export const SERVICES = {
  eyebrow: 'WHAT WE DOCUMENT',
  heading: 'Thoughtful coverage for every chapter.',
  items: [
    {
      number: '01',
      title: 'Wedding Photography',
      marathi: 'लग्न सोहळा',
      description:
        'Full-day candid and traditional coverage across Sakshagandha, Haldi, Seemant Pujan, Antarpat, and Reception — capturing both intimate rituals and joyful family portraits.',
      deliverables: 'Curated online gallery · Print-ready high-res files · Heirloom album'
    },
    {
      number: '02',
      title: 'Pre-Wedding Stories',
      marathi: 'प्री-वेडिंग',
      description:
        'Relaxed, unhurried couple sessions in natural light — at ancestral homes, heritage wadas, gardens, or quiet outdoor locations around Maharashtra.',
      deliverables: 'Location & wardrobe guidance · 60+ edited frames · Keepsake prints'
    },
    {
      number: '03',
      title: 'Family Functions',
      marathi: 'कौटुंबिक सोहळे',
      description:
        'Warm documentation for engagements, naming ceremonies (Barse), anniversaries, and milestone home celebrations where every elder and child matters.',
      deliverables: 'Fast preview delivery · Family portrait curation · Optional photo book'
    },
    {
      number: '04',
      title: 'Handcrafted Print Albums',
      marathi: 'आठवणींचा ग्रंथ',
      description:
        'Thick lay-flat cotton-paper wedding books bound in heritage cloth, designed in-house with clean editorial layouts built to last generations.',
      deliverables: 'Custom cloth binding · Archival matte spreads · Keepsake box'
    }
  ]
};

export const PROCESS = {
  eyebrow: 'HOW WE WORK',
  heading: 'Calm, organised, and unobtrusive from first hello to final print.',
  steps: [
    {
      num: '01',
      title: 'Quick Conversation',
      text: 'Share your wedding dates and ceremonies on WhatsApp or via the enquiry form. We check availability and send clear, transparent coverage options.'
    },
    {
      num: '02',
      title: 'Ritual & Family Planning',
      text: 'Before the celebrations begin, we align on key Maharashtrian/family rituals, important elders to prioritise, and natural-light portrait windows.'
    },
    {
      num: '03',
      title: 'Honest Storytelling',
      text: 'On the wedding days we blend in warmly with your family — guiding portraits gently while letting genuine emotions unfold without interruption.'
    },
    {
      num: '04',
      title: 'Curated Gallery & Album',
      text: 'Receive a quick highlight preview within days for sharing with loved ones, followed by your complete colour-graded gallery and printed heirloom book.'
    }
  ]
};

export const TESTIMONIALS = {
  eyebrow: 'KIND WORDS',
  heading: 'Trusted by families across Maharashtra.',
  note: 'Editable studio testimonials — update quotes and names in src/content.js.',
  items: [
    {
      quote:
        'Every time our parents open our wedding album, they point to moments they didn’t even realise were being photographed. Nothing felt staged — it feels completely like us.',
      author: 'Sneha & Rohan',
      context: 'Maharashtrian Wedding · Pune'
    },
    {
      quote:
        'Our elders were so comfortable around the Yog team. They captured our Haldi and wedding rituals with such patience, respect, and warmth.',
      author: 'Aditi & Pranav',
      context: 'Wedding & Pre-Wedding · Nashik'
    },
    {
      quote:
        'The printed book quality is unlike any glossy album we’ve seen. Warm tones, matte pages, and every single family member remembered.',
      author: 'Kulkarni Family',
      context: 'Family Celebration · Mumbai'
    }
  ]
};

export const ENQUIRY = {
  eyebrow: 'CHECK AVAILABILITY',
  heading: 'Let’s craft your chapter together.',
  lead:
    'We take on a limited number of weddings each season so every family receives our full attention. Message us directly on WhatsApp or share your event details below.',
  eventTypes: [
    'Wedding Photography (Full Coverage)',
    'Wedding + Pre-Wedding Story',
    'Pre-Wedding Session',
    'Engagement / Haldi / Family Function',
    'Heirloom Album Design'
  ],
  responsePromise: 'Typically replies within 2–4 hours on WhatsApp.'
};
