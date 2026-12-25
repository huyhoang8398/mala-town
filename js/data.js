/* Real-world restaurant data + game data. Every restaurant figure carries its source.
   Rule: if a price was not published anywhere we could read, it is null, never guessed. */
const CHECKED = '2026-12-24';

/* Shelves follow the colour code on Mala Town's menu board. g = typical weight of one piece (game estimate).
   big = tongs hold one at a time; slippery = shakes loose more easily. */
const GROUPS = {
  veg: { color: '#2f7d4a' }, mush: { color: '#3b2f80' }, soy: { color: '#e9b44c', ink: '#2b1a1c' },
  meat: { color: '#c93621' }, made: { color: '#2a7fb0' }, starch: { color: '#b85a1c' },
};
const item = (id, name, zh, g, flags = '') => ({ id, name, zh, g, big: flags.includes('b'), slippery: flags.includes('s') });
const CATEGORIES = [
  { id: 'veg', name: 'Vegetables', zh: '蔬菜', items: [
    item('bokchoy', 'Bok choy', '上海青', 18), item('spinach', 'Spinach', '菠菜', 14), item('napa', 'Napa cabbage', '大白菜', 18), item('lettuce', 'Lettuce', '生菜', 12),
    item('broccoli', 'Broccoli', '西兰花', 14), item('lotus', 'Lotus root', '藕片', 14), item('sprouts', 'Bean sprouts', '豆芽', 8), item('daikon', 'Daikon', '白萝卜', 13),
    item('bamboo', 'Bamboo shoots', '方竹笋', 10), item('daylily', 'Daylily buds', '黄花菜', 7), item('kelp', 'Kelp knot', '海带结', 12), item('carrot', 'Carrot', '胡萝卜', 9),
    item('celery', 'Celery', '芹菜', 9), item('coriander', 'Coriander', '香菜', 5) ] },
  { id: 'mush', name: 'Mushrooms', zh: '菌菇', items: [
    item('enoki', 'Enoki', '金针菇', 15), item('jade', 'White beech', '白玉菇', 8), item('woodear', 'Wood ear', '木耳', 6), item('oyster', 'Oyster mushroom', '平菇', 12), item('shiitake', 'Shiitake', '香菇', 14) ] },
  { id: 'soy', name: 'Tofu & gluten', zh: '豆制品', items: [
    item('tofu', 'Tofu', '豆腐', 18, 's'), item('frozentofu', 'Frozen tofu', '冻豆腐', 16), item('friedtofu', 'Fried tofu', '油豆腐', 12), item('yuba', 'Tofu skin sticks', '腐竹', 12),
    item('tofusheet', 'Tofu sheets', '豆皮', 10), item('driedtofu', 'Dried tofu', '豆干', 11), item('gluten', 'Wheat gluten', '面筋', 12) ] },
  { id: 'meat', name: 'Meat & sea', zh: '荤菜', items: [
    item('beef', 'Sliced beef', '牛肉', 15), item('spicybeef', 'Spicy mala beef', '麻辣牛肉', 16), item('porkbelly', 'Braised pork belly', '卤五花肉', 18), item('tendon', 'Beef tendon', '卤牛筋', 16, 's'),
    item('gizzard', 'Turkey gizzard', '卤火鸡胗', 13), item('tripe', 'Beef tripe', '牛百叶', 11), item('chicken', 'Chicken', '鸡肉', 15), item('shrimp', 'Shrimp', '虾', 14, 's'),
    item('squid', 'Squid', '鱿鱼', 14, 's'), item('fish', 'Fish slices', '鱼片', 15, 's'), item('blood', 'Duck blood', '鸭血', 17, 's'), item('egg', 'Quail egg', '鹌鹑蛋', 10, 's') ] },
  { id: 'made', name: 'Balls & sausage', zh: '丸子', items: [
    item('fishball', 'Fish ball', '鱼丸', 17, 's'), item('beefball', 'Beef ball', '牛肉丸', 18, 's'), item('shrimpball', 'Shrimp ball', '虾丸', 16, 's'), item('fishtofu', 'Fish tofu', '鱼豆腐', 15),
    item('crab', 'Surimi', '蟹肉棒', 15), item('spam', 'Luncheon meat', '午餐肉', 18), item('sausage', 'Sichuan sausage', '小香肠', 11), item('hamsausage', 'Chinese ham sausage', '火腿肠', 13), item('lemongrass', 'Lemongrass sausage', '香茅肠', 14) ] },
  { id: 'starch', name: 'Noodles & roots', zh: '主食', items: [
    item('ramen', 'Instant noodles', '方便面', 80, 'b'), item('udon', 'Udon', '乌冬面', 100, 'b'), item('fresh', 'Fresh noodles', '手工面', 90, 'b'), item('wide', 'Wide potato noodles', '白玉宽粉', 45, 'b'),
    item('ricenoodle', 'Rice noodles', '圆米粉', 45, 'b'), item('sweetnoodle', 'Sweet potato noodles', '红薯粉', 45, 'b'), item('fern', 'Fern root noodles', '蕨根粉', 40, 'b'),
    item('potato', 'Potato', '土豆', 10), item('sweetpotato', 'Sweet potato', '红薯', 13), item('corn', 'Corn', '玉米', 55, 'b'), item('ricecake', 'Rice cakes', '年糕', 12, 's') ] },
];
for (const c of CATEGORIES) { localise(c); for (const i of c.items) { i.group = c.id; localise(i); } }
const ITEMS = Object.fromEntries(CATEGORIES.flatMap(c => c.items.map(i => [i.id, i])));

