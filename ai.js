// RENT'S DUE: how the computer players think. They use the same actions as people.
// Each AI follows one career plan. aiStep does one thing at a time so the screen can show it.

const PLANS = {
  trades:  { jobs: ['apprentice', 'electrician'], paths: ['trades'], long: { jobs: ['masterelec', 'contractor'], paths: ['masterlicence', 'management'] } },
  nurse:   { jobs: ['nurse'], paths: ['college', 'certificate'], long: { jobs: ['hospdirector'], paths: ['management', 'mba'] } },
  rn:      { jobs: ['rn'], paths: ['university'], long: { jobs: ['nursepract', 'pharmacist'], paths: ['masters'] } },
  tech:    { jobs: ['developer', 'itmanager'], paths: ['university', 'management'], long: { jobs: ['seniordev', 'datascientist', 'cto'], paths: ['masters'] } },
  retail:  { jobs: ['retail', 'supervisor', 'manager'], paths: ['management', 'certificate'], long: { jobs: ['regional', 'retailexec'], paths: ['mba'] } },
  office:  { jobs: ['teller', 'admin', 'bookkeeper'], paths: ['certificate'], long: { jobs: ['accountant', 'controller', 'cfo'], paths: ['cpa', 'management'] } },
  fashion: { jobs: ['sales', 'stylist', 'buyer'], paths: ['management'], long: { jobs: ['designer', 'brand'], paths: ['mba'] } },
  casino:  { jobs: ['dealer', 'pitboss'], paths: ['ticket', 'management'], long: { jobs: ['casinogm', 'casinoexec'], paths: ['mba'] } },
  fitness: { jobs: ['lifeguard', 'trainer', 'director'], paths: ['ticket', 'management'], long: { jobs: ['clubmanager', 'clubpresident'], paths: ['mba'] } },
  finance: { jobs: ['teller', 'advisor'], paths: ['university'], long: { jobs: ['branch', 'banker'], paths: ['masters'] } },
  teacher: { jobs: ['teacher'], paths: ['university'], long: { jobs: ['principal', 'professor', 'dean'], paths: ['masters', 'phd'] } },
  cafe:    { jobs: ['barista', 'cook', 'shiftlead', 'cafemanager'], paths: ['management'], long: { jobs: ['franchise'], paths: ['mba'] } },
  property:{ jobs: ['leasing', 'property'], paths: ['certificate'], long: { jobs: ['realestate'], paths: ['management', 'mba'] } },
  doctor:  { jobs: ['rn'], paths: ['university'], long: { jobs: ['doctor', 'surgeon'], paths: ['medical'] }, big: true },
};

// The jobs and courses of one plan, for this length of game.
const planFor = (G, id) => { const plan = PLANS[id]; return G.length !== 'medium' ? { jobs: [...plan.jobs, ...plan.long.jobs], paths: [...plan.paths, ...plan.long.paths] } : plan; };

function choosePlan(G, p) {
  const taken = G.players.map(q => q.plan).filter(Boolean);
  const target = targetsFor(p.goals, p.length);
  const reach = id => {
    const top = planFor(G, id).jobs.slice(-1)[0];
    return JOBS[top].status + (RULES.maxExperience + RULES.maxNetwork) * scaleOf(p) >= target.career;
  };
  const eduGap = id => Math.abs(target.education - planFor(G, id).paths.reduce((s, x) => s + PATHS[x].points, 0));
  const good = listFor(G, PLANS).map(([id]) => id).filter(id => reach(id) && !taken.includes(id));
  const ranked = (good.length ? good : ['rn']).map(id => ({ id, gap: (G.length !== 'medium' ? Math.min(eduGap(id), 15) : eduGap(id)) + between(0, 30) }));
  p.plan = ranked.sort((a, b) => a.gap - b.gap)[0].id;
}

