// RENT'S DUE: screens and clicks. Reads the game object G and calls the rules in game.js.
const SAVE = 'rentsdue-save-2'; // change the number when old saves stop working
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const wait = ms => new Promise(done => setTimeout(done, ms));
const WEEKEND_KEYS = [['Q', 'A'], ['R', 'F'], ['U', 'J'], ['P', 'L']];

let G = null;
let seats = null;          // the new-game form
let sureToEnd = false;     // second click on "End week"
let skipAI = false;
let aiBusy = false;
let paused = false;         // the menu is open
let tipsOn = localStorage.getItem('rentsdue-tips') !== '0';
let helpBack = null;        // where "Got it" goes after the how-to-play screen

// ---------- saving ----------
function save() {
  try { localStorage.setItem(SAVE, JSON.stringify(G)); }
  catch (e) { toast('Could not save. Your browser storage may be full.', 'bad'); }
}
function loadSave() {
  try { return JSON.parse(localStorage.getItem(SAVE)); }
  catch (e) { return null; }
}

// ---------- small pieces ----------
const button = (act, label, cls = '', extra = '') => `<button class="btn ${cls}" data-act="${act}" ${extra}><span>${label}</span></button>`;
const humans = () => G.players.filter(p => !p.ai);
const person = p => `<span class="face" style="--c:${COLOURS[p.colour].hex}">${playerPortrait(p)}</span>`;
const wholePerson = p => `<svg class="whole" viewBox="0 0 120 240" aria-hidden="true"><ellipse cx="60" cy="232" rx="50" ry="8" fill="${INK}" opacity=".25"/>${person240(p.char, COLOURS[p.colour].hex, outfitOf(p))}</svg>`;
const possessive = name => `${esc(name)}${/s$/i.test(name) ? '\'' : '\'s'}`;
const chips = changes => changes.length ? `<p class="chips">${changes.map(c => `<b class="${c.good ? 'good' : 'bad'}">${c.label}</b>`).join('')}</p>` : '';
const nameTag = p => `${badge(p.colour)} ${esc(p.name)}`;
const goalText = (g, n) => (g === 'money' ? cash$(n) : Math.floor(n));

function toast(text, kind = 'good') {
  const el = $('toast');
  el.innerHTML = `<p class="${kind}">${esc(text)}</p>`;
  el.classList.remove('show');
  void el.offsetWidth; // restart the animation
  el.classList.add('show');
}

function showScreen(html, cls = '') {
  $('screen').className = `on ${cls}`;
  $('screen').innerHTML = html;
  const focus = $('screen').querySelector('[data-focus]');
  if (focus) focus.focus({ preventScroll: true });
  $('toast').classList.remove('show');
}
function hideScreen() { $('screen').className = ''; $('screen').innerHTML = ''; }

// ---------- main draw ----------
function render() {
  if (!G) { drawTitle(); return; }
  save();
  $('game').hidden = false;
  if (!$('map').firstChild) { $('map').innerHTML = mapSVG(); fitLabels(); }
  drawTop();
  drawTokens();
  drawHud();
  drawSide();
  drawTip();
  const p = current(G);
  if (G.phase !== 'turn' || p.ai) closePanel();
  const watching = p && p.ai && ['pass', 'event', 'turn', 'receipt'].includes(G.phase);
  $('caption').hidden = !watching;
  if (watching) { hideScreen(); runAI(); return; }
  const screens = { news: drawNews, pass: drawPass, event: drawEvent, receipt: drawReceipt, weekend: drawWeekend, over: drawOver };
  if (screens[G.phase]) screens[G.phase](p);
  else hideScreen();
}

function drawTop() {
  const p = current(G) || G.players[0];
  const live = ['turn', 'event', 'receipt', 'pass'].includes(G.phase);
  const hours = G.phase === 'pass' ? weekHours(p) : p.hours;
  setDaylight(live && G.phase !== 'pass' ? hours / weekHours(p) : 1);
  const ticks = Array.from({ length: 12 }, (_, i) => `<i style="--f:${clamp((hours - i * 5) / 5, 0, 1)}"></i>`).join('');
  $('top').innerHTML = `<strong class="logo">Rent's Due</strong><span class="week">Week ${G.week} of ${RULES.lastWeek}</span>
    ${live ? `<span class="whose" style="--c:${COLOURS[p.colour].hex}">${badge(p.colour, 34)}<b>${possessive(p.name)} turn</b></span>
    <span class="clock" role="img" aria-label="${hours} hours left"><span class="ticks">${ticks}</span><b>${hours} hours left</b></span>` : '<span class="whose"></span>'}
    <button class="iconbtn" data-act="mute" aria-label="${muted ? 'Turn sound on' : 'Turn sound off'}" title="${muted ? 'Turn sound on' : 'Turn sound off'}">${icon(muted ? 'mute' : 'sound')}</button>
    <button class="iconbtn wide" data-act="menu">Menu</button>`;
}

