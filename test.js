// Plays AI-only games and checks the rules. Run with: node test.js [number of games] [characters|careers|goals|rivals] [medium|long]
const fs = require('fs');
const path = require('path');
const vm = require('vm');
['data.js', 'game.js', 'market.js', 'offers.js', 'ai.js', 'pictures.js'].forEach(f => vm.runInThisContext(fs.readFileSync(path.join(__dirname, f), 'utf8'), f));

const GAMES = Number(process.argv[2]) || 100;
const ONLY = process.argv[3]; // run one suite, or all of them if left out
let LENGTH = process.argv[4] || 'medium';

// Repeatable random numbers, so a bug can be replayed from its game number.
function seed(n) {
  let s = n * 2654435761 >>> 0;
  rand = () => { s = s + 0x6D2B79F5 >>> 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}

function check(G, where) {
  G.players.forEach(p => {
    const bad = ['cash', 'debt', 'wb', 'hours', 'food'].find(k => !Number.isFinite(p[k]) || p[k] < -0.001);
    if (bad) throw new Error(`${where}: ${p.name} has ${bad} = ${p[bad]}`);
    if (!Number.isFinite(netWorth(G, p)) || Object.values(p.shares).some(n => !Number.isInteger(n) || n < 0)) throw new Error(`${where}: ${p.name} has broken shares`);
    if (!(p.owed >= 0 && p.owed <= 24)) throw new Error(`${where}: ${p.name} owes ${p.owed} hours`);
    if (p.wb > 100 || p.food > foodRoom(p) || careerPoints(p) > 100 * scaleOf(p) || eduPoints(p) > 100 * scaleOf(p)) throw new Error(`${where}: ${p.name} over a limit`);
  });
  G.players.forEach(p => OUTFITS.forEach(id => { if (!(p.clothes[id] >= 0 && p.clothes[id] <= CLOTHES[id].weeks)) throw new Error(`${where}: ${p.name} has odd ${id} clothes: ${p.clothes[id]}`); }));
  Object.keys(JOBS).forEach(j => { if (seatsLeft(G, j) < 0) throw new Error(`${where}: too many people hired as ${j}`); });
}

function playGame(seats, plans) {
  const G = newGame(seats, LENGTH);
  if (plans) G.players.forEach((p, i) => { p.plan = plans[i]; });
  let guard = 0;
  while (G.phase !== 'over') {
    if (LENGTH === 'unlimited' && G.week >= 150 && G.phase === 'news') { retire(G); break; }
    if (++guard > 60000) throw new Error('game never ended');
    if (G.phase === 'news' || G.phase === 'pass') startTurn(G);
    else if (G.phase === 'event') { aiEvent(G); check(G, 'pop-up'); closeEvent(G); }
    else if (G.phase === 'turn') { let n = 0; while (aiStep(G)) { check(G, 'action'); if (++n > 200) throw new Error('AI turn never ended'); } endTurn(G); }
    else if (G.phase === 'receipt') nextTurn(G);
    else if (G.phase === 'weekend') { G.players.forEach(p => pickWeekend(G, p.id, rand() < 0.5 ? 'a' : 'b')); endWeek(G); }
    check(G, G.phase);
  }
  return G;
}

const goals = (money, career, education, wellbeing) => ({ money, career, education, wellbeing });
const GOAL_SETS = {
  balanced: goals(50, 50, 50, 50), money: goals(80, 40, 40, 40), career: goals(40, 80, 40, 40),
  education: goals(40, 40, 80, 40), wellbeing: goals(40, 40, 40, 80), allMoneyWb: goals(80, 20, 20, 80), noStudy: goals(70, 40, 20, 70),
};
const humans = Object.keys(CHARACTERS);
const seat = (char, g) => ({ name: CHARACTERS[char].name, char, ai: true, goals: g });

function tally(title, count, run) {
  if (ONLY && !title.toLowerCase().includes(ONLY)) return;
  const wins = {}, played = {}, weeks = [];
  let byTime = 0;
  for (let i = 1; i <= count; i++) {
    seed(i);
    let result;
    try { result = run(i); } catch (e) { e.message = `${title} game ${i}: ${e.message}`; throw e; }
    const { G, labels } = result;
    labels.forEach(l => { played[l] = (played[l] || 0) + 1; });
    wins[labels[G.winner]] = (wins[labels[G.winner]] || 0) + 1;
    weeks.push(G.week);
    if (G.byTime) byTime++;
  }
  weeks.sort((a, b) => a - b);
  console.log(`\n${title}: ${count} games, weeks ${weeks[0]}-${weeks[count - 1]}, middle ${weeks[count >> 1]}, ended by the week limit: ${byTime}`);
  Object.keys(played).sort((a, b) => (wins[b] || 0) / played[b] - (wins[a] || 0) / played[a])
    .forEach(l => console.log(`  ${l.padEnd(12)} won ${String(Math.round(100 * (wins[l] || 0) / played[l])).padStart(3)}% of ${played[l]}`));
}

// ---------- quick checks of single rules ----------
function rule(name, ok) { if (!ok) throw new Error(`Rule broken: ${name}`); }
function checkPopups() {
  const G = newGame([seat('manny', GOAL_SETS.balanced), seat('penny', GOAL_SETS.balanced)], 'medium');
  const p = current(G), q = G.players.find(x => x !== p);
  const open = (event, cash = 5000) => { G.turn = G.order.indexOf(p.id); Object.assign(p, { cash, debt: 0, did: {} }); G.week = 14; G.event = { result: null, ...event }; G.phase = 'event'; return popup(G); };
  Object.entries(OFFERS).forEach(([id, offer]) => offer.tiers.filter(tier => !tier.big).forEach((tier, i) => {
    const e = open({ kind: 'offer', id, tier: i + 1 });
    rule(`${tier.name} has a picture and says what you get`, PICTURES[e.who] && e.gives && !/undefined|NaN|\{/.test(e.title + e.text + e.gives + e.choices.map(c => c.hint).join()));
    chooseEvent(G, 0);
    rule(`you can take: ${tier.name}`, p.tiers[id] === i + 1 && p.cash === 5000 - tier.price && !p.debt);
    rule('the first week is not charged twice', !tierBills(G, p).length || id !== 'news');
    p.did = {};
    rule(`the weekly bill is right: ${tier.name}`, offer.once || tierBills(G, p).some(b => b.amount === tier.price));
  }));
  rule('the first paper comes in week 2 and the best one later', (G.week = 2, bestTier(G, 'news')) === 1 && (G.week = 14, bestTier(G, 'news')) === 4);
  p.tiers = { news: 0, card: 0, pet: 0, insurance: 0, coach: 0 };
  open({ kind: 'offer', id: 'news', tier: 4 }, 30);
  chooseEvent(G, 0);
  rule('what you cannot pay goes on the card', p.cash === 0 && p.debt === 80 && p.tiers.news === 4);
  rule('subscribers get their tips at once', paperTips(G, p).length === 3 && paperTips(G, q).length === 0);
  open({ kind: 'offer', id: 'news', tier: 4 }, 0);
  p.debt = 590;
  p.tiers.news = 0;
  chooseEvent(G, 0);
  rule('a full card is declined', p.tiers.news === 0 && p.debt === 590);
  open({ kind: 'offer', id: 'news', tier: 1 });
  chooseEvent(G, 1);
  rule('saying no is free', p.cash === 5000 && !p.tiers.news);

  // Papers: the better one is right more often, and a true tip really moves the price that way
  const hits = {};
  [1, 4].forEach(level => { hits[level] = 0; for (let i = 0; i < 1500; i++) { p.tiers.news = level; G.gossip = []; drawStories(G); if (paperTips(G, p)[0].right) hits[level]++; } });
  rule('better papers are right more often', Math.abs(hits[1] / 1500 - 0.62) < 0.05 && Math.abs(hits[4] / 1500 - 0.9) < 0.04);
  let moved = 0;
  for (let i = 0; i < 300; i++) { G.market = newMarket('medium'); G.stories = [{ stock: 'goose', up: true, luck: 0, line: 0 }]; moveMarkets(G); if (weekChange(G.market.goose) > 0) moved++; }
  rule('stories really happen', moved > 240);

  // Dares
  Object.assign(p, { cash: 1000, debt: 0 }); Object.assign(q, { cash: 1000, debt: 0 });
  open({ kind: 'dare', topic: 'studied' }, 1000);
  chooseEvent(G, 0);
  rule('a dare waits for an answer', G.bets.length === 1 && G.bets[0].stake === 250 && (G.turn = G.order.indexOf(q.id), urgentPopup(G, q)).kind === 'dared');
  G.event = urgentPopup(G, q);
  chooseEvent(G, 0);
  const { due, from } = G.bets[0];
  G.week = from; settleDares(G); p.stats.studied += 12; G.week = due; settleDares(G);
  rule('the winner of a dare gets paid', p.cash === 1250 && q.cash === 750 && !G.bets.length);

  // The cousin, the lottery and taxes
  let back = 0;
  for (let i = 0; i < 1000; i++) { Object.assign(p, { cash: 0, cousin: 0, loan: { amount: 100, due: 1 } }); cousinPays(G, p); if (p.cash === 200) back++; }
  rule('the cousin pays back a bit more than half the time', Math.abs(back / 1000 - COUSIN.honest) < 0.05 && !p.loan);
  const pot = G.lottery.pot;
  G.lottery.sold = {}; drawLottery(G);
  rule('the jackpot grows when nobody wins', G.lottery.pot > pot);
  G.lottery.sold = { [p.id]: 100000 }; p.cash = 0; const big = G.lottery.pot; drawLottery(G);
  rule('winning the lottery pays the jackpot', p.cash === big && G.lottery.pot === LOTTERY.start.medium);
  const e = open({ kind: 'tax', earned: 4000, due: 400 });
  rule('taxes can be paid', e.choices.length === 2 && (chooseEvent(G, 0), p.cash) === 4600);
  Object.assign(p, { taxed: 0, taxFrom: 0 }); p.stats.earned = 3000; G.week = 16; G.turn = G.order.indexOf(p.id); G.bets = [];
  rule('the tax office comes every 8 weeks, once', urgentPopup(G, p).due === 300 && (urgentPopup(G, p) || {}).kind !== 'tax');

  // Pets, insurance and coaches do what they say
  p.tiers = { news: 0, card: 0, pet: 4, insurance: 0, coach: 0 };
  const was = rand; rand = () => 0;
  rule('a guard goose keeps robbers away', (p.cash = 2000, !burglary(G, p).length));
  Object.assign(p.tiers, { pet: 0, insurance: 2 }); p.items = {};
  rule('insurance pays back what was stolen', burglary(G, p).length === 2 && p.cash === 2000);
  rand = was;
  p.tiers.coach = 3;
  rule('a coach helps with raises', coachOf(p).odds === 0.95 && coachOf(q).odds === 0.65);
  rule('mystery boxes always have something in them', Array.from({ length: 400 }, () => openBox(G, p, 60)).every(x => x.text && x.changes.length === 1));

  // Prices and pay
  const calm = rentFor(G, q), pay = wageFor(G, q, 'gig');
  G.economy = { ...G.economy, level: 1.5, pay: 1.2 };
  rule('inflation reaches rent, shops and wages', rentFor(G, q) === Math.round(calm * 1.5) && Math.abs(wageFor(G, q, 'gig') - pay * 1.2) < 0.02 && foodPrice(G, p, 100) === 150);
  G.economy = newEconomy(); G.week = 1;
  const moods = new Set();
  for (let i = 0; i < 400; i++) { G.week++; moveEconomy(G); moods.add(G.economy.mood); if (G.economy.level < PRICE_LEVEL.low || G.economy.level > PRICE_LEVEL.high) rule('prices stay within limits', false); }
  rule('both inflation and deflation happen', moods.size === 3);
  Object.values(FRONT_PAGE).forEach(s => rule('front page stories are complete', s.title && s.text.length > 1 && s.weight));
}

function checkRules() {
  checkPopups();
  seed(1);
  const G = newGame([seat('manny', GOAL_SETS.balanced)]);
  startTurn(G);
  G.phase = 'turn';
  const p = current(G);
  const can = id => { const a = actionsHere(G).find(x => x.id === id); return !!a && !a.block; };
  p.cash = 5000;

  p.loc = 'walmart';
  p.food = 1;
  rule('no fridge means one week of food', !can('food') && !can('bulk'));
  p.loc = 'tech';
  rule('a freezer needs a fridge', !can('item:freezer'));
  doAction(G, 'item:fridge');
  p.loc = 'walmart';
  rule('a fridge allows bulk shopping', can('bulk') && doAction(G, 'bulk') && p.food === 4 && !can('food'));

  rule('jobs list everything they need', jobBlock(G, p, 'itmanager').includes('plus 120 h'));
  Object.assign(p, { network: 9, cash: 20 });
  const chips = applyEffect(G, p, { cash: -50, network: 4 }).map(c => c.label).join();
  rule('event labels say what really happened', chips === '-$50,$30 of it went on your card,+1 Career');
  Object.assign(p, { network: 0, cash: 5000, debt: 0 });

  p.job = 'advisor';
  p.loc = 'bank';
  rule('a suit job needs a suit', !can('work:advisor'));
  p.loc = 'clothes';
  doAction(G, 'wear:suit');
  p.loc = 'bank';
  rule('a suit unlocks it', can('work:advisor') && wearing(p) === 'suit');
  p.clothes.suit = 1;
  rule('clothes wear out', wearClothes(p) === 'suit' && p.clothes.suit === 0 && !can('work:advisor'));
  p.items.washer = true;
  p.clothes.suit = 1;
  rule('a washing machine doubles their life', wearClothes(p) === null && p.clothes.suit === 0.5);

  // Tims meals, housing, rides, discounts and stocks
  Object.assign(p, { loc: 'tims', food: 0, cash: 5000, hours: 60 });
  doAction(G, 'meals');
  rule('Tims meals feed you for a week and take no time', p.food === 1 && p.cash === 5000 - FOOD.tims && p.hours === 60);
  p.loc = 'housing';
  rule('housing is only at the housing office', can('lease') && can('move:condo') && !can('move:room'));
  doAction(G, 'lease');
  G.rentMult = 1.5;
  rule('a lease freezes the rent', rentFor(G, p) === HOMES.room.rent && !can('lease'));
  doAction(G, 'move:condo');
  rule('moving ends the lease', p.home === 'condo' && p.lease === 0 && rentFor(G, p) === HOMES.condo.rent * 1.5);
  G.rentMult = 1;
  p.loc = 'home';
  const far = travelHours(G, p, 'casino');
  rule('far trips cost much more than near ones', far >= 5 && travelHours(G, p, 'walmart') === 1);
  Object.assign(p, { loc: 'rides', cash: 5000 });
  doAction(G, 'ride:ebike');
  p.loc = 'home';
  rule('a ride makes trips shorter', travelHours(G, p, 'casino') < far && p.cash === 5000 - RIDES.ebike.price);
  p.loc = 'rides';
  rule('you cannot trade down', !can('ride:bike'));
  const before = p.cash;
  doAction(G, 'ride:motorcycle');
  rule('trading in pays half back', p.cash === before - RIDES.motorcycle.price + RIDES.ebike.price / 2 && weeklyBill(G, p) >= HOMES.condo.rent + RIDES.motorcycle.weekly);
  Object.assign(p, { loc: 'outlet', cash: 5000 });
  G.deals = [{ key: 'item:laptop', off: 0.1 }];
  rule('the outlet is cheaper, one of each', doAction(G, 'deal:item:laptop') !== null && p.cash === 5000 - ITEMS.laptop.price * 0.9 && p.items.laptop && !G.deals.length);
  for (let i = 0; i < 200; i++) { drawDeals(G); rule('discounts are 10 to 15%', G.deals.length >= 1 && G.deals.length <= 3 && G.deals.every(d => d.off >= 0.1 && d.off <= 0.15 && dealName(d))); }
  Object.assign(p, { loc: 'bank', cash: 5000 });
  doAction(G, 'buy:goose');
  rule('buying shares keeps your net worth', Math.round(netWorth(G, p)) >= 4999 && p.shares.goose === 1);
  doAction(G, 'sell:goose');
  rule('selling gives it back, but never more', p.cash <= 5000 && p.cash >= 4998 && invested(G, p) === 0);
  Object.keys(G.market).forEach(id => {
    G.market[id].price *= 1.0137;
    p.cash = 9000;
    for (let i = 0; i < 30; i++) { doAction(G, `buy:${id}`); doAction(G, `buyten:${id}`); doAction(G, `half:${id}`); doAction(G, `buyall:${id}`); doAction(G, `half:${id}`); doAction(G, `sell:${id}`); }
    rule(`no free money in ${id}`, p.cash <= 9000);
  });
  rule('shares have very different prices', newMarket('long').titan.price > 1000 * newMarket('long').klondike.price);
  p.cash = 5000;
  let right = 0, moved = 0;
  for (let i = 0; i < 4000; i++) {
    G.week = 5;
    G.market = newMarket('medium');
    G.gossip = [{ stock: 'beaver', up: i % 2 === 0, smart: true }];
    moveMarkets(G);
    if (G.heard[0].right) right++;
    if ((weekChange(G.market.beaver) > 0) === (G.heard[0].up === G.heard[0].right)) moved++;
  }
  rule('sensible news is right about 75% of the time', right > 2880 && right < 3120);
  let lucky = 0;
  for (let i = 0; i < 4000; i++) { G.market = newMarket('medium'); G.gossip = [{ stock: 'beaver', up: true, smart: false }]; moveMarkets(G); if (G.heard[0].right) lucky++; }
  rule('silly gossip is right about 25% of the time', lucky > 880 && lucky < 1120);
  Object.keys(STOCKS).filter(id => id !== 'index').forEach(id => rule(`there is real news about ${id}`, NEWS[id].up.length > 1 && NEWS[id].down.length > 1));
  rule('prices follow true gossip and go the other way otherwise', moved > 3950);
  G.week = 1;

  // The back alley and robberies
  Object.assign(p, { loc: 'alley', cash: 5000, hours: 60, did: {}, gear: 0, wager: 0, owed: 0 });
  rule('no equipment, no crime', !can('crime:0:careful') && can('gear:0') && !can('gear:1'));
  ALLEY.levels.slice(0, 5).forEach((_, i) => doAction(G, `gear:${i}`));
  rule('equipment unlocks jobs', p.gear === 5 && can('crime:4:risky') && p.cash === 5000 - ALLEY.levels.slice(0, 5).reduce((s, l) => s + l.price, 0));
  doAction(G, 'wager:2');
  let caught = 0;
  for (let i = 0; i < 2000; i++) {
    Object.assign(p, { cash: 0, hours: 10, did: {}, owed: 0, wb: 50 });
    doAction(G, 'crime:4:risky');
    if (p.did.caught) { caught++; rule('running out of hours takes them from next week', p.hours === 0 && p.owed === 24 - 7 && p.cash === 0 && startHours(p) === weekHours(p) - 17); }
    else rule('getting away with it pays and only costs the job itself', p.cash === crimePay(G, p, 4, 'risky') && p.hours === 7 && !p.owed);
  }
  rule('risky jobs fail about 45% of the time', caught > 820 && caught < 980);
  G.week = LENGTHS.medium.weeks;
  Object.assign(p, { hours: 10, did: {}, owed: 0 });
  rule('no borrowing hours from a week that never comes', !can('crime:4:risky'));
  doAction(G, 'wager:0');
  rule('smaller wagers still work in the last week', can('crime:4:risky'));
  G.week = 1;
  doAction(G, 'wager:2');
  p.did = { crime: 2 };
  rule('each job that week is riskier', Math.abs(crimeOdds(p, 'careful') - 0.56) < 0.001);
  const usual = { ...ROBBERY };
  Object.assign(ROBBERY, { home: 1, street: 1 });
  Object.assign(p, { cash: 1000, items: {}, owed: 0, did: {} });
  rule('robbers take part of your cash', !!mugging(G, p) && p.cash < 1000 && p.cash >= 750 && burglary(G, p)[0].amount < 0);
  Object.assign(p, { cash: 1000, items: { safe: true } });
  rule('a safe stops burglars and nearly stops muggers', burglary(G, p)[0].amount === 0 && p.cash === 1000 && !!mugging(G, p) && p.cash === 980);
  Object.assign(ROBBERY, usual);
  p.items = { washer: true };

  p.loc = 'casino';
  p.hours = 60;
  for (let i = 0; i < 300; i++) {
    Object.assign(p, { cash: 1000, hours: 60 });
    const lost = p.stats.casino;
    doAction(G, 'cards:50');
    if (cardsLive(G)) rule('only hit or stand during a hand', actionsHere(G).map(a => a.id).join() === 'hit,stand');
    while (cardsLive(G)) doAction(G, handValue(G.casino.me) < 16 ? 'hit' : 'stand');
    rule('a hand pays 0, 50, 100 or 125', [950, 1000, 1050, 1075].includes(p.cash) && p.cash === 1000 - (p.stats.casino - lost));
  }
  rule('an ace counts as 1 or 11', handValue([{ rank: 1 }, { rank: 13 }]) === 21 && handValue([{ rank: 1 }, { rank: 9 }, { rank: 5 }]) === 15);
  // The long game: twice the content, twice the height
  const count = (all, length) => listFor({ length }, all).length;
  [JOBS, PATHS, HOMES, STOCKS].forEach(all => rule('the long game has twice as much', count(all, 'long') === 2 * count(all, 'medium')));
  const long = newGame([seat('manny', GOAL_SETS.balanced)], 'long');
  const q = long.players[0], easy = targetsFor(GOAL_SETS.balanced, 'medium'), hard = targetsFor(GOAL_SETS.balanced, 'long');
  rule('long goals are twice as high', ['career', 'education'].every(g => Math.abs(hard[g] - 2 * easy[g]) <= 1));
  rule('advanced courses need the one before', enrolBlock(q, 'phd').includes('Master') && !enrolBlock(q, 'university'));
  rule('big jobs are hidden in the medium game', jobBlock(G, p, 'surgeon') !== '' && !actionsHere(Object.assign(G, {})).some(x => x.id === 'apply:surgeon'));
  // Everybody has pictures for everything they can wear, or a player would vanish
  const complete = (look, kinds) => PICTURES[look] && kinds.every(kind => (PICTURES[look][kind] || '').startsWith('data:image/webp;base64,'));
  humans.forEach(id => [...OUTFITS, 'none'].forEach(outfit => rule(`${id} has pictures in: ${outfit}`, complete(`${id}-${outfit}`, ['stand', 'map', 'face']))));
  Object.keys(LOCATIONS).forEach(id => rule(`someone works at: ${id}`, complete(id, ['stand', 'face'])));
  // The unlimited game and its silly treasures
  const endless = newGame([seat('manny', GOAL_SETS.balanced)], 'unlimited'), rich = endless.players[0];
  Object.assign(endless, { phase: 'turn' });
  Object.entries(TREASURES).forEach(([id, t]) => {
    Object.assign(rich, { cash: t.price + 1, loc: t.shop, hours: 60 });
    endless.turn = 0;
    rule(`you can buy: ${t.name}`, doAction(endless, `treasure:${id}`) !== null && rich.items[id] && rich.cash === 1);
  });
  rule('treasures work', weekHours(rich) >= 66 && travelHours(endless, rich, 'casino') === 0 && rentFor(endless, rich) === 0 && crimeOdds(rich, 'risky') === 1 && wearing(rich) === 'suit');
  Object.assign(rich, { cash: 1e7, wb: 90 });
  Object.assign(endless, { week: 400, phase: 'turn' });
  endWeek(endless);
  rule('the unlimited game never ends on its own', endless.phase === 'news' && endless.week === 401);
  retire(endless);
  const best = lifeScore(endless, rich);
  rule('the certificate adds up', best.total === Object.values(best.parts).reduce((x, y) => x + y, 0) && best.total <= 1000 && best.parts.treasures === LIFE.treasures.points);
  rule('a fresh start scores low', lifeScore(newGame([seat('manny', GOAL_SETS.balanced)], 'unlimited'), newGame([seat('manny', GOAL_SETS.balanced)], 'unlimited').players[0]).total < 150);
  rule('retiring ends it', endless.phase === 'over' && endless.winner === 0);
  rule('treasures and the shack stay hidden elsewhere', !inGame({ length: 'long' }, LOCATIONS.shack) && !(Object.assign(p, { loc: 'hospital' }), actionsHere(G)).some(x => x.id.startsWith('treasure')));
  Object.values(JOBS).forEach(job => rule('jobs only need things that exist', (job.needs || []).every(id => PATHS[id] && (!PATHS[id].big || job.big)) && (!job.exp || job.exp.of.every(id => JOBS[id] && (!JOBS[id].big || job.big)))));
  console.log('Rules: all fine');
}
checkRules();

// 1. Normal rivals. 2. Same goals, different careers. 3. Same everything, different goals. 4. Same goals, different characters.
tally('Characters', GAMES, () => {
  const chars = shuffle(humans).slice(0, 4);
  return { G: playGame(chars.map(c => seat(c, GOAL_SETS.balanced))), labels: chars };
});
tally('Careers', GAMES, () => {
  const plans = shuffle(listFor({ length: LENGTH }, PLANS).map(([id]) => id)).slice(0, 4);
  return { G: playGame(plans.map(() => seat('manny', GOAL_SETS.balanced)), plans), labels: plans };
});
tally('Goals', GAMES, () => {
  const sets = shuffle(Object.keys(GOAL_SETS)).slice(0, 4);
  return { G: playGame(sets.map(s => seat('manny', GOAL_SETS[s]))), labels: sets };
});
tally('AI rivals', GAMES, () => {
  const chars = ['chad', 'ivy', 'sunny'];
  return { G: playGame(chars.map(c => seat(c, CHARACTERS[c].goals))), labels: chars };
});