// The next thing this AI wants: { loc, id }. Returns null when the week is over.
function aiWant(G, p) {
  const s = goalStatus(G, p);
  const short = g => s.now[g] < s.target[g];
  const othersDone = !short('money') && !short('career') && !short('education');
  const drain = -weekWellbeing(p);
  const wbGoal = othersDone ? s.target.wellbeing + 1 : Math.min(s.target.wellbeing, 45);
  const wants = [];

  if (p.food === 0) wants.push(['walmart', p.cash >= foodPrice(G, p, FOOD.bulkPrice) + 150 ? 'bulk' : 'food'], ['walmart', 'food'], ['tims', 'meals']);
  if (dressBlock(p, p.job)) wants.push(...aiClothes(p, JOBS[p.job].dress));
  const job = aiJob(G, p);
  if (job) wants.push(['jobs', `apply:${job}`]);
  // Tuition has to be paid up front, so it comes before gadgets.
  const next = needsPath(G, p) && planFor(G, p.plan).paths.find(id => !eduDone(p, id));
  const saving = next && !enrolled(p, next) && !enrolBlock(p, next) ? tuition(G, p, next) : 0;
  if (!p.items.fridge && p.cash > 650 + saving && G.week < 14 * scaleOf(p)) wants.push(['tech', 'item:fridge']);
  if (p.debt > 0 && p.cash > 450) wants.push(['bank', 'paydebt']);
  if (p.cash > 900 + saving && !p.items.coffee && G.week < 12 * scaleOf(p)) wants.push(['tech', 'item:coffee']);
  const reckless = perk(p) === 'hustle' && G.length === 'medium'; // Chad calms down when there is more to lose
  if (reckless && p.cash > 900 && G.week % 5 === 0 && !p.did.casino) wants.push(['casino', 'roulette:red']);
  if (reckless) { p.wager = 2; wants.push(...aiCrime(G, p, 1, 'careful')); }
  if (!p.items.safe && p.cash > 1100 + saving && G.week < 11 * scaleOf(p)) wants.push(['tech', 'item:safe']);
  if (G.length !== 'medium') wants.push(...aiLuxury(G, p, saving));
  if (G.length === 'unlimited') wants.push(...aiTreasure(G, p));
  wants.push(...aiAwards(G, p, saving));
  const ride = aiRide(G, p, saving);
  if (ride) wants.push(['rides', `ride:${ride}`]);
  wants.push(...aiInvest(G, p, saving));
  if (p.wb - drain < wbGoal) wants.push(...aiFun(G, p));
  const course = short('education') || needsPath(G, p) ? aiCourse(G, p) : null;
  if (course && p.studies < (p.cash < 250 ? 2 : 4)) wants.push(course);
  if (short('career') && p.network < maxNetwork(p) && !p.did.network && s.pct.career > 0.6) wants.push(['jobs', 'network']);
  const work = p.job === 'gig' ? ['home', 'work:gig'] : [JOBS[p.job].remote && p.items.laptop ? 'home' : JOBS[p.job].loc, `work:${p.job}`];
  if (p.raiseHours >= RAISE.workFirst && p.raise < RAISE.most && p.loc === JOBS[p.job].loc) wants.push([p.loc, 'raise']);
  if (perk(p) === 'hustle' && p.hustle < 5) wants.push(['home', 'hustle']);
  if (p.shifts < 5) wants.push(work);
  if (course && p.studies < 5) wants.push(course);
  if (p.wb - drain < s.target.wellbeing + 1) wants.push(...aiFun(G, p));
  if ((p.wb > 60 && p.shifts < 6) || (perk(p) === 'overtime' && p.wb > 40 && p.shifts < 7)) wants.push(work);
  wants.push(['home', 'work:gig']);
  return wants;
}

// Chad does one careful job a week and slowly buys the equipment.
function aiCrime(G, p, jobs, style) {
  const next = ALLEY.levels.filter(level => !level.big || p.length !== 'medium')[p.gear];
  if (next && p.cash > todays(G, next.price) + 400) return [['alley', `gear:${p.gear}`]];
  return p.gear && (p.did.crime || 0) < jobs && p.hours > 20 ? [['alley', `crime:${p.gear - 1}:${style}`]] : [];
}

// Trade up when it can be paid for easily and there is enough game left to enjoy it.
function aiRide(G, p, saving) {
  const pace = scaleOf(p);
  if (G.week > 11 * pace) return null;
  const order = Object.keys(RIDES).filter(id => id !== 'motorcycle');
  const best = order.filter(id => p.cash > todays(G, RIDES[id].price) - tradeIn(G, p) + 450 + saving && G.week < (5 + order.indexOf(id) * 3) * pace).pop();
  return best && order.indexOf(best) > order.indexOf(p.ride) ? best : null;
}

