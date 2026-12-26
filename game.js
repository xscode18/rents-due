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

// seats: [{ name, char, ai, goals: {money, career, education, wellbeing} }]
function newGame(seats) {
  const G = {
    week: 0, phase: 'news', order: [], turn: 0,
    players: seats.map(newPlayer),
    index: 100, crypto: 100, rentMult: 1, entryWage: 0,
    active: {},            // headline id -> last week it applies
    headline: null, rumour: null, rumourDeck: [], weekends: shuffle(WEEKENDS.map(w => w.id)),
    cryptoBuyers: [], cryptoSellers: [],
    event: null, receipt: null, weekend: null, winner: null, casino: null,
    log: [],
  };
  G.players.filter(p => p.ai).forEach(p => choosePlan(G, p));
  startWeek(G); // week 1 is always quiet
  return G;
}

function newPlayer(seat, id) {
  return {
    id, name: seat.name, char: seat.char, colour: seat.colour || 0, ai: seat.ai, goals: { ...seat.goals }, extraMoney: 0,
    cash: RULES.startCash + (PERKS.extraCash[seat.char] || 0),
    debt: 0, loan: 0, frozen: false, index: 0, crypto: 0,
    job: 'gig', raise: 0, raiseHours: 0, exp: {}, hoursWorked: 0, network: 0,
    edu: {}, wb: RULES.startWellbeing, home: 'room', lease: 0, food: 1,
    clothes: { casual: 0, smart: 0, suit: 0, ...START_CLOTHES }, items: {}, subs: {}, hustle: 0, fluShot: false,
    hours: 0, loc: 'home', did: {}, shifts: 0, studies: 0,
    seen: [], finished: false,
    stats: { earned: 0, takeout: 0, trips: 0, interest: 0, studied: 0, fun: 0, rent: 0, casino: 0 },
  };
}

const perk = p => CHARACTERS[p.char].perk;
const say = (G, text, p) => { G.log = [{ text, id: p ? p.id : null }, ...G.log].slice(0, 30); };
const isActive = (G, id) => (G.active[id] || 0) >= G.week;

// ---------- clothes and food ----------

const OUTFITS = Object.keys(CLOTHES); // worst to best
const owns = (p, id) => p.clothes[id] > 0;
const weeksLeft = (p, id) => Math.ceil(p.clothes[id] / (p.items.washer ? 0.5 : 1));
const fits = (p, level) => OUTFITS.find(id => owns(p, id) && CLOTHES[id].level >= level) || null;
// People wear the plainest outfit that suits their job, and save the good stuff. null = nothing left.
const wearing = p => fits(p, JOBS[p.job].dress) || [...OUTFITS].reverse().find(id => owns(p, id)) || null;
const dressName = level => CLOTHES[OUTFITS[level - 1]].name.toLowerCase();
const dressBlock = (p, jobId) => (JOBS[jobId].dress && !fits(p, JOBS[jobId].dress) ? `You need ${dressName(JOBS[jobId].dress)}${JOBS[jobId].dress < 3 ? ' or better' : ''}. Buy some at ${LOCATIONS.clothes.name}` : '');
const foodRoom = p => (p.items.freezer ? FOOD.freezerMax : p.items.fridge ? FOOD.fridgeMax : FOOD.max);

// One week of wear. Returns the outfit that just fell apart, if any.
function wearClothes(p) {
  const id = wearing(p);
  if (!id) return null;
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
  return Math.min(100, total);
}

function careerPoints(p) {
  const level = p.job === 'apprentice' && p.edu.trades ? p.edu.trades.stage * APPRENTICE_RAISE.status : 0;
  const experience = Math.min(RULES.maxExperience, p.hoursWorked / RULES.hoursPerCareerPoint);
  return Math.min(100, JOBS[p.job].status + level + experience + p.network);
}

const netWorth = (G, p) => p.cash - p.debt - p.loan + p.index * G.index + p.crypto * G.crypto;

function targetsFor(goals) {
  return Object.fromEntries(GOALS.map(g => [g, Math.round(RULES.targets[g].base + goals[g] * RULES.targets[g].per)]));
}

function goalStatus(G, p) {
  const now = { money: Math.floor(netWorth(G, p)), career: careerPoints(p), education: eduPoints(p), wellbeing: p.wb };
  const target = targetsFor(p.goals);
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
  moveMarkets(G);
  applyHeadline(G);
  drawRumour(G);
  // Whoever is furthest behind goes first and gets first pick of the jobs.
  const place = shuffle(G.players.map(p => p.id));
  G.order = place.sort((a, b) => overall(G, G.players[a]) - overall(G, G.players[b]));
  G.turn = 0;
  G.phase = 'news';
}

function moveMarkets(G) {
  if (G.week === 1) return;
  G.index *= 1 + between(...RULES.indexWeek);
  const crowd = (G.cryptoBuyers.length > 1 ? 0.08 : 0) - (G.cryptoSellers.length > 1 ? 0.08 : 0);
  G.crypto = Math.max(5, G.crypto * (1 + between(...RULES.cryptoWeek) + crowd));
  G.cryptoBuyers = [];
  G.cryptoSellers = [];
}

