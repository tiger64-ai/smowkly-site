/* ============================================================
   SMOWKLY — SINGLE SOURCE OF TRUTH
   Edit only this file to change brand info, links and content.
   ============================================================ */
window.SMOWKLY_CONFIG = {
  brand: {
    name: 'Smowkly',
    logoText: 'SMOWKLY',
    tagline: 'Wear confidence. Every day.',
    shortTagline: 'Modern essentials, made to last.',
    description:
      'Smowkly is a contemporary clothing brand creating refined, comfortable essentials for men and women. Thoughtful fabrics, clean silhouettes and quiet detail.'
  },

  // Optional: full site URL, used for canonical + Open Graph URL.
  siteUrl: '',

  // Firebase / Firestore — this is what publishes admin products to the
  // live website for every visitor. Paste the config object from your
  // Firebase project (Project settings → Your apps → SDK setup).
  // Leave blank to keep using the Google Sheet / products.json fallback.
  firebase: {
    apiKey: 'AIzaSyCgGWjUK1b79G_KIHzssDWBgWiFvqYGNXE',
    authDomain: 'smowkly-2cbaf.firebaseapp.com',
    projectId: 'smowkly-2cbaf',
    storageBucket: 'smowkly-2cbaf.firebasestorage.app',
    messagingSenderId: '580913056509',
    appId: '1:580913056509:web:cdb36fab25796d531ecc94',
    measurementId: 'G-FXQRZ555DL'
  },

  // Every Buy Now button opens this URL in a new tab.
  amazonStoreUrl:
    'https://www.amazon.in/stores/page/30185D62-BD4E-4C1F-B1CF-7D7B5FE65A6F',

  // Paste your published Google Sheet CSV URL here (File > Publish to web > CSV).
  sheetCsvUrl: '',

  // Fallback catalog used if the Google Sheet cannot be loaded.
  fallbackProductsUrl: 'products.json',

  contact: {
    email: 'Kananikrish130@gmail.com',
    phoneDisplay: '+91 9825614881',
    phoneDigits: '919825614881',
    whatsappDigits: '919825614881',
    address: '211, Shubhlaxmi Compound, Near Amroli Main Road, Katargam, Surat 395004, Gujarat, India',
    googleMapEmbedUrl: 'https://maps.google.com/maps?q=211%2C%20Shubhlaxmi%20Compound%2C%20Near%20Amroli%20Main%20Road%2C%20Katargam%2C%20Surat%20395004%2C%20Gujarat&t=&z=13&ie=UTF8&iwloc=&output=embed',
    hours: 'Customer Support: 24/7'
  },

  // Leave blank until real profile links are available; blank icons are hidden.
  social: {
    instagram: '',
    facebook: '',
    youtube: '',
    pinterest: ''
  },

  policies: {
    privacy: 'https://smowkly.com/privacy-policy',
    terms: 'https://smowkly.com/terms-and-conditions',
    returns: 'https://smowkly.com/return-policy',
    shipping: 'https://smowkly.com/shipping-policy'
  },

  // Original brand logo + real Smowkly apparel imagery.
  images: {
    logo: 'assets/images/Smowkly_LOGO.jpeg',
    hero: 'https://d1311wbk6unapo.cloudfront.net/NushopCatalogue/tr:f-webp,w-1920,q-80,fo-auto/69d4ee33ff6d42b2001e39d4/template/1776585363586_97NPC6YH1B_2026-04-19_1.png',
    menCategory: 'https://d1311wbk6unapo.cloudfront.net/NushopCatalogue/tr:f-webp,w-800,fo-auto/69d4ee33ff6d42b2001e39d4/template/1776586188179_HKE0M5UI5U_2026-04-19_2.png',
    womenCategory: 'https://d1311wbk6unapo.cloudfront.net/NushopCatalogue/tr:f-webp,w-800,fo-auto/69d4ee33ff6d42b2001e39d4/template/1776586188179_FZ25FO3Q3Q_2026-04-19_1.png',
    about: 'https://d1311wbk6unapo.cloudfront.net/NushopCatalogue/tr:f-webp,w-1000,fo-auto/69d4ee33ff6d42b2001e39d4/template/1776586188179_X0NHC06KSK_2026-04-19_3.png'
  },

  testimonials: [
    {
      name: 'Aarav S.',
      location: 'Mumbai',
      rating: 5,
      quote:
        'The fabric quality is genuinely premium for the price. The fit is clean and the delivery through Amazon was quick.'
    },
    {
      name: 'Meera K.',
      location: 'Bengaluru',
      rating: 5,
      quote:
        'Finally a brand with understated designs. The women’s collection feels elegant without being loud. Highly recommended.'
    },
    {
      name: 'Rohan P.',
      location: 'Pune',
      rating: 4,
      quote:
        'Ordered two tees. Great stitching, honest sizing and the packaging felt luxurious. Will order again.'
    }
  ]
};
