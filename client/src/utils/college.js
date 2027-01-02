// src/utils/college.js
// The college's own details, as the website shows them.

export const COLLEGE = 'Serian Business and Technology College';
export const SITE = 'https://www.serianinstitute.ac.ke';

export const PHONE = '0116882211';
export const PHONE_LINK = 'tel:+254116882211';
export const EMAIL = 'info@serianinstitute.ac.ke';
export const EMAIL_LINK = `mailto:${EMAIL}`;
export const ADDRESS = ['Tuala, Ongata Rongai', 'Kajiado County, Kenya'];
export const HOURS = ['Mon – Fri: 8:00 AM – 5:00 PM', 'Sat: 8:00 AM – 1:00 PM'];

const [LATITUDE, LONGITUDE] = [-1.4043720140330265, 36.80647329084155];
export const MAP_FRAME = `https://www.openstreetmap.org/export/embed.html?bbox=36.7965%2C-1.4144%2C36.8165%2C-1.3944&layer=mapnik&marker=${LATITUDE}%2C${LONGITUDE}`;
export const MAP_LINK = `https://www.openstreetmap.org/?mlat=${LATITUDE}&mlon=${LONGITUDE}#map=16/${LATITUDE}/${LONGITUDE}`;

const open = (dayOfWeek, closes) => ({ '@type': 'OpeningHoursSpecification', dayOfWeek, opens: '08:00', closes });

/** Tells search engines who we are */
export const SCHEMA = {
  '@context': 'https://schema.org',
  '@type': 'EducationalOrganization',
  '@id': `${SITE}/#organization`,
  name: COLLEGE,
  alternateName: 'SBTC',
  url: `${SITE}/`,
  logo: `${SITE}/images/logo.png`,
  image: `${SITE}/images/logo.png`,
  telephone: '+254116882211',
  email: EMAIL,
  address: {
    '@type': 'PostalAddress', streetAddress: 'Tuala', addressLocality: 'Ongata Rongai', addressRegion: 'Kajiado County', addressCountry: 'KE'
  },
  geo: { '@type': 'GeoCoordinates', latitude: LATITUDE, longitude: LONGITUDE },
  areaServed: { '@type': 'Country', name: 'Kenya' },
  openingHoursSpecification: [
    open(['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'], '17:00'),
    open(['Saturday'], '13:00')
  ],
  sameAs: [
    'https://www.facebook.com/serianinstitute',
    'https://www.instagram.com/serianinstitute',
    'https://www.linkedin.com/company/serianinstitute'
  ]
};
