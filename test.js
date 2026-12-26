// Plays AI-only games and checks the rules. Run with: node test.js [number of games] [characters|careers|goals|rivals]
const fs = require('fs');
const path = require('path');
const vm = require('vm');
['data.js', 'game.js'].forEach(f => vm.runInThisContext(fs.readFileSync(path.join(__dirname, f), 'utf8'), f));

const GAMES = Number(process.argv[2]) || 100;
const ONLY = process.argv[3]; // run one suite, or all of them if left out

// Repeatable random numbers, so a bug can be replayed from its game number.
function seed(n) {
  let s = n * 2654435761 >>> 0;
  rand = () => { s = s + 0x6D2B79F5 >>> 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}

function check(G, where) {
  G.players.forEach(p => {
    const bad = ['cash', 'debt', 'loan', 'wb', 'hours', 'index', 'crypto', 'food'].find(k => !Number.isFinite(p[k]) || p[k] < -0.001);
    if (bad) throw new Error(`${where}: ${p.name} has ${bad} = ${p[bad]}`);
    if (p.wb > 100 || p.food > foodRoom(p)) throw new Error(`${where}: ${p.name} over a limit`);
  });
  G.players.forEach(p => OUTFITS.forEach(id => { if (!(p.clothes[id] >= 0 && p.clothes[id] <= CLOTHES[id].weeks)) throw new Error(`${where}: ${p.name} has odd ${id} clothes: ${p.clothes[id]}`); }));
  Object.keys(JOBS).forEach(j => { if (seatsLeft(G, j) < 0) throw new Error(`${where}: too many people hired as ${j}`); });
}

function playGame(seats, plans) {
  const G = newGame(seats);
  if (plans) G.players.forEach((p, i) => { p.plan = plans[i]; });
  let guard = 0;
  while (G.phase !== 'over') {
    if (++guard > 20000) throw new Error('game never ended');
    if (G.phase === 'news' || G.phase === 'pass') startTurn(G);
    else if (G.phase === 'event') { aiEvent(G); G.phase = 'turn'; }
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
function checkRules() {
  seed(1);
  const G = newGame([seat('manny', GOAL_SETS.balanced)]);
  startTurn(G);
  G.phase = 'turn';
  const p = current(G);
  const can = id => { const a = actionsHere(G).find(x => x.id === id); return !!a && !a.block; };
  p.cash = 5000;

  p.loc = 'walmart';
  p.food = 1;
  rule('no fridge means one week of food', !can('food') && !can('bulk') && !can('item:freezer'));
  doAction(G, 'item:fridge');
  rule('a fridge allows bulk shopping', can('bulk') && doAction(G, 'bulk') && p.food === 4 && !can('food'));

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
  console.log('Rules: all fine');
}
checkRules();

// 1. Normal rivals. 2. Same goals, different careers. 3. Same everything, different goals. 4. Same goals, different characters.
tally('Characters', GAMES, () => {
  const chars = shuffle(humans).slice(0, 4);
  return { G: playGame(chars.map(c => seat(c, GOAL_SETS.balanced))), labels: chars };
});
tally('Careers', GAMES, () => {
  const plans = shuffle(Object.keys(PLANS)).slice(0, 4);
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
