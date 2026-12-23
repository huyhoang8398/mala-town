/* Real-world restaurant data + game data. Every restaurant figure carries its source.
   Rule: if a figure was not published anywhere we could read, it is null, never guessed. */
const CHECKED = '2026-12-24';

const SHOPS = [
  { id: 'malamala', name: 'Mala Mala', zh: '李二家麻辣烫', arr: '3e', address: '324 rue Saint-Martin, 75003',
    price: 2.90, min: null, color: '#3f8f7b', broths: ['mala', 'mild'], brothNote: 'Listed simply as “spicy or mild”.',
    src: 'Mapstr listing, “around €2.90”', url: 'https://mapstr.com/place/fXwRYpSNrc' },
  { id: 'missgu', name: 'Miss Gu', zh: '麻辣烫', arr: '10e', address: 'Near place de la République, 75010',
    price: 2.99, min: 400, color: '#b8456b', broths: ['pepper', 'tomato', 'vegchicken', 'dry'], brothNote: null,
    src: 'Zepros Resto, Nov 2024', url: 'https://resto.zepros.fr/service-table/chaines-groupes/miss-gu-veut-populariser-malatang' },
  { id: 'malatown3', name: 'Mala Town', zh: '俏厨娘麻辣烫', arr: '3e', address: '44 rue de Turbigo, 75003',
    price: 3.19, min: null, color: '#d8402b', broths: ['bone', 'mala', 'tomato', 'mushroom', 'tomyum'], brothNote: null,
    src: 'Paris à tout prix, May 2026', url: 'https://parisatoutprix.fr/ou-manger-le-meilleur-malatang-de-paris-test-de-mala-town-paris-3/' },
  { id: 'ygf', name: 'YGF Malatang', zh: '杨国福麻辣烫', arr: '13e', address: '129 bis avenue de Choisy, 75013',
    price: 3.19, min: 400, color: '#e07a2f', broths: ['bone', 'tomato', 'tomyum', 'coconut', 'sesame', 'dry'], brothNote: null,
    src: 'Mange Passion on TikTok, 2024', url: 'https://www.tiktok.com/@mange_passion/video/7404513972684131616' },
  { id: 'biubiu', name: 'Biu Biu Malatang', zh: '麻辣烫', arr: '1er', address: '36 rue de Richelieu, 75001',
    price: 3.20, min: 400, color: '#2f7f9a', broths: ['mala', 'bone', 'tomato'], brothNote: 'Broth list not found; these are common classics.',
    src: 'TikTok visitor posts', url: 'https://www.tiktok.com/discover/biu-biu-malatang-paris' },
  { id: 'atelier', name: 'Atelier Malatang', zh: '麻辣烫', arr: '9e', address: '3 rue Richer, 75009',
    price: 3.20, min: null, color: '#6b8f3a', broths: ['mala', 'bone', 'tomato'], brothNote: 'Eight broths in store, names not found; these are common classics.',
    src: 'Mapstr visitor comment', url: 'https://mapstr.com/place/YYDVv0IrA9' },
  { id: 'malatown5', name: 'Mala Town 5e', zh: '俏厨娘麻辣烫', arr: '5e', address: '35 rue Descartes, 75005',
    price: 3.29, min: null, color: '#a8324a', broths: ['mala', 'bone', 'tomato'], brothNote: 'Only the mala broth is named online; the others are common classics.',
    src: 'Resto à Paris listing', url: 'https://www.restoaparis.com/fiche-restaurant-paris/malatown-5-eme.html' },
];

/* Found, but with no €/100 g price, so not playable. */
const UNPRICED = [
  { name: 'YGF Malatang (Galeries Lafayette)', address: '96 rue de la Victoire, 75009', note: 'bowls about €13–20' },
  { name: 'Zhangliang Malatang 张亮麻辣烫', address: '2 rue Joseph Sansbœuf, 75008', note: 'delivery bowls about €13–18' },
  { name: 'BaJium Malatang', address: '145 rue Saint-Denis, 75002', note: 'fixed-price dishes' },
];

