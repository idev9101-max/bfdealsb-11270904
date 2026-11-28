import { deals, usd } from './data.js';
import { savingOf } from './scoring.js';

const voices = {
  d01: { headline: 'The default earbuds, $100 lighter.', line: 'Amazon has the Pro 3 at $149 against a $249 usual — a clean 40% cut with no variant math to decode.' },
  d02: { headline: 'Ten ports, one less excuse.', line: '$25 off an Anker 10-in-1 hub that turns a single USB-C port into a whole desk. Boring, useful, cheap.' },
  d03: { headline: '140 watts for $60.', line: 'A 33% haircut on Anker’s touch-control charger. The wattage readout is the detail that makes this one worth opening.' },
  d04: { headline: 'Jade gets a $20 trim.', line: 'Best Buy knocks the Gemini-equipped Home Speaker to $80. Small money, tidy 20% cut, no drama.' },
  d05: { headline: 'Google’s base Pixel finally blinks.', line: '$692 instead of $899 at Amazon — 23% off, and the cleanest entry point into the new Pixel line.' },
  d06: { headline: 'The Pro tier takes a real hit.', line: '$350 off the Pixel 11 Pro lands it at $749. That is the kind of cut that makes the Pro maths obvious.' },
  d07: { headline: 'Storage, discounted with sense.', line: '512GB for $869, $350 below usual. Same deep cut as the pack, but twice the room for photos.' },
  d08: { headline: 'The big Pixel, $400 down.', line: 'At $1,019 versus $1,419, Amazon’s XL is the widest dollar cut in the phone aisle.' },
  d09: { headline: 'Console-brand glass, 14% softer.', line: '$50 off the 27-inch PlayStation monitor. The DualSense charging hook is the quiet reason to care.' },
  d10: { headline: 'Twenty-eight dollars for 25 watts.', line: 'A 53% cut on UGREEN’s foldable Qi2 stand. The percentage is doing all the talking here.' },
  d11: { headline: 'Liquid-cooled, $60 less.', line: 'A 40% drop takes the MagFlow 10K to $90. Charging hardware rarely gets this frank a discount.' },
  d12: { headline: 'The sensible Watch, $70 down.', line: 'Amazon’s SE 3 at $179 is 28% below usual — the rare deal where “entry level” still feels premium.' },
  d13: { headline: 'Apple’s small box, $150 off.', line: '16GB and 512GB for $949. Only 14%, but on a Mac mini that is real money back.' },
  d14: { headline: 'The Air loses $299.', line: 'Best Buy cuts the 256GB model to $800. A 27% reduction on a phone that opened at $1,099.' },
  d15: { headline: 'Same Air, deeper shelf.', line: '$1,000 for 512GB, $299 below usual. If you keep phones for years, this is the version to want.' },
  d16: { headline: 'A terabyte, $299 lighter.', line: 'The 1TB Air drops to $1,400. Only 18% off, but the absolute saving is anything but small.' },
  d17: { headline: 'Robot cleaning, $320 down.', line: '46% off the Qrevo S Pro at Amazon. Around $400 is where robot vacuums stop feeling like a luxury.' },
  d18: { headline: 'The newer Qrevo, $350 off.', line: 'Serious mopping hardware at $450 instead of $800. A 44% cut that needs no asterisk.' },
  d19: { headline: 'Steam, floor, $250 off.', line: 'The F25 lands at $350 from $600. Wet-dry machines at this price are no longer a niche purchase.' },
  d20: { headline: 'The 57% floor-clearance sale.', line: '$235 instead of $550 for the F25 XT — a $315 cut that outruns every other mop on this board.' },
  d21: { headline: 'Eighty-five inches, $550 less.', line: 'Best Buy halves the QF-series 85-inch to $550. Read the model number twice; then read it again.' },
  d22: { headline: '9800X3D and an RTX 5070, $430 off.', line: 'A 17% cut on a $2,580 rig is modest in percentage terms and very loud in dollars.' },
  d23: { headline: 'Coffee’s smart tax, cut by a third.', line: '$100 for the 14-oz Ember at Best Buy. A 33% discount on a mug that costs more than most kettles.' },
  d24: { headline: 'Desk chair, 47% off.', line: '$90 instead of $170 at Best Buy. The kind of quiet home-office upgrade that pays for itself in posture.' },
  d25: { headline: 'Sixty percent off canned air’s replacement.', line: '$32 for a 110,000rpm duster that never runs out. The steepest percentage on the board after the chair.' },
  d26: { headline: 'A four-figure chair, cut by four figures.', line: '$1,299 against $3,999 — a 68% reduction and $2,700 off. The deepest subtraction in the entire snapshot.' },
};