// The town goes from morning to night as the hours run out.
function setDaylight(left) {
  $('map').style.setProperty('--dusk', clamp(1 - Math.abs(left - 0.38) / 0.3, 0, 1).toFixed(2));
  $('map').style.setProperty('--night', clamp((0.42 - left) / 0.42, 0, 1).toFixed(2));
}

function drawTokens() {
  const layer = $('tokens');
  if (layer.children.length !== G.players.length) layer.innerHTML = G.players.map(p => `<g class="token" data-id="${p.id}"><g class="bob"></g></g>`).join('');
  const p = current(G);
  G.players.forEach((q, i) => {
    const l = LOCATIONS[q.loc];
    const here = G.players.filter(x => x.loc === q.loc);
    const el = layer.children[i];
    const look = `${q.char}${q.colour}${outfitOf(q)}`;
    if (el.dataset.look !== look) { el.firstChild.innerHTML = mapFigure(q); el.dataset.look = look; }
    el.style.transform = `translate(${l.x + (here.indexOf(q) - (here.length - 1) / 2) * 37}px, ${l.y + 43}px)`;
    el.classList.toggle('active', !!p && q.id === p.id && G.phase === 'turn');
  });
  const mine = p && G.phase === 'turn' && !p.ai;
  const tip = mine && tipsOn ? nextTip(G, p).loc : null;
  document.querySelectorAll('.label').forEach(el => {
    const id = el.dataset.loc;
    const h = mine ? travelHours(G, p, id) : 0;
    el.querySelector('.hours').textContent = mine ? (h ? `${h} h` : 'here') : '';
    el.classList.toggle('blank', !mine);
    el.classList.toggle('here', !!mine && !h);
    el.classList.toggle('far', !!mine && h > p.hours);
    el.classList.toggle('mywork', !!mine && JOBS[p.job].loc === id);
    el.classList.toggle('tip', id === tip && p.loc !== id);
    el.setAttribute('aria-label', `${LOCATIONS[id].name}: ${LOCATIONS[id].does}${h ? `, ${h} hours away` : ''}`);
  });
}

function drawTip() {
  const p = current(G);
  const mine = p && G.phase === 'turn' && !p.ai;
  $('tip').hidden = !tipsOn;
  $('tip').innerHTML = `${icon('bulb')}<p>${mine ? `<b>Tip:</b> ${nextTip(G, p).text}` : p && p.ai ? `${esc(p.name)} is taking a turn.` : 'Click a building to travel there.'}</p>`;
}

function drawHud() {
  const p = current(G) || G.players[0];
  const s = goalStatus(G, p);
  const wear = wearing(p);
  const weeks = wear ? weeksLeft(p, wear) : 0;
  const plural = n => `${n} week${n === 1 ? '' : 's'}`;
  const facts = [['money', 'Cash', cash$(p.cash)], ['bills', 'Bills this week', cash$(weeklyBill(G, p)), p.cash < weeklyBill(G, p) ? 'bad' : ''], ['food', 'Food', p.food ? plural(p.food) : 'None!', p.food ? '' : 'bad'],
    ['clothes', wear ? CLOTHES[wear].name : 'Clothes', wear ? `${plural(weeks)} left` : 'None!', dressBlock(p, p.job) || weeks <= 1 ? 'bad' : ''], ['career', JOBS[p.job].name, `${cash$(wageFor(G, p, p.job))}/h`],
    p.debt ? ['card', 'Card debt', cash$(p.debt), 'bad'] : null, p.loan ? ['education', 'Student loan', cash$(p.loan)] : null].filter(Boolean);
  const goals = GOALS.map(g => `<div class="goal ${g}">${icon(g)}<div><span>${GOAL_NAMES[g]}</span><b>${goalText(g, s.now[g])} <small>of ${goalText(g, s.target[g])}</small></b><div class="bar"><i style="width:${s.pct[g] * 100}%"></i></div></div></div>`).join('');
  $('hud').innerHTML = `${person(p)}<div class="facts">${facts.map(([i, k, v, c]) => `<span class="fact ${c || ''}">${icon(i)}<span>${k}<b>${v}</b></span></span>`).join('')}</div>
    <div class="goals">${goals}</div>
    ${G.phase === 'turn' && !p.ai ? button('end', sureToEnd ? `Sure? ${p.hours} h unused` : 'End week', 'big end') : ''}`;
}

function drawSide() {
  const p = current(G);
  const cards = G.players.map(q => {
    const s = goalStatus(G, q);
    return `<article class="card ${p && q.id === p.id && !['news', 'weekend', 'over'].includes(G.phase) ? 'now' : ''}" style="--c:${COLOURS[q.colour].hex}">
      ${person(q)}<div class="who"><h2>${nameTag(q)}</h2><p>${JOBS[q.job].name}${q.ai ? ' (AI)' : ''}</p></div><b class="total">${Math.floor(s.overall * 100)}%</b>
      <div class="mini">${GOALS.map(g => `<span class="${g}" title="${GOAL_NAMES[g]}: ${goalText(g, s.now[g])} of ${goalText(g, s.target[g])}">${icon(g)}<i class="bar"><i style="width:${s.pct[g] * 100}%"></i></i><em>${s.pct[g] >= 1 ? 'Done' : `${Math.floor(s.pct[g] * 100)}%`}</em></span>`).join('')}</div></article>`;
  }).join('');
  const rumour = G.rumour ? HEADLINES.find(h => h.id === G.rumour).rumour : 'Nothing. Suspicious.';
  $('side').innerHTML = `${cards}<div class="rumour"><h2>Rumour for next week</h2><p>${rumour}</p></div>`;
}