function applyHeadline(G) {
  const h = HEADLINES.find(x => x.id === G.rumour);
  if (!h) { G.headline = { title: 'Slow news week', text: pick(QUIET_WEEKS) }; return; }
  if (rand() > h.sure) {
    const dud = h.dud || { title: 'False alarm', text: `Everyone panicked about "${h.title.toLowerCase()}". Nothing happened.` };
    if (dud.crypto) G.crypto *= dud.crypto;
    G.headline = { title: dud.title, text: dud.text };
    return;
  }
  if (h.weeks) G.active[h.id] = G.week + h.weeks - 1;
  if (h.rent) G.rentMult *= h.rent;
  if (h.index) G.index *= h.index;
  if (h.crypto) G.crypto *= h.crypto;
  if (h.entryWage) G.entryWage += h.entryWage;
  if (h.cash) G.players.forEach(p => { p.cash += h.cash; });
  if (h.flu) G.players.filter(p => !p.fluShot).forEach(p => { p.wb = clamp(p.wb - h.flu, 0, 100); });
  G.headline = { id: h.id, title: h.title, text: h.text };
}

const current = G => G.players[G.order[G.turn]];

function startTurn(G) {
  const p = current(G);
  Object.assign(p, { loc: 'home', did: {}, shifts: 0, studies: 0, hours: weekHours(p) });
  G.casino = null;
  G.event = drawPersonal(G, p);
  G.phase = G.event ? 'event' : 'turn';
}
const tiredHours = p => (p.wb < 25 ? 15 : p.wb < 40 ? 5 : 0);
const weekHours = p => RULES.hoursPerWeek - tiredHours(p) + (p.items.coffee ? COFFEE_HOURS : 0);

function drawPersonal(G, p) {
  if (G.week === 1 || rand() > 0.65) return null;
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
  const choice = PERSONAL.find(e => e.id === G.event.id).choices[choiceIndex];
  const before = applyEffect(G, p, choice);
  let text = choice.text || '';
  let changes = before;
  if (choice.chance !== undefined) {
    const outcome = rand() < choice.chance ? choice.win : choice.lose;
    changes = [...before, ...applyEffect(G, p, outcome)];
    text = outcome.text;
  }
  G.event.result = { text, changes };
  say(G, `${p.name}: ${choice.label.toLowerCase()}`, p);
}

// Applies an event effect to a player and returns short labels for the screen.
function applyEffect(G, p, e) {
  const out = [];
  const add = (label, good) => out.push({ label, good });
  const money = (e.cash || 0) + (e.shiftPay ? Math.round(e.shiftPay * wageFor(G, p, p.job)) : 0);
  if (money) { p.cash += money; if (p.cash < 0) { p.debt -= p.cash; p.cash = 0; } add((money > 0 ? '+' : '') + cash$(money), money > 0); }
  if (e.wb) { p.wb = clamp(p.wb + e.wb, 0, 100); add(`${e.wb > 0 ? '+' : ''}${e.wb} Wellbeing`, e.wb > 0); }
  if (e.hours) { p.hours = clamp(p.hours + e.hours, 0, 99); add(`${e.hours} h`, e.hours > 0); }
  if (e.food) {
    const room = foodRoom(p) - p.food;
    p.food += clamp(e.food, 0, Math.max(0, room));
    add(room > 0 ? `+${e.food} week of food` : 'No room to store the food', room > 0);
  }
  if (e.network) { p.network = Math.min(RULES.maxNetwork, p.network + e.network); add(`+${e.network} Career`, true); }
  if (e.hustle) { p.hustle = Math.min(HUSTLE.max, p.hustle + e.hustle); add(`+${e.hustle} side hustle`, true); }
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

  const hustlePay = Math.round(p.hustle * HUSTLE.perLevel * between(0.4, 1.6) * (perk(p) === 'hustle' ? PERKS.hustlePay : 1));
  if (hustlePay) { p.cash += hustlePay; p.stats.earned += hustlePay; lines.push({ label: 'Side hustle sales', amount: hustlePay }); }
  if (p.hustle && !p.did.hustle && rand() < 0.3) p.hustle--;
  if (G.week % 4 === 0 && farBehind(G, p)) { p.cash += RULES.benefit; lines.push({ label: 'Government benefit (you looked like you needed it)', amount: RULES.benefit }); }

  const rent = rentFor(G, p);
  charge(`Rent: ${home.name.toLowerCase()}`, rent);
  p.stats.rent += rent;
  let wb = weekWellbeing(p);
  if (p.food > 0) { p.food--; lines.push({ label: 'You ate your groceries', amount: 0 }); }
  else { charge('Delivery apps, because you had no food (-4 Wellbeing)', RULES.takeout); p.stats.takeout++; }
  if (!wearing(p)) { lines.push({ label: 'You own no clothes (-4 Wellbeing)', amount: 0 }); }
  const wornOut = wearClothes(p);
  if (wornOut) lines.push({ label: `Your ${CLOTHES[wornOut].name.toLowerCase()} wore out`, amount: 0, warn: true });
  Object.keys(SUBS).filter(id => subDue(p, id)).forEach(id => charge(SUBS[id].name, SUBS[id].price));
  if (p.loan > 0 && !p.studies) {
    const pay = Math.min(p.loan, RULES.loanPayment);
    p.loan -= pay;
    charge('Student loan payment', pay);
  }
  const interest = Math.round(p.debt * interestRate(G, p));
  if (interest) { p.debt += interest; p.stats.interest += interest; lines.push({ label: 'Card interest (added to debt)', amount: -interest }); }

  const paid = Math.min(p.cash, bill);
  p.cash -= paid;
  const short = bill - paid;
  if (short) { p.debt += short; lines.push({ label: 'Put on the credit card', amount: short, debt: true }); }
  if (p.debt > RULES.collectionsAt && !p.frozen) { wb -= 4; lines.push({ label: 'Collections calls (-4 Wellbeing)', amount: 0 }); }
  p.wb = clamp(p.wb + wb, 0, 100);
  p.hours = 0;

  if (goalStatus(G, p).done && !p.finished) { p.finished = true; say(G, `${p.name} has hit every target!`, p); }
  G.receipt = { lines, wb, bill, short };
  G.phase = 'receipt';
}