/* heat = chillies printed on the menu, where the restaurant prints them */
const BROTHS = {
  mala:       { name: 'Mala', zh: '麻辣', color: '#b9301c', oily: true },
  tallow:     { name: 'Classic mala, beef tallow', zh: '经典牛油麻辣', color: '#a8240f', oily: true, heat: 2 },
  chengdu:    { name: 'Old Chengdu, vegetable oil', zh: '老成都清油麻辣', color: '#c23a16', oily: true, heat: 3 },
  chongqing:  { name: 'Chongqing pot', zh: '老重庆冒菜', color: '#8f1f12', oily: true, heat: 2 },
  green:      { name: 'Green Sichuan pepper', zh: '青藤椒麻汤', color: '#b9ae4a', heat: 3 },
  chicken:    { name: 'Chicken broth', zh: '元气老鸡汤', color: '#ecd07c' },
  bone:       { name: 'Beef bone', zh: '牛骨', color: '#ecd9b0' },
  mushroom:   { name: 'Four mushrooms', zh: '鲜美菌菇汤', color: '#a87b4d' },
  tomato:     { name: 'Tomato', zh: '浓香番茄汤', color: '#e2592f' },
  tomyum:     { name: 'Tom yum', zh: '冬阴功汤', color: '#ea8440', heat: 1 },
  satay:      { name: 'Satay', zh: '沙茶汤', color: '#c98a45' },
  pickle:     { name: 'Golden soup, Sichuan pickles', zh: '酸菜金汤', color: '#dcb93c', heat: 2 },
  coconut:    { name: 'Coconut curry', zh: '椰香咖喱', color: '#ecb548' },
  sesame:     { name: 'Thick sesame', zh: '麻酱', color: '#cf9f63' },
  soymilk:    { name: 'Sesame and soy milk', zh: '豆乳芝麻', color: '#ead7b2' },
  shenyang:   { name: 'Shenyang style, thick', zh: '沈阳麻辣拌', color: '#a5532a', oily: true },
  dry:        { name: 'No broth, spicy mix', zh: '红油麻辣拌', color: '#7a2c18', dry: true, heat: 2 },
  drysesame:  { name: 'No broth, sesame mix', zh: '干拌芝麻酱', color: '#a87440', dry: true },
};