const BROTHS = {
  mala:       { name: 'Mala', zh: '麻辣', color: '#b9301c', oily: true },
  mild:       { name: 'Mild', zh: '清汤', color: '#e6c98c' },
  bone:       { name: 'Beef bone', zh: '牛骨', color: '#ecd9b0' },
  pepper:     { name: 'Chicken & Sichuan pepper', zh: '椒麻鸡', color: '#c9b75a' },
  vegchicken: { name: 'Veggie “chicken”', zh: '素鸡汤', color: '#ebcf7c' },
  tomato:     { name: 'Tomato', zh: '番茄', color: '#e2592f' },
  mushroom:   { name: 'Mushroom', zh: '菌菇', color: '#a87b4d' },
  tomyum:     { name: 'Tom yum', zh: '冬阴功', color: '#ea8440' },
  coconut:    { name: 'Coconut curry', zh: '椰香咖喱', color: '#ecb548' },
  sesame:     { name: 'Thick sesame', zh: '麻酱', color: '#cf9f63' },
  dry:        { name: 'No broth, sauce-tossed', zh: '干拌', color: '#7a2c18', dry: true },
};

const SPICE = [
  { name: 'None', zh: '不辣' }, { name: 'Mild', zh: '微辣' }, { name: 'Medium', zh: '中辣' }, { name: 'Fierce', zh: '特辣' },
];

/* g = typical weight of one grab. Game estimates, not restaurant data. */
const CATEGORIES = [
  { id: 'veg', name: 'Greens', zh: '蔬菜', items: [
    { id: 'bokchoy', name: 'Bok choy', zh: '青菜', g: 26 },
    { id: 'napa', name: 'Napa cabbage', zh: '娃娃菜', g: 32 },
    { id: 'lotus', name: 'Lotus root', zh: '藕片', g: 20 },
    { id: 'potato', name: 'Potato', zh: '土豆片', g: 18 },
    { id: 'broccoli', name: 'Broccoli', zh: '西兰花', g: 24 },
    { id: 'corn', name: 'Corn', zh: '玉米', g: 62 } ] },
  { id: 'tofu', name: 'Mushroom & tofu', zh: '菌豆', items: [
    { id: 'enoki', name: 'Enoki', zh: '金针菇', g: 30 },
    { id: 'woodear', name: 'Wood ear', zh: '木耳', g: 14 },
    { id: 'shiitake', name: 'Shiitake', zh: '香菇', g: 23 },
    { id: 'friedtofu', name: 'Fried tofu', zh: '油豆腐', g: 12 },
    { id: 'yuba', name: 'Tofu skin', zh: '腐竹', g: 20 },
    { id: 'kelp', name: 'Kelp knot', zh: '海带结', g: 16 } ] },
  { id: 'meat', name: 'Meat & sea', zh: '荤菜', items: [
    { id: 'beef', name: 'Beef roll', zh: '肥牛卷', g: 21 },
    { id: 'spam', name: 'Luncheon meat', zh: '午餐肉', g: 24 },
    { id: 'shrimp', name: 'Shrimp', zh: '虾', g: 18 },
    { id: 'fishball', name: 'Fish ball', zh: '鱼丸', g: 19 },
    { id: 'crab', name: 'Crab stick', zh: '蟹棒', g: 17 },
    { id: 'egg', name: 'Quail egg', zh: '鹌鹑蛋', g: 10 } ] },
  { id: 'noodle', name: 'Noodles', zh: '主食', items: [
    { id: 'ramen', name: 'Instant noodles', zh: '方便面', g: 82 },
    { id: 'udon', name: 'Udon', zh: '乌冬面', g: 105 },
    { id: 'wide', name: 'Wide glass noodles', zh: '宽粉', g: 64 },
    { id: 'ricecake', name: 'Rice cakes', zh: '年糕', g: 28 } ] },
];
const ITEMS = Object.fromEntries(CATEGORIES.flatMap(c => c.items.map(i => [i.id, i])));

const MAX_GRAMS = 1200, MAX_PIECES = 45;

/* The one pricing rule. A shop's minimum weight is billed as a floor. */
function bill(shop, grams) {
  const billed = Math.max(grams, shop.min || 0);
  return { billed, total: Math.round(billed * shop.price) / 100 };
}

function rate(guess, total) {
  const err = Math.abs(guess - total) / total;
  if (err <= 0.03) return { zh: '神算', title: 'Human abacus', line: 'The cashier wants to hire you.' };
  if (err <= 0.08) return { zh: '行家', title: 'Seasoned regular', line: 'You have done this before.' };
  if (err <= 0.18) return { zh: '不错', title: 'Good instincts', line: 'Close. Small grabs add up.' };
  return guess < total
    ? { zh: '超支', title: 'Over budget', line: 'It came to more than you thought.' }
    : { zh: '捡漏', title: 'Pleasant surprise', line: 'Cheaper than you feared. Room for more beef.' };
}
