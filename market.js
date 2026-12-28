// RENT'S DUE: the stock market. Prices move once a week, and some tips are better than others.
const wildCoin = id => !!STOCKS[id].coin && !STOCKS[id].calm;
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
// A paper warns its reader in time to get out of part of a drop. Paid once a week, for everything they own that fell.
function paperPays(G) {
  if (G.week === 1) return;
  G.players.forEach(p => {
    const paper = tierOf(p, 'news');
    p.paperBack = 0;
    if (!paper) return;
    const lost = Object.entries(G.market).reduce((sum, [id, s]) => sum + (p.shares[id] || 0) * Math.max(0, s.last - s.price), 0);
    p.paperBack = Math.min(paper.cap, Math.round(lost * paper.back));
    if (!p.paperBack) return;
    p.cash += p.paperBack;
    G.notices.push(`${paper.name} saved ${p.name} ${cash$(p.paperBack)} when prices fell.`);
  });
}
// The papers on sale at the bank.
function addPapers(G, p, add) {
  listFor(G, OFFERS.news.tiers).forEach(([at, paper]) => {
    const tier = Number(at) + 1, price = todays(G, paper.price), old = tierOf(p, 'news');
    add(`paper:${tier}`, PAPERS, paper.name, `${paper.pitch} ${paperGives(paper)} ${cash$(price)} a week.`, 0, price, () => {
      p.tiers.news = tier;
      p.did['paid:news'] = 1;
      return old ? `You swap ${old.name} for ${paper.name}.` : `You now read ${paper.name}. On paper, like a detective.`;
    }, p.tiers.news === tier ? 'You read this one' : '');
  });
  addTierCancels(G, p, add, ['news'], PAPERS);
}
const PAPERS = 'Newspapers';
const paperGives = paper => `Gives back ${Math.round(paper.back * 100)}% of what you lose when a price drops, up to ${cash$(paper.cap)} a week.`;

// ---------- the prices of shares ----------
function moveMarkets(G) {
  if (G.week === 1) return;
  G.heard = G.gossip.map(g => ({ ...g, right: rand() < (g.smart ? GOSSIP.smart : GOSSIP.silly) }));
  Object.entries(G.market).forEach(([id, s]) => {
    const info = STOCKS[id];
    const talk = G.heard.find(g => g.stock === id);
    const push = !talk || (!talk.right && !talk.smart) ? 0 : between(...(talk.right ? GOSSIP.move : GOSSIP.flop)) * (talk.up === talk.right ? 1 : -1);
    const surprise = !talk && rand() < info.jump ? between(...JUMP) * (rand() < 0.5 ? 1 : -1) : 0;
    const crowd = wildCoin(id) ? (s.buyers.length > 1 ? CROWD : 0) - (s.sellers.length > 1 ? CROWD : 0) : 0;
    s.last = s.price;
    // When a tip moves the price, the usual wobble is small so you can tell.
    s.price = Math.max(info.price * 0.05, s.price * (1 + info.drift + ECONOMY[G.economy.mood].shares + between(-info.swing, info.swing) * (push ? 0.3 : 1) + push + surprise + crowd));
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
  G.gossip = shuffle(Object.keys(G.market).filter(id => NEWS[id])).slice(0, count)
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
    const count = n => `${n.toLocaleString('en-CA')} ${STOCKS[id].coin ? 'coin' : 'share'}${n === 1 ? '' : 's'} of ${name}`;
    // Buying rounds up and selling rounds down, so trading back and forth never makes free money.
    const cost = n => Math.ceil(n * s.price - 1e-6);
    const buy = n => () => { if (!mine || p.paid[id] !== undefined) p.paid[id] = (mine ? p.paid[id] : 0) + cost(n); p.shares[id] = mine + n; mark(s.buyers, p.id); return `Bought ${count(n)}`; };
    const sell = n => () => { const got = Math.floor(n * s.price + 1e-6), was = p.paid[id]; p.cash += got;
      // Selling part of a pile uses up the same part of what it cost.
      if (was !== undefined) { p.sale = { id, profit: Math.round(got - was * n / mine) }; p.stats.profit += p.sale.profit; p.paid[id] = was * (1 - n / mine); }
      p.shares[id] = mine - n; mark(s.sellers, p.id); return `Sold ${count(n)} for ${cash$(got)}`; };
    add(`buy:${id}`, MARKET, 'Buy 1', '', 0, cost(1), buy(1));
    add(`buyten:${id}`, MARKET, 'Buy 10', '', 0, cost(10), buy(10));
    add(`buyall:${id}`, MARKET, most ? `Buy ${most.toLocaleString('en-CA')}` : 'Buy max', `Leaves you ${cash$(RULES.keepBack)} for rent and food.`, 0, cost(most), buy(most), most ? '' : 'Not enough cash to spare');
    add(`half:${id}`, MARKET, 'Sell half', '', 0, 0, sell(Math.ceil(mine / 2)), !mine ? 'You have none' : worthless(Math.ceil(mine / 2)) ? 'Worth less than $1' : '');
    add(`sell:${id}`, MARKET, 'Sell all', '', 0, 0, sell(mine), !mine ? 'You have none' : worthless(mine) ? 'Worth less than $1' : '');
  });
}
const MARKET = 'Stock market';