/* menu = items confirmed for that restaurant (labels, menus, reviews). TYPICAL fills the gaps and is marked as such in the game. */
const TYPICAL = 'bokchoy spinach napa broccoli lotus sprouts kelp enoki woodear shiitake tofu friedtofu yuba tofusheet beef shrimp squid egg fishball beefball crab spam ramen udon wide potato corn ricecake'.split(' ');
const MALATOWN = {
  menu: 'spinach bokchoy napa lettuce broccoli lotus sprouts daikon bamboo daylily kelp enoki jade woodear oyster tofu frozentofu friedtofu yuba driedtofu gluten beef spicybeef porkbelly tendon gizzard tripe shrimp squid fish blood egg crab spam sausage hamsausage wide ricenoodle sweetnoodle fern potato sweetpotato corn',
  extra: 'ramen udon',
  broths: ['tallow', 'chengdu', 'chongqing', 'green', 'chicken', 'mushroom', 'tomato', 'tomyum', 'satay', 'pickle', 'dry', 'drysesame'],
};
const SHOPS = [
  { id: 'malamala', name: 'Mala Mala', zh: '李二家麻辣烫', arr: '3e', address: '324 rue Saint-Martin, 75003',
    price: 2.90, min: null, color: '#3f8f7b', src: 'Mapstr listing, “around €2.90”', url: 'https://mapstr.com/place/fXwRYpSNrc',
    menu: 'beef shrimp gluten tofu', broths: ['chongqing', 'sesame', 'mild', 'dry'], menuSrc: 'reviews and delivery menu' },
  { id: 'missgu', name: 'Miss Gu', zh: '巴黎小谷姐姐麻辣烫', arr: '10e', address: '1 boulevard de Magenta, 75010',
    price: 2.99, min: 400, color: '#b8456b', src: 'Zepros Resto, Nov 2024', url: 'https://resto.zepros.fr/service-table/chaines-groupes/miss-gu-veut-populariser-malatang',
    menu: 'lettuce coriander celery lotus napa carrot sprouts beef squid fish blood egg lemongrass potato sweetnoodle', broths: ['chicken', 'green', 'tomato', 'dry'], menuSrc: 'press kit and reviews' },
  { id: 'ygf', name: 'YGF Malatang', zh: '杨国福麻辣烫', arr: '13e', address: '129 bis avenue de Choisy, 75013',
    price: 3.19, min: 400, color: '#e07a2f', src: 'Mange Passion on TikTok, 2024', url: 'https://www.tiktok.com/@mange_passion/video/7404513972684131616',
    menu: 'napa bokchoy kelp jade woodear tofusheet beef spicybeef chicken shrimp squid fish fishball beefball shrimpball fishtofu potato', broths: ['bone', 'tomato', 'mala', 'sesame', 'tomyum', 'coconut', 'dry'], menuSrc: 'delivery menu of its 9e branch', branch: '9e' },
  { id: 'biubiu', name: 'Biubiu Mala Tang', zh: '麻辣烫', arr: '1er', address: '36 rue de Richelieu, 75001',
    price: 3.20, min: 400, color: '#2f7f9a', src: 'TikTok visitor posts', url: 'https://www.tiktok.com/discover/biu-biu-malatang-paris',
    menu: 'lotus woodear blood beef fresh ramen', broths: ['coconut', 'soymilk', 'bone', 'mala'], menuSrc: 'visitor reviews' },
  { id: 'atelier', name: 'Atelier Malatang', zh: '麻辣烫', arr: '9e', address: '3 rue Richer, 75009',
    price: 3.20, min: null, color: '#6b8f3a', src: 'Mapstr visitor comment', url: 'https://mapstr.com/place/YYDVv0IrA9',
    menu: 'beef tripe fishball beefball fresh ramen udon', broths: ['green', 'bone', 'tomyum', 'shenyang'], menuSrc: 'menu listing and reviews' },
  { id: 'malatown3', name: 'Mala Town', zh: '俏厨娘麻辣烫', arr: '3e', address: '44 rue de Turbigo, 75003',
    price: 3.29, min: 300, color: '#d8402b', src: 'Mala Town’s own site', url: 'https://www.malatown75003.com/',
    ...MALATOWN, menuSrc: 'official 2025 menu and fridge photos',
    sides: [['Lamb slices, 100 g', '羊肉卷', 5.80], ['Beef slices, 100 g', '牛肉卷', 5.80], ['Bowl of rice', '白米饭', 1], ['Chicken dumplings, 6', '鸡肉蒸饺', 5.80], ['Vegetable dumplings, 6', '三鲜蒸饺', 5.80], ['Xiao long bao, 5', '猪肉小笼包', 5.80]] },
  { id: 'malatown5', name: 'Mala Town 5e', zh: '俏厨娘麻辣烫', arr: '5e', address: '35 rue Descartes, 75005',
    price: 3.29, min: null, color: '#a8324a', src: 'Mala Town’s own site', url: 'https://www.malatown75003.com/about-3',
    ...MALATOWN, menuSrc: 'menu of its 3e branch, own drinks and bao', branch: '3e',
    sides: [['Grilled bao', '煎包', 1.50], ['Jasmine lemon tea', '茉莉柠檬茶', 6.80], ['Passion fruit green tea', '百香果绿茶', 6.80], ['Matcha latte', '抹茶拿铁', 6.80], ['Strawberry matcha latte', '草莓抹茶', 7], ['Mango pomelo frappé', '杨枝甘露', 7]] },
];
BROTHS.mild = { name: 'Mild broth', zh: '清汤', color: '#e6c98c' };
Object.values(BROTHS).forEach(localise);