const fallbacks = {
  Audio: (d) => `${d.store} takes ${d.discountPct}% off the ${d.product}, leaving ${usd(savingOf(d))} on the table.`,
  Accessories: (d) => `${usd(savingOf(d))} below usual for a ${d.discountPct}% cut on a small thing you will actually use every day.`,
  Phones: (d) => `${d.store} posts ${usd(d.salePrice)} against ${usd(d.usualPrice)}. A ${d.discountPct}% cut with ${usd(savingOf(d))} of clear air beneath it.`,
  'TV & Displays': (d) => `${d.discountPct}% off at ${d.store} brings the screen to ${usd(d.salePrice)}. ${usd(savingOf(d))} saved on pixels.`,
  Wearables: (d) => `${d.store} trims ${usd(savingOf(d))} from the ${d.product}. A ${d.discountPct}% cut that needs no explanation.`,
  Computers: (d) => `${usd(savingOf(d))} off a ${d.category.toLowerCase()} machine at ${d.store}. ${d.discountPct}% is the headline; the dollars are the story.`,
  'Home & Cleaning': (d) => `${d.discountPct}% down to ${usd(d.salePrice)}. ${usd(savingOf(d))} back in your pocket for a job you were going to do anyway.`,
  'Home & Kitchen': (d) => `${d.store} cuts ${usd(savingOf(d))} from the ${d.product}. ${d.discountPct}% off, and the usual price was the interesting part.`,
};

export function editorialOf(deal) {
  if (voices[deal.id]) return voices[deal.id];
  const build = fallbacks[deal.category] ?? fallbacks.Accessories;
  return { headline: `${deal.discountPct}% off at ${deal.store}.`, line: build(deal) };
}

const shortNames = {
  d01: 'AirPods Pro 3', d02: 'Anker 10-in-1 hub', d03: 'Anker 140W charger', d04: 'Home Speaker Jade',
  d05: 'Pixel 11', d06: 'Pixel 11 Pro', d07: 'Pixel 11 Pro 512GB', d08: 'Pixel 11 Pro XL 512GB',
  d09: 'PlayStation monitor', d10: 'UGREEN Qi2 charger', d11: 'MagFlow 10K bank', d12: 'Apple Watch SE 3',
  d13: 'M6 Mac mini', d14: 'iPhone Air 256GB', d15: 'iPhone Air 512GB', d16: 'iPhone Air 1TB',
  d17: 'Qrevo S Pro', d18: 'Qrevo 2 Pro', d19: 'F25 Steam Wet Dry', d20: 'F25 XT Wet Dry',
  d21: 'Insignia 85-inch QLED', d22: 'CyberPowerPC rig', d23: 'Ember Mug 3', d24: 'AWPLAY office chair',
  d25: 'Vantrue air duster', d26: 'Osaki 4000XT chair',
};

export const shortNameOf = (deal) => shortNames[deal.id] ?? deal.product;

const storeCounts = deals.reduce((counts, deal) => {
  counts[deal.store] = (counts[deal.store] ?? 0) + 1;
  return counts;
}, {});

export const storeCountOf = (deal) => storeCounts[deal.store] ?? 0;

export function pricePath(deal) {
  const seed = Number(deal.id.slice(1)) || 1;
  const span = savingOf(deal);
  const points = [];
  for (let week = 0; week < 13; week++) {
    const t = week / 12;
    const shape = t < 0.68 ? 0.04 + t * 0.16 : 0.15 + Math.pow((t - 0.68) / 0.32, 1.7) * 0.85;
    const jitter = Math.sin(week * 1.83 + seed * 0.77) * 0.022 + Math.cos(week * 0.71 + seed) * 0.012;
    const raw = deal.usualPrice - span * Math.max(0, Math.min(1, shape + jitter));
    points.push(Math.round(Math.max(deal.salePrice, Math.min(deal.usualPrice, raw))));
  }
  points[0] = deal.usualPrice;
  points[points.length - 1] = deal.salePrice;
  return points;
}

export function pathGeometry(deal, width = 320, height = 56, top = 6, bottom = height - 12) {
  const points = pricePath(deal);
  const high = Math.max(...points, deal.usualPrice);
  const low = Math.min(...points, deal.salePrice);
  const range = Math.max(1, high - low);
  const xy = points.map((value, index) => ({
    x: (index / (points.length - 1)) * width,
    y: top + (1 - (value - low) / range) * (bottom - top),
    value,
  }));
  return { points, xy, high, low, range };
}

export function categoryHeat() {
  const rows = Object.entries(deals.reduce((groups, deal) => {
    groups[deal.category] ??= [];
    groups[deal.category].push(deal);
    return groups;
  }, {}));
  return rows.map(([category, list]) => ({
    category,
    count: list.length,
    avg: Math.round(list.reduce((sum, deal) => sum + deal.discountPct, 0) / list.length),
  })).sort((a, b) => b.avg - a.avg);
}

export function leaderboard(limit = 5) {
  return [...deals].sort((a, b) => savingOf(b) - savingOf(a) || b.discountPct - a.discountPct).slice(0, limit);
}

export function topSignal() {
  return [...deals].sort((a, b) => b.discountPct - a.discountPct || savingOf(b) - savingOf(a))[0];
}