// Mostly the index fund. Chad believes every rumour he hears.
function aiInvest(G, p, saving) {
  const wants = [];
  if (G.length === 'unlimited' && aiTreasure(G, p).length) return wants; // saving up for something silly
  const tips = G.gossip.filter(g => g.smart);
  const bad = tips.find(g => !g.up && held(G, p, g.stock) > 200);
  if (bad) wants.push(['bank', `sell:${bad.stock}`]);
  if (p.cash < 2000 + saving) return wants;
  const good = G.gossip.find(g => g.up);
  // The best calm share that a whole pile of spare cash can buy.
  const calm = Object.keys(G.market).filter(id => STOCKS[id].risk === 'Low risk' && !tips.some(g => g.stock === id && !g.up) && G.market[id].price < (p.cash - RULES.keepBack) / 2).sort((a, b) => STOCKS[b].drift - STOCKS[a].drift);
  wants.push(['bank', `buyall:${good && perk(p) === 'hustle' && G.length === 'medium' ? good.stock : calm[0]}`]);
  return wants;
}

const aiClothes = (p, level) => (level === 1 && p.cash < 250 ? [['walmart', 'cheapclothes']] : [['clothes', `wear:${OUTFITS[level - 1]}`]]);
const canDress = (G, p, jobId) => !dressBlock(p, jobId) || p.cash >= todays(G, CLOTHES[OUTFITS[JOBS[jobId].dress - 1]].price) + 60;

// Does the plan still need a course, either for a job or on the way to a course for a job?
function needsPath(G, p) {
  const plan = planFor(G, p.plan), wanted = new Set(plan.jobs.flatMap(j => [...(JOBS[j].needs || []), JOBS[j].enrolled]));
  plan.paths.forEach(id => { if (wanted.has(id) && PATHS[id].after) wanted.add(PATHS[id].after); });
  return plan.paths.some(id => !eduDone(p, id) && wanted.has(id));
}

// Rich computer players can't resist either. They sell shares for something they can easily afford.
function aiTreasure(G, p) {
  const next = Object.entries(TREASURES).filter(([id, t]) => !p.items[id] && inGame(G, LOCATIONS[t.shop])).sort((x, y) => x[1].price - y[1].price)[0];
  if (!next || netWorth(G, p) < next[1].price * 2) return [];
  if (p.cash >= next[1].price) return [[next[1].shop, `treasure:${next[0]}`]];
  const biggest = Object.keys(G.market).sort((x, y) => held(G, p, y) - held(G, p, x))[0];
  return [['bank', `sell:${biggest}`]];
}

// Long games leave time for nicer things: gadgets that save hours, then a better home.
function aiLuxury(G, p, saving) {
  const wants = [];
  if (!p.items.robotvac && p.cash > 1900 + saving && G.week < 34) wants.push(['tech', 'item:robotvac']);
  if (p.home === 'room' && p.cash > 1500 + saving) wants.push(['housing', 'move:apt']);
  else if (p.home === 'apt' && p.cash > 3000 + saving && JOBS[p.job].wage >= 55) wants.push(['housing', 'move:condo']);
  return wants;
}

// Prizes nobody has won yet that are worth a small detour: things for the home, and movies.
function aiAwards(G, p, saving) {
  const open = id => G.awards && !G.awards[id], wants = [];
  const missing = listFor(G, ITEMS).filter(([id, item]) => !p.items[id] && (!item.needs || p.items[item.needs])).sort((a, b) => a[1].price - b[1].price)[0];
  if (open('comforts') && missing && p.cash > todays(G, missing[1].price) + 1200 + saving) wants.push([missing[1].shop, `item:${missing[0]}`]);
  if (open('films') && p.shifts >= 3 && p.wb < 75 && p.cash > 300) ['blockbuster', 'matinee'].filter(id => !p.did[id]).forEach(id => wants.push(['cinema', `fun:${id}`]));
  return wants;
}

function aiFun(G, p) {
  return Object.keys(FUN).filter(id => funGain(p, id) > 3 && (FUN[id].cost < 100 || p.cash > 700))
    .map(id => ({ id, value: funGain(p, id) / (FUN[id].hours + travelHours(G, p, FUN[id].loc)) }))
    .sort((a, b) => b.value - a.value).map(x => [FUN[x.id].loc, `fun:${x.id}`]);
}

