export interface InkPair {
  name: string;
  a: string;
  b: string;
}

export type ProductArtKey =
  | 'poster'
  | 'notebook'
  | 'cards'
  | 'stickers'
  | 'zine'
  | 'calendar';

export type StepArtKey = 'split' | 'drum' | 'pass';

export interface Product {
  id: string;
  art: ProductArtKey;
  name: string;
  spec: string;
  desc: string;
  price: number;
  tag: string;
}

export interface StudioStat {
  value: number;
  label: string;
  prefix: string;
  suffix: string;
  isYear?: boolean;
}

export const BRAND = {
  name: 'PRESSWORK',
  title: 'PRESSWORK — Risograph Studio & Shop',
  fullTitle: 'PRESSWORK — Risograph print studio & stationery shop',
  tagline: 'Printed slowly, in two colours.',
} as const;

export const MEDIA = {
  // Exact hosted media URL from the build brief
  risoFlowerVideo:
    'https://www.draftly.space/preset-sites/presswork/media/riso-flower.mp4',
  playbackRate: 0.85,
  inkA: '#2B2F8F',
  inkB: '#FF5A36',
  paper: '#EFE6D6',
  // Slight intentional rest misregistration in normalized UV coordinates
  restOffset: [0.0042, -0.0028] as [number, number],
  orangeFill: 0.3,
} as const;

export const LINKS = {
  primary: '#shop',
  secondary: '#quote',
  email: 'mailto:hello@presswork.example',
  newsletter: '#news',
} as const;

export const SHOP_CONFIG = {
  currency: '£',
  freeShippingOver: 40,
  inkPairs: [
    { name: 'Blue + Orange', a: '#2B2F8F', b: '#FF5A36' },
    { name: 'Pink + Teal', a: '#FF48B0', b: '#00838A' },
    { name: 'Violet + Sunflower', a: '#765BA7', b: '#FFB511' },
    { name: 'Green + Red', a: '#00A95C', b: '#E8403C' },
    { name: 'Ink + Lime', a: '#1A1A22', b: '#9BE000' },
  ] as InkPair[],
  products: [
    {
      id: 'bloom',
      art: 'poster',
      name: 'Bloom Poster',
      spec: 'A3 · 170gsm uncoated',
      desc: 'The flower from the top of this page, as a poster. Numbered by hand, 300 copies per ink pair.',
      price: 24,
      tag: 'Best seller',
    },
    {
      id: 'dotgrid',
      art: 'notebook',
      name: 'Dot-Grid Notebook',
      spec: 'A5 · 48 pages, thread-sewn',
      desc: 'Inside pages printed in ink one, so your pen has somewhere to hide. Lies flat, mostly.',
      price: 14,
      tag: '',
    },
    {
      id: 'cards',
      art: 'cards',
      name: 'Six Greeting Cards',
      spec: '6 cards + envelopes',
      desc: 'Sun, hill, moon, kettle. Six scenes, zero cheesy verses, blank inside.',
      price: 16,
      tag: '',
    },
    {
      id: 'stickers',
      art: 'stickers',
      name: 'Sticker Sheet No. 4',
      spec: '12 die-cut stickers',
      desc: 'Twelve vinyl-free paper stickers. One has survived a dishwasher. We do not recommend it.',
      price: 6,
      tag: 'New',
    },
    {
      id: 'zine',
      art: 'zine',
      name: 'The Overprint Zine',
      spec: 'A5 · 24 pages + fold-out',
      desc: 'A short field guide to misregistering like a professional. Includes a poster you did not ask for.',
      price: 9,
      tag: '',
    },
    {
      id: 'calendar',
      art: 'calendar',
      name: 'Desk Calendar 2027',
      spec: 'A5 tent · 12 months',
      desc: 'One big month per page, plenty of room for your plans and our dates already circled.',
      price: 15,
      tag: 'Few left',
    },
  ] as Product[],
  bag: {
    title: 'Your bag',
    empty: 'Your bag is empty. Ink is waiting.',
    subtotal: 'Subtotal',
    checkout: 'Checkout',
    done: 'Order summary saved locally. Ready to connect your preferred Stripe or Shopify checkout link when you go live.',
    shipNote: 'Shipping calculated at checkout.',
  },
} as const;