// The Wellbeing a week brings or takes, before any debt collectors call.
const weekWellbeing = p => HOMES[p.home].wb - RULES.weeklyDrain + (perk(p) === 'calm' ? PERKS.calmWb : 0)
  + (p.food ? (p.items.airfryer ? AIRFRYER_WB : 0) : -4) - (wearing(p) ? 0 : 4);
const rentFor = (G, p) => Math.round(HOMES[p.home].rent * (p.lease || G.rentMult));
// Cancelling mid-week still costs that week.
const subDue = (p, id) => p.subs[id] || p.did[`used:${id}`];

// What the week will cost, shown on screen so nobody is surprised.
function weeklyBill(G, p) {
  const subs = Object.keys(SUBS).filter(id => subDue(p, id)).reduce((sum, id) => sum + SUBS[id].price, 0);
  const loan = p.loan > 0 && !p.studies ? Math.min(p.loan, RULES.loanPayment) : 0;
  return rentFor(G, p) + subs + loan + (p.food ? 0 : RULES.takeout);
}
function interestRate(G, p) {
  if (p.frozen) return 0;
  return (isActive(G, 'rates') ? 0.05 : RULES.interest) * (perk(p) === 'credit' ? 0.5 : 1);
}

function nextTurn(G) {
  G.receipt = null;
  G.turn++;
  if (G.turn < G.order.length) { G.phase = 'pass'; return; }
  if (G.week % RULES.weekendEvery === 0 && G.weekends.length) {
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
}

// Everyone finishes the round, then we look for a winner.
function endWeek(G) {
  G.weekend = null;
  G.players.forEach(p => { if (goalStatus(G, p).done) p.finished = true; });
  const finished = G.players.filter(p => p.finished);
  if (finished.length || G.week >= RULES.lastWeek) {
    const pool = finished.length ? finished : G.players;
    G.winner = [...pool].sort((a, b) => score(G, b) - score(G, a))[0].id;
    G.byTime = !finished.length;
    G.phase = 'over';
    return;
  }
  startWeek(G);
}
// Tie-breaker: how far past their own targets each finisher went. Without a finisher, plain progress.
function score(G, p) {
  const s = goalStatus(G, p);
  return s.overall * 100 + GOALS.reduce((sum, g) => sum + Math.min(2, Math.max(0, s.now[g] / s.target[g])), 0);
}

// ---------- travel ----------

function travelHours(G, p, to) {
  if (p.loc === to) return 0;
  if (p.items.ebike) return 1;
  const a = LOCATIONS[p.loc], b = LOCATIONS[to];
  const distance = Math.hypot(a.x - b.x, a.y - b.y);
  const base = distance < 330 ? 1 : distance < 640 ? 2 : 3;
  return Math.max(1, base - (perk(p) === 'travel' ? 1 : 0)) + (isActive(G, 'strike') ? 1 : 0);
}

function travel(G, to) {
  const p = current(G);
  const hours = travelHours(G, p, to);
  if (hours > p.hours) return false;
  p.hours -= hours;
  p.loc = to;
  p.stats.trips++;
  return true;
}

// ---------- jobs and study ----------

function wageFor(G, p, jobId) {
  const job = JOBS[jobId];
  let wage = job.wage + (jobId === p.job ? p.raise : 0) + (job.entry ? G.entryWage : 0);
  if (jobId === 'apprentice' && p.edu.trades) wage += p.edu.trades.stage * APPRENTICE_RAISE.wage;
  if (job.ai && isActive(G, 'aiWave') && !eduDone(p, 'certificate')) wage *= 0.75;
  if (jobId === 'gig' && isActive(G, 'surge')) wage *= 1.6;
  return Math.round(wage * 100) / 100;
}

const seatsLeft = (G, jobId) => JOBS[jobId].seats - G.players.filter(p => p.job === jobId).length;
const expIn = (p, jobs) => jobs.reduce((s, j) => s + (p.exp[j] || 0), 0);

// Why a player can't have a job right now. Empty string means they can.
function jobBlock(G, p, jobId) {
  const job = JOBS[jobId];
  if (p.job === jobId) return 'You already work here';
  const missing = (job.needs || []).find(id => !eduDone(p, id));
  if (missing) return `Needs: ${PATHS[missing].name}`;
  if (job.enrolled && !p.edu[job.enrolled]) return `Needs: enrolled in ${PATHS[job.enrolled].name}`;
  if (job.enrolled && eduDone(p, job.enrolled)) return 'You outgrew this one';
  if (job.exp && expIn(p, job.exp.of) < job.exp.hours) return `Needs: ${job.exp.hours} h as ${job.exp.of.map(j => JOBS[j].name.toLowerCase()).join(' or ')} (you have ${expIn(p, job.exp.of)})`;
  if (seatsLeft(G, jobId) < 1) return `Taken by ${G.players.filter(q => q.job === jobId).map(q => q.name).join(' and ')}`;
  return '';
}

function takeJob(G, p, jobId) {
  Object.assign(p, { job: jobId, raise: 0, raiseHours: 0 });
  say(G, `${p.name} is now: ${JOBS[jobId].name.toLowerCase()}`, p);
}

const shiftTiredness = (p, jobId) => {
  const n = p.shifts + 1;
  const base = perk(p) === 'overtime' ? (n <= PERKS.freeShifts ? 0 : 1) : n <= 3 ? 1 : n <= 5 ? 2 : 6;
  return base + (JOBS[jobId].tiring || 0);
};
const studyTiredness = p => (p.studies < 3 ? 1 : p.studies < 5 ? 2 : 5);
const studyCost = p => RULES.studyHours - (perk(p) === 'study' ? 1 : 0) - (p.subs.assistant ? 1 : 0);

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
  return `Finished: ${PATHS[id].name}! Frame it.`;
}