/* Shelves of one restaurant: confirmed items first, then typical ones; `sure` tells them apart. */
function shelvesOf(shop) {
  const sure = shop.menu.split(' '), all = new Set([...sure, ...(shop.extra ? shop.extra.split(' ') : TYPICAL)]);
  return CATEGORIES.map(c => ({ ...c, items: c.items.filter(i => all.has(i.id)).map(i => ({ ...i, sure: sure.includes(i.id) })).sort((a, b) => b.sure - a.sure) }));
}

/* Found, but with no €/100 g price we could confirm, so not playable. */
const UNPRICED = [
  { name: 'YGF Malatang (Galeries Lafayette)', address: '96 rue de la Victoire, 75009', note: 'bowls about €13–20' },
  { name: 'Mala Mala 13e', address: '7 avenue d’Italie, 75013', note: 'about €10–20 per person' },
  { name: 'Zhangliang Malatang 张亮麻辣烫', address: '2 rue Joseph Sansbœuf, 75008', note: 'delivery bowls about €13–18' },
  { name: 'BaJium Malatang', address: '145 rue Saint-Denis, 75002', note: 'fixed-price dishes' },
];

const SPICE = [
  { name: 'None', zh: '不辣' }, { name: 'Mild', zh: '微辣' }, { name: 'Medium', zh: '中辣' }, { name: 'Fierce', zh: '特辣' },
];
SPICE.forEach(localise);

const MAX_GRAMS = 1200, MAX_PIECES = 80;

/* The one pricing rule. A shop's minimum weight is billed as a floor. */
function bill(shop, grams) {
  const billed = Math.max(grams, shop.min || 0);
  return { billed, total: Math.round(billed * shop.price) / 100 };
}

function rate(guess, total) {
  const err = Math.abs(guess - total) / total;
  if (err <= 0.03) return { zh: '神算', title: t('Human abacus'), line: t('The cashier wants to hire you.') };
  if (err <= 0.08) return { zh: '行家', title: t('Seasoned regular'), line: t('You have done this before.') };
  if (err <= 0.18) return { zh: '不错', title: t('Good instincts'), line: t('Close. Small grabs add up.') };
  return guess < total
    ? { zh: '超支', title: t('Expensive surprise'), line: t('It came to more than you thought.') }
    : { zh: '捡漏', title: t('Pleasant surprise'), line: t('Cheaper than you feared. Room for more beef.') };
}