// ---------- location panel ----------
function actionRow(a) {
  const tags = `${a.gain ? `<i class="gain">${a.gain}</i>` : ''}${a.cost ? `<i class="cost">${cash$(a.cost)}</i>` : ''}${a.hours ? `<i class="time">${icon('clock')}${a.hours} h</i>` : ''}`;
  const art = thumb(a.id, current(G));
  return `<button class="action ${art ? 'pic' : ''}" data-do="${a.id}" ${a.block ? 'disabled' : ''}>${art}<b>${esc(a.label)}</b><span class="tags">${tags}</span><small>${esc(a.note)}</small>${a.block ? `<small class="why">${esc(a.block)}</small>` : ''}</button>`;
}

function openPanel() {
  const p = current(G);
  const l = LOCATIONS[p.loc];
  const panel = $('panel');
  const same = !panel.hidden && panel.dataset.loc === p.loc;
  const line = same ? panel.dataset.line : pick(l.lines);
  const scroll = same ? panel.querySelector('.actions').scrollTop : 0;
  const wasOpen = same && !!panel.querySelector('details[open]');
  Object.assign(panel.dataset, { loc: p.loc, line });
  const groups = {};
  actionsHere(G).forEach(a => { (groups[a.group] = groups[a.group] || []).push(a); });
  const section = ([name, list]) => (name === LOCKED_JOBS
    ? `<details ${wasOpen ? 'open' : ''}><summary>${list.length} more jobs, and what each one needs</summary><div class="grid">${list.map(actionRow).join('')}</div></details>`
    : `<section><h2>${name}</h2><div class="grid">${list.map(actionRow).join('')}</div></section>`);
  const table = p.loc === 'casino' && G.casino;
  panel.innerHTML = `<div class="left ${p.loc}">${scene(G, p)}${table ? casinoTable(G.casino) : `<div class="clerk">${portrait(p.loc)}<p>${line}</p></div>`}${button('close', 'Back to map')}</div>
    <div class="actions"><header><h1>${l.name}</h1><p>${l.does}</p></header>${Object.entries(groups).sort((a, b) => (a[0] === LOCKED_JOBS) - (b[0] === LOCKED_JOBS)).map(section).join('')}</div>`;
  panel.hidden = false;
  panel.classList.toggle('fresh', !same);
  if (same) panel.querySelector('.actions').scrollTop = scroll;
}
function closePanel() { $('panel').hidden = true; }
// True, with a message, while a blackjack hand is still open.
function handOpen() {
  if (!G || !cardsLive(G)) return false;
  sfx('bad');
  toast('Finish your hand first: hit or stand.', 'bad');
  return true;
}

function goTo(id) {
  const p = current(G);
  if (!p || G.phase !== 'turn' || p.ai) return;
  if (p.loc !== id && handOpen()) return;
  sureToEnd = false;
  if (p.loc === id) { sfx('click'); openPanel(); return; }
  if (!travel(G, id)) { sfx('bad'); toast(`Not enough time to get to ${LOCATIONS[id].name}.`, 'bad'); return; }
  sfx('travel');
  closePanel();
  render();
  setTimeout(() => { if (G && G.phase === 'turn' && !current(G).ai && current(G).loc === id) openPanel(); }, 420);
}

const CASINO_MOVES = ['slots', 'roulette', 'cards', 'hit', 'stand'];
function act(id) {
  const message = doAction(G, id);
  if (message === null) return;
  sureToEnd = false;
  const kind = id.split(':')[0];
  const table = CASINO_MOVES.includes(kind) ? G.casino : null;
  if (table && !table.live) sfx(table.won ? 'win' : kind === 'slots' ? 'reels' : 'bad');
  else sfx({ work: 'coin', study: 'study', fun: 'good', sell: 'coin', half: 'coin', apply: 'good', raise: 'good' }[kind] || 'click');
  toast(message, table && !table.live && !table.won ? 'plain' : 'good');
  render();
  openPanel();
}