const tuition = (G, id) => Math.round(PATHS[id].cost * (isActive(G, 'tuition') ? 0.7 : 1));

function enrolBlock(p, id) {
  const path = PATHS[id];
  const e = p.edu[id];
  if (!path.workHours || !e || !e.stage) return '';
  const done = (p.exp.apprentice || 0) - e.workMark;
  return done >= path.workHours ? '' : `Work ${path.workHours - done} more hours as an apprentice first`;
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
  addFun(p, add);
  if (p.loc === 'home') addHome(G, p, add);
  if (p.loc === 'jobs') addJobBoard(G, p, add);
  if (p.loc === 'walmart') addShop(G, p, add);
  if (p.loc === 'clothes') addClothes(p, add);
  if (p.loc === 'casino') addCasino(G, p, add);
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
    const due = p.raiseHours >= 60;
    add('raise', 'Work', 'Ask for a raise', 'About a 2 in 3 chance of +$2/h. Up to three raises per job.', 1, 0, () => {
      if (rand() < 0.65) { p.raise += 2; p.raiseHours = 0; return '+$2 an hour! You practised in the mirror.'; }
      p.raiseHours = 30;
      return '"Not this quarter." You got a branded mug.';
    }, p.raise >= 6 ? 'They are out of raises' : due ? '' : `Work ${60 - p.raiseHours} more hours here first`);
  }
  if (p.loc === 'home') shift('gig', 'Drive for Uber', ' on average, tips vary');
}

function addStudyActions(G, p, add) {
  Object.entries(PATHS).forEach(([id, path]) => {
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
    const fee = tuition(G, id);
    const enrol = loan => () => {
      p.edu[id] = { ...e, paid: true };
      if (loan) p.loan += fee;
      return `Enrolled: ${path.name}${part}. ${loan ? 'Future you will pay.' : 'Ouch.'}`;
    };
    const note = `${path.blurb} ${path.hours} h${path.stages > 1 ? ` per part, ${path.points} Education in total` : `, +${path.points} Education`}.`;
    add(`enrol:${id}`, 'Start a course and pay now', `${path.name}${part}`, note, 0, fee, enrol(false), enrolBlock(p, id));
    if (path.loan) add(`loan:${id}`, 'Or start on a student loan', `${path.name}${part}`, `Borrow ${cash$(fee)}, with no interest. You pay back $${RULES.loanPayment} in weeks you don't study.`, 0, 0, enrol(true), enrolBlock(p, id));
  });
}

function funGain(p, id) {
  const base = FUN[id].gains[p.did[id] || 0];
  if (!base) return 0;
  if (id === 'rest') return base + (p.items.mattress ? 3 : 0) + (p.subs.streaming ? 2 : 0);
  return base + (id === 'workout' && p.subs.gym ? 2 : 0);
}

function addFun(p, add) {
  Object.entries(FUN).filter(([, f]) => f.loc === p.loc).forEach(([id, f]) => {
    const gain = funGain(p, id);
    const cost = id === 'workout' && p.subs.gym ? 0 : f.cost;
    add(`fun:${id}`, 'Look after yourself', f.name, gain ? 'Works less each time this week.' : 'Enough of that for one week.', f.hours, cost, () => {
      p.wb = clamp(p.wb + gain, 0, 100);
      p.stats.fun += f.hours;
      p.did[id] = (p.did[id] || 0) + 1;
      return `+${gain} Wellbeing`;
    }, gain ? '' : 'Done for this week', gain ? `+${gain} Wellbeing` : '');
  });
}

