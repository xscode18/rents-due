// RENT'S DUE: the stock market. Prices move once a week, and some tips are better than others.
const HISTORY = 12; // weeks shown in the little charts

const newMarket = length => Object.fromEntries(listFor({ length }, STOCKS).map(([id, { price }]) => [id, { price, last: price, history: [price], buyers: [], sellers: [] }]));
const sharePrice = n => (n < 100 ? `$${n.toFixed(2)}` : cash$(n));
const held = (G, p, id) => (p.shares[id] || 0) * G.market[id].price;
const invested = (G, p) => Object.keys(G.market).reduce((sum, id) => sum + held(G, p, id), 0);
const weekChange = s => s.price / s.last - 1;

// ---------- prices and pay ----------
const newEconomy = () => ({ level: 1, pay: 1, rate: 0, mood: 'steady', left: 3, next: 'steady' });
const todays = (G, price) => Math.round(price * G.economy.level); // what something from data.js costs right now

// Called every week. Prices drift, waves of inflation and deflation come and go, and wages follow slowly.
function moveEconomy(G) {
  if (G.week === 1) return;
  const e = { ...G.economy, left: G.economy.left - 1 };
  if (e.left < 1) Object.assign(e, { mood: e.next, next: 'steady', left: Math.round(between(...ECONOMY[e.next].weeks)) });
  if (e.mood === 'steady' && e.left === 1) e.next = e.level > 1.3 ? 'deflation' : e.level < 0.88 || rand() < 0.55 ? 'inflation' : 'deflation';
  const level = clamp(e.level * (1 + between(...ECONOMY[e.mood].rate)), PRICE_LEVEL.low, PRICE_LEVEL.high);
  G.economy = { ...e, level, rate: level / e.level - 1, pay: e.pay + (level - e.pay) * PRICE_LEVEL.wagesFollow };
}
// The week before a wave, people notice.
const economyHint = G => (G.economy.mood === 'steady' && G.economy.left === 1 ? ECONOMY[G.economy.next].hint : '');

// ---------- newspapers ----------
// Stories are things that really happen next week. A better paper is more likely to get the direction right.
function needStories(G, count) {
  const taken = [...G.gossip, ...G.stories].map(s => s.stock);
  const free = shuffle(Object.keys(G.market).filter(id => id !== 'index' && !taken.includes(id)));
  while (G.stories.length < count && free.length) G.stories.push({ stock: free.pop(), up: rand() < 0.5, luck: rand(), line: Math.floor(rand() * 2) });
}
function drawStories(G) {
  G.stories = [];
  needStories(G, Math.max(...G.players.map(p => (p.tiers.news ? tierOf(p, 'news').tips : 0))));
}
// What this player's own paper says about next week.
function paperTips(G, p) {
  const paper = tierOf(p, 'news');
  if (!paper) return [];
  return G.stories.slice(0, paper.tips).map(s => {
    const right = s.luck < paper.right, up = s.up === right;
    return { stock: s.stock, up, right, text: `${NEWS[s.stock][up ? 'up' : 'down'][s.line]} It ${paper.tone} go ${up ? 'up' : 'down'}.` };
  });
}