// ---------- full screens ----------
function drawTitle() {
  $('game').hidden = true;
  const old = loadSave();
  const going = old && old.phase !== 'over';
  const cast = [['penny', '#0072B2', 'casual'], ['manny', '#D55E00', 'smart'], ['paige', '#CC79A7', 'suit'], ['bill', '#009E73', 'none']].map(([id, c, o], i) => `<svg viewBox="0 0 120 240" style="--i:${i}"><ellipse cx="60" cy="232" rx="52" ry="8" fill="${INK}" opacity=".35"/>${person240(id, c, o)}</svg>`).join('');
  showScreen(`<div class="backdrop" aria-hidden="true">${mapSVG().replace('id="tokens"', '')}</div>
    <div class="title"><h1>Rent's Due</h1><p>Get a job. Buy some trousers. Beat your friends at being an adult. For 1 to 4 players on one computer.</p>
    <div class="row">${going ? button('continue', `Continue week ${old.week}`, 'big', 'data-focus') : ''}${button('setup', 'New game', going ? 'large' : 'big', going ? '' : 'data-focus')}${button('help', 'How to play', 'large')}</div></div>
    <div class="cast" aria-hidden="true">${cast}</div>`, 'poster');
}

const HELP = [
  ['Fill all four goals', () => `<div class="helpgoals">${GOALS.map(g => `<span class="${g}">${icon(g)}${GOAL_NAMES[g]}<i class="bar"><i></i></i></span>`).join('')}</div>`, 'Money, Career, Education and Wellbeing. Fill all four and the game ends after that round. If two players do it together, the one further past their targets wins.'],
  ['Spend your 60 hours', () => `<svg viewBox="-100 -140 200 205">${BUILDINGS.home()}</svg>`, 'Each turn is one week. Click a building to go there, then pick what to do. When it gets dark, your week is nearly over.'],
  ['Stay fed, dressed and housed', () => `<svg viewBox="0 0 330 240">${['casual', 'smart', 'suit'].map((o, i) => `<g transform="translate(${i * 105} 0)">${person240(['joy', 'ivy', 'kam'][i], ['#0072B2', '#D55E00', '#009E73'][i], o)}</g>`).join('')}</svg>`, 'Buy groceries every week. Clothes wear out, and better jobs need better clothes. Rent is paid when you end the week.'],
  ['Study, then climb', () => `<svg viewBox="-90 -125 180 185">${BUILDINGS.campus()}</svg>`, 'Courses on Campus unlock better jobs at the Job Centre. The yellow tip on the map always suggests a good next step.'],
];
function drawHelp() {
  lights = [];
  showScreen(`<div class="help"><h1>How to play</h1><div class="helpcards">${HELP.map(([title, art, text]) => `<section><div class="art">${art()}</div><h2>${title}</h2><p>${text}</p></section>`).join('')}</div>${button('help-ok', 'Got it', 'big', 'data-focus')}</div>`);
  lights = [];
}

function freshSeats() {
  return ['penny', 'manny', 'joy', 'paige'].map((char, i) => ({ type: i < 2 ? 'human' : 'empty', name: '', char, colour: i, plan: 0, custom: false, goals: { money: 50, career: 50, education: 50, wellbeing: 50 } }));
}
// Ready-made ways to split the 200 points.
const PLANS_FOR_LIFE = [
  { name: 'Balanced', text: 'A bit of everything. Good for a first game.', goals: { money: 50, career: 50, education: 50, wellbeing: 50 } },
  { name: 'Get rich', text: 'More money, less of the rest.', goals: { money: 80, career: 40, education: 40, wellbeing: 40 } },
  { name: 'Climb the ladder', text: 'It is all about the job title.', goals: { money: 40, career: 80, education: 40, wellbeing: 40 } },
  { name: 'Eternal student', text: 'Collect diplomas. Frame them all.', goals: { money: 40, career: 40, education: 80, wellbeing: 40 } },
  { name: 'Good vibes', text: 'Happiness first, invoices later.', goals: { money: 40, career: 40, education: 40, wellbeing: 80 } },
];
const pointsLeft = s => RULES.goalPoints - GOALS.reduce((t, g) => t + s.goals[g], 0);
const inUse = (i, key, value) => seats.some((s, j) => j !== i && s.type !== 'empty' && s[key] === value);