function addHome(G, p, add) {
  add('hustle', 'Work', 'Build your side hustle', `Level ${p.hustle} of ${HUSTLE.max}. Pays about ${cash$(HUSTLE.perLevel)} per level every week, but fades if you ignore it.`, HUSTLE.hours, 0, () => {
    p.hustle++; p.did.hustle = 1;
    return `Side hustle is now level ${p.hustle}`;
  }, p.hustle >= HUSTLE.max ? 'As big as it gets' : '');
  Object.entries(SUBS).forEach(([id, s]) => {
    if (p.subs[id]) add(`cancel:${id}`, 'Subscriptions', `Cancel: ${s.name}`, 'One hour on hold. They will ask why. They will be hurt.', 1, 0, () => { p.subs[id] = false; p.did[`used:${id}`] = 1; return `Cancelled. You still pay for this week.`; });
    else add(`sub:${id}`, 'Subscriptions', `Subscribe: ${s.name}`, `${s.blurb} ${cash$(s.price)} a week.`, 0, 0, () => { p.subs[id] = true; return 'First month feels free. It is not.'; });
  });
  if (!p.lease) add('lease', 'Housing', 'Lock in your lease', `Freezes your rent at today's price until you move.`, 1, 80, () => { p.lease = G.rentMult; return 'Signed. The landlord sighed.'; });
  Object.entries(HOMES).filter(([id]) => id !== p.home).forEach(([id, h]) => {
    const rent = Math.round(h.rent * G.rentMult);
    add(`move:${id}`, 'Housing', `Move to: ${h.name}`, `${h.blurb} ${cash$(rent)} a week. Moving costs one week's rent.`, 4, rent, () => { p.home = id; p.lease = 0; say(G, `${p.name} moved: ${h.name.toLowerCase()}`, p); return `Welcome to your ${h.name.toLowerCase()}. Something already leaks.`; });
  });
}

const LOCKED_JOBS = 'Jobs you can\'t get yet';
function addJobBoard(G, p, add) {
  Object.entries(JOBS).filter(([id]) => id !== 'gig').forEach(([id, job]) => {
    const left = seatsLeft(G, id);
    const why = jobBlock(G, p, id);
    const clothes = dressBlock(p, id) ? ` You must buy ${dressName(job.dress)} before you can work.` : '';
    const note = `At ${LOCATIONS[job.loc].name}. ${left} of ${job.seats} open.${job.remote ? ' Remote with a laptop.' : ''}${job.tiring ? ' Tiring.' : ''}${why ? '' : clothes}`;
    add(`apply:${id}`, why ? LOCKED_JOBS : 'Jobs you can get today', job.name, note, 1, 0, () => {
      takeJob(G, p, id);
      return `Hired: ${job.name.toLowerCase()}! ${dressBlock(p, id) ? `Now buy ${dressName(job.dress)}.` : `Work at ${LOCATIONS[job.loc].name}.`}`;
    }, why, `${cash$(wageFor(G, p, id))}/h`);
  });
  add('network', 'Career', 'Networking night', `+2 Career, for good (${p.network} of ${RULES.maxNetwork}). Costs 1 Wellbeing and some self-respect.`, 4, 20, () => {
    p.network = Math.min(RULES.maxNetwork, p.network + 2); p.wb = clamp(p.wb - 1, 0, 100); p.did.network = 1;
    return '+2 Career. You now own nine business cards.';
  }, p.network >= RULES.maxNetwork ? 'You have met everyone' : p.did.network ? 'Once a week is plenty' : '');
}

function foodPrice(G, p, base) {
  return Math.round(base * (isActive(G, 'groceries') ? 1.4 : 1) * (perk(p) === 'groceries' ? PERKS.walmartPrice : 1));
}

function addShop(G, p, add) {
  const buy = weeks => () => { p.food += weeks; return `${p.food} week${p.food > 1 ? 's' : ''} of food at home`; };
  add('food', 'Groceries and basics', 'Groceries for a week', `You have ${p.food} week${p.food === 1 ? '' : 's'} of food.`, 1, foodPrice(G, p, FOOD.price), buy(1), p.food >= foodRoom(p) ? (p.items.fridge ? 'Your fridge is full' : 'No fridge, so you can only keep one week') : '');
  add('bulk', 'Groceries and basics', `Bulk shop: ${FOOD.bulkWeeks} weeks`, 'Cheaper per week. The mayonnaise needs its own seat.', 1, foodPrice(G, p, FOOD.bulkPrice), buy(FOOD.bulkWeeks), p.food + FOOD.bulkWeeks > foodRoom(p) ? (p.items.fridge ? 'Not enough room in your fridge' : 'You need a fridge first') : '');
  const cheap = Math.round(CHEAP_CLOTHES.price * (perk(p) === 'groceries' ? PERKS.walmartPrice : 1));
  add('cheapclothes', 'Groceries and basics', 'Bargain-bin casual clothes', `Lasts only ${CHEAP_CLOTHES.weeks} weeks. The seams are more of a suggestion.`, 0, cheap, () => { p.clothes.casual = CHEAP_CLOTHES.weeks; return 'It fits, if you don\'t raise your arms.'; }, p.clothes.casual >= CHEAP_CLOTHES.weeks ? 'Yours are still better than these' : '');
  Object.entries(ITEMS).forEach(([id, item]) => {
    add(`item:${id}`, 'Appliances and gear', item.name, item.blurb, 0, Math.round(item.price * (perk(p) === 'groceries' ? PERKS.walmartPrice : 1)), () => { p.items[id] = true; return `You own: ${item.name.toLowerCase()}`; }, p.items[id] ? 'You have one' : item.needs && !p.items[item.needs] ? `You need a ${ITEMS[item.needs].name.toLowerCase()} first` : '');
  });
}

