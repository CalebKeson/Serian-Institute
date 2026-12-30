// data/courseList.js
// The college's courses and prices, from its application forms and brochure.
// Loaded once by scripts/loadCourseList.js. After that, edit courses on the
// Course List page, not here.

export const courseTypes = [
  'Plumbing', 'Electrical', 'Masonry', 'Tailoring & Dressmaking', 'Hairdressing',
  'Beauty Therapy', 'Cosmetology', 'Food & Beverage', 'Baking & Pastry',
  'Caregiving', 'Computer', 'Driving'
];

export const certifications = [
  'NTSA Certification', 'NITA', 'Institutional', 'Government Trade Test',
  'State Board Approved', 'Other'
];

const TERMS = ['Term 1', 'Term 2'];

const list = (title, items) => `${title}\n${items.map((item) => `- ${item}`).join('\n')}`;
const bring = (items) => list('Items to bring:', items);
const books = (items) => list('Book list:', items);

const fee = (name, ...amounts) => ({ name, amounts });

// Fee lines shared by the 6-month courses; only tuition and practical differ
const sixMonthFees = (tuition, practical) => [
  fee('Tuition', ...tuition),
  fee('Registration', 1000, 0),
  fee('Caution money', 1000, 0),
  fee('Student ID', 500, 0),
  fee('Examination', 0, 5000),
  fee('Instructional materials / Practical', ...practical)
];

const FEES_40K = sixMonthFees([20000, 10000], [1500, 1000]);
const FEES_45K = sixMonthFees([20000, 10000], [5000, 2500]);
const FEES_50K = sixMonthFees([22500, 12500], [5000, 2500]);

const LEVEL_ENTRY = {
  III: 'Open / KCSE certificate',
  II: 'Pass in Level III',
  I: 'Pass in Level II'
};

const levels = (course) => ['III', 'II', 'I'].map((level) => ({
  duration: '6 months',
  certification: 'NITA',
  terms: TERMS,
  ...course,
  variantType: 'level',
  variant: level,
  minimumQualification: LEVEL_ENTRY[level]
}));

const EXERCISE_BOOKS = '7 A4 single ruled exercise books, 200 pages';

// ---------- Hairdressing and beauty ----------

const SALON_GENERAL = [
  EXERCISE_BOOKS,
  '1 salon apron or gown',
  '2 hand towels',
  '1 box of disposable gloves and 1 box of face masks',
  'Hand sanitizer'
];
const HAIR_ITEMS = [
  'Practice mannequin head (human hair)',
  'Cutting comb, wide-tooth comb and tail comb',
  '12 sectioning clips',
  'Paddle brush and round brush set',
  'Hair-cutting scissors and thinning scissors',
  'Hairdressing cape',
  'Tint bowl and tint brush',
  'Spray bottle',
  'Perm rods and rollers set',
  'Hair dryer'
];
const BEAUTY_ITEMS = [
  'Professional makeup brush set',
  'Manicure and pedicure kit (clippers, cuticle pusher, nippers, files, buffer)',
  'Nail polish remover and cuticle oil',
  '4 large towels (for the massage couch)',
  'Massage oil',
  'Facial sponges, headband and hair clips',
  'Cotton wool, cotton buds and spatulas'
];
const SALON_BOOKS = books([
  'Milady Standard Cosmetology',
  'Hairdressing: The Foundations - Leo Palladino',
  'Beauty Therapy: The Foundations - Lorraine Nordmann'
]);

const shortCourse = (parent, variant, items) => ({
  ...parent,
  variantType: 'short',
  variant,
  duration: '2 months',
  certification: 'Institutional',
  terms: ['Month 1', 'Month 2'],
  feeLines: [
    fee('Tuition', 5000, 5000),
    fee('Registration', 1000, 0),
    fee('Practical', 2000, 2000)
  ],
  minimumQualification: 'Open',
  requirements: bring([...SALON_GENERAL, ...items])
});

const HAIRDRESSING = { courseType: 'Hairdressing', name: 'Hairdressing', code: 'HD' };
const BEAUTY = { courseType: 'Beauty Therapy', name: 'Beauty Therapy', code: 'BT' };

// ---------- Driving ----------

// Licence and test fees paid on top of tuition
const DRIVING_FEES = [
  fee('Provisional Driving Licence', 650),
  fee('Test Booking Fee', 1050),
  fee('Interim Driving Licence', 750),
  fee('Driving Licence 3 Years', 3050)
];

// Refreshers have no fixed price or duration; both are agreed with the student
const driving = (variant, tuition) => ({
  courseType: 'Driving',
  name: 'Driving',
  code: 'DRV',
  variantType: 'option',
  variant,
  duration: tuition ? 'At least 1 month' : 'Negotiable',
  certification: 'NTSA Certification',
  ...(tuition
    ? {
        minimumQualification: 'National ID',
        terms: ['Full fee'],
        feeLines: [fee('Tuition', tuition), ...DRIVING_FEES]
      }
    : { priceMode: 'agreed' })
});