function drawSetup() {
  $('game').hidden = true;
  const seatHTML = (s, i) => {
    const types = ['human', 'ai', 'empty'].map(t => `<button data-seat="${i}" data-type="${t}" aria-pressed="${s.type === t}" ${t === 'ai' && s.type !== 'ai' && seats.filter(x => x.type === 'ai').length > 2 ? 'disabled title="Only three AI rivals exist. Thankfully."' : ''}>${{ human: 'Human', ai: 'AI', empty: 'Empty' }[t]}</button>`).join('');
    if (s.type === 'empty') return `<article class="seat empty"><div class="types">${types}</div><p>Empty seat. Choose Human or AI to fill it.</p></article>`;
    const c = CHARACTERS[s.char];
    const target = targetsFor(s.goals);
    const left = pointsLeft(s);
    const human = s.type === 'human', custom = human && s.custom;
    const life = human ? `<div class="life">${custom ? '<b>Your own split</b><small>Share 200 points. More points means a higher target.</small>' : `<button data-seat="${i}" data-plan="-1" aria-label="Previous goal plan">‹</button><div><b>${PLANS_FOR_LIFE[s.plan].name}</b><small>${PLANS_FOR_LIFE[s.plan].text}</small></div><button data-seat="${i}" data-plan="1" aria-label="Next goal plan">›</button>`}</div>` : '<div class="life"><div><b>Its own agenda</b><small>AI rivals choose for themselves.</small></div></div>';
    const goals = GOALS.map(g => `<div class="pick ${g} ${custom ? 'custom' : ''}"><span>${icon(g)}${GOAL_NAMES[g]}</span>${custom ? `<button data-seat="${i}" data-goal="${g}" data-by="-10" aria-label="Less ${GOAL_NAMES[g]}" ${s.goals[g] <= RULES.goalMin ? 'disabled' : ''}>−</button>` : ''}${custom ? `<b>${s.goals[g]}</b>` : ''}${custom ? `<button data-seat="${i}" data-goal="${g}" data-by="10" aria-label="More ${GOAL_NAMES[g]}" ${s.goals[g] >= RULES.goalMax || left < 10 ? 'disabled' : ''}>+</button>` : ''}<small>${goalText(g, target[g])}</small></div>`).join('');
    return `<article class="seat" style="--c:${COLOURS[s.colour].hex}"><div class="types">${types}</div>
      <div class="char"><button data-seat="${i}" data-char="-1" aria-label="Previous character">‹</button>${portrait(s.char, tint(COLOURS[s.colour].hex, 0.45), 'casual', COLOURS[s.colour].hex)}<button data-seat="${i}" data-char="1" aria-label="Next character">›</button></div>
      <h2>${c.name}</h2><p class="bio">${c.bio}</p><p class="perk">${c.perkText}.</p>
      ${s.type === 'human' ? `<label>Your name<input data-seat="${i}" maxlength="14" value="${esc(s.name)}" placeholder="${c.name}"></label>` : ''}
      <div class="colours">${COLOURS.map((k, n) => `<button data-seat="${i}" data-colour="${n}" aria-pressed="${s.colour === n}" aria-label="${k.name}" ${inUse(i, 'colour', n) ? 'disabled' : ''}>${badge(n, 30)}</button>`).join('')}</div>
      ${life}<div class="goalpick"><h3>To win, reach</h3>${goals}${custom ? `<p class="left ${left ? 'bad' : ''}">${left ? `${left} points left to spend` : 'All 200 points spent'}</p>` : ''}</div>
      ${human ? `<button class="link" data-seat="${i}" data-custom="1">${custom ? 'Use a ready-made plan' : 'Customise goals'}</button>` : ''}</article>`;
  };
  const people = seats.filter(s => s.type === 'human').length;
  const unspent = seats.findIndex(s => s.type === 'human' && pointsLeft(s));
  const problem = !people ? 'Add at least one human.' : unspent >= 0 ? `Player ${unspent + 1} still has points to spend.` : '';
  showScreen(`<div class="setup"><header><h1>Who's paying rent?</h1><p>Pick a character and what you want from life. Be the first to reach all four of your targets.</p></header>
    <div class="seats">${seats.map(seatHTML).join('')}</div>
    <footer>${button('title', 'Back')}<p class="bad">${problem}</p>${button('start', 'Start the game', 'big', problem ? 'disabled' : '')}</footer></div>`);
}

function setupClick(b) {
  const i = Number(b.dataset.seat);
  const s = seats[i];
  if (b.dataset.type) {
    s.type = b.dataset.type;
    if (s.type === 'human') s.goals = { ...PLANS_FOR_LIFE[s.plan].goals };
    s.custom = false;
    if (s.type !== 'empty') { stepCharacter(i, 0); if (inUse(i, 'colour', s.colour)) s.colour = COLOURS.findIndex((_, n) => !inUse(i, 'colour', n)); }
  }
  if (b.dataset.char) stepCharacter(i, Number(b.dataset.char));
  if (b.dataset.colour) s.colour = Number(b.dataset.colour);
  if (b.dataset.plan) { s.plan = (s.plan + Number(b.dataset.plan) + PLANS_FOR_LIFE.length) % PLANS_FOR_LIFE.length; s.goals = { ...PLANS_FOR_LIFE[s.plan].goals }; }
  if (b.dataset.custom) { s.custom = !s.custom; if (!s.custom) s.goals = { ...PLANS_FOR_LIFE[s.plan].goals }; }
  if (b.dataset.goal) s.goals[b.dataset.goal] = clamp(s.goals[b.dataset.goal] + Number(b.dataset.by), RULES.goalMin, RULES.goalMax);
  sfx('click');
  const scroll = $('screen').scrollTop;
  drawSetup();
  $('screen').scrollTop = scroll;
}

// Moves to the next free character. Humans and AI rivals pick from different lists.
function stepCharacter(i, by) {
  const s = seats[i];
  const list = Object.keys(CHARACTERS).filter(id => !!CHARACTERS[id].rival === (s.type === 'ai'));
  const free = id => !inUse(i, 'char', id);
  let at = list.indexOf(s.char);
  if (at < 0 || !free(s.char)) { at = list.findIndex(free); if (at < 0) at = 0; by = 0; }
  if (by) for (let n = 0; n < list.length; n++) { at = (at + by + list.length) % list.length; if (free(list[at])) break; }
  s.char = list[at];
  if (s.type === 'ai') s.goals = { ...CHARACTERS[s.char].goals };
}