export const PRICING = {
  setup: 38,
  size: {
    A6: 0.07,
    A5: 0.1,
    A4: 0.17,
    A3: 0.31,
  } as Record<string, number>,
  paper: {
    Uncoated: 1,
    'Recycled uncoated': 1.06,
    '240gsm card': 1.42,
  } as Record<string, number>,
  // Quantity price-break multipliers (checked largest first)
  breaks: [
    { qty: 1000, mult: 0.7 },
    { qty: 500, mult: 0.8 },
    { qty: 200, mult: 0.9 },
  ],
  // Ballpark range spread around calculated midpoint
  spread: [0.92, 1.12] as [number, number],
} as const;

export const COPY = {
  skipLink: 'Skip to the shop',
  nav: {
    links: [
      { label: 'How it works', href: '#how' },
      { label: 'Shop', href: '#shop' },
      { label: 'Studio', href: '#studio' },
      { label: 'FAQ', href: '#faq' },
    ],
    quote: 'Get a quote',
    bag: 'Bag',
  },
  hero: {
    eyebrow: 'Risograph studio & stationery shop',
    headlineLead: 'Printed slowly, in',
    headlineAccent: 'two colours.',
    sub: 'PRESSWORK is two people and one stubborn 1994 duplicator. We print posters, zines and stationery one ink at a time, and we let the layers drift a little on purpose. That is the charm.',
    cta1: 'Shop the prints',
    cta2: 'Get a run quote',
    sheetsLabel: 'Sheets printed today',
    regLabel: 'Misregistration',
    hint: 'Drag the flower to misregister it. Hover for the loupe, move fast for a rougher print.',
    fig: 'Fig. 1. Hellebore, two inks, one cup of tea.',
    stickerLine1: 'Fed by hand',
    stickerLine2: 'every sheet',
    loupe: 'Loupe ·',
    slug: 'PRESSWORK PROOF · BLUE 2B2F8F · ORANGE FF5A36 · 2 PASSES',
  },
  marquee: [
    'Two inks, no more',
    'Soy-based ink',
    'Fed by hand',
    'Dried overnight',
    'Misregistered with love',
    'Made in a very cold garage',
    'Posters · zines · cards',
  ],
  how: {
    eyebrow: 'How riso works',
    headingBefore: 'Three steps,',
    headingAccent: 'two inks,',
    headingAfter: 'one very loud machine.',
    sub: 'Risograph sits somewhere between screen printing and a photocopier. It is fast, a bit wonky, and makes colours no laser printer can. Here is the whole trick.',
    steps: [
      {
        title: 'Split into two',
        text: 'We separate your artwork into two greyscale layers, one per ink. The darker a spot is on a layer, the more ink lands there. Hover the sketch to see the layers drift.',
        art: 'split' as StepArtKey,
      },
      {
        title: 'Burn a master',
        text: 'Each layer is burned onto a master sheet wrapped round a drum, thousands of pin-holes per square inch. The ink is squeezed through them like very slow rain.',
        art: 'drum' as StepArtKey,
      },
      {
        title: 'Run it twice',
        text: 'Paper goes through for ink one, rests, then goes through again for ink two. A hair of wobble between the passes is exactly where the character comes from.',
        art: 'pass' as StepArtKey,
      },
    ],
  },
  shop: {
    eyebrow: 'The shop',
    headingBefore: 'Six things,',
    headingAccent: 'two inks',
    headingAfter: 'each.',
    sub: 'Pick a pair and every print re-inks itself. We print to order in the pair you choose, so allow a few days. That is the price of being fussy.',
    pickLabel: 'Pick your two inks',
    pickHint: 'House pair: Blue + Orange',
    add: 'Add to bag',
    added: 'Added',
    free: 'Free UK shipping over',
  },
  quote: {
    eyebrow: 'Custom print runs',
    headingBefore: 'Need',
    headingAccent: 'five hundred',
    headingAfter: 'of something?',
    sub: 'Flyers, zines, packaging inserts, wedding stationery. Tell us what and how many, and we reply within one working day with a real number, not a vibe.',
    perks: [
      'Free proof scan before we print a single sheet',
      'Soy inks, recycled and FSC paper on request',
      'Runs from 25 to 5,000 sheets, folded and trimmed',
    ],
    estLabel: 'Ballpark',
    estNote:
      'Setup for both inks is included. Final quote may shift with artwork and finishing.',
    submit: 'Request my quote',
    success:
      'Quote request {ref} is logged. We will reply within one working day with a proper price and a proof date.',
    whatOptions: [
      'Posters',
      'Zine / booklet',
      'Cards & invitations',
      'Flyers',
      'Packaging inserts',
      'Something odd (tell us)',
    ],
    sizes: ['A6', 'A5', 'A4', 'A3'],
    papers: ['Uncoated', 'Recycled uncoated', '240gsm card'],
  },
  studio: {
    eyebrow: 'The studio',
    headingBefore: 'Two people, one drum,',
    headingAccent: 'zero',
    headingAfter: 'shortcuts.',
    body: [
      'PRESSWORK started in a garage with a second-hand duplicator and a lot of misplaced confidence. Mara draws. Theo does the cursing at the machine. Between us we have ruined, then rescued, roughly a quarter of a million sheets.',
      'We work in two inks because limits make better pictures. When you only get two colours you stop decorating and start deciding, and the overlap makes a third one for free.',
    ],
    quote: 'A print that lines up perfectly is a photocopy.',
    quoteBy: 'Theo, to a very patient customer',
    rulesTitle: 'House rules',
    rules: [
      'Never rush the second ink.',
      'Dry it overnight. Then dry it again.',
      'Misregistration is a feature, not a bug.',
      'Never trust the paper tray on a Monday.',
    ],
    stats: [
      {
        value: 1994,
        label: 'the year Doris the drum was built',
        prefix: '',
        suffix: '',
        isYear: true,
      },
      {
        value: 247310,
        label: 'sheets printed since we started',
        prefix: '',
        suffix: '',
      },
      {
        value: 38,
        label: 'ink pairs test-printed so far',
        prefix: '',
        suffix: '',
      },
      {
        value: 1204,
        label: 'sheets lost to jams. We count.',
        prefix: '',
        suffix: '',
      },
    ] as StudioStat[],
  },
  faq: {
    eyebrow: 'FAQ',
    headingBefore: 'Questions we get',
    headingAccent: 'a lot.',
    items: [
      {
        q: 'How long does a print run take?',
        a: 'Shop items ship in 3 to 5 working days, because we print them to order in your ink pair. Custom runs are usually 5 to 9 working days from approved proof, depending on quantity and how long the ink takes to dry.',
      },
      {
        q: 'What is the smallest run you will do?',
        a: 'Twenty-five sheets. Below that the setup costs more than the paper. Above 500 the price per sheet drops noticeably, and over 1,000 it drops again.',
      },
      {
        q: 'What file should I send?',
        a: 'A PDF or layered PSD at 300 dpi, one greyscale layer per ink, named after the ink. If that sentence made you tired, send us any artwork and we will split it for free.',
      },
      {
        q: 'Why do the colours look different from my screen?',
        a: 'Screens glow and paper does not. Riso inks are translucent, so they also change where they overlap and change again on different papers. We send a scanned proof before every run so there are no surprises.',
      },
      {
        q: 'Can you print photographs?',
        a: 'Yes, as halftones or grain-based dithers. Expect something between a newspaper and a dream. Faces in two inks are surprisingly good.',
      },
      {
        q: 'Do you ship abroad, and is it recyclable?',
        a: 'We ship worldwide with tracked post. Everything arrives in recycled card, the inks are soy-based, and the paper is uncoated, so it all goes in the normal paper bin.',
      },
    ],
  },
  newsletter: {
    eyebrow: 'The Overprint',
    headingBefore: 'One email a month.',
    headingAccent: 'Zero',
    headingAfter: 'spot colours of spam.',
    sub: 'New ink pairs, misprints at half price, and what jammed this month.',
    placeholder: 'you@yourstudio.com',
    cta: 'Join the run',
    success:
      'You are on the drum. A confirmation is on its way, check the junk folder in case it got printed there.',
  },
  footer: {
    blurb:
      'A two-person risograph studio and stationery shop. Printed slowly, in two colours.',
    cols: [
      {
        title: 'Shop',
        links: [
          { label: 'Prints', href: '#shop' },
          { label: 'Stationery', href: '#shop' },
          { label: 'Custom runs', href: '#quote' },
        ],
      },
      {
        title: 'Studio',
        links: [
          { label: 'How it works', href: '#how' },
          { label: 'Our story', href: '#studio' },
          { label: 'FAQ', href: '#faq' },
        ],
      },
      {
        title: 'Say hi',
        links: [
          { label: 'Email', href: LINKS.email },
          { label: 'Monthly notes', href: LINKS.newsletter },
        ],
      },
    ],
    legal: '© 2026 PRESSWORK Print Studio. Misregistered on purpose.',
  },
} as const;

export function formatMoney(amount: number): string {
  return `${SHOP_CONFIG.currency}${Number.isInteger(amount) ? amount : amount.toFixed(2)}`;
}
