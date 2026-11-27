export const checkedAt = '2026-11-27T08:26:09Z';
export const cyberMondayEndsAt = '2026-12-01T05:00:00Z';
export const snapshotName = 'Black Friday 2026 verified price snapshot';

const rows = [
  ['d01', 'AirPods Pro 3', 'Amazon', 'https://www.amazon.com/dp/B0FQFB8FMG', 149, 249, 40, 'Audio'],
  ['d02', 'Anker 10-in-1 USB-C Smart Display hub', 'Amazon', 'https://www.amazon.com/Anker-Smart-Display-Monitor-Charger/dp/B0H36FV12Q', 75, 100, 25, 'Accessories'],
  ['d03', 'Anker 140W 4-Port Prime charger with display and touch control', 'Amazon', 'https://www.amazon.com/Anker-Charger-Display-Controls-Non-Battery/dp/B0DFCH3C4W', 60, 90, 33, 'Accessories'],
  ['d04', 'Google Home Speaker Jade', 'Best Buy', 'https://www.bestbuy.com/product/google-home-speaker-smart-speaker-with-gemini-for-home-voice-assistant-and-360-degree-sound-jade/J39TC8JG7R', 80, 100, 20, 'Audio'],
  ['d05', 'Google Pixel 11', 'Amazon', 'https://www.amazon.com/Google-Pixel-11-Unlocked-Smartphone/dp/B0H836MLYT', 692, 899, 23, 'Phones'],
  ['d06', 'Google Pixel 11 Pro', 'Amazon', 'https://www.amazon.com/Google-Pixel-11-Pro-Smartphone/dp/B0H832JH4Z', 749, 1099, 32, 'Phones'],
  ['d07', 'Google Pixel 11 Pro 512GB', 'Amazon', 'https://www.amazon.com/Google-Pixel-11-Pro-Smartphone/dp/B0H832JH4Z', 869, 1219, 29, 'Phones'],
  ['d08', 'Google Pixel 11 Pro XL 512G', 'Amazon', 'https://www.amazon.com/dp/B0H8398X28', 1019, 1419, 28, 'Phones'],
  ['d09', 'PlayStation 27-inch Gaming Monitor with DualSense Charging Hook', 'Best Buy', 'https://www.bestbuy.com/product/sony-interactive-entertainment-playstation-27-gaming-monitor-with-dualsense-charging-hook-qhd-black/JXHQ37TRKF', 300, 350, 14, 'TV & Displays'],
  ['d10', 'UGREEN Qi2 25W 2-in-1 foldable wireless charger', 'Amazon', 'https://www.amazon.com/UGREEN-MagFlow-Pocket-Sized-Foldable-Wireless/dp/B0GYZ8CRJH', 28, 60, 53, 'Accessories'],
  ['d11', 'UGREEN 25W Qi2 MagFlow Pro 10K liquid-cooled Power Bank', 'Amazon', 'https://www.amazon.com/UGREEN-MagFlow-Liquid-Cooled-10000mAh-Magnetic/dp/B0GYYY5CW9', 90, 150, 40, 'TV & Displays'],
  ['d12', 'Apple Watch SE 3 40mm Midnight', 'Amazon', 'https://www.amazon.com/dp/B0HJB1CGR3', 179, 249, 28, 'Wearables'],
  ['d13', 'M6 Mac mini 16GB/512GB', 'Amazon', 'https://www.amazon.com/dp/B0HGGC82BG', 949, 1099, 14, 'Computers'],
  ['d14', 'iPhone Air 256GB', 'Best Buy', 'https://www.bestbuy.com/product/apple-iphone-air-256gb-unlocked-space-black/JJGCQLRKC2', 800, 1099, 27, 'Phones'],
  ['d15', 'iPhone Air 512GB', 'Best Buy', 'https://www.bestbuy.com/product/apple-iphone-air-256gb-unlocked-space-black/JJGCQLRKC2', 1000, 1299, 23, 'Phones'],
  ['d16', 'iPhone Air 1TB', 'Best Buy', 'https://www.bestbuy.com/product/apple-iphone-air-1tb-unlocked-light-gold/JJGCQLRKWY', 1400, 1699, 18, 'Phones'],
  ['d17', 'Qrevo S Pro Robot Cleaner', 'Amazon', 'https://www.amazon.com/dp/B0GGRSMXKN', 380, 700, 46, 'Home & Cleaning'],
  ['d18', 'Qrevo 2 Pro Robot Cleaner', 'Amazon', 'https://www.amazon.com/dp/B0GXFHY7Y2', 450, 800, 44, 'Home & Cleaning'],
  ['d19', 'F25 Steam Wet Dry Vacuum Mop', 'Amazon', 'https://www.amazon.com/dp/B0HPZKKBQD', 350, 600, 42, 'Home & Cleaning'],
  ['d20', 'F25 XT Wet Dry Vacuum Mop', 'Amazon', 'https://www.amazon.com/dp/B0DHTW17RR', 235, 550, 57, 'Home & Cleaning'],
  ['d21', 'Insignia 85-inch Class QF Series QLED 4K UHD Smart Fire TV', 'Best Buy', 'https://www.bestbuy.com/product/insignia-85-class-qf-series-qled-4k-uhd-smart-fire-tv/J2FPJK9ZW5', 550, 1100, 50, 'TV & Displays'],
  ['d22', 'CyberPowerPC Gaming Desktop with Ryzen 7 9800X3D/RTX 5070/32GB/2TB', 'Best Buy', 'https://www.bestbuy.com/product/cyberpowerpc-gaming-desktop-amd-ryzen-7-9800x3d-2024-nvidia-geforce-rtx-5070-12gb-32gb-ddr5-memory-2tb-ssd-storage-black/J3L7GQWRW4', 2150, 2580, 17, 'Computers'],
  ['d23', 'Ember 14-oz Mug 3 Smart Heated Coffee Mug', 'Best Buy', 'https://www.bestbuy.com/product/ember-mug-3-smart-heated-coffee-mug-temperature-control-14-oz-black/J3GTZXXKFX', 100, 150, 33, 'Home & Kitchen'],
  ['d24', 'AWPLAY Ergonomic Office Chair', 'Best Buy', 'https://www.bestbuy.com/product/awplay-ergonomic-office-chair-executive-computer-desk-chair-for-home-office-black/JXVK2H8KC4', 90, 170, 47, 'Home & Kitchen'],
  ['d25', 'Vantrue Power T150 Compressed Air Duster', 'Best Buy', 'https://www.bestbuy.com/product/vantrue-power-t150-compressed-air-duster-110000rpm-3-gear-adjustable-fast-charging-hand-held-versatile-usage-black/JJ8T75CWJ3', 32, 80, 60, 'Accessories'],
  ['d26', 'Osaki 4000XT Zero Gravity Massage Chair', 'Best Buy', 'https://www.bestbuy.com/product/osaki-4000xt-zero-gravity-massage-chair-with-tension-sensors-brown/J3L2J3ZX9H', 1299, 3999, 68, 'Home & Kitchen'],
];

export const deals = rows.map(([id, product, store, url, salePrice, usualPrice, discountPct, category]) => ({
  id,
  product,
  store,
  url,
  salePrice,
  usualPrice,
  discountPct,
  category,
  checkedAt,
}));

export const usd = (amount) => `$${Number(amount).toLocaleString('en-US')}`;

export function esc(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[char]);
}

export function timeParts(iso = checkedAt) {
  const date = new Date(iso);
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const pad = (value) => String(value).padStart(2, '0');
  return {
    day: `${date.getUTCDate()} ${months[date.getUTCMonth()]} ${date.getUTCFullYear()}`,
    short: `${pad(date.getUTCHours())}:${pad(date.getUTCMinutes())} UTC`,
    full: `${date.getUTCDate()} ${months[date.getUTCMonth()]} ${date.getUTCFullYear()}, ${pad(date.getUTCHours())}:${pad(date.getUTCMinutes())}:${pad(date.getUTCSeconds())} UTC`,
  };
}