function addClothes(p, add) {
  OUTFITS.forEach(id => {
    const c = CLOTHES[id];
    const left = weeksLeft(p, id);
    const life = c.weeks * (p.items.washer ? 2 : 1);
    add(`wear:${id}`, 'Clothes', c.name, `${c.blurb} Lasts ${life} weeks${left ? `, yours has ${left} left` : ''}.`, 0, c.price, () => { p.clothes[id] = c.weeks; return `New ${c.name.toLowerCase()}. You look employable.`; }, left > life / 2 ? 'Yours are still fine' : '');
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
  spin('roulette:red', 'Roulette: bet on red', 'Pays double, a little under half the time.', roulette.red, isRed, 2);
  spin('roulette:number', `Roulette: bet on number ${roulette.lucky}`, 'Pays 36 times your bet, 1 time in 37.', roulette.number, n => n === roulette.lucky, 36);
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

function addBank(G, p, add) {
  const trade = (kind, name) => {
    const price = G[kind];
    const held = p[kind] * price;
    const buy = amount => () => { p[kind] += amount / price; if (kind === 'crypto') note(G.cryptoBuyers, p.id); return `Bought ${cash$(amount)} of ${name.toLowerCase()}`; };
    const sell = part => () => { const got = Math.round(held * part); p.cash += got; p[kind] = part === 1 ? 0 : p[kind] * (1 - part); if (kind === 'crypto') note(G.cryptoSellers, p.id); return `Sold for ${cash$(got)}`; };
    const all = Math.max(0, Math.floor(p.cash) - RULES.keepBack);
    const info = kind === 'index' ? 'Slow and boring. Grows about 2% a week, unless it doesn\'t.' : 'Swings wildly. Jumps 8% if two or more players buy in the same week.';
    add(`buy:${kind}`, name, 'Buy $200', `${info} You hold ${cash$(held)}.`, 0, 200, buy(200));
    add(`buyall:${kind}`, name, `Buy ${cash$(all)}`, `Everything except ${cash$(RULES.keepBack)} for rent and food.`, 0, all, buy(all), all < 50 ? 'Not enough cash' : '');
    if (held >= 1) {
      add(`half:${kind}`, name, 'Sell half', `About ${cash$(held / 2)}.`, 0, 0, sell(0.5));
      add(`sell:${kind}`, name, 'Sell everything', `About ${cash$(held)}.`, 0, 0, sell(1));
    }
  };
  if (p.debt > 0) {
    const pay = Math.min(p.debt, Math.floor(p.cash));
    add('paydebt', 'Credit card', `Pay ${cash$(pay)} off your card`, `You owe ${cash$(p.debt)} at ${(interestRate(G, p) * 100).toFixed(1)}% a week.`, 0, pay, () => { p.debt = Math.max(0, p.debt - pay); return p.debt ? `Still owe ${cash$(p.debt)}` : 'Debt free! Briefly.'; }, pay < 1 ? 'Not enough cash' : '');
  }
  if (p.debt > RULES.borrowLimit && !p.frozen) {
    add('proposal', 'Credit card', 'File a consumer proposal', 'Freezes your card at 0% for good, but adds $500 to your Money target and ends cash advances.', 2, 0, () => { p.frozen = true; p.extraMoney += 500; return 'The interest stops. So does the bank\'s smile.'; });
  }
  add('borrow', 'Credit card', 'Borrow $300 on your card', `Interest is ${(interestRate(G, p) * 100).toFixed(1)}% a week. Limit ${cash$(RULES.borrowLimit)}.`, 0, 0, () => { p.debt += 300; p.cash += 300; return '+$300. It felt too easy.'; }, p.frozen ? 'Your card is frozen' : p.debt + 300 > RULES.borrowLimit ? 'You hit your limit' : '');
  trade('index', 'Index fund');
  trade('crypto', 'Crypto');
}
const note = (list, id) => { if (!list.includes(id)) list.push(id); };

// ---------- the tip shown on the map ----------
// One suggestion at a time, most urgent first. loc is the place to go, or null.
function nextTip(G, p) {
  const s = goalStatus(G, p);
  const short = g => s.now[g] < s.target[g];
  const job = JOBS[p.job];
  const studying = Object.keys(PATHS).find(id => enrolled(p, id));
  const better = Object.keys(JOBS).filter(id => !jobBlock(G, p, id) && JOBS[id].wage > job.wage + 2 && canDress(p, id)).sort((a, b) => JOBS[b].wage - JOBS[a].wage)[0];
  const course = Object.keys(PATHS).find(id => !eduDone(p, id) && p.edu[id]) || 'certificate';
  if (s.done) {
    const safe = s.now.money - weeklyBill(G, p) >= s.target.money && s.now.wellbeing + weekWellbeing(p) >= s.target.wellbeing;
    return { loc: null, text: safe ? 'You are at all four goals, with enough to spare. End the week to finish!' : 'You are at all four goals, but this week\'s bills and stress would drop you below. Get a little more first.' };
  }
  if (p.hours < 4) return { loc: null, text: 'Almost out of time. End the week when you are ready.' };
  if (!p.food && p.cash >= foodPrice(G, p, FOOD.price)) return { loc: 'walmart', text: 'You have no food for this week. Buy groceries, or delivery will cost you more.' };
  if (dressBlock(p, p.job)) return { loc: 'clothes', text: `You can't work until you own ${dressName(job.dress)}.` };
  if (p.wb < 40) return { loc: 'rec', text: 'Your Wellbeing is low, so you lose hours next week. Do something nice.' };
  if (better) return { loc: 'jobs', text: `You can get a better job today: ${JOBS[better].name.toLowerCase()}, ${cash$(wageFor(G, p, better))} an hour.` };
  if (short('education') && !studying && !enrolBlock(p, course)) return { loc: 'campus', text: 'Start a course. Courses fill your Education goal and unlock better jobs.' };
  if (studying && p.studies < 2) return { loc: PATHS[studying].loc, text: `Study your ${PATHS[studying].name.toLowerCase()} to finish it sooner.` };
  if (p.shifts < 4) return { loc: p.job === 'gig' ? 'home' : job.loc, text: p.job === 'gig' ? 'Earn some money: drive for Uber from Home.' : `Earn some money: work a shift as ${job.name.toLowerCase()}.` };
  if (p.cash > 1500) return { loc: 'bank', text: 'You have spare cash. Investing it can grow your Money goal.' };
  if (short('wellbeing')) return { loc: 'rec', text: 'Good week. Spend the rest of it on your Wellbeing.' };
  return { loc: null, text: 'Good week. Do whatever you like, then end it.' };
}

// ---------- AI players ----------
// Each AI follows one career plan. aiStep does one thing at a time so the screen can show it.

const PLANS = {
  trades:  { jobs: ['apprentice', 'electrician'], paths: ['trades'] },
  nurse:   { jobs: ['nurse'], paths: ['college', 'certificate'] },
  rn:      { jobs: ['rn'], paths: ['university'] },
  tech:    { jobs: ['developer', 'itmanager'], paths: ['university', 'management'] },
  retail:  { jobs: ['retail', 'supervisor', 'manager'], paths: ['management', 'certificate'] },
  office:  { jobs: ['teller', 'admin', 'bookkeeper'], paths: ['certificate'] },
  fashion: { jobs: ['sales', 'stylist', 'buyer'], paths: ['management'] },
  casino:  { jobs: ['dealer', 'pitboss'], paths: ['ticket', 'management'] },
  fitness: { jobs: ['lifeguard', 'trainer', 'director'], paths: ['ticket', 'management'] },
  finance: { jobs: ['teller', 'advisor'], paths: ['university'] },
  teacher: { jobs: ['teacher'], paths: ['university'] },
};

function choosePlan(G, p) {
  const taken = G.players.map(q => q.plan).filter(Boolean);
  const target = targetsFor(p.goals);
  const reach = id => {
    const top = PLANS[id].jobs[PLANS[id].jobs.length - 1];
    return JOBS[top].status + RULES.maxExperience + RULES.maxNetwork >= target.career;
  };
  const eduGap = id => Math.abs(target.education - PLANS[id].paths.reduce((s, x) => s + PATHS[x].points, 0));
  const good = Object.keys(PLANS).filter(id => reach(id) && !taken.includes(id));
  const ranked = (good.length ? good : ['rn']).map(id => ({ id, gap: eduGap(id) + between(0, 30) }));
  p.plan = ranked.sort((a, b) => a.gap - b.gap)[0].id;
}

// The next thing this AI wants: { loc, id }. Returns null when the week is over.
function aiWant(G, p) {
  const s = goalStatus(G, p);
  const short = g => s.now[g] < s.target[g];
  const othersDone = !short('money') && !short('career') && !short('education');
  const drain = RULES.weeklyDrain - HOMES[p.home].wb - (perk(p) === 'calm' ? PERKS.calmWb : 0) + (p.food ? 0 : 4);
  const wbGoal = othersDone ? s.target.wellbeing + 1 : Math.min(s.target.wellbeing, 52);
  const wants = [];

  if (p.food === 0) wants.push(['walmart', p.cash >= foodPrice(G, p, FOOD.bulkPrice) + 150 ? 'bulk' : 'food']);
  if (dressBlock(p, p.job)) wants.push(...aiClothes(p, JOBS[p.job].dress));
  const job = aiJob(G, p);
  if (job) wants.push(['jobs', `apply:${job}`]);
  if (!p.items.fridge && p.cash > 650 && G.week < 14) wants.push(['walmart', 'item:fridge']);
  if (p.debt > 0 && p.cash > 450) wants.push(['bank', 'paydebt']);
  if (p.cash > 900 && !p.items.coffee && G.week < 12) wants.push(['walmart', 'item:coffee']);
  if (perk(p) === 'hustle' && p.cash > 900 && G.week % 3 === 0 && !p.did.casino) wants.push(['casino', 'roulette:red']);
  if (p.cash > 1300 && !p.items.ebike && G.week < 10 && perk(p) !== 'travel') wants.push(['walmart', 'item:ebike']);
  if (p.cash > 2500) wants.push(['bank', perk(p) === 'hustle' && rand() < 0.4 ? 'buyall:crypto' : 'buyall:index']);
  if (p.wb - drain < wbGoal) wants.push(...aiFun(G, p));
  const course = short('education') || needsPath(p) ? aiCourse(G, p) : null;
  if (course && p.studies < (p.cash < 250 ? 2 : 4)) wants.push(course);
  if (short('career') && p.network < RULES.maxNetwork && !p.did.network && s.pct.career > 0.6) wants.push(['jobs', 'network']);
  const work = p.job === 'gig' ? ['home', 'work:gig'] : [JOBS[p.job].remote && p.items.laptop ? 'home' : JOBS[p.job].loc, `work:${p.job}`];
  if (p.raiseHours >= 60 && p.raise < 6 && p.loc === JOBS[p.job].loc) wants.push([p.loc, 'raise']);
  if (perk(p) === 'hustle' && p.hustle < 5) wants.push(['home', 'hustle']);
  if (p.shifts < 5) wants.push(work);
  if (course && p.studies < 5) wants.push(course);
  if (p.wb - drain < s.target.wellbeing + 1) wants.push(...aiFun(G, p));
  if ((p.wb > 60 && p.shifts < 6) || (perk(p) === 'overtime' && p.wb > 40 && p.shifts < 7)) wants.push(work);
  wants.push(['home', 'work:gig']);
  return wants;
}

const aiClothes = (p, level) => (level === 1 && p.cash < 250 ? [['walmart', 'cheapclothes']] : [['clothes', `wear:${OUTFITS[level - 1]}`]]);
const canDress = (p, jobId) => !dressBlock(p, jobId) || p.cash >= CLOTHES[OUTFITS[JOBS[jobId].dress - 1]].price + 60;

const needsPath = p => PLANS[p.plan].paths.some(id => !eduDone(p, id) && PLANS[p.plan].jobs.some(j => (JOBS[j].needs || []).includes(id) || JOBS[j].enrolled === id));

function aiFun(G, p) {
  return Object.keys(FUN).filter(id => funGain(p, id) > 3 && (FUN[id].cost < 100 || p.cash > 700))
    .map(id => ({ id, value: funGain(p, id) / (FUN[id].hours + travelHours(G, p, FUN[id].loc)) }))
    .sort((a, b) => b.value - a.value).map(x => [FUN[x.id].loc, `fun:${x.id}`]);
}

function aiJob(G, p) {
  const plan = PLANS[p.plan];
  const mine = plan.jobs.indexOf(p.job);
  const planned = [...plan.jobs].reverse().find(id => jobBlock(G, p, id) === '' && canDress(p, id));
  if (planned && plan.jobs.indexOf(planned) > mine) return planned;
  if (mine >= 0) return null;
  const best = Object.keys(JOBS).filter(id => id !== 'gig' && jobBlock(G, p, id) === '' && canDress(p, id)).sort((a, b) => JOBS[b].wage - JOBS[a].wage)[0];
  return best && JOBS[best].wage > JOBS[p.job].wage + 1 ? best : null;
}

function aiCourse(G, p) {
  const gap = targetsFor(p.goals).education - eduPoints(p);
  const extra = Object.keys(PATHS).filter(id => !PLANS[p.plan].paths.includes(id) && id !== 'trades' && !eduDone(p, id));
  const size = id => PATHS[id].hours * PATHS[id].stages;
  const enough = extra.filter(id => PATHS[id].points >= gap).sort((a, b) => size(a) - size(b));
  const started = extra.filter(id => p.edu[id]);
  const id = [...PLANS[p.plan].paths, ...started, ...enough, ...extra].find(x => !eduDone(p, x));
  if (!id || enrolBlock(p, id)) return null; // apprentices have to go and work first
  if (enrolled(p, id)) return [PATHS[id].loc, `study:${id}`];
  if (p.cash >= tuition(G, id) + 350) return [PATHS[id].loc, `enrol:${id}`];
  return PATHS[id].loan ? [PATHS[id].loc, `loan:${id}`] : null;
}

// Does one AI step. Returns { type, text } or null when the AI is out of ideas or time.
function aiStep(G) {
  const p = current(G);
  for (const [loc, id] of aiWant(G, p)) {
    const trip = travelHours(G, p, loc);
    const home = p.loc;
    if (trip > p.hours) continue;
    p.loc = loc;             // peek at what is possible there
    p.hours -= trip;
    const action = actionsHere(G).find(a => a.id === id);
    p.loc = home;
    p.hours += trip;
    if (!action || action.block) continue;
    if (trip) { travel(G, loc); return { type: 'travel', text: `Heads to ${LOCATIONS[loc].name}` }; }
    if (loc === 'casino' && id.startsWith('roulette')) p.did.casino = 1;
    return { type: 'action', text: `${action.label}. ${doAction(G, id)}` };
  }
  return null;
}

function aiEvent(G) {
  const p = current(G);
  const choices = PERSONAL.find(e => e.id === G.event.id).choices;
  const broke = p.cash < 200;
  const cheap = choices.findIndex(c => !c.cash || c.cash > -50);
  chooseEvent(G, broke && cheap >= 0 ? cheap : Math.floor(rand() * choices.length));
}