function startGame() {
  G = newGame(seats.filter(s => s.type !== 'empty').map(s => ({ ...s, name: s.name.trim() || CHARACTERS[s.char].name, ai: s.type === 'ai' })));
  $('tokens') && ($('tokens').innerHTML = '');
  sfx('news');
  if (!localStorage.getItem('rentsdue-seen-help')) { helpBack = render; drawHelp(); return; }
  render();
}

function drawNews() {
  const order = G.order.map(id => `<li>${nameTag(G.players[id])}</li>`).join('');
  showScreen(`<div class="paper"><p class="masthead">The Daily Overdraft</p><p class="dateline">Week ${G.week}. Price: too much.</p>
    <h1>${G.headline.title}</h1><p class="story">${G.headline.text}</p>
    <div class="cols"><section><h2>Markets</h2><p>Index fund <b>${cash$(G.index)}</b></p><p>Crypto <b>${cash$(G.crypto)}</b></p></section>
    <section><h2>Rumour for next week</h2><p>${G.rumour ? HEADLINES.find(h => h.id === G.rumour).rumour : 'Nothing. Suspicious.'}</p></section>
    <section><h2>This week's order</h2><ol>${order}</ol><p>Furthest behind goes first.</p></section></div>
    ${button('week', G.week === 1 ? 'Face the week' : 'Start the week', 'big', 'data-focus')}</div>`, 'veil');
}

