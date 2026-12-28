// RENT'S DUE: the rules. No screen code in here. Everything lives in one object, G.
const GOALS = ['money', 'career', 'education', 'wellbeing'];
const GOAL_NAMES = { money: 'Money', career: 'Career', education: 'Education', wellbeing: 'Wellbeing' };

let rand = Math.random; // the test script swaps this for a repeatable one
const between = (a, b) => a + rand() * (b - a);
const pick = list => list[Math.floor(rand() * list.length)];
const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
const cash$ = n => (n < 0 ? '-$' : '$') + Math.abs(Math.round(n)).toLocaleString('en-CA');
const shuffle = list => list.map(x => [rand(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]);

// ---------- setup ----------

// Everything marked big in data.js only exists in the long game.
const inGame = (G, thing) => (!thing.big || G.length !== 'medium') && (!thing.endless || G.length === 'unlimited');
const listFor = (G, all) => Object.entries(all).filter(([, thing]) => inGame(G, thing));
const scaleOf = p => LENGTHS[p.length].scale;

// seats: [{ name, char, ai, goals: {money, career, education, wellbeing} }]
function newGame(seats, length = 'medium') {
  const G = {
    length, week: 0, phase: 'news', order: [], turn: 0,
    players: seats.map((seat, id) => newPlayer(seat, id, length)),
    market: newMarket(length), gossip: [], heard: [], deals: [], rentMult: 1, entryWage: 0, economy: newEconomy(),
    lottery: { pot: LOTTERY.start[length], sold: {} }, bets: [], deeds: [], notices: [], front: null,
    active: {},            // headline id -> last week it applies
    headline: null, rumour: null, rumourDeck: [], weekends: shuffle(WEEKENDS.map(w => w.id)),
    event: null, receipt: null, weekend: null, winner: null, casino: null,
    log: [], ...newAwards(),
  };
  G.players.filter(p => p.ai).forEach(p => choosePlan(G, p));
  startWeek(G); // week 1 is always quiet
  return G;
}

function newPlayer(seat, id, length) {
  return {
    id, length, name: seat.name, char: seat.char, colour: seat.colour || 0, ai: seat.ai, goals: { ...seat.goals }, extraMoney: 0,
    cash: RULES.startCash + (PERKS.extraCash[seat.char] || 0),
    debt: 0, frozen: false, shares: {}, paid: {}, sale: null, // paid = what the shares they still own cost, sale = the last thing they sold
    ride: null, gear: 0, wager: 0, owed: 0,
    job: 'gig', raise: 0, raiseHours: 0, exp: {}, hoursWorked: 0, network: 0,
    edu: {}, wb: RULES.startWellbeing, home: 'room', lease: 0, food: 1,
    clothes: { casual: 0, smart: 0, suit: 0, ...START_CLOTHES }, items: {}, subs: {}, hustle: 0, fluShot: false,
    hours: 0, loc: 'home', did: {}, shifts: 0, studies: 0,
    seen: [], finished: false,
    tiers: { news: 0, card: 0, pet: 0, insurance: 0 }, asked: {}, paperBack: 0, // see OFFERS
    loan: null, cousin: 0, taxed: 0, taxFrom: 0, before: {},
    stats: { earned: 0, takeout: 0, trips: 0, interest: 0, studied: 0, fun: 0, rent: 0, casino: 0, crime: 0, robbed: 0, profit: 0, raises: 0, movies: 0 },
    been: ['home'], // every place they have visited
  };
}

const perk = p => CHARACTERS[p.char].perk;
const say = (G, text, p) => { G.log = [{ text, id: p ? p.id : null }, ...G.log].slice(0, 30); };
const isActive = (G, id) => (G.active[id] || 0) >= G.week;

// ---------- clothes and food ----------

const OUTFITS = Object.keys(CLOTHES); // worst to best
const owns = (p, id) => p.clothes[id] > 0;
const weeksLeft = (p, id) => Math.ceil(p.clothes[id] / (p.items.washer ? 0.5 : 1));
const fits = (p, level) => (p.items.tracksuit ? 'suit' : null) || OUTFITS.find(id => owns(p, id) && CLOTHES[id].level >= level) || null;
// People wear the plainest outfit that suits their job, and save the good stuff. null = nothing left.
const wearing = p => (p.items.tracksuit ? 'suit' : null) || fits(p, JOBS[p.job].dress) || [...OUTFITS].reverse().find(id => owns(p, id)) || null;
const dressName = level => (level === 3 ? 'a ' : '') + CLOTHES[OUTFITS[level - 1]].name.toLowerCase();
const dressBlock = (p, jobId) => (JOBS[jobId].dress && !fits(p, JOBS[jobId].dress) ? `You need ${dressName(JOBS[jobId].dress)}${JOBS[jobId].dress < 3 ? ' or better' : ''}. Try ${LOCATIONS.clothes.name}${JOBS[jobId].dress === 1 ? ` or ${LOCATIONS.walmart.name}` : ''}` : '');
const foodRoom = p => (p.items.freezer ? FOOD.freezerMax : p.items.fridge ? FOOD.fridgeMax : FOOD.max);

// One week of wear. Returns the outfit that just fell apart, if any.
function wearClothes(p) {
  const id = wearing(p);
  if (!id || p.items.tracksuit) return null;
  p.clothes[id] = Math.max(0, p.clothes[id] - (p.items.washer ? 0.5 : 1));
  return p.clothes[id] ? null : id;
}

// ---------- goals ----------

const eduDone = (p, id) => !!p.edu[id] && p.edu[id].stage >= PATHS[id].stages;
const enrolled = (p, id) => !!p.edu[id] && p.edu[id].paid && !eduDone(p, id);

function eduPoints(p) {
  const total = Object.entries(p.edu).reduce((sum, [id, e]) => {
    const path = PATHS[id];
    return sum + path.points * Math.min(1, (e.stage + e.hours / path.hours) / path.stages);
  }, 0);
  return Math.min(100 * scaleOf(p), total);
}

function careerPoints(p) {
  const level = p.job === 'apprentice' && p.edu.trades ? p.edu.trades.stage * APPRENTICE_RAISE.status : 0;
  const experience = Math.min(RULES.maxExperience * scaleOf(p), p.hoursWorked / RULES.hoursPerCareerPoint);
  return Math.min(100 * scaleOf(p), JOBS[p.job].status + level + experience + p.network + (p.items.building ? TREASURE.buildingCareer : 0));
}

const netWorth = (G, p) => p.cash - p.debt + invested(G, p);

function targetsFor(goals, length) {
  const { targets } = LENGTHS[length];
  return Object.fromEntries(GOALS.map(g => [g, Math.round(targets[g].base + goals[g] * targets[g].per)]));
}

function goalStatus(G, p) {
  const now = { money: Math.floor(netWorth(G, p)), career: careerPoints(p), education: eduPoints(p), wellbeing: p.wb };
  const target = targetsFor(p.goals, p.length);
  target.money += p.extraMoney;
  const pct = {};
  GOALS.forEach(g => { pct[g] = clamp(now[g] / target[g], 0, 1); });
  return { now, target, pct, overall: GOALS.reduce((s, g) => s + pct[g], 0) / 4, done: GOALS.every(g => now[g] >= target[g]) };
}
const overall = (G, p) => goalStatus(G, p).overall;
const farBehind = (G, p) => Math.max(...G.players.map(q => overall(G, q))) - overall(G, p) >= 0.15;

// ---------- the week ----------

function drawRumour(G) {
  if (rand() < 0.35) { G.rumour = null; return; }
  if (!G.rumourDeck.length) G.rumourDeck = shuffle(HEADLINES.map(h => h.id));
  G.rumour = G.rumourDeck[0];
  G.rumourDeck = G.rumourDeck.slice(1);
}

function startWeek(G) {
  G.week++;
  G.notices = [];
  drawLottery(G);
  settleDares(G);
  G.front = G.week > 1 ? frontPage(G) : null;
  moveEconomy(G);
  moveMarkets(G);
  applyHeadline(G);
  recordPrices(G);
  paperPays(G);
  drawRumour(G);
  drawGossip(G);
  drawDeals(G);
  if ((G.week + 1) % TAX.every === 0) G.notices.push('Tax time is next week.');
  checkAwards(G);
  G.notices.push(...G.awardNews);
  G.awardNews = [];
  // Whoever is furthest behind goes first and gets first pick of the jobs.
  const place = shuffle(G.players.map(p => p.id));
  G.order = place.sort((a, b) => overall(G, G.players[a]) - overall(G, G.players[b]));
  G.turn = 0;
  G.phase = 'news';
}

const moveCoins = (G, by) => Object.entries(G.market).filter(([id]) => wildCoin(id)).forEach(([, s]) => { s.price *= by; });
function applyHeadline(G) {
  const h = HEADLINES.find(x => x.id === G.rumour);
  if (!h) { G.headline = { title: 'Slow news week', text: pick(QUIET_WEEKS) }; return; }
  if (rand() > h.sure) {
    const dud = h.dud || { title: 'False alarm', text: `Everyone panicked about "${h.title}". Nothing happened.` };
    if (dud.crypto) moveCoins(G, dud.crypto);
    G.headline = { title: dud.title, text: dud.text };
    return;
  }
  if (h.weeks) G.active[h.id] = G.week + h.weeks - 1;
  if (h.rent) G.rentMult = Math.min(3, G.rentMult * h.rent); // even landlords have limits
  if (h.market) Object.values(G.market).forEach(s => { s.price *= h.market; });
  if (h.crypto) moveCoins(G, h.crypto);
  if (h.entryWage) G.entryWage += h.entryWage;
  if (h.cash) G.players.forEach(p => { p.cash += h.cash; });
  if (h.flu) G.players.filter(p => !p.fluShot).forEach(p => { p.wb = clamp(p.wb - h.flu, 0, 100); });
  G.headline = { id: h.id, title: h.title, text: h.text };
}

const current = G => G.players[G.order[G.turn]];

function startTurn(G) {
  const p = current(G);
  Object.assign(p, { loc: 'home', did: {}, shifts: 0, studies: 0, hours: startHours(p), owed: 0 });
  G.casino = null;
  G.event = drawPopup(G, p);
  G.phase = G.event ? 'event' : 'turn';
}
const maxNetwork = p => RULES.maxNetwork * scaleOf(p);
const tiredHours = p => (RULES.tired.find(([below]) => p.wb < below) || [0, 0])[1];
const weekHours = p => RULES.hoursPerWeek - tiredHours(p) + (p.items.coffee ? COFFEE_HOURS : 0) + (p.items.robotvac ? ROBOT_HOURS : 0) + (p.items.watch ? TREASURE.watchHours : 0);

const startHours = p => Math.max(0, weekHours(p) - p.owed); // hours lost in the alley can carry over

function drawPersonal(G, p) {
  const studying = Object.keys(PATHS).some(id => enrolled(p, id));
  const usable = e => !(e.need === 'job' && p.job === 'gig') && !(e.need === 'course' && !studying) && !(e.bad && farBehind(G, p));
  let options = PERSONAL.filter(e => usable(e) && !p.seen.includes(e.id));
  if (!options.length) { p.seen = []; options = PERSONAL.filter(usable); }
  const event = pick(options);
  p.seen.push(event.id);
  return { id: event.id, result: null };
}

function chooseEvent(G, choiceIndex) {
  const p = current(G);
  const event = popup(G), choice = event.choices[choiceIndex];
  if (choice.block) return;
  if (choice.run) { Object.assign(G.event, { title: event.title, who: event.who, player: event.player }); G.event.result = { changes: [], ...choice.run() }; say(G, `${p.name}: ${choice.label.toLowerCase()}`, p); checkAwards(G); return; }
  const before = applyEffect(G, p, choice);
  let text = choice.text || '', lost = choice.cash || 0;
  let changes = before;
  if (choice.chance !== undefined) {
    const outcome = rand() < choice.chance ? choice.win : choice.lose;
    changes = [...before, ...applyEffect(G, p, outcome)];
    text = outcome.text;
    lost += outcome.cash || 0;
  }
  const refund = event.bad && lost < 0 ? Math.round(-lost * covered(p, 'bills')) : 0;
  if (refund) { p.cash += refund; changes = [...changes, { label: `Insurance paid back ${cash$(refund)}`, good: true }]; }
  G.event.result = { text, changes };
  say(G, `${p.name}: ${choice.label.toLowerCase()}`, p);
  checkAwards(G);
}

// Applies an event effect to a player and returns short labels for the screen.
function applyEffect(G, p, e) {
  const out = [];
  const add = (label, good) => out.push({ label, good });
  const money = (e.cash || 0) + (e.shiftPay ? Math.round(e.shiftPay * wageFor(G, p, p.job)) : 0);
  if (money) { p.cash += money; const short = Math.max(0, -p.cash); p.debt += short; p.cash += short; add((money > 0 ? '+' : '') + cash$(money), money > 0); if (short) add(`${cash$(short)} of it went on your card`, false); }
  if (e.wb) { p.wb = clamp(p.wb + e.wb, 0, 100); add(`${e.wb > 0 ? '+' : ''}${e.wb} Wellbeing`, e.wb > 0); }
  if (e.hours) { p.hours = clamp(p.hours + e.hours, 0, 99); add(`${e.hours} h`, e.hours > 0); }
  if (e.food) {
    const room = foodRoom(p) - p.food;
    p.food += clamp(e.food, 0, Math.max(0, room));
    add(room > 0 ? `+${e.food} week of food` : 'No room to store the food', room > 0);
  }
  const upTo = (key, by, max, label) => { const was = p[key]; p[key] = Math.min(max, was + by); add(p[key] > was ? `+${p[key] - was} ${label}` : `${label} is already maxed out`, p[key] > was); };
  if (e.network) upTo('network', e.network, maxNetwork(p), 'Career');
  if (e.hustle) upTo('hustle', e.hustle, HUSTLE.max, 'side hustle');
  if (e.study) {
    const id = Object.keys(PATHS).find(x => enrolled(p, x));
    if (id) { addStudy(p, id, e.study); add(`+${e.study} h of ${PATHS[id].name}`, true); }
  }
  return out;
}

// Bills come due at the end of a player's own turn. Anything they can't pay goes on the card.
function endTurn(G) {
  const p = current(G);
  const lines = [];
  const home = HOMES[p.home];
  let bill = 0;
  const charge = (label, amount) => { bill += amount; lines.push({ label, amount: -amount }); };

  const hustlePay = Math.round(p.hustle * HUSTLE.perLevel * G.economy.pay * between(0.4, 1.6) * (perk(p) === 'hustle' ? PERKS.hustlePay : 1));
  if (hustlePay) { p.cash += hustlePay; p.stats.earned += hustlePay; lines.push({ label: 'Side hustle sales', amount: hustlePay }); }
  if (p.hustle && !p.did.hustle && rand() < 0.3) p.hustle--;
  if (G.week % 4 === 0 && farBehind(G, p)) { const benefit = todays(G, RULES.benefit); p.cash += benefit; lines.push({ label: 'Government benefit (you looked like you needed it)', amount: benefit }); }
  const cousin = cousinPays(G, p);
  if (cousin) lines.push(cousin);

  lines.push(...burglary(G, p));

  const rent = rentFor(G, p);
  charge(`Rent: ${home.name.toLowerCase()}`, rent);
  p.stats.rent += rent;
  let wb = weekWellbeing(p);
  if (p.items.jar) { p.cash += TREASURE.jarCash; lines.push({ label: 'Money next to the jar. Do not ask', amount: TREASURE.jarCash }); }
  if (p.items.donut) { p.food = Math.max(1, p.food); lines.push({ label: 'You licked the gold donut', amount: 0 }); }
  else if (p.food > 0) { p.food--; lines.push({ label: 'You ate your groceries', amount: 0 }); }
  else { charge('Delivery apps, because you had no food (-4 Wellbeing)', todays(G, RULES.takeout)); p.stats.takeout++; }
  if (!wearing(p)) { lines.push({ label: 'You own no clothes (-4 Wellbeing)', amount: 0 }); }
  const wornOut = wearClothes(p);
  if (wornOut) lines.push({ label: `Your ${CLOTHES[wornOut].name.toLowerCase()} wore out`, amount: 0, warn: true });
  Object.keys(SUBS).filter(id => subDue(p, id)).forEach(id => charge(SUBS[id].name, todays(G, SUBS[id].price)));
  tierBills(G, p).forEach(b => charge(b.label, b.amount));
  const gas = p.ride && RIDES[p.ride].weekly;
  if (gas) charge('Gas and insurance', todays(G, gas));
  const interest = Math.round(p.debt * interestRate(G, p));
  if (interest) { p.debt += interest; p.stats.interest += interest; lines.push({ label: 'Card interest (added to debt)', amount: -interest }); }

  const paid = Math.min(p.cash, bill);
  p.cash -= paid;
  const short = bill - paid;
  if (short) { p.debt += short; lines.push({ label: 'Put on the credit card', amount: short, debt: true }); }
  if (p.debt > Math.max(RULES.collectionsAt, cardLimit(p) * 1.2) && !p.frozen) { wb -= 4; lines.push({ label: 'Collections calls (-4 Wellbeing)', amount: 0 }); }
  p.wb = clamp(p.wb + wb, 0, 100);
  p.hours = 0;
  checkAwards(G);

  if (goalStatus(G, p).done && !p.finished && G.length !== 'unlimited') { p.finished = true; say(G, `${p.name} has hit every target!`, p); }
  G.receipt = { lines, wb, bill, short };
  G.phase = 'receipt';
}

// The Wellbeing a week brings or takes, before any debt collectors call.
const weekWellbeing = p => HOMES[p.home].wb - RULES.weeklyDrain + (perk(p) === 'calm' ? PERKS.calmWb : 0)
  + (p.food ? (p.items.airfryer ? AIRFRYER_WB : 0) : -4) - (wearing(p) ? 0 : 4) + (subDue(p, 'spa') ? SPA_WB : 0) + (p.items.hottub ? HOTTUB_WB : 0) + (p.items.egg ? TREASURE.eggWb : 0) + tierWellbeing(p);
const rentFor = (G, p) => (p.items.moon ? 0 : 1) * Math.round(HOMES[p.home].rent * (p.lease || rentLevel(G)));
const rentLevel = G => G.rentMult * G.economy.level;
// Cancelling mid-week still costs that week.
const subDue = (p, id) => p.subs[id] || p.did[`used:${id}`];

// What the week will cost, shown on screen so nobody is surprised.
function weeklyBill(G, p) {
  const subs = Object.keys(SUBS).filter(id => subDue(p, id)).reduce((sum, id) => sum + todays(G, SUBS[id].price), 0);
  const gas = todays(G, (p.ride && RIDES[p.ride].weekly) || 0), signed = tierBills(G, p).reduce((sum, b) => sum + b.amount, 0);
  return rentFor(G, p) + subs + signed + gas + (p.food ? 0 : todays(G, RULES.takeout));
}
function interestRate(G, p) {
  if (p.frozen) return 0;
  return ((p.tiers.card ? tierOf(p, 'card').interest : RULES.interest) + (isActive(G, 'rates') ? 0.02 : 0)) * (perk(p) === 'credit' ? 0.5 : 1);
}

function nextTurn(G) {
  G.receipt = null;
  G.turn++;
  if (G.turn < G.order.length) { G.phase = 'pass'; return; }
  if (!G.weekends.length && G.length !== 'medium') { // longer games go round again, but never repeats one straight away
    const next = shuffle(WEEKENDS.map(w => w.id));
    G.weekends = next[0] === G.lastWeekend ? [...next.slice(1), next[0]] : next;
  }
  if (G.week % RULES.weekendEvery === 0 && G.weekends.length) {
    G.lastWeekend = G.weekends[0];
    G.weekend = { id: G.weekends[0], picks: {}, results: null };
    G.weekends = G.weekends.slice(1);
    G.phase = 'weekend';
    return;
  }
  endWeek(G);
}

function pickWeekend(G, id, option) {
  G.weekend.picks[id] = option;
  if (Object.keys(G.weekend.picks).length < G.players.length) return;
  const w = WEEKENDS.find(x => x.id === G.weekend.id);
  const count = o => Object.values(G.weekend.picks).filter(x => x === o).length;
  G.weekend.results = G.players.map(p => {
    const mine = G.weekend.picks[p.id];
    const effect = w[mine].get(count(mine), G.players.length - count(mine));
    return { id: p.id, option: mine, text: effect.text, changes: applyEffect(G, p, effect) };
  });
  checkAwards(G);
}

// Everyone finishes the round, then we look for a winner.
function endWeek(G) {
  G.weekend = null;
  checkAwards(G, true);
  if (G.length === 'unlimited') { startWeek(G); return; }
  G.players.forEach(p => { if (goalStatus(G, p).done) p.finished = true; });
  const finished = G.players.filter(p => p.finished);
  if (finished.length || G.week >= LENGTHS[G.length].weeks) {
    const pool = finished.length ? finished : G.players;
    G.winner = [...pool].sort((a, b) => score(G, b) - score(G, a))[0].id;
    G.byTime = !finished.length;
    G.phase = 'over';
    return;
  }
  startWeek(G);
}
// The unlimited game ends when the players decide to retire. The best life score wins.
function retire(G) {
  G.winner = [...G.players].sort((a, b) => score(G, b) - score(G, a))[0].id;
  G.byTime = false;
  G.phase = 'over';
}
// Everything a life was worth, out of 1000. Treasures count, so buying something silly is never a waste.
function lifeScore(G, p) {
  const { now } = goalStatus(G, p), clamp = n => Math.min(1, Math.max(0, n));
  const share = {
    money: clamp(Math.log(Math.max(1, now.money) / LIFE.money.from) / Math.log(LIFE.money.full / LIFE.money.from)),
    career: clamp(now.career / LIFE.career.full),
    education: clamp(now.education / LIFE.education.full),
    wellbeing: clamp(now.wellbeing / LIFE.wellbeing.full),
    treasures: Object.keys(TREASURES).filter(id => p.items[id]).length / Object.keys(TREASURES).length,
  };
  const parts = Object.fromEntries(Object.keys(LIFE).map(key => [key, Math.round(share[key] * LIFE[key].points)]));
  const total = Object.values(parts).reduce((sum, n) => sum + n, 0);
  const [, grade, rank, remark] = LIFE_RANKS.find(([least]) => total >= least);
  return { parts, total, grade, rank, remark };
}
// Tie-breaker: how far past their own targets each finisher went. Without a finisher, plain progress.
function score(G, p) {
  if (G.length === 'unlimited') return lifeScore(G, p).total;
  const s = goalStatus(G, p);
  return s.overall * 100 + GOALS.reduce((sum, g) => sum + Math.min(2, Math.max(0, s.now[g] / s.target[g])), 0);
}

// ---------- travel ----------

function travelHours(G, p, to) {
  if (p.loc === to || p.items.jet) return 0;
  const a = LOCATIONS[p.loc], b = LOCATIONS[to];
  const distance = Math.hypot(a.x - b.x, a.y - b.y);
  const band = TRIPS.filter(max => distance > max).length;
  const base = (p.ride ? RIDES[p.ride].hours : BUS)[band];
  return base - (perk(p) === 'travel' && base >= PERKS.shortcut ? 1 : 0) + (!p.ride && isActive(G, 'strike') ? 1 : 0);
}

function travel(G, to) {
  const p = current(G);
  const hours = travelHours(G, p, to);
  if (hours > p.hours) return false;
  p.hours -= hours;
  p.loc = to;
  p.stats.trips++;
  if (!p.been.includes(to)) { p.been = [...p.been, to]; checkAwards(G); }
  return true;
}

// ---------- robberies ----------
function robbed(G, p, chance, most) {
  if (p.cash < ROBBERY.minCash || rand() > chance || farBehind(G, p) || guarded(p)) return null;
  const lost = Math.round(Math.min(p.items.safe ? ROBBERY.withSafe : most, p.cash * between(...ROBBERY.share)));
  return lost;
}
// Returns what the insurance paid back.
function take(p, lost) {
  const back = Math.round(lost * covered(p, 'stolen'));
  p.cash += back - lost;
  p.stats.robbed += lost - back;
  return back;
}

// Checked after each trip. Returns what to tell the player, or an empty string.
function mugging(G, p) {
  const lost = robbed(G, p, ROBBERY.street, ROBBERY.streetMax);
  if (!lost) return '';
  const back = take(p, lost);
  say(G, `${p.name} got mugged`, p);
  if (back) return `Mugged! They took ${cash$(lost)}, and your insurance paid back ${cash$(back)}.`;
  return p.items.safe ? `Mugged! They only got ${cash$(lost)}. The rest is in your safe.` : `Mugged! You lost ${cash$(lost)}. A safe from ${LOCATIONS.tech.name} would have helped.`;
}
// Checked once a week, for the receipt.
function burglary(G, p) {
  const lost = robbed(G, p, ROBBERY.home, ROBBERY.homeMax);
  if (!lost) return [];
  if (p.items.safe) return [{ label: 'Burglars broke in, met your safe and left', amount: 0 }];
  const back = take(p, lost);
  say(G, `${p.name} got burgled`, p);
  return [{ label: 'Burglars broke in. A safe would have stopped them', amount: -lost, warn: true }, ...(back ? [{ label: 'Your insurance paid some of it back', amount: back }] : [])];
}

// ---------- jobs and study ----------

function wageFor(G, p, jobId) {
  const job = JOBS[jobId];
  let wage = job.wage + (jobId === p.job ? p.raise : 0) + (job.entry ? G.entryWage : 0);
  if (jobId === 'apprentice' && p.edu.trades) wage += p.edu.trades.stage * APPRENTICE_RAISE.wage;
  if (job.ai && isActive(G, 'aiWave') && !eduDone(p, 'certificate')) wage *= 0.75;
  if (jobId === 'gig' && isActive(G, 'surge')) wage *= 1.6;
  return Math.round(wage * G.economy.pay * 100) / 100;
}

// What a raise is worth right now. p.raiseHours counts the hours worked in this job since the last raise.
const raiseNow = G => (G.week > LENGTHS[G.length].half ? RAISE.late : RAISE.early);

const seatsLeft = (G, jobId) => JOBS[jobId].seats - G.players.filter(p => p.job === jobId).length;
const expIn = (p, jobs) => jobs.reduce((s, j) => s + (p.exp[j] || 0), 0);

// Why a player can't have a job right now. Empty string means they can.
function jobBlock(G, p, jobId) {
  const job = JOBS[jobId];
  if (!inGame(G, job)) return 'Only in the long game';
  if (p.job === jobId) return 'You already work here';
  if (job.enrolled && eduDone(p, job.enrolled)) return 'You outgrew this one';
  const needs = (job.needs || []).filter(id => !eduDone(p, id)).map(id => PATHS[id].name);
  if (job.enrolled && !p.edu[job.enrolled]) needs.push(`enrolled in ${PATHS[job.enrolled].name}`);
  if (job.exp && expIn(p, job.exp.of) < job.exp.hours) needs.push(`${job.exp.hours} h as ${job.exp.of.map(j => JOBS[j].name.toLowerCase()).join(' or ')} (you have ${expIn(p, job.exp.of)})`);
  if (needs.length) return `Needs: ${needs.join(', plus ')}`;
  if (seatsLeft(G, jobId) < 1) return `Taken by ${G.players.filter(q => q.job === jobId).map(q => q.name).join(' and ')}`;
  return '';
}

function takeJob(G, p, jobId) {
  Object.assign(p, { job: jobId, raise: 0, raiseHours: 0 });
  note(G, p, 'hired', 1, JOBS[jobId].name.toLowerCase());
  say(G, `${p.name} is now: ${JOBS[jobId].name.toLowerCase()}`, p);
}

const shiftTiredness = (p, jobId) => {
  const n = p.shifts + 1;
  const base = perk(p) === 'overtime' ? (n <= PERKS.freeShifts ? 0 : 1) : n <= 3 ? 1 : n <= 5 ? 2 : 6;
  return base + (JOBS[jobId].tiring || 0);
};
const studyTiredness = p => (p.studies < 3 ? 1 : p.studies < 5 ? 2 : 5);
const studyCost = p => RULES.studyHours - (perk(p) === 'study' && p.studies < PERKS.studySessions ? 1 : 0) - (p.subs.assistant ? 1 : 0) - (p.items.desk ? 1 : 0);

function workShift(G, p, jobId) {
  const hours = Math.min(RULES.shiftHours, p.hours);
  const wage = jobId === 'gig' ? wageFor(G, p, jobId) * between(0.7, 1.3) : wageFor(G, p, jobId);
  const pay = Math.round(hours * wage);
  p.wb = clamp(p.wb - shiftTiredness(p, jobId), 0, 100);
  p.shifts++;
  p.cash += pay;
  p.stats.earned += pay;
  p.hoursWorked += hours;
  p.exp[jobId] = (p.exp[jobId] || 0) + hours;
  if (jobId === p.job) p.raiseHours += hours;
  return `+${cash$(pay)} for ${hours} h of work`;
}

function addStudy(p, id, hours) {
  const e = p.edu[id];
  e.hours += hours;
  p.stats.studied += hours;
  if (e.hours < PATHS[id].hours) return `${PATHS[id].name}: ${e.hours} of ${PATHS[id].hours} h`;
  Object.assign(e, { stage: e.stage + 1, hours: 0, paid: false, workMark: p.exp.apprentice || 0 });
  if (!eduDone(p, id)) return `${PATHS[id].name}: part ${e.stage} of ${PATHS[id].stages} done!`;
  p.did.graduated = PATHS[id].name.toLowerCase();
  return `Finished: ${PATHS[id].name}! Frame it.`;
}

const tuition = (G, p, id) => Math.round(PATHS[id].cost * G.economy.level * (isActive(G, 'tuition') ? 0.7 : 1) * (perk(p) === 'study' && !PATHS[id].big ? PERKS.tuition : 1));

function enrolBlock(p, id) {
  const path = PATHS[id];
  const e = p.edu[id];
  if (path.after && !eduDone(p, path.after)) return `Finish this first: ${PATHS[path.after].name}`;
  if (!path.workHours || !e || !e.stage) return '';
  const done = (p.exp.apprentice || 0) - e.workMark;
  return done >= path.workHours ? '' : `Work ${path.workHours - done} more hours as ${JOBS.apprentice.name.toLowerCase()} first`;
}

// ---------- actions ----------
// Every action a player can take at their current location. Both the screen and the AI use this list.
// Each one: id, group, label, note, hours, cost, block (why not), run (returns a message).

function actionsHere(G) {
  const p = current(G);
  const list = [];
  // gain = the short green tag, for example "+$144"
  const add = (id, group, label, note, hours, cost, run, block = '', gain = '') => {
    const why = block || (hours > p.hours ? 'Not enough hours left' : cost > p.cash ? 'Not enough cash' : '');
    list.push({ id, group, label, note, hours, cost, block: why, run, gain });
  };
  if (cardsLive(G)) { addCards(G, p, add); return list; } // finish the hand first
  addWork(G, p, add);
  addStudyActions(G, p, add);
  addFun(G, p, add);
  if (p.loc === 'home') addHome(G, p, add);
  if (p.loc === 'jobs') addJobBoard(G, p, add);
  if (p.loc === 'housing') addHousing(G, p, add);
  if (p.loc === 'tims') addMeals(G, p, add);
  if (SHOPS[p.loc]) goodsAt(G, p.loc).forEach(key => addProduct(p, add, SHOPS[p.loc].group(key), key, product(G, p, key)));
  if (p.loc === 'walmart') addTickets(G, p, add);
  if (p.loc === 'outlet') addDeals(G, p, add);
  if (G.length === 'unlimited') addTreasures(G, p, add);
  if (p.loc === 'rec') addSubs(G, p, add, ['gym', 'spa']);
  if (p.loc === 'clothes') addClothes(G, p, add);
  if (p.loc === 'casino') addCasino(G, p, add);
  if (p.loc === 'alley') addAlley(G, p, add);
  if (p.loc === 'bank') addBank(G, p, add);
  if (p.loc === 'hospital') add('flu', 'Look after yourself', 'Get a flu shot', 'Free, and works all game.', 1, 0, () => { p.fluShot = true; return 'Protected. You got a sticker.'; }, p.fluShot ? 'Already done' : '');
  return list;
}

function doAction(G, id) {
  const p = current(G);
  const action = actionsHere(G).find(a => a.id === id);
  if (!action || action.block) return null;
  p.cash -= action.cost;
  const message = action.run();
  p.hours -= action.hours;
  checkAwards(G);
  return message;
}

function addWork(G, p, add) {
  const job = JOBS[p.job];
  const hours = Math.min(RULES.shiftHours, p.hours);
  const short = hours < 4 ? 'Not enough hours left' : '';
  const shift = (jobId, label, note) => add(`work:${jobId}`, 'Work', label, `${cash$(wageFor(G, p, jobId))}/h${note}. Costs ${shiftTiredness(p, jobId)} Wellbeing.`, Math.max(4, hours), 0, () => workShift(G, p, jobId), short || dressBlock(p, jobId), `+${cash$(hours * wageFor(G, p, jobId))}`);
  const remote = p.loc === 'home' && job.remote && p.items.laptop;
  if (p.job !== 'gig' && (p.loc === job.loc || remote)) {
    shift(p.job, `Work a shift as ${job.name.toLowerCase()}`, remote ? ', in pyjamas' : '');
  }
  if (p.job !== 'gig' && p.loc === job.loc) {
    const offer = raiseNow(G), wait = RAISE.workFirst - p.raiseHours;
    add('raise', 'Work', 'Ask for a raise', `Every raise takes ${RAISE.workFirst} hours of work here. If they say no, keep your hours and ask again next week.`, offer.hours, 0, () => {
      if (rand() >= RAISE.works) { p.did.refused = 1; return `${pick(RAISE.no)} Ask again next week.`; }
      p.raise += offer.pay; p.stats.raises++; p.raiseHours = 0;
      return `They said yes! +$${offer.pay} an hour.`;
    }, p.raise >= RAISE.most ? 'They are out of raises' : wait > 0 ? `Work ${wait} more hours here first` : p.did.refused ? 'They said no. Ask again next week' : '', `+$${offer.pay}/h`);
  }
  if (p.loc === 'home') shift('gig', 'Drive for Uber', ' on average, tips vary');
}

function addStudyActions(G, p, add) {
  listFor(G, PATHS).forEach(([id, path]) => {
    const here = p.loc === path.loc || (path.online && p.loc === 'home' && p.items.laptop);
    if (!here || eduDone(p, id)) return;
    const e = p.edu[id] || { stage: 0, hours: 0, paid: false };
    const part = path.stages > 1 ? ` (part ${e.stage + 1} of ${path.stages})` : '';
    if (e.paid) {
      add(`study:${id}`, 'Your courses', `Study: ${path.name}${part}`, `${e.hours} of ${path.hours} h done. Counts as 6 h, costs ${studyTiredness(p)} Wellbeing.`, studyCost(p), 0, () => {
        p.wb = clamp(p.wb - studyTiredness(p), 0, 100);
        p.studies++;
        return addStudy(p, id, RULES.studyHours);
      }, '', '+Education');
      return;
    }
    const fee = tuition(G, p, id);
    const note = `${path.blurb} ${path.hours} h${path.stages > 1 ? ` per part, ${path.points} Education in total` : `, +${path.points} Education`}.`;
    add(`enrol:${id}`, 'Start a course', `${path.name}${part}`, note, 0, fee, () => { p.edu[id] = { ...e, paid: true }; return `Enrolled: ${path.name}${part}. Ouch.`; }, enrolBlock(p, id));
  });
}

function funGain(p, id) {
  const base = FUN[id].gains[p.did[id] || 0];
  if (!base) return 0;
  if (id === 'rest') return base + (p.items.mattress ? 3 : 0) + (p.items.tv ? TV_REST : 0) + (p.subs.streaming ? 2 : 0);
  return base + (id === 'workout' && p.subs.gym ? 2 : 0);
}

// The movie on one screen this week.
const filmOf = (G, id) => { const screens = Object.keys(FUN).filter(x => FUN[x].film); return FILMS[(G.week * screens.length + screens.indexOf(id)) % FILMS.length]; };

function addFun(G, p, add) {
  Object.entries(FUN).filter(([, f]) => f.loc === p.loc).forEach(([id, f]) => {
    const gain = funGain(p, id);
    const cost = id === 'workout' && p.subs.gym ? 0 : todays(G, f.cost);
    const show = f.film ? `${f.films ? `${f.films} movies, starting with ` : ''}"${filmOf(G, id)}". ` : '';
    add(`fun:${id}`, f.group || (p.loc === 'rec' ? 'Get moving' : f.film ? 'Now showing' : 'Look after yourself'), f.name, `${show}${!gain ? 'Enough of that for one week.' : f.gains.length > 1 ? 'Works less each time this week.' : 'Once a week.'}`, f.hours, cost, () => {
      p.wb = clamp(p.wb + gain, 0, 100);
      p.stats.fun += f.hours;
      if (f.film) p.stats.movies += f.films || 1;
      p.did[id] = (p.did[id] || 0) + 1;
      return `+${gain} Wellbeing`;
    }, gain ? '' : 'Done for this week', gain ? `+${gain} Wellbeing` : '');
  });
}

function addHome(G, p, add) {
  add('hustle', 'Work', 'Build your side hustle', `Level ${p.hustle} of ${HUSTLE.max}. Pays about ${cash$(HUSTLE.perLevel * G.economy.pay)} per level every week, but fades if you ignore it.`, HUSTLE.hours, 0, () => {
    p.hustle++; p.did.hustle = 1;
    return `Side hustle is now level ${p.hustle}`;
  }, p.hustle >= HUSTLE.max ? 'As big as it gets' : '');
  addSubs(G, p, add, Object.keys(SUBS));
  addTierCancels(G, p, add);
}

function addSubs(G, p, add, ids) {
  ids.forEach(id => {
    const s = SUBS[id], group = 'Weekly subscriptions';
    if (p.subs[id]) add(`cancel:${id}`, group, `Cancel: ${s.name}`, 'One hour on hold. They will ask why. They will be hurt.', 1, 0, () => { p.subs[id] = false; p.did[`used:${id}`] = 1; return 'Cancelled. You still pay for this week.'; });
    else add(`sub:${id}`, group, `Subscribe: ${s.name}`, `${s.blurb} ${cash$(todays(G, s.price))} a week.`, 0, 0, () => { p.subs[id] = true; return 'First month feels free. It is not.'; });
  });
}

function addHousing(G, p, add) {
  add('lease', 'Your lease', p.lease ? 'Your lease is signed' : 'Sign a lease', `Freezes your rent at ${cash$(rentFor(G, p))} a week until you move, even if rents go up.`, LEASE.hours, todays(G, LEASE.price), () => { p.lease = rentLevel(G); return 'Signed. The landlord sighed.'; }, p.lease ? 'Already signed' : '');
  listFor(G, HOMES).forEach(([id, h]) => {
    const rent = Math.round(h.rent * rentLevel(G));
    add(`move:${id}`, 'Homes for rent', h.name, `${h.blurb} ${cash$(rent)} a week.`, 4, rent, () => { p.home = id; p.lease = 0; note(G, p, 'moved', 1, h.name.toLowerCase()); say(G, `${p.name} moved: ${h.name.toLowerCase()}`, p); return `Welcome to your ${h.name.toLowerCase()}. Something already leaks.`; }, id === p.home ? 'You live here' : '');
  });
}

// Snacks: no time at all, but only a couple a week.
function addTreats(G, p, add) {
  const full = (p.did.treats || 0) >= TREATS_A_WEEK ? 'You are full. Come back next week' : '';
  Object.entries(TREATS).forEach(([id, t]) => add(`treat:${id}`, 'Menu', t.name, t.blurb, 0, todays(G, t.price), () => {
    p.did.treats = (p.did.treats || 0) + 1;
    p.did[`ate:${id}`] = 1;
    p.wb = clamp(p.wb + (t.wb || 0), 0, 100);
    p.hours += t.hours || 0;
    return t.hours ? `+${t.hours} hour. Everything is louder.` : `+${t.wb} Wellbeing`;
  }, p.did[`ate:${id}`] ? 'You had one this week' : full, t.hours ? `+${t.hours} h` : `+${t.wb} Wellbeing`));
}

function addMeals(G, p, add) {
  addTreats(G, p, add);
  add('meals', 'Food', 'A week of Tim Snortons meals', `Feeds you for one week. Usually costs more than groceries, but takes no time. You have ${p.food} week${p.food === 1 ? '' : 's'} of food.`, 0, todays(G, FOOD.tims), () => { p.food++; return 'Soup, bagel, repeat. You are fed for a week.'; }, noRoom(p, 1));
  add('mealbox', 'Food', `${MEAL_BOX.weeks} weeks of meals to go`, 'A tower of soup in paper bags. A bit cheaper per week, but it needs a fridge.', 0, todays(G, MEAL_BOX.price), () => { p.food += MEAL_BOX.weeks; return 'You carry it home like a newborn.'; }, noRoom(p, MEAL_BOX.weeks));
}

const LOCKED_JOBS = 'Jobs you can\'t get yet';
function addJobBoard(G, p, add) {
  listFor(G, JOBS).filter(([id]) => id !== 'gig').forEach(([id, job]) => {
    const left = seatsLeft(G, id);
    const why = jobBlock(G, p, id);
    const clothes = dressBlock(p, id) ? ` You also need ${dressName(job.dress)}.` : '';
    const note = `At ${LOCATIONS[job.loc].name}. ${job.status} Career. ${left} of ${job.seats} open.${job.remote ? ' Remote with a laptop.' : ''}${job.tiring ? ' Tiring.' : ''}${clothes}`;
    add(`apply:${id}`, why ? LOCKED_JOBS : 'Jobs you can get today', job.name, note, 1, 0, () => {
      takeJob(G, p, id);
      return `Hired: ${job.name.toLowerCase()}! ${dressBlock(p, id) ? `Now buy ${dressName(job.dress)}.` : `Work at ${LOCATIONS[job.loc].name}.`}`;
    }, why, `${cash$(wageFor(G, p, id))}/h`);
  });
  add('network', 'Career', 'Networking night', `+2 Career, for good (${p.network} of ${maxNetwork(p)}). Costs 1 Wellbeing and some self-respect.`, 4, todays(G, 20), () => {
    p.network = Math.min(maxNetwork(p), p.network + 2); p.wb = clamp(p.wb - 1, 0, 100); p.did.network = 1;
    return '+2 Career. You now own nine business cards.';
  }, p.network >= maxNetwork(p) ? 'You have met everyone' : p.did.network ? 'Once a week is plenty' : '');
}

function foodPrice(G, p, base) {
  return Math.round(base * G.economy.level * (isActive(G, 'groceries') ? 1.4 : 1) * (perk(p) === 'groceries' ? PERKS.walmartPrice : 1));
}

const noRoom = (p, weeks) => (p.food + weeks <= foodRoom(p) ? '' : p.items.fridge ? (p.food >= foodRoom(p) ? 'Your fridge is full' : 'Not enough room in your fridge') : weeks > 1 ? 'You need a fridge first' : 'You already have this week\'s food. No fridge, no stockpiling');
const tradeIn = (G, p) => (p.ride ? todays(G, RIDES[p.ride].price * TRADE_IN) : 0);
const itemsFrom = shop => Object.keys(ITEMS).filter(id => ITEMS[id].shop === shop).map(id => `item:${id}`);
const SHOPS = {
  walmart: { goods: ['food', 'bulk', 'cheapclothes', ...itemsFrom('walmart')], group: key => (key.startsWith('item') ? 'For your home' : 'Groceries and basics') },
  tech:    { goods: itemsFrom('tech'), group: () => 'Appliances and tech' },
  rides:   { goods: Object.keys(RIDES).map(id => `ride:${id}`), group: () => 'Get around faster' },
};

const goodsAt = (G, shop) => SHOPS[shop].goods.filter(key => { const [kind, id] = key.split(':'); return kind !== 'item' || inGame(G, ITEMS[id]); });

// Everything a shop can sell: { name, note, price, hours, block, buy }. Used by the shops and by the Whoopsie Outlet.
function product(G, p, key) {
  const [kind, id] = key.split(':');
  const atWalmart = price => todays(G, price * (perk(p) === 'groceries' ? PERKS.walmartPrice : 1));
  const eat = weeks => () => { p.food += weeks; return `${p.food} week${p.food > 1 ? 's' : ''} of food at home`; };
  if (kind === 'food') return { name: 'Groceries for a week', note: `You have ${p.food} week${p.food === 1 ? '' : 's'} of food.`, price: foodPrice(G, p, FOOD.price), hours: 1, block: noRoom(p, 1), buy: eat(1) };
  if (kind === 'bulk') return { name: `Bulk shop: ${FOOD.bulkWeeks} weeks`, note: 'Cheaper per week. The mayonnaise needs its own seat.', price: foodPrice(G, p, FOOD.bulkPrice), hours: 1, block: noRoom(p, FOOD.bulkWeeks), buy: eat(FOOD.bulkWeeks) };
  if (kind === 'cheapclothes') return { name: 'Bargain-bin casual clothes', note: `Lasts only ${CHEAP_CLOTHES.weeks} weeks. The seams are more of a suggestion.`, price: atWalmart(CHEAP_CLOTHES.price), hours: 0, block: p.clothes.casual >= CHEAP_CLOTHES.weeks ? 'Yours are still better than these' : '', buy: () => { p.clothes.casual = CHEAP_CLOTHES.weeks; return 'It fits, if you don\'t raise your arms.'; } };
  if (kind === 'ride') {
    const r = RIDES[id], back = tradeIn(G, p);
    const worse = p.ride && RIDES[p.ride].price > r.price;
    return { name: r.name, note: `${r.blurb}${back && !worse && p.ride !== id ? ` The price includes ${cash$(back)} off for your ${RIDES[p.ride].name.toLowerCase()}.` : ''}`, price: todays(G, r.price), back, hours: 0, block: p.ride === id ? 'You ride one already' : worse ? 'Yours is already better' : '', buy: () => { p.ride = id; return `You own: ${r.name.toLowerCase()}. Vroom, legally.`; } };
  }
  const item = ITEMS[id];
  return { name: item.name, note: item.blurb, price: item.shop === 'walmart' ? atWalmart(item.price) : todays(G, item.price * (perk(p) === 'groceries' ? PERKS.voltPrice : 1)), hours: 0, block: p.items[id] ? 'You have one' : item.needs && !p.items[item.needs] ? `You need a ${ITEMS[item.needs].name.toLowerCase()} first` : '', buy: () => { p.items[id] = true; return `You own: ${item.name.toLowerCase()}`; } };
}
// The price already takes off what you get for trading in your old ride.
const addProduct = (p, add, group, id, x) => add(id, group, x.name, x.note, x.hours, x.price - (x.block ? 0 : x.back || 0), x.buy, x.block, x.gain);

function addTickets(G, p, add) {
  const mine = ticketsOf(G, p);
  add('ticket', 'Groceries and basics', 'Lottery ticket', `The jackpot is ${cash$(G.lottery.pot)}, drawn at the end of the week.${mine ? ` You have ${mine} ticket${mine === 1 ? '' : 's'}.` : ''}`, 0, todays(G, LOTTERY.price), () => { sellTickets(G, p, 1); return 'You already know what you will buy first.'; }, mine >= LOTTERY.most ? `${LOTTERY.most} a week is plenty` : '');
}

// Things nobody needs, at prices nobody should pay.
function addTreasures(G, p, add) {
  Object.entries(TREASURES).filter(([, t]) => t.shop === p.loc).forEach(([id, t]) => add(`treasure:${id}`, p.loc === 'shack' ? 'On the dusty shelf' : 'Behind the counter, under a cloth', t.name, t.blurb, 0, t.price, () => {
    p.items[id] = true;
    if (id === 'donut') p.food = Math.max(1, p.food);
    note(G, p, 'treasure', 1, t.name);
    return `You own: ${t.name}. What have you done?`;
  }, p.items[id] ? 'You have it. There is only one of you' : ''));
}

// This week's random discounts, shared by all players.
function drawDeals(G) {
  const all = Object.keys(SHOPS).flatMap(shop => goodsAt(G, shop)).filter(key => key !== 'bulk');
  const count = Math.floor(between(DEALS.count[0], DEALS.count[1] + 1));
  G.deals = shuffle(all).slice(0, count).map(key => ({ key, off: Math.round(between(...DEALS.off) * 100) / 100 }));
}
const dealName = d => { const [kind, id] = d.key.split(':'); return kind === 'item' ? ITEMS[id].name : kind === 'ride' ? RIDES[id].name : kind === 'food' ? 'Groceries for a week' : 'Bargain-bin casual clothes'; };

function addDeals(G, p, add) {
  G.deals.forEach(d => {
    const x = product(G, p, d.key);
    const buy = () => { G.deals = G.deals.filter(other => other !== d); return x.buy(); };
    addProduct(p, add, 'This week only, one of each', `deal:${d.key}`, { ...x, price: Math.round(x.price * (1 - d.off)), hours: 0, buy, gain: `${Math.round(d.off * 100)}% off` });
  });
}

function addClothes(G, p, add) {
  OUTFITS.forEach(id => {
    const c = CLOTHES[id];
    const left = weeksLeft(p, id);
    const life = c.weeks * (p.items.washer ? 2 : 1);
    add(`wear:${id}`, 'Clothes', c.name, `${c.blurb} Lasts ${life} weeks${left ? `, yours has ${left} left` : ''}.`, 0, todays(G, c.price), () => { p.clothes[id] = c.weeks; return `New ${c.name.toLowerCase()}. You look employable.`; }, left > life / 2 ? 'Yours are still fine' : '');
  });
}

// ---------- the casino ----------

const cardsLive = G => !!G.casino && G.casino.game === 'cards' && G.casino.live;
const drawCard = () => ({ rank: 1 + Math.floor(rand() * 13), suit: Math.floor(rand() * 4) });
function handValue(cards) {
  const total = cards.reduce((sum, c) => sum + Math.min(10, c.rank), 0);
  return cards.some(c => c.rank === 1) && total <= 11 ? total + 10 : total;
}

// Pays out "back" dollars for a bet already taken, and returns the message.
function settle(p, bet, back, text) {
  p.cash += back;
  p.stats.casino += bet - back;
  return `${text} ${back > bet ? `You win ${cash$(back - bet)}!` : back === bet ? 'You get your money back.' : `You lose ${cash$(bet - back)}.`}`;
}

function addCasino(G, p, add) {
  const { slots, roulette, cards } = CASINO;
  add('slots', 'Games', 'Pull the slot machine', `Three of a kind pays up to ${cash$(slots.bet * slots.pays.seven)}. Two of a kind gives your money back.`, 1, slots.bet, () => {
    const reels = [0, 0, 0].map(() => pick(Object.keys(slots.pays)));
    const kinds = new Set(reels).size;
    const back = kinds === 1 ? slots.bet * slots.pays[reels[0]] : kinds === 2 ? slots.bet : 0;
    G.casino = { game: 'slots', reels, won: back > slots.bet };
    return settle(p, slots.bet, back, kinds === 1 ? 'Three of a kind!' : kinds === 2 ? 'A pair.' : 'Nothing.');
  });
  const spin = (id, label, note, bet, wins, pays) => add(id, 'Games', label, note, 1, bet, () => {
    const n = Math.floor(rand() * 37);
    G.casino = { game: 'roulette', n, won: wins(n) };
    return settle(p, bet, wins(n) ? bet * pays : 0, `It lands on ${n}, ${n ? (isRed(n) ? 'red' : 'black') : 'green'}.`);
  });
  spin('roulette:red', 'Roulette: bet on red', 'Red pays double.', roulette.red, isRed, 2);
  spin('roulette:number', `Roulette: bet on number ${roulette.lucky}`, 'If it lands there, you get 36 times your bet.', roulette.number, n => n === roulette.lucky, 36);
  cards.forEach(bet => add(`cards:${bet}`, 'Games', `Blackjack: ${cash$(bet)} hand`, 'Get closer to 21 than the dealer without going over.', 1, bet, () => {
    G.casino = { game: 'cards', bet, me: [drawCard(), drawCard()], dealer: [drawCard()], live: true, won: false };
    return handValue(G.casino.me) === 21 ? endHand(G, p) : `You have ${handValue(G.casino.me)}. Hit or stand?`;
  }));
}
const isRed = n => [1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36].includes(n);

function addCards(G, p, add) {
  const c = G.casino;
  add('hit', 'Your hand', 'Hit', 'Take another card.', 0, 0, () => {
    c.me.push(drawCard());
    return handValue(c.me) >= 21 ? endHand(G, p) : `You have ${handValue(c.me)}. Hit or stand?`;
  });
  add('stand', 'Your hand', 'Stand', 'Keep what you have. The dealer plays.', 0, 0, () => endHand(G, p));
}

function endHand(G, p) {
  const c = G.casino;
  const me = handValue(c.me);
  const natural = me === 21 && c.me.length === 2;
  c.live = false;
  if (me > 21) return settle(p, c.bet, 0, `${me} is a bust.`);
  while (handValue(c.dealer) < 17) c.dealer.push(drawCard());
  const dealer = handValue(c.dealer);
  const dealerNatural = dealer === 21 && c.dealer.length === 2;
  const text = `You have ${me}, the dealer has ${dealer}.`;
  if (natural && !dealerNatural) { c.won = true; return settle(p, c.bet, c.bet * 2.5, 'Blackjack!'); }
  if (dealerNatural && !natural) return settle(p, c.bet, 0, 'The dealer has blackjack.');
  c.won = dealer > 21 || me > dealer;
  return settle(p, c.bet, c.won ? c.bet * 2 : me === dealer ? c.bet : 0, text);
}

// ---------- Looty Alley ----------
const ALLEY_GROUP = 'Looty Alley';
const crimeOdds = (p, style) => (p.items.raccoon ? 1 : 0) || Math.max(0.1, ALLEY.odds[style] - ALLEY.heat * (p.did.crime || 0));
const crimePay = (G, p, level, style) => Math.round(ALLEY.levels[level][style][1] * G.economy.level * ALLEY.times[p.wager] / 5) * 5;

// In the last round there is no next week to take hours from, so you can only risk hours you have.
const lastRound = G => G.week >= LENGTHS[G.length].weeks || G.players.some(p => p.finished);
const wagerBlock = (G, p) => (lastRound(G) && ALLEY.wagers[p.wager] > p.hours - ALLEY.hours ? `This may be the last week, so you need ${ALLEY.hours + ALLEY.wagers[p.wager]} h left to risk that much` : '');

function addAlley(G, p, add) {
  ALLEY.wagers.forEach((hours, i) => add(`wager:${i}`, ALLEY_GROUP, `${hours} h`, '', 0, 0, () => { p.wager = i; return `You are risking ${hours} hours per job.`; }, p.wager === i ? 'Picked' : ''));
  ALLEY.levels.filter(level => inGame(G, level)).forEach((level, i) => {
    add(`gear:${i}`, ALLEY_GROUP, level.gear, level.blurb, 0, todays(G, level.price), () => { p.gear = i + 1; return `You own: ${level.gear.toLowerCase()}. New jobs unlocked.`; }, p.gear > i ? 'You have it' : p.gear < i ? `Get the ${ALLEY.levels[i - 1].gear.toLowerCase()} first` : '');
    ['careful', 'risky'].forEach(style => add(`crime:${i}:${style}`, ALLEY_GROUP, level[style][0], '', ALLEY.hours, 0, () => commitCrime(G, p, i, style), p.gear > i ? wagerBlock(G, p) : `Needs: ${level.gear.toLowerCase()}`, `+${cash$(crimePay(G, p, i, style))}`));
  });
}

// Win: the pay. Caught: the wagered hours are gone, and whatever is missing comes off next week.
function commitCrime(G, p, i, style) {
  const pay = crimePay(G, p, i, style), safe = rand() < crimeOdds(p, style);
  p.did.crime = (p.did.crime || 0) + 1;
  p.did.caught = !safe;
  if (safe) { p.cash += pay; p.stats.crime += pay; return `You got away with it! +${cash$(pay)}`; }
  const wager = ALLEY.wagers[p.wager];
  const now = Math.min(p.hours - ALLEY.hours, wager);
  p.hours -= now;
  p.owed = wager - now;
  p.wb = clamp(p.wb - ALLEY.caughtWb, 0, 100);
  return `Caught! ${wager} hours of community service${p.owed ? `, ${p.owed} of them next week` : ''}.`;
}

function addBank(G, p, add) {
  addStocks(G, p, add);
  addPapers(G, p, add);
  if (p.debt > 0) {
    const pay = Math.min(p.debt, Math.floor(p.cash));
    add('paydebt', 'Credit card', `Pay ${cash$(pay)} off your card`, `You owe ${cash$(p.debt)} at ${(interestRate(G, p) * 100).toFixed(1)}% a week.`, 0, pay, () => { p.debt = Math.max(0, p.debt - pay); return p.debt ? `Still owe ${cash$(p.debt)}` : 'Debt free! Briefly.'; }, pay < 1 ? 'Not enough cash' : '');
  }
  if (p.debt > RULES.borrowLimit && !p.frozen) {
    const extra = Math.max(500, Math.round(p.debt * 0.3 / 100) * 100);
    add('proposal', 'Credit card', 'File a consumer proposal', `Freezes your card at 0% for good, but adds ${cash$(extra)} to your Money target, ends cash advances and costs you any fancy card.`, 2, 0, () => { p.frozen = true; p.tiers.card = 0; p.extraMoney += extra; return 'The interest stops. So does the bank\'s smile.'; });
  }
  const loan = loanSize(p), limit = cardLimit(p);
  add('borrow', 'Credit card', `Borrow ${cash$(loan)} on your card`, `Interest is ${(interestRate(G, p) * 100).toFixed(1)}% a week. Limit ${cash$(limit)}${p.tiers.card ? ` with your ${tierOf(p, 'card').name}` : ''}.`, 0, 0, () => { p.debt += loan; p.cash += loan; return `+${cash$(loan)}. It felt too easy.`; }, p.frozen ? 'Your card is frozen' : p.debt + loan > limit ? 'You hit your limit' : '');
}

// ---------- the tip shown on the map ----------
// One suggestion at a time, most urgent first. loc is the place to go, or null.
function nextTip(G, p) {
  const s = goalStatus(G, p);
  const short = g => s.now[g] < s.target[g];
  const job = JOBS[p.job];
  const studying = Object.keys(PATHS).find(id => enrolled(p, id));
  const better = listFor(G, JOBS).map(([id]) => id).filter(id => !jobBlock(G, p, id) && JOBS[id].wage > job.wage + 2 && canDress(G, p, id)
    && (JOBS[id].status >= job.status || careerPoints(p) - job.status + JOBS[id].status >= s.target.career)).sort((a, b) => JOBS[b].wage - JOBS[a].wage)[0];
  const open = listFor(G, PATHS).map(([id]) => id).filter(id => !eduDone(p, id) && !enrolBlock(p, id));
  const course = open.find(id => p.edu[id]) || open.find(id => id === 'certificate') || open[0];
  if (s.done && G.length !== 'unlimited') {
    const safe = s.now.money - weeklyBill(G, p) >= s.target.money && s.now.wellbeing + weekWellbeing(p) >= s.target.wellbeing;
    return { loc: null, text: safe ? 'You are at all four goals, with enough to spare. End the week to finish!' : 'You are at all four goals, but this week\'s bills and stress would drop you below. Get a little more first.' };
  }
  if (p.hours < 4) return { loc: null, text: 'Almost out of time. End the week when you are ready.' };
  if (!p.food && p.cash >= foodPrice(G, p, FOOD.price)) return { loc: 'walmart', text: `You have no food for this week. Buy groceries at ${LOCATIONS.walmart.name} or meals at ${LOCATIONS.tims.name}, or delivery will cost you more.` };
  if (dressBlock(p, p.job)) {
    const cheap = job.dress === 1, price = todays(G, cheap ? CHEAP_CLOTHES.price : CLOTHES[OUTFITS[job.dress - 1]].price);
    return p.cash >= price ? { loc: cheap && p.cash < todays(G, CLOTHES.casual.price) ? 'walmart' : 'clothes', text: `You can't work your job until you own ${dressName(job.dress)}.` }
      : { loc: 'home', text: `Your job needs ${dressName(job.dress)}, which costs ${cash$(price)}. Drive for Uber from home until you can pay.` };
  }
  if (p.wb < RULES.tired[1][0] + 5) return p.cash < todays(G, FUN.swim.cost) ? { loc: 'home', text: 'Your Wellbeing is low, so you may lose hours next week. Resting at home is free.' } : { loc: 'rec', text: 'Your Wellbeing is low, so you may lose hours next week. Do something nice.' };
  if (better) return { loc: 'jobs', text: `You can get a better job today: ${JOBS[better].name.toLowerCase()}, ${cash$(wageFor(G, p, better))} an hour.${dressBlock(p, better) ? ` You will need ${dressName(JOBS[better].dress)} first.` : ''}` };
  if (short('education') && !studying && course && p.cash >= tuition(G, p, course)) return { loc: 'campus', text: 'Start a course. Courses fill your Education goal and unlock better jobs.' };
  if (studying && p.studies < 2) return { loc: PATHS[studying].loc, text: `Keep up your studies: ${PATHS[studying].name}.` };
  if (!p.ride && p.cash > todays(G, RIDES.bike.price) + 500) return { loc: 'rides', text: 'Long trips eat your week. A bike or e-bike makes them shorter.' };
  if (!p.items.safe && p.cash > 1200) return { loc: 'tech', text: `That is a lot of cash to leave lying around. A safe from ${LOCATIONS.tech.name} stops robbers.` };
  if (p.shifts < 4) return { loc: p.job === 'gig' ? 'home' : job.loc, text: p.job === 'gig' ? 'Earn some money: drive for Uber from home.' : `Earn some money: work a shift as ${job.name.toLowerCase()}.` };
  if (p.cash > 1500) return { loc: 'bank', text: 'You have spare cash. Investing it can grow your Money goal. The index fund is the calm choice.' };
  if (short('wellbeing')) return { loc: 'rec', text: `Good week. Spend the rest of it on your Wellbeing, at ${LOCATIONS.rec.name} or ${LOCATIONS.cinema.name}.` };
  return { loc: null, text: 'Good week. Do whatever you like, then end it.' };
}

