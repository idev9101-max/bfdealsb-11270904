// Original line-art iconography and the small discount-spread chart. No images, fonts or external assets.

const PATHS = {
  'Audio': '<path d="M4 14v-2a8 8 0 0 1 16 0v2"/><rect x="2.5" y="13" width="4" height="7" rx="1.5"/><rect x="17.5" y="13" width="4" height="7" rx="1.5"/>',
  'Accessories': '<rect x="7" y="3" width="10" height="9" rx="2"/><path d="M10 12v3m4-3v3M9 18h6v3H9zM8 6h2"/>',
  'Phones': '<rect x="7" y="2" width="10" height="20" rx="2"/><path d="M10 5h4"/><circle cx="12" cy="19" r=".9"/>',
  'TV & Displays': '<rect x="2.5" y="4" width="19" height="13" rx="1.5"/><path d="M9 21h6m-3-4v4"/>',
  'Wearables': '<rect x="7" y="7" width="10" height="10" rx="3"/><path d="M9 7V3h6v4m-6 10v4h6v-4"/>',
  'Computers': '<rect x="4" y="5" width="16" height="11" rx="1"/><path d="M2 19h20"/>',
  'Home & Cleaning': '<circle cx="12" cy="13" r="5"/><path d="M12 2v3m0 16v2M2 13h3m14 0h3M5 6l2 2m10 10 2 2M19 6l-2 2M7 18l-2 2"/>',
  'Home & Kitchen': '<path d="M4 8h12v7a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5V8Z"/><path d="M16 10h2a3 3 0 0 1 0 6h-2M7 3v2m4-2v2"/>',
};

export function categoryIcon(category) {
  return `<svg viewBox="0 0 24 24" width="19" height="19" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" fill="none" aria-hidden="true">${PATHS[category] ?? PATHS.Accessories}</svg>`;
}

export function ribbon(list, max) {
  return `<div class="ribbon" aria-hidden="true">${list.map((d) => `<i style="height:${Math.round(14 + (d.discountPct / max) * 86)}%"></i>`).join('')}</div>`;
}