// ---------- the prices of shares ----------
function moveMarkets(G) {
  if (G.week === 1) return;
  G.players.forEach(p => { p.lastTips = paperTips(G, p).map(({ stock, up, right }) => ({ stock, up, right })); });
  G.heard = G.gossip.map(g => ({ ...g, right: rand() < (g.smart ? GOSSIP.smart : GOSSIP.silly) }));
  Object.entries(G.market).forEach(([id, s]) => {
    const info = STOCKS[id];
    const talk = G.heard.find(g => g.stock === id);
    const push = !talk || (!talk.right && !talk.smart) ? 0 : between(...(talk.right ? GOSSIP.move : GOSSIP.flop)) * (talk.up === talk.right ? 1 : -1);
    const story = G.stories.find(x => x.stock === id);
    const crowded = 1 + G.players.reduce((sum, p) => sum + held(G, p, id), 0) / PAPER.pricedIn; // a tip everyone acts on is worth less
    const scoop = story ? between(...PAPER.move) * (story.up ? 1 : -1) / crowded : 0;
    const surprise = !talk && !story && rand() < info.jump ? between(...JUMP) * (rand() < 0.5 ? 1 : -1) : 0;
    const crowd = id === 'crypto' ? (s.buyers.length > 1 ? 0.08 : 0) - (s.sellers.length > 1 ? 0.08 : 0) : 0;
    s.last = s.price;
    // When a tip moves the price, the usual wobble is small so you can tell.
    s.price = Math.max(info.price * 0.05, s.price * (1 + info.drift + ECONOMY[G.economy.mood].shares + between(-info.swing, info.swing) * (push || scoop ? 0.3 : 1) + push + scoop + surprise + crowd));
    s.buyers = [];
    s.sellers = [];
  });
}
// Called after the headline has had its say, so the charts show the final price.
function recordPrices(G) {
  if (G.week > 1) Object.values(G.market).forEach(s => { s.history = [...s.history, s.price].slice(-HISTORY); });
}

function drawGossip(G) {
  const count = Math.floor(between(0, 3)); // none, one or two
  G.gossip = shuffle(Object.keys(G.market).filter(id => id !== 'index')).slice(0, count)
    .map(stock => {
      const way = rand() < 0.5 ? 'up' : 'down', smart = rand() < 0.5;
      return { stock, up: way === 'up', smart, text: smart ? pick(NEWS[stock][way]) : pick(GOSSIP[way]).replace('{x}', STOCKS[stock].name) };
    });
}

// Five actions per stock, always in whole shares. The Bank screen draws them as one row.
function addStocks(G, p, add) {
  const mark = (list, id) => { if (!list.includes(id)) list.push(id); };
  const spare = Math.max(0, Math.floor(p.cash) - RULES.keepBack);
  Object.entries(G.market).forEach(([id, s]) => {
    const { name } = STOCKS[id], mine = p.shares[id] || 0, most = Math.floor(spare / s.price);
    const worthless = n => Math.floor(n * s.price + 1e-6) < 1;
    const count = n => `${n.toLocaleString('en-CA')} ${STOCKS[id].coin ? 'coin' : 'share'}${n === 1 ? '' : 's'}${STOCKS[id].coin ? '' : ` of ${name}`}`;
    // Buying rounds up and selling rounds down, so trading back and forth never makes free money.
    const cost = n => Math.ceil(n * s.price - 1e-6);
    const buy = n => () => { p.shares[id] = (p.shares[id] || 0) + n; mark(s.buyers, p.id); return `Bought ${count(n)}`; };
    const sell = n => () => { const got = Math.floor(n * s.price + 1e-6); p.cash += got; p.shares[id] = mine - n; mark(s.sellers, p.id); return `Sold ${count(n)} for ${cash$(got)}`; };
    add(`buy:${id}`, MARKET, 'Buy 1', '', 0, cost(1), buy(1));
    add(`buyten:${id}`, MARKET, 'Buy 10', '', 0, cost(10), buy(10));
    add(`buyall:${id}`, MARKET, most ? `Buy ${most.toLocaleString('en-CA')}` : 'Buy max', `Leaves you ${cash$(RULES.keepBack)} for rent and food.`, 0, cost(most), buy(most), most ? '' : 'Not enough cash to spare');
    add(`half:${id}`, MARKET, 'Sell half', '', 0, 0, sell(Math.ceil(mine / 2)), !mine ? 'You have none' : worthless(Math.ceil(mine / 2)) ? 'Worth less than $1' : '');
    add(`sell:${id}`, MARKET, 'Sell all', '', 0, 0, sell(mine), !mine ? 'You have none' : worthless(mine) ? 'Worth less than $1' : '');
  });
}
const MARKET = 'Stock market';