export const courses = [
  ...levels({
    courseType: 'Plumbing',
    name: 'Plumbing & Pipe Fitting',
    code: 'PLB',
    feeLines: FEES_40K,
    requirements: bring([
      EXERCISE_BOOKS,
      '1 A4 square ruled exercise book, 200 pages',
      '1 A3 drawing book, 200 pages',
      '1 dark blue overall (dust coat)',
      '1 pair of safety gloves',
      '1 hard hat (safety helmet)',
      '1 reflector jacket',
      '2 pipe wrenches (14 inch and 12 inch) (INCO)',
      '1 measuring tape (5m)',
      '1 hacksaw'
    ]),
    additionalInfo: books(['The Motivate (Plumbing Practicals) - C.J. Smith and B. Curry'])
  }),
  ...levels({
    courseType: 'Electrical',
    name: 'Electrical Wireman',
    code: 'ELE',
    feeLines: FEES_40K,
    requirements: bring([
      EXERCISE_BOOKS,
      '1 jungle green dust coat',
      'Insulated screwdrivers, star and flat',
      'Combination pliers',
      'Spirit level (30cm)',
      'Tape measure (5m)',
      'Phase tester (100-500V)',
      'Multimeter',
      'Claw hammer',
      'Voltage-rated insulated gloves',
      'Hard hat (safety helmet)',
      'Reflector jacket'
    ]),
    additionalInfo: books([
      'Electrical Installation (Motivate Series) - A. Yarwood',
      'Electrical Installation Work - Brian Scaddan'
    ])
  }),
  ...levels({
    courseType: 'Masonry',
    name: 'Masonry',
    code: 'MAS',
    feeLines: FEES_40K,
    requirements: bring([
      EXERCISE_BOOKS,
      '1 A4 square ruled exercise book, 200 pages',
      '1 A3 drawing book, 200 pages',
      '1 dark blue overall / dust coat',
      '1 tape measure (5m)',
      'Plumb bob',
      'Trowel',
      'Spirit level',
      'Hard hat (safety helmet)',
      'Reflector jacket'
    ]),
    additionalInfo: books(['Building and Construction - Roy Chudley & Rodger Green'])
  }),
  ...levels({
    courseType: 'Tailoring & Dressmaking',
    name: 'Tailoring & Dressmaking',
    code: 'TLR',
    feeLines: FEES_40K,
    requirements: bring([
      '7 single ruled exercise books, 200 pages',
      'A3 drawing book',
      '1 ream of printing paper',
      'Machine needles (No. 14, 16 and 18), one sachet each',
      'Hand sewing needles, 1 sachet',
      'Seam ripper / stitch ripper',
      'Paper shears',
      "1 box of tailor's chalk (dustless)",
      'Tape measure',
      'Fabric shears',
      'Dark blue dust coat'
    ]),
    additionalInfo: books([
      'Basic Needlework',
      "Metric Pattern Cutting (Women's Wear, Men's Wear, Children's Wear)",
      'Fashion and Design'
    ])
  }),
  ...levels({
    ...HAIRDRESSING,
    feeLines: FEES_40K,
    requirements: bring([...SALON_GENERAL, ...HAIR_ITEMS]),
    additionalInfo: SALON_BOOKS
  }),
  ...levels({
    ...BEAUTY,
    feeLines: FEES_40K,
    requirements: bring([...SALON_GENERAL, ...BEAUTY_ITEMS]),
    additionalInfo: SALON_BOOKS
  }),
  ...levels({
    courseType: 'Cosmetology',
    name: 'Cosmetology (Hairdressing & Beauty Therapy)',
    code: 'COS',
    feeLines: FEES_45K,
    requirements: bring([...SALON_GENERAL, ...HAIR_ITEMS, ...BEAUTY_ITEMS]),
    additionalInfo: SALON_BOOKS
  }),
  ...levels({
    courseType: 'Food & Beverage',
    name: 'Food & Beverage Production and Service',
    code: 'FB',
    feeLines: FEES_45K,
    requirements: bring([
      EXERCISE_BOOKS,
      "2 white chef's jackets",
      "2 chef's aprons",
      "Chef's hat (toque) and hair net",
      "1 pair of black or checked chef's trousers",
      "1 black waiter's apron",
      '1 black bow tie',
      'White long-sleeved shirt / blouse and black trousers / skirt (for service)',
      'Black non-slip closed shoes',
      "Chef's knife and paring knife",
      'Vegetable peeler',
      'Small chopping board',
      '2 kitchen towels / service cloths',
      "Waiter's friend (corkscrew and bottle opener)"
    ]),
    additionalInfo: books([
      'Food and Beverage Service - D. Lillicrap, J. Cousins and R. Smith',
      'Practical Cookery - D. Foskett and others'
    ])
  }),
  ...levels({
    courseType: 'Baking & Pastry',
    name: 'Baking & Pastry',
    code: 'BP',
    feeLines: FEES_50K,
    requirements: bring([
      EXERCISE_BOOKS,
      "2 white chef's jackets",
      "2 chef's aprons",
      "Baker's cap and hair net",
      "1 pair of black or checked chef's trousers",
      'Black non-slip closed shoes',
      '2 kitchen towels',
      'Heat-resistant oven gloves',
      'Set of stainless steel mixing bowls',
      'Measuring cups and measuring spoons set',
      'Digital kitchen scale',
      'Rolling pin',
      'Whisk, wooden spoon and silicone spatula',
      'Pastry brush',
      'Piping bags and nozzle set',
      'Flour sieve',
      'Dough scraper and palette knife',
      'Serrated bread knife'
    ]),
    additionalInfo: books([
      'Professional Baking - Wayne Gisslen',
      'Baking and Pastry: Mastering the Art and Craft - The Culinary Institute of America'
    ])
  }),
  {
    courseType: 'Caregiving',
    name: 'Certificate in Caregiving',
    code: 'CG',
    duration: '6 months',
    certification: 'NITA',
    minimumQualification: 'D and above',
    terms: TERMS,
    feeLines: [
      fee('Tuition', 30000, 18000),
      fee('Registration', 1000, 0),
      fee('Caution money', 1000, 0),
      fee('Student ID', 500, 0),
      fee('Clinical practice', 2500, 2500),
      fee('Scrubs (2 pairs @ 2,000)', 4000, 0),
      fee('Examination', 0, 5000)
    ],
    requirements: bring([
      EXERCISE_BOOKS,
      'Black or white closed non-slip shoes',
      'Wrist watch with a second hand',
      'Stethoscope',
      'Digital thermometer',
      'Pen torch',
      '1 box of disposable gloves',
      '1 box of face masks',
      'Hand sanitizer',
      '2 hand towels'
    ]),
    additionalInfo: `2 pairs of scrubs are supplied by the college and are included in the fee.\n\n${books([
      "Mosby's Textbook for Nursing Assistants - Sheila A. Sorrentino",
      'Nursing Assistant Care: The Basics - Hartman Publishing'
    ])}`
  },
  {
    courseType: 'Computer',
    name: 'Computer Packages',
    code: 'CP',
    duration: '1 month',
    certification: 'NITA',
    minimumQualification: 'Open',
    terms: ['Term 1'],
    feeLines: [fee('Course fee', 5000)]
  },

  shortCourse(BEAUTY, 'Nail Technology & Pedicure', [
    'Nail files and buffers',
    'Cuticle pusher and nippers',
    'Nail brushes and nail art brushes',
    'Pedicure kit (clippers, file, pumice stone)',
    'Nail polish remover and cotton pads',
    '2 hand towels and 2 foot towels',
    'Foot basin',
    'Disposable slippers'
  ]),
  shortCourse(BEAUTY, 'Professional Makeup', [
    'Professional makeup brush set',
    'Makeup sponges and disposable applicators',
    'Headband and cape',
    'Brush cleaner and makeup wipes',
    'Basic makeup kit or palette'
  ]),
  shortCourse(BEAUTY, 'Massage Therapy & Facial Treatments and Skin Care', [
    '4 large towels',
    'Massage oil and facial cleanser',
    'Facial brushes and sponges',
    'Headband',
    'Cotton wool and spatulas'
  ]),
  shortCourse(HAIRDRESSING, 'Hairdressing (short course)', [
    'Cutting comb and tail comb',
    'Sectioning clips',
    'Hair-cutting scissors',
    'Hairdressing cape',
    'Spray bottle and practice mannequin head'
  ]),
  shortCourse(HAIRDRESSING, 'Barbering', [
    'Professional clipper and trimmer',
    'Barber cape and neck brush',
    'Comb set and razor',
    'Spray bottle',
    'Practice mannequin head'
  ]),
  shortCourse(HAIRDRESSING, 'Eyebrow & Eyelash Extension', [
    'Eyelash tweezers (straight and curved)',
    'Eyebrow tweezers, scissors and brush',
    'Lash micro-brushes and under-eye pads',
    'Practice mannequin head',
    'Surgical tape'
  ]),
  shortCourse(HAIRDRESSING, 'Dreadlocks & Microlocks', [
    'Crochet / locking tool',
    'Tail comb and sectioning clips',
    'Elastic bands',
    'Locking gel or wax',
    'Spray bottle'
  ]),

  driving('Class B2, small vehicles', 12000),
  driving('Motorcycle', 5000),
  driving('Refresher, vehicle'),
  driving('Refresher, motorcycle')
];