function drawPass(p) {
  if (humans().length === 1) { beginTurn(); return; }
  showScreen(`<div class="pass" style="--c:${COLOURS[p.colour].hex}"><p>Pass the laptop to</p><div class="big-face">${wholePerson(p)}${badge(p.colour, 84)}</div>
    <h1>${esc(p.name)}</h1><p>${p.wb < 40 ? 'You look tired. You have fewer hours this week.' : 'Everyone else: no helpful sighing.'}</p>${button('begin', `I'm ${esc(p.name)}. Go.`, 'big', 'data-focus')}</div>`, 'full');
}

function beginTurn() {
  startTurn(G);
  sureToEnd = false;
  if (!current(G).ai) sfx('turn');
  render();
}

function drawEvent(p) {
  const e = PERSONAL.find(x => x.id === G.event.id);
  const r = G.event.result;
  const hint = c => [c.cash && cash$(c.cash), c.shiftPay && `+${cash$(c.shiftPay * wageFor(G, p, p.job))}`, c.hours && `${c.hours} h`, c.wb && `${c.wb > 0 ? '+' : ''}${c.wb} Wellbeing`, c.food && 'Free food', c.study && 'Course progress', c.hustle && 'Side hustle', c.chance !== undefined && 'A gamble'].filter(Boolean).join(', ');
  showScreen(`<div class="note"><div class="corner">${person(p)}</div><h1>${e.title}</h1>${r ? `<p class="story">${r.text}</p>${chips(r.changes)}${button('event-ok', 'On with the week', 'big', 'data-focus')}`
    : `<p class="story">${e.text}</p><div class="choices">${e.choices.map((c, i) => `<button class="btn big" data-choice="${i}"><span>${c.label}<small>${hint(c)}</small></span></button>`).join('')}</div>`}</div>`, 'veil');
}

function drawReceipt(p) {
  const r = G.receipt;
  const s = goalStatus(G, p);
  showScreen(`<div class="receipt"><h1>Rent's due</h1><p class="dateline">${esc(p.name)}, week ${G.week}</p>
    <ul>${r.lines.map(l => `<li class="${l.debt || l.warn ? 'bad' : ''}"><span>${l.label}</span><b>${l.amount ? cash$(l.amount) : ''}</b></li>`).join('')}</ul>
    <p class="sum"><span>Cash left</span><b>${cash$(p.cash)}</b></p><p class="sum"><span>Wellbeing this week</span><b>${r.wb > 0 ? '+' : ''}${r.wb}</b></p>
    ${p.finished ? '<p class="done">You hit every target! Everyone gets to finish the round.</p>' : `<p class="thanks">${s.pct.wellbeing < 0.5 ? 'Thank you for shopping at Rock Bottom.' : p.debt ? 'Your bank says hi.' : 'No refunds. No survivors.'}</p>`}
    ${button('next', 'Done', 'big', 'data-focus')}</div>`, 'veil');
}

function drawWeekend() {
  const w = WEEKENDS.find(x => x.id === G.weekend.id);
  if (!G.weekend.results) G.players.filter(p => p.ai && !G.weekend.picks[p.id]).forEach(p => pickWeekend(G, p.id, rand() < 0.5 ? 'a' : 'b'));
  if (G.weekend.results) save();
  const { picks, results } = G.weekend;
  const option = (o, k) => `<section><h2>${w[o].label}</h2><p>${w[o].hint}</p></section>`;
  const seat = p => {
    const keys = WEEKEND_KEYS[p.id];
    if (results) { const r = results.find(x => x.id === p.id); return `<article style="--c:${COLOURS[p.colour].hex}">${person(p)}<h3>${nameTag(p)}</h3><b>${w[r.option].label}</b><p>${r.text}</p>${chips(r.changes)}</article>`; }
    if (picks[p.id]) return `<article class="locked" style="--c:${COLOURS[p.colour].hex}">${person(p)}<h3>${nameTag(p)}</h3><b>Locked in</b></article>`;
    return `<article style="--c:${COLOURS[p.colour].hex}">${person(p)}<h3>${nameTag(p)}</h3><button class="key" data-pick="a" data-id="${p.id}"><kbd>${keys[0]}</kbd>${w.a.label}</button><button class="key" data-pick="b" data-id="${p.id}"><kbd>${keys[1]}</kbd>${w.b.label}</button></article>`;
  };
  showScreen(`<div class="weekend"><p class="masthead">The weekend</p><h1>${w.title}</h1><p class="story">${w.text} ${results ? '' : 'Everyone picks at once, on their own keys.'}</p>
    ${results ? '' : `<div class="options">${option('a')}${option('b')}</div>`}<div class="picks">${G.players.map(seat).join('')}</div>
    ${results ? button('weekend-ok', 'Back to reality', 'big', 'data-focus') : ''}</div>`, 'veil');
}

function chooseWeekend(id, option) {
  if (!G || G.phase !== 'weekend' || G.weekend.results || G.weekend.picks[id]) return;
  pickWeekend(G, id, option);
  sfx(G.weekend.results ? 'good' : 'click');
  render();
}

const AWARDS = [
  ['earned', 'Most capitalism', n => `earned ${cash$(n)}`], ['takeout', 'Friend of the delivery app', n => `${n} weeks of takeout`], ['interest', 'Bank\'s favourite customer', n => `paid ${cash$(n)} in interest`],
  ['studied', 'Professional student', n => `${n} hours of study`], ['fun', 'Most emotionally available', n => `${n} hours of self-care`], ['trips', 'Frequent mover', n => `${n} trips across town`], ['casino', 'The casino thanks you', n => `lost ${cash$(n)} there`],
];
function drawOver() {
  const winner = G.players[G.winner];
  const ranked = [winner, ...G.players.filter(p => p !== winner).sort((a, b) => score(G, b) - score(G, a))];
  const rows = ranked.map((p, i) => { const s = goalStatus(G, p); return `<tr style="--c:${COLOURS[p.colour].hex}"><th scope="row">${i + 1}. ${nameTag(p)}<small>${JOBS[p.job].name}, ${HOMES[p.home].name.toLowerCase()}</small></th>${GOALS.map(g => `<td class="${g}">${goalText(g, s.now[g])} <small>of ${goalText(g, s.target[g])}</small><i class="bar"><i style="width:${s.pct[g] * 100}%"></i></i></td>`).join('')}<td><b>${Math.floor(s.overall * 100)}%</b></td></tr>`; }).join('');
  const awards = AWARDS.map(([key, title, say]) => { const best = [...G.players].sort((a, b) => b.stats[key] - a.stats[key])[0]; return best.stats[key] > 0 ? `<li><b>${title}</b>${nameTag(best)}<small>${say(best.stats[key])}</small></li>` : ''; }).join('');
  showScreen(`<div class="over"><div class="champ" style="--c:${COLOURS[winner.colour].hex}">${playerPortrait(winner)}<div><h1>${esc(winner.name)} wins at adulthood</h1><p>${G.byTime ? `Nobody hit every target by week ${G.week}, so the closest one wins. Very adult.` : `Every target met in week ${G.week}. Rent is still due on Sunday.`}</p></div></div>
    <table><thead><tr><th>Player</th>${GOALS.map(g => `<th>${GOAL_NAMES[g]}</th>`).join('')}<th>Total</th></tr></thead><tbody>${rows}</tbody></table>
    <ul class="awards">${awards}</ul><div class="row">${button('setup', 'New game', 'big', 'data-focus')}${button('title', 'Title screen')}</div></div>`);
}

const toggle = (act, label, on) => `<button class="switch" data-act="${act}" role="switch" aria-checked="${on}"><span>${label}</span><i></i></button>`;
function drawMenu() {
  paused = true;
  showScreen(`<div class="note"><h1>Paused</h1><p class="story">The game saves itself after every move.</p>
    <div class="switches">${toggle('music', 'Music', musicOn)}${toggle('mute', 'All sound', !muted)}${toggle('tips', 'Tips on the map', tipsOn)}</div>
    <div class="row">${button('resume', 'Keep playing', 'big', 'data-focus')}${button('help', 'How to play', 'large')}${button('title', 'Save and quit', 'large')}</div></div>`, 'veil');
}

// ---------- AI turns ----------
async function runAI() {
  if (aiBusy) return;
  aiBusy = true;
  skipAI = false;
  const game = G;
  const playing = () => G === game && current(G) && current(G).ai && ['pass', 'event', 'turn', 'receipt'].includes(G.phase);
  while (playing()) {
    const p = current(G);
    let text = 'Thinking about money';
    if (G.phase === 'pass') startTurn(G);
    else if (G.phase === 'event') { aiEvent(G); text = `${PERSONAL.find(e => e.id === G.event.id).title}. ${G.event.result.text}`; G.phase = 'turn'; }
    else if (G.phase === 'turn') { const step = aiStep(G); if (step) text = step.text; else { endTurn(G); text = 'Pays the bills'; } }
    else nextTurn(G);
    if (!skipAI && G.phase !== 'receipt' && playing()) {
      save(); drawTop(); drawTokens(); drawHud(); drawSide(); drawTip();
      $('caption').innerHTML = `${person(p)}<p><b>${esc(p.name)}</b>${esc(text)}</p>${button('skip', 'Skip')}`;
      await wait(text.length > 60 ? 900 : 480);
    }
    while (paused && G === game) await wait(150);
  }
  aiBusy = false;
  if (G) render(); // also covers a different game started while this one was waiting
}

// ---------- clicks and keys ----------
const ACTS = {
  title: () => { paused = false; G = null; render(); },
  continue: () => { G = loadSave(); $('tokens') && ($('tokens').innerHTML = ''); render(); },
  setup: () => { G = null; seats = freshSeats(); drawSetup(); },
  start: startGame,
  mute: () => { setMuted(!muted); drawTop(); if (paused) drawMenu(); },
  music: () => { setMusic(!musicOn); drawMenu(); },
  tips: () => { tipsOn = !tipsOn; localStorage.setItem('rentsdue-tips', tipsOn ? '1' : '0'); drawMenu(); },
  help: () => { helpBack = paused ? drawMenu : render; drawHelp(); },
  'help-ok': () => { localStorage.setItem('rentsdue-seen-help', '1'); helpBack(); },
  menu: drawMenu,
  resume: () => { paused = false; render(); },
  week: () => { G.phase = 'pass'; render(); },
  begin: beginTurn,
  'event-ok': () => { G.phase = 'turn'; G.event = null; render(); },
  end: () => {
    if (handOpen()) return;
    if (current(G).hours >= 4 && !sureToEnd) { sureToEnd = true; drawHud(); return; }
    sureToEnd = false; closePanel(); endTurn(G); sfx(G.receipt.short ? 'bad' : 'coin'); render();
  },
  next: () => { nextTurn(G); render(); },
  'weekend-ok': () => { endWeek(G); sfx(G.phase === 'over' ? 'win' : 'news'); render(); },
  skip: () => { skipAI = true; },
  close: () => { if (!handOpen()) closePanel(); },
};

document.addEventListener('click', e => {
  startAudio();
  const place = e.target.closest('.place');
  if (place) { goTo(place.dataset.loc); return; }
  const b = e.target.closest('button');
  if (!b || b.disabled) return;
  const bet = b.dataset.do && CASINO_MOVES.includes(b.dataset.do.split(':')[0]);
  if ((b.dataset.act || b.dataset.choice || bet) && e.detail > 1) return; // a double click must not press the next screen's button
  if (b.dataset.act) { if (!['end', 'next', 'begin', 'weekend-ok', 'start'].includes(b.dataset.act)) sfx('click'); ACTS[b.dataset.act](); }
  else if (b.dataset.do) act(b.dataset.do);
  else if (b.dataset.choice) { chooseEvent(G, Number(b.dataset.choice)); sfx(G.event.result.changes.some(c => !c.good) ? 'bad' : 'good'); render(); }
  else if (b.dataset.pick) chooseWeekend(Number(b.dataset.id), b.dataset.pick);
  else if (b.dataset.seat) setupClick(b);
});
// Hovering a building also lights up its label, and the other way round.
document.addEventListener('mouseover', e => {
  const place = e.target.closest('.place');
  document.querySelectorAll('#map .place').forEach(el => el.classList.toggle('hot', !!place && el.dataset.loc === place.dataset.loc));
});
document.addEventListener('input', e => { if (e.target.dataset.seat) seats[e.target.dataset.seat].name = e.target.value; });
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && !$('panel').hidden && !paused) { ACTS.close(); return; }
  const place = e.target.closest && e.target.closest('.place');
  if (place && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); goTo(place.dataset.loc); return; }
  if (!G || G.phase !== 'weekend' || e.repeat || paused || e.ctrlKey || e.metaKey || e.altKey) return;
  WEEKEND_KEYS.forEach((keys, id) => {
    const at = keys.indexOf(e.key.toUpperCase());
    if (at >= 0 && G.players[id] && !G.players[id].ai) chooseWeekend(id, at ? 'b' : 'a');
  });
});

document.body.insertAdjacentHTML('afterbegin', `<svg width="0" height="0" style="position:absolute" aria-hidden="true">${DEFS}</svg>`);
render();