function aiJob(G, p) {
  const plan = planFor(G, p.plan);
  const mine = plan.jobs.indexOf(p.job);
  const planned = [...plan.jobs].reverse().find(id => jobBlock(G, p, id) === '' && canDress(G, p, id));
  if (planned && plan.jobs.indexOf(planned) > mine) return planned;
  if (mine >= 0) return null;
  const best = listFor(G, JOBS).map(([id]) => id).filter(id => id !== 'gig' && jobBlock(G, p, id) === '' && canDress(G, p, id)).sort((a, b) => JOBS[b].wage - JOBS[a].wage)[0];
  return best && JOBS[best].wage > JOBS[p.job].wage + 1 ? best : null;
}

function aiCourse(G, p) {
  const mine = planFor(G, p.plan).paths;
  const gap = targetsFor(p.goals, p.length).education - eduPoints(p);
  const extra = listFor(G, PATHS).map(([id]) => id).filter(id => !mine.includes(id) && id !== 'trades' && !eduDone(p, id) && (!PATHS[id].after || eduDone(p, PATHS[id].after)));
  const size = id => PATHS[id].hours * PATHS[id].stages;
  const enough = extra.filter(id => PATHS[id].points >= gap).sort((a, b) => size(a) - size(b));
  const started = extra.filter(id => p.edu[id]);
  const id = [...mine, ...started, ...enough, ...extra].find(x => !eduDone(p, x));
  if (!id || enrolBlock(p, id)) return null; // apprentices have to go and work first
  if (enrolled(p, id)) return [PATHS[id].loc, `study:${id}`];
  if (p.cash >= tuition(G, p, id) + 200) return [PATHS[id].loc, `enrol:${id}`];
  return null;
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
    if (trip) { travel(G, loc); return { type: 'travel', text: mugging(G, p) || `Heads to ${LOCATIONS[loc].name}` }; }
    if (loc === 'casino' && id.startsWith('roulette')) p.did.casino = 1;
    return { type: 'action', text: `${action.label}. ${doAction(G, id)}` };
  }
  return null;
}

function aiEvent(G) {
  const p = current(G), event = popup(G);
  if (G.event.kind) { chooseEvent(G, aiAnswer(G, p, event)); return; }
  const broke = p.cash < 200;
  const cheap = event.choices.findIndex(c => !c.cash || c.cash > -50);
  chooseEvent(G, broke && cheap >= 0 ? cheap : Math.floor(rand() * event.choices.length));
}

// How well this player would probably do at a dare.
const dareGuess = (G, p, topic) => ({
  worth: invested(G, p) * 0.03 + wageFor(G, p, p.job) * 25, earned: wageFor(G, p, p.job) * (p.shifts + 2),
  studied: Object.keys(PATHS).some(id => enrolled(p, id)) ? 12 + p.studies : p.studies, fun: 100 - p.wb,
}[topic]);
const likesDare = (G, p, rival, topic) => dareGuess(G, p, topic) > dareGuess(G, rival, topic) * between(0.8, 1.2);

// Which button an AI presses. Saying no is always the last one, except for taxes.
function aiAnswer(G, p, event) {
  const { kind, id, tier, topic, bet } = G.event, no = event.choices.length - 1, spare = p.cash - weeklyBill(G, p);
  const yes = ok => (ok && !event.choices[0].block ? 0 : no);
  if (kind === 'tax') return perk(p) === 'hustle' || rand() < 0.3 ? 1 : 0;
  if (kind === 'dared') { const dare = G.bets.find(b => b.id === bet); return likesDare(G, p, G.players[dare.by], dare.topic) ? 0 : 1; }
  if (kind === 'dare') { const at = G.players.filter(q => q !== p).findIndex(q => likesDare(G, p, q, topic)); return at < 0 ? no : at; }
  if (kind === 'lottery') return yes(spare > 300 && rand() < 0.6);
  if (kind === 'box') return yes(spare > BOXES[tier - 1].price * 5 && rand() < 0.5);
  if (kind === 'cousin') return yes(spare > COUSIN.ask[Math.min(p.cousin, COUSIN.ask.length - 1)] * 5 && rand() < 0.5);
  const offer = OFFERS[id].tiers[tier - 1];
  if (id === 'card') return yes(p.debt > 300 && spare > offer.price * 10);
  return yes(spare > offer.price * (OFFERS[id].once ? 3 : 10) && (id !== 'insurance' || rand() < 0.5));
}
