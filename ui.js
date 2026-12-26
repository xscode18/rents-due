// RENT'S DUE: screens and clicks. Reads the game object G and calls the rules in game.js.
const SAVE = 'rentsdue-save-5'; // change the number when old saves stop working
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const wait = ms => new Promise(done => setTimeout(done, ms));
const WEEKEND_KEYS = [['Q', 'A'], ['R', 'F'], ['U', 'J'], ['P', 'L']];

let G = null;
let gameLength = 'medium';  // picked on the new-game screen
let seats = null;          // the new-game form
let sureToEnd = false;     // second click on "End week"
let setLight = () => {};     // changes the time of day on the map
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
const wholePerson = p => `<svg class="whole" viewBox="0 0 120 240" aria-hidden="true"><ellipse cx="60" cy="232" rx="50" ry="8" fill="${INK}" opacity=".25"/>${person240(p.char, outfitOf(p))}</svg>`;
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
  ['stage', 'hud'].forEach(id => { $(id).inert = true; }); // nothing behind a screen can be reached
  $('screen').className = `on ${cls}`;
  $('screen').innerHTML = html;
  const focus = $('screen').querySelector('[data-focus]');
  if (focus) focus.focus({ preventScroll: true });
  $('toast').classList.remove('show');
}
function hideScreen() { $('screen').className = ''; $('screen').innerHTML = ''; ['stage', 'hud'].forEach(id => { $(id).inert = false; }); }

// ---------- main draw ----------
function render() {
  if (!G) { drawTitle(); return; }
  save();
  const wasHidden = $('game').hidden;
  $('game').hidden = false;
  if (!$('map').firstChild) setLight = showTown($('map'), mapTop());
  if (wasHidden) fitLabels(); // text has no width while the game is hidden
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
  const screens = { news: drawNews, pass: drawPass, event: drawEvent, receipt: drawReceipt, busted: drawBusted, weekend: drawWeekend, over: drawOver };
  if (screens[G.phase]) screens[G.phase](p);
  else hideScreen();
}

function drawTop() {
  const p = current(G) || G.players[0];
  const live = ['turn', 'event', 'receipt', 'pass', 'busted'].includes(G.phase);
  const hours = G.phase === 'pass' ? startHours(p) : p.hours;
  setDaylight(live && G.phase !== 'pass' ? hours / weekHours(p) : 1);
  const ticks = Array.from({ length: 12 }, (_, i) => `<i style="--f:${clamp((hours - i * 5) / 5, 0, 1)}"></i>`).join('');
  $('top').innerHTML = `<strong class="logo">Rent's Due</strong><span class="week">Week ${G.week}${G.length === 'unlimited' ? '' : ` of ${LENGTHS[G.length].weeks}`}</span>
    ${live ? `<span class="whose" style="--c:${COLOURS[p.colour].hex}">${badge(p.colour, 34)}<b>${possessive(p.name)} turn</b></span>
    <span class="clock" role="img" aria-label="${hours} hours left"><span class="ticks">${ticks}</span><b>${hours} hours left</b></span>` : '<span class="whose"></span>'}
    <button class="iconbtn" data-act="mute" aria-label="${muted ? 'Turn sound on' : 'Turn sound off'}" title="${muted ? 'Turn sound on' : 'Turn sound off'}">${icon(muted ? 'mute' : 'sound')}</button>
    <button class="iconbtn wide" data-act="menu">Menu</button>`;
}

// The town goes from morning to night as the hours run out.
function setDaylight(left) {
  setLight(clamp(1 - Math.abs(left - 0.38) / 0.3, 0, 1), clamp((0.42 - left) / 0.42, 0, 1));
}

function drawTokens() {
  const layer = $('tokens');
  if (layer.children.length !== G.players.length) layer.innerHTML = G.players.map(p => `<g class="token" data-id="${p.id}"><g class="hop"><g class="bob"></g></g></g>`).join('');
  const p = current(G);
  G.players.forEach((q, i) => {
    const l = LOCATIONS[q.loc];
    const here = G.players.filter(x => x.loc === q.loc);
    const el = layer.children[i];
    const look = `${q.char}${q.colour}${outfitOf(q)}`;
    if (el.dataset.look !== look) { el.querySelector('.bob').innerHTML = mapFigure(q); el.dataset.look = look; }
    if (el.dataset.at && el.dataset.at !== q.loc) kick(el, 'moving');
    el.dataset.at = q.loc;
    el.style.transform = `translate(${l.x + (here.indexOf(q) - (here.length - 1) / 2) * 37}px, ${l.y + 43}px)`;
    el.classList.toggle('active', !!p && q.id === p.id && G.phase === 'turn');
  });
  const mine = p && G.phase === 'turn' && !p.ai;
  document.querySelectorAll('.spot').forEach(el => { el.style.display = inGame(G, LOCATIONS[el.dataset.loc]) ? '' : 'none'; });
  document.querySelectorAll('.label').forEach(el => {
    const id = el.dataset.loc;
    const h = mine ? travelHours(G, p, id) : 0, at = !!mine && p.loc === id;
    el.style.display = inGame(G, LOCATIONS[id]) ? '' : 'none';
    el.querySelector('.hours').textContent = mine ? (at ? 'here' : `${h} h`) : '';
    el.classList.toggle('blank', !mine);
    el.classList.toggle('here', at);
    el.classList.toggle('far', !!mine && h > p.hours);
    el.classList.toggle('mywork', !!mine && JOBS[p.job].loc === id);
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
  const worth = invested(G, p);
  const plural = n => `${n} week${n === 1 ? '' : 's'}`;
  const facts = [['money', 'Cash', cash$(p.cash), ''], ['bills', 'Bills this week', cash$(weeklyBill(G, p)), p.cash < weeklyBill(G, p) ? 'bad' : ''], ['food', 'Food', p.food ? plural(p.food) : 'None!', p.food ? '' : 'bad'],
    ['clothes', wear ? CLOTHES[wear].name : 'Clothes', wear ? `${plural(weeks)} left` : 'None!', dressBlock(p, p.job) || weeks <= 1 ? 'bad' : ''], ['career', JOBS[p.job].name, `${cash$(wageFor(G, p, p.job))}/h`],
    ['ride', 'Travel by', p.ride ? RIDES[p.ride].name : 'Bus'], worth >= 1 ? ['chart', 'Invested', cash$(worth)] : null, p.debt ? ['card', 'Card debt', cash$(p.debt), 'bad'] : null].filter(Boolean);
  const goals = GOALS.map(g => `<div class="goal ${g}">${icon(g)}<div><span>${GOAL_NAMES[g]}</span><b>${goalText(g, s.now[g])} <small>of ${goalText(g, s.target[g])}</small></b><div class="bar"><i style="width:${s.pct[g] * 100}%"></i></div></div></div>`).join('');
  const old = $('hud').dataset, moved = (n, was) => (old.id === String(p.id) && was !== undefined && n !== Number(was) ? (n > Number(was) ? 'gained' : 'lost') : '');
  facts[0].push(moved(Math.round(p.cash), old.cash));
  Object.assign(old, { id: p.id, cash: Math.round(p.cash) });
  $('hud').innerHTML = `${person(p)}<div class="facts">${facts.map(([i, k, v, c, flash]) => `<span class="fact ${c || ''}">${icon(i)}<span>${k}<b class="${flash || ''}">${v}</b></span></span>`).join('')}</div>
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
  $('side').innerHTML = `${cards}<div class="rumour"><h2>Heard around town</h2>${rumours(true)}${paperNotes(p, true)}</div>`;
}

// What people say will happen next week: one headline rumour, plus stock tips.
// short = one line per tip, for the side panel.
function rumours(short) {
  const hint = economyHint(G), big = G.rumour ? HEADLINES.find(h => h.id === G.rumour).rumour : G.gossip.length || hint ? '' : 'Nothing. Suspicious.';
  return `${[big, hint].filter(Boolean).map(line => `<p>${line}</p>`).join('')}${G.gossip.map(g => `<p class="gossip">${stockTag(g.stock)}${short ? `Said to ${g.up ? 'go up ▲' : 'go down ▼'}` : g.text}</p>`).join('')}`;
}
// The private tips a subscriber gets. Nobody sees them outside that player's own turn.
function paperNotes(p, short) {
  if (!p || p.ai || !p.tiers.news || !['turn', 'event'].includes(G.phase)) return '';
  const tips = paperTips(G, p), { name } = tierOf(p, 'news'), was = p.lastTips.length ? `Last week it was right about ${p.lastTips.filter(t => t.right).length} of ${p.lastTips.length}.` : '';
  if (short) return `<p class="gossip own"><b>${name}</b> ${tips.map(t => `<span>${stockTag(t.stock)}${t.up ? '▲' : '▼'}</span>`).join(' ')}</p>`;
  return `<div class="tips own"><b>${name}, for your eyes only</b>${tips.map(t => `<p class="gossip">${stockTag(t.stock)}${t.text}</p>`).join('')}${was ? `<small>${was}</small>` : ''}</div>`;
}
const stockTag = id => `<i class="ticker" style="--k:${STOCKS[id].colour}">${STOCKS[id].tag}</i>`;
const change = n => `<em class="${n >= 0 ? 'up' : 'down'}">${n >= 0 ? '▲' : '▼'} ${Math.abs(n * 100).toFixed(0)}%</em>`;
const dealList = () => G.deals.map(d => `${dealName(d)} <b>${Math.round(d.off * 100)}% off</b>`).join('<br>') || 'Sold out.';

// ---------- the stock market at the Bank ----------
function sparkline(id) {
  const list = G.market[id].history, low = Math.min(...list), high = Math.max(...list), span = Math.max(high - low, high * 0.06);
  const at = (n, i) => [list.length < 2 ? 100 : 4 + i * 96 / (list.length - 1), 32 - (n - low) / span * 26];
  const points = (list.length < 2 ? [[4, 19], [100, 19]] : list.map(at)).map(p => p.map(num).join()).join(' ');
  const [x, y] = list.length < 2 ? [100, 19] : at(list[list.length - 1], list.length - 1);
  return `<svg class="spark" viewBox="0 0 108 38" role="img" aria-label="Price over the last ${list.length} weeks"><polygon points="4,36 ${points} ${num(x)},36" fill="currentColor" opacity=".14"/><polyline points="${points}" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${num(x)}" cy="${num(y)}" r="3.6" fill="currentColor"/></svg>`;
}
function marketBoard(actions) {
  const p = current(G);
  const row = id => {
    const s = STOCKS[id], shares = p.shares[id] || 0;
    const mine = held(G, p, id);
    const keys = actions.filter(a => a.id.split(':')[1] === id).map(a => `<button class="trade ${a.id.startsWith('buy') ? 'buy' : 'sell'}" data-do="${a.id}" ${a.block ? `disabled title="${a.block}"` : a.id.startsWith('buyall') ? `title="${esc(a.note)}"` : ''}><b>${a.label}</b>${a.id.startsWith('buy') && !(a.id.startsWith('buyall') && a.block) ? `<small>${cash$(a.cost)}</small>` : ''}</button>`).join('');
    return `<article class="stock" style="--k:${s.colour}"><div class="what"><b>${stockTag(id)}${s.name}</b><small>${s.risk}. ${s.blurb}</small></div>${sparkline(id)}<div class="price"><b>${sharePrice(G.market[id].price)}</b>${G.week > 1 ? change(weekChange(G.market[id])) : `<em>a ${s.coin ? 'coin' : 'share'}</em>`}</div><div class="mine ${shares ? '' : 'none'}"><small>${shares ? `You own ${shares.toLocaleString('en-CA')}` : 'You own'}</small><b>${shares ? cash$(Math.floor(mine)) : 'None'}</b></div><div class="trades">${keys}</div></article>`;
  };
  const rows = coin => Object.keys(G.market).filter(id => !!STOCKS[id].coin === coin).map(row).join('');
  const jump = (to, label) => `<button class="btn" data-jump="${to}"><span>${label}</span></button>`;
  return `<nav class="jumps" aria-label="Bank sections">${jump('bank-stocks', 'Stocks')}${jump('bank-crypto', 'Crypto')}${jump('bank-card', 'Loans and card')}</nav><section><h2 id="bank-stocks">${MARKET}</h2><div class="tips"><b>Heard around town</b>${G.gossip.length ? `${G.gossip.map(g => `<p class="gossip">${stockTag(g.stock)}${g.text}</p>`).join('')}<small>Tips are about next week's prices. Some are better than others.</small>` : '<p>No stock tips this week.</p>'}</div>${paperNotes(p)}<p class="rule">Cheap shares are at the top, big money at the bottom. Dearer shares often grow faster or more calmly, but check the risk first. Prices move once a week. The biggest Buy button always leaves you ${cash$(RULES.keepBack)}. The bank rounds to whole dollars in its own favour, so buy very cheap shares in bulk.</p>${rows(false)}</section><section><h2 id="bank-crypto">Crypto</h2><p class="rule">Buy and sell coins here. It swings more than any stock, in both directions.</p>${rows(true)}</section>`;
}

// ---------- jobs in the back alley ----------
function alleyBoard(actions) {
  const p = current(G), find = id => actions.find(a => a.id === id);
  const odds = style => `${Math.round(crimeOdds(p, style) * 100)}%`;
  const job = (i, style) => {
    const a = find(`crime:${i}:${style}`);
    return `<button class="heist ${style}" data-do="${a.id}" ${a.block ? `disabled title="${esc(a.block)}"` : ''}><small>${style === 'careful' ? 'Careful' : 'Risky'}, ${odds(style)} chance</small><b>${esc(a.label)}</b><i class="gain">${a.gain}</i></button>`;
  };
  const rows = ALLEY.levels.filter(level => inGame(G, level)).map((level, i) => {
    const gear = find(`gear:${i}`), owned = p.gear > i;
    return `<article class="level ${owned ? 'owned' : ''}"><div class="gearbox">${gearThumb(i)}<div><b>${level.gear}</b><small>${level.blurb}</small></div>${owned ? '<em>Owned</em>' : `<button class="btn" data-do="${gear.id}" ${gear.block ? 'disabled' : ''}><span>Buy ${cash$(todays(G, level.price))}</span></button>`}</div>${owned ? `<div class="heists">${job(i, 'careful')}${job(i, 'risky')}</div>` : `<p class="why">${gear.block && p.gear === i ? gear.block : p.gear < i ? gear.block : `Unlocks jobs paying ${cash$(crimePay(G, p, i, 'careful'))} and ${cash$(crimePay(G, p, i, 'risky'))}.`}</p>`}</article>`;
  }).join('');
  return `<section><h2>How many hours will you risk?</h2><div class="wager">${ALLEY.wagers.map((h, i) => `<button data-do="wager:${i}" aria-pressed="${p.wager === i}">${h} h</button>`).join('')}<p>Every job takes ${ALLEY.hours} h. Risk more hours to earn more. Get caught and you lose them, plus ${ALLEY.caughtWb} Wellbeing.${lastRound(G) ? '' : ' Any you don\'t have come off next week.'}${p.did.crime ? ' <b>You did a job this week, so the odds are worse.</b>' : ''}</p></div><h2>Equipment and jobs</h2>${p.gear && (p.hours < ALLEY.hours || wagerBlock(G, p)) ? `<p class="nothing">${p.hours < ALLEY.hours ? `Not enough hours left. Every job takes ${ALLEY.hours} h` : wagerBlock(G, p)}.</p>` : ''}${rows}</section>`;
}

// The jobs you can't get yet, grouped by place.
function lockedJobs(list) {
  const places = {};
  list.forEach(a => { const { loc } = JOBS[a.id.split(':')[1]]; (places[loc] = places[loc] || []).push(a); });
  return Object.entries(places).map(([loc, jobs]) => `<h3>${LOCATIONS[loc].name}</h3><div class="grid">${jobs.map(actionRow).join('')}</div>`).join('');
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
  const last = panel.contains(document.activeElement) ? document.activeElement.dataset.do : '';
  Object.assign(panel.dataset, { loc: p.loc, line });
  const groups = {};
  actionsHere(G).forEach(a => { (groups[a.group] = groups[a.group] || []).push(a); });
  const section = ([name, list]) => (name === MARKET ? marketBoard(list) : name === ALLEY_GROUP ? alleyBoard(list) : name === LOCKED_JOBS
    ? `<details ${wasOpen ? 'open' : ''}><summary>${list.length} more jobs, and what each one needs</summary>${lockedJobs(list)}</details>`
    : `<section><h2${name === 'Credit card' ? ' id="bank-card"' : ''}>${name}</h2>${name === 'Homes for rent' ? '<p class="rule">Moving takes 4 h and costs one week of the new rent, on top of this week\'s rent. Your old lease ends.</p>' : ''}<div class="grid">${list.map(actionRow).join('')}</div></section>`);
  const table = p.loc === 'casino' && G.casino;
  panel.innerHTML = `<div class="left ${p.loc}">${scene(G, p)}${table ? casinoTable(G.casino) : `<div class="clerk">${portrait(p.loc)}<p>${line}</p></div>`}${button('close', 'Back to map')}</div>
    <div class="actions"><header><h1 tabindex="-1">${l.name}</h1><p>${l.does}</p></header>${Object.entries(groups).sort((a, b) => (a[0] === LOCKED_JOBS) - (b[0] === LOCKED_JOBS)).map(section).join('') || `<p class="nothing">${p.loc === 'outlet' ? 'Sold out. Fresh mistakes arrive next week.' : `Nothing to do here yet. To work here, get one of its jobs at the ${LOCATIONS.jobs.name} first.`}</p>`}</div>`;
  panel.hidden = false;
  panel.classList.toggle('fresh', !same);
  $('map').inert = true;
  if (same) panel.querySelector('.actions').scrollTop = scroll;
  const again = last && [...panel.querySelectorAll('[data-do]:not(:disabled)')].find(b => b.dataset.do === last);
  // If the pressed button is gone or greyed out, stay in its row instead of jumping to the top.
  const [kind, what] = last ? last.split(':') : [];
  const row = kind === 'gear' ? `[data-do^="crime:${what}:"]` : `.stock [data-do$=":${what}"]`;
  const near = last && !again && panel.querySelector(`${row}:not(:disabled)`);
  (again || near || panel.querySelector('h1')).focus({ preventScroll: true });
}
function closePanel() {
  const used = $('panel').contains(document.activeElement);
  $('panel').hidden = true;
  $('map').inert = false;
  if (used && G && current(G)) { const label = document.querySelector(`.label[data-loc="${current(G).loc}"]`); if (label) label.focus({ preventScroll: true }); }
}
// True, with a message, while a blackjack hand is still open.
function handOpen() {
  if (!G || !cardsLive(G)) return false;
  sfx('bad');
  toast('Finish your hand first: hit or stand.', 'bad');
  return true;
}

function goTo(id) {
  const p = current(G);
  if (!p || G.phase !== 'turn' || p.ai || paused) return;
  if (p.loc !== id && handOpen()) return;
  sureToEnd = false;
  if (p.loc === id) { sfx('click'); openPanel(); return; }
  if (!travel(G, id)) { sfx('bad'); toast(`Not enough time to get to ${LOCATIONS[id].name}.`, 'bad'); return; }
  const mugged = mugging(G, p);
  sfx('travel');
  closePanel();
  render();
  if (mugged) { sfx('bad'); toast(mugged, 'bad'); shake(); }
  setTimeout(() => {
    if (!G || G.phase !== 'turn' || current(G).ai || current(G).loc !== id) return;
    burstOn('dust', document.querySelector(`.token[data-id="${p.id}"] ellipse`));
    flashPlace(id);
    setTimeout(() => { if (G && G.phase === 'turn' && !current(G).ai && current(G).loc === id && !paused) openPanel(); }, 170);
  }, 440);
}

// Coins, hearts and stars for good news, a small shake for bad news.
function celebrate(kind, before, el) {
  const p = current(G);
  const place = el && el.isConnected ? el : $('hud');
  if (p.cash > before.cash && !['sell', 'half', 'borrow'].includes(kind)) burstOn('coin', place, clamp((p.cash - before.cash) / 250, 0.5, 1));
  else if (p.wb > before.wb) burstOn('heart', place);
  else if (['study', 'apply', 'raise'].includes(kind)) burstOn('star', place);
  if (p.did.caught && kind === 'crime') shake();
}
const CASINO_MOVES = ['slots', 'roulette', 'cards', 'hit', 'stand'];
function act(id, el) {
  const before = { cash: current(G).cash, wb: current(G).wb };
  const message = doAction(G, id);
  if (message === null) return;
  sureToEnd = false;
  const kind = id.split(':')[0];
  const table = CASINO_MOVES.includes(kind) ? G.casino : null;
  const caught = kind === 'crime' && current(G).did.caught;
  celebrate(kind, before, el);
  if (kind === 'crime') sfx(caught ? 'bad' : 'win');
  else if (table && !table.live) sfx(table.won ? 'win' : kind === 'slots' ? 'reels' : 'bad');
  else sfx({ work: 'coin', study: 'study', fun: 'good', sell: 'coin', half: 'coin', apply: 'good', raise: 'good' }[kind] || 'click');
  toast(message, caught ? 'bad' : table && !table.live && !table.won ? 'plain' : 'good');
  if (caught && !current(G).hours) { G.phase = 'busted'; render(); return; }
  render();
  openPanel();
}

// ---------- full screens ----------
function drawTitle() {
  $('game').hidden = true;
  const old = loadSave();
  const going = old && old.phase !== 'over';
  const cast = [['penny', 'casual'], ['manny', 'smart'], ['paige', 'suit'], ['bill', 'none']].map(([id, outfit], i) => `<svg viewBox="0 0 120 240" style="--i:${i}"><ellipse cx="60" cy="232" rx="52" ry="8" fill="${INK}" opacity=".35"/>${person240(id, outfit)}</svg>`).join('');
  showScreen(`<div class="backdrop" aria-hidden="true"></div>
    <div class="title"><h1>Rent's Due</h1><p>Get a job. Buy some trousers. Beat your friends at being an adult. For 1 to 4 players on one computer.</p>
    <div class="row">${going ? button('continue', `Continue week ${old.week}`, 'big', 'data-focus') : ''}${button('setup', 'New game', going ? 'large' : 'big', going ? '' : 'data-focus')}${button('help', 'How to play', 'large')}</div></div>
    <div class="cast" aria-hidden="true">${cast}</div>`, 'poster');
  showTown($('screen').querySelector('.backdrop'), '', 0.8, 0.5);
}

const HELP = [
  ['Fill all four goals', () => `<div class="helpgoals">${GOALS.map(g => `<span class="${g}">${icon(g)}${GOAL_NAMES[g]}<i class="bar"><i></i></i></span>`).join('')}</div>`, 'Money is cash plus investments, minus card debt. Career is mostly your job title. Wellbeing drops every week, because life. Be the first to fill all four to win. If time runs out first, the closest player wins.'],
  ['Spend your 60 hours', () => `<svg viewBox="-100 -140 200 205">${BUILDINGS.home()}</svg>`, 'Each turn is one week. Click a building to go there, then pick what to do. Far trips take much longer, so a bike pays off. When it gets dark, your week is nearly over.'],
  ['Stay fed, dressed and housed', () => `<svg viewBox="0 0 330 240">${['casual', 'smart', 'suit'].map((o, i) => `<g transform="translate(${i * 105} 0)">${person240(['joy', 'ivy', 'kam'][i], o)}</g>`).join('')}</svg>`, 'Buy groceries every week. Clothes wear out, and better jobs need better clothes. Rent is paid when you end the week. Find a nicer home at Rent-a-Hovel.'],
  ['Study, then climb', () => `<svg viewBox="-90 -125 180 185">${BUILDINGS.campus()}</svg>`, `Courses at ${LOCATIONS.campus.name} unlock better jobs at the ${LOCATIONS.jobs.name}. The yellow tip under the map always suggests a good next step.`],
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
    const target = targetsFor(s.goals, gameLength);
    const left = pointsLeft(s);
    const human = s.type === 'human', custom = human && s.custom;
    const life = human ? `<div class="life">${custom ? '<b>Your own split</b><small>Share 200 points. More points means a higher target.</small>' : `<button data-seat="${i}" data-plan="-1" aria-label="Previous goal plan">‹</button><div><b>${PLANS_FOR_LIFE[s.plan].name}</b><small>${PLANS_FOR_LIFE[s.plan].text}</small></div><button data-seat="${i}" data-plan="1" aria-label="Next goal plan">›</button>`}</div>` : '<div class="life"><div><b>Its own agenda</b><small>AI rivals choose for themselves.</small></div></div>';
    const goals = GOALS.map(g => `<div class="pick ${g} ${custom ? 'custom' : ''}"><span>${icon(g)}${GOAL_NAMES[g]}</span>${custom ? `<button data-seat="${i}" data-goal="${g}" data-by="-10" aria-label="Less ${GOAL_NAMES[g]}" ${s.goals[g] <= RULES.goalMin ? 'disabled' : ''}>−</button>` : ''}${custom ? `<b>${s.goals[g]}</b>` : ''}${custom ? `<button data-seat="${i}" data-goal="${g}" data-by="10" aria-label="More ${GOAL_NAMES[g]}" ${s.goals[g] >= RULES.goalMax || left < 10 ? 'disabled' : ''}>+</button>` : ''}<small>${goalText(g, target[g])}</small></div>`).join('');
    return `<article class="seat" style="--c:${COLOURS[s.colour].hex}"><div class="types">${types}</div>
      <div class="char"><button data-seat="${i}" data-char="-1" aria-label="Previous character">‹</button>${portrait(s.char, 'casual', COLOURS[s.colour].hex)}<button data-seat="${i}" data-char="1" aria-label="Next character">›</button></div>
      <h2>${c.name}</h2><p class="bio">${c.bio}</p><p class="perk">${c.perkText}.</p>
      ${s.type === 'human' ? `<label>Your name<input data-seat="${i}" maxlength="14" value="${esc(s.name)}" placeholder="${c.name}"></label>` : ''}
      <div class="colours">${COLOURS.map((k, n) => `<button data-seat="${i}" data-colour="${n}" aria-pressed="${s.colour === n}" aria-label="${k.name}" ${inUse(i, 'colour', n) ? 'disabled' : ''}>${badge(n, 30)}</button>`).join('')}</div>
      ${life}<div class="goalpick"><h3>${gameLength === 'unlimited' ? 'Goals to pass on the way' : 'To win, reach'}</h3>${goals}${custom ? `<p class="left ${left ? 'bad' : ''}">${left ? `${left} points left to spend` : 'All 200 points spent'}</p>` : ''}</div>
      ${human ? `<button class="link" data-seat="${i}" data-custom="1">${custom ? 'Use a ready-made plan' : 'Customise goals'}</button>` : ''}</article>`;
  };
  const old = loadSave(), saved = old && old.phase !== 'over' ? old : null;
  const people = seats.filter(s => s.type === 'human').length;
  const unspent = seats.findIndex(s => s.type === 'human' && pointsLeft(s));
  const problem = !people ? 'Add at least one human.' : unspent >= 0 ? `Player ${unspent + 1} still has points to spend.` : '';
  showScreen(`<div class="setup"><header><h1>Who's paying rent?</h1><p>Pick a character and what you want from life. Be the first to reach all four of your targets.</p>
      <div class="lengths" role="group" aria-label="Game length">${Object.entries(LENGTHS).map(([id, l]) => `<button data-length="${id}" aria-pressed="${gameLength === id}"><b>${l.name} game</b><small>${l.text}</small></button>`).join('')}</div></header>
    <div class="seats">${seats.map(seatHTML).join('')}</div>
    <footer>${button('title', 'Back')}<p class="${problem ? 'bad' : ''}">${problem || (saved ? `Starting replaces your saved game (week ${saved.week}).` : '')}</p>${button('start', 'Start the game', 'big', problem ? 'disabled' : '')}</footer></div>`);
}

// Finds the button that replaced this one after a redraw, so the keyboard keeps its place.
function refocus(old) {
  const same = [...$('screen').querySelectorAll('button')].find(b => !b.disabled && Object.keys(old).every(key => b.dataset[key] === old[key]) && Object.keys(b.dataset).length === Object.keys(old).length);
  if (same) same.focus({ preventScroll: true });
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
  const old = { ...b.dataset };
  drawSetup();
  $('screen').scrollTop = scroll;
  refocus(old);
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
  G = newGame(seats.filter(s => s.type !== 'empty').map(s => ({ ...s, name: (s.type === 'human' && s.name.trim()) || CHARACTERS[s.char].name, ai: s.type === 'ai' })), gameLength);
  $('tokens') && ($('tokens').innerHTML = '');
  sfx('news');
  if (!localStorage.getItem('rentsdue-seen-help')) { helpBack = render; drawHelp(); return; }
  render();
}

// One line about prices, plus a warning while a wave of inflation or deflation lasts.
function priceNews() {
  if (G.week < 2) return '';
  const { mood, rate, level } = G.economy, wave = ECONOMY[mood], since = Math.round((level - 1) * 100);
  return `<h2>Shop prices ${Math.abs(rate) < 0.005 ? '<em>steady</em>' : `<em class="${rate > 0 ? 'down' : 'up'}">${rate > 0 ? '▲' : '▼'} ${Math.abs(rate * 100).toFixed(1)}%</em>`}</h2><p class="verdict">${wave.title ? `<b>${wave.title}!</b> ${wave.text} ` : ''}${since ? `${Math.abs(since)}% ${since > 0 ? 'above' : 'below'} week 1.` : ''}</p>`;
}

function drawNews() {
  const order = G.order.map(id => `<li>${nameTag(G.players[id])}</li>`).join('');
  showScreen(`<div class="paper"><p class="masthead">The Daily Overdraft</p><p class="dateline">Week ${G.week}. Price: too much.</p>
    <div class="lead ${G.front ? 'two' : ''}"><section><h1>${G.headline.title}</h1><p class="story">${G.headline.text}</p></section>${G.front ? `<aside class="front">${person(G.players[G.front.id])}<div><h2>${esc(G.front.title)}</h2><p>${esc(G.front.text)}</p></div></aside>` : ''}</div>
    <div class="cols ${G.length}"><section><h2>Markets</h2><div class="prices ${G.length}">${Object.keys(G.market).map(id => `<span>${stockTag(id)}<b>${sharePrice(G.market[id].price)}</b>${G.week > 1 ? change(weekChange(G.market[id])) : ''}</span>`).join('')}</div>
      ${G.heard.map(g => `<p class="verdict">The ${STOCKS[g.stock].name} tip was <b class="${g.right ? 'up' : 'down'}">${g.right ? 'true' : 'nonsense'}</b>.</p>`).join('')}${priceNews()}</section>
    <section><h2>Heard around town</h2>${rumours()}</section>
    <section><h2>At the ${LOCATIONS.outlet.name}</h2><p>${dealList()}</p><h2>This week's order</h2><ol>${order}</ol></section></div>
    ${G.notices.length ? `<p class="notices"><b>Town notices</b>${G.notices.map(n => `<span>${esc(n)}</span>`).join(' ')}</p>` : ''}
    ${button('week', G.week === 1 ? 'Face the week' : 'Start the week', 'big', 'data-focus')}</div>`, 'veil');
}

function drawPass(p) {
  const alone = humans().length === 1, tired = tiredHours(p) > 0;
  if (alone && !p.owed && !tired) { beginTurn(); return; }
  const why = [p.owed ? `Community service takes ${p.owed} h.` : '', tired ? 'You are too tired to function.' : ''].filter(Boolean).join(' ');
  showScreen(`<div class="pass" style="--c:${COLOURS[p.colour].hex}"><p>${alone ? 'Back to you' : 'Pass the laptop to'}</p><div class="big-face">${wholePerson(p)}${badge(p.colour, 84)}</div>
    <h1>${esc(p.name)}</h1><p>${why ? `${why} You have ${startHours(p)} h this week.` : 'Everyone else: no helpful sighing.'}</p>${button('begin', `I'm ${esc(p.name)}. Go.`, 'big', 'data-focus')}</div>`, 'full');
}

function beginTurn() {
  startTurn(G);
  sureToEnd = false;
  if (!current(G).ai) sfx('turn');
  render();
}

function drawEvent(p) {
  const r = G.event.result, e = r ? { ...(G.event.kind ? { title: G.event.title, who: G.event.who, player: G.event.player } : popup(G)) } : popup(G);
  const effects = c => [c.cash && `${c.cash > 0 ? '+' : ''}${cash$(c.cash)}`, c.shiftPay && `+${cash$(c.shiftPay * wageFor(G, p, p.job))}`, c.hours && `${c.hours} h`, c.wb && `${c.wb > 0 ? '+' : ''}${c.wb} Wellbeing`, c.food && 'a week of food', c.study && `${c.study} h of course work`, c.hustle && `+${c.hustle} side hustle`, c.network && `+${c.network} Career`].filter(Boolean).join(', ');
  const hint = c => c.hint || [effects(c), c.chance !== undefined && `Could go well: ${effects(c.win) || 'no harm done'}. Or badly: ${effects(c.lose) || 'nothing'}`].filter(Boolean).join('. ') || 'Free';
  const guest = e.who ? portrait(e.who) : e.player !== undefined ? playerPortrait(G.players[e.player]) : '';
  showScreen(`<div class="note ${guest ? 'visit' : ''}"><div class="corner">${person(p)}</div>${guest ? `<div class="guest">${guest}</div>` : ''}<h1>${esc(e.title)}</h1>${r ? `<p class="story">${esc(r.text)}</p>${chips(r.changes)}${button('event-ok', 'On with the week', 'big', 'data-focus')}`
    : `<p class="story">${esc(e.text)}</p>${e.gives ? `<p class="gives">${e.deal ? `<b>${e.deal}</b>` : ''}${e.gives}</p>` : ''}<div class="choices">${e.choices.map((c, i) => `<button class="btn big" data-choice="${i}" ${c.block ? 'disabled' : ''}><span>${esc(c.label)}<small>${esc(c.block || hint(c))}</small></span></button>`).join('')}</div>`}</div>`, 'veil');
}

function drawBusted(p) {
  showScreen(`<div class="note"><div class="corner">${person(p)}</div><h1>Busted!</h1><p class="story">You ran out of hours, so your week ends here. ${p.owed ? `The other ${p.owed} hours of community service come off next week.` : 'At least the vest is reflective.'}</p>${button('busted-ok', 'Face the bills', 'big', 'data-focus')}</div>`, 'veil');
}

function drawReceipt(p) {
  const r = G.receipt;
  const s = goalStatus(G, p);
  showScreen(`<div class="receipt"><h1>Rent's due</h1><p class="dateline">${esc(p.name)}, week ${G.week}</p>
    <ul>${r.lines.map(l => `<li class="${l.debt || l.warn ? 'bad' : ''}"><span>${l.label}</span><b>${l.amount ? cash$(l.amount) : ''}</b></li>`).join('')}</ul>
    <p class="sum"><span>Cash left</span><b>${cash$(p.cash)}</b></p><p class="sum"><span>End-of-week Wellbeing</span><b>${r.wb > 0 ? '+' : ''}${r.wb}, now ${Math.floor(p.wb)}</b></p>
    ${p.finished ? '<p class="done">You hit every target! Everyone gets to finish the round.</p>' : `<p class="thanks">${s.pct.wellbeing < 0.5 ? 'Thank you for shopping at Rock Bottom.' : p.debt ? 'Your bank says hi.' : G.week < 3 ? `Life costs everyone ${RULES.weeklyDrain} Wellbeing a week. Nicer homes win some back.` : 'No refunds. No survivors.'}</p>`}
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
  ['studied', 'Professional student', n => `${n} hours of study`], ['fun', 'Most emotionally available', n => `${n} hours of self-care`], ['trips', 'Frequent mover', n => `${n} trips across town`], ['casino', 'The casino thanks you', n => `lost ${cash$(n)} there`], ['crime', 'Most wanted', n => `made ${cash$(n)} in the alley`], ['robbed', 'Needed a safe', n => `robbed of ${cash$(n)}`],
];
// One framed certificate per player, best life first. The buttons on top switch between them.
let certificateOf = null;
function certificateStats(p) {
  const s = p.stats, hours = n => `${Math.round(n).toLocaleString('en-CA')} h`;
  return [
    ['Weeks survived', G.week], ['Net worth', cash$(netWorth(G, p))], ['Final job', JOBS[p.job].name], ['Home', HOMES[p.home].name],
    ['Earned at work', cash$(s.earned)], ['Rent paid', cash$(s.rent)], ['Time at work', hours(p.hoursWorked)], ['Time studying', hours(s.studied)],
    ['Time having fun', hours(s.fun)], ['Trips across town', s.trips.toLocaleString('en-CA')], [s.casino > 0 ? 'Lost at the casino' : 'Won at the casino', cash$(Math.abs(s.casino))], ['Made in the alley', cash$(s.crime)],
  ];
}
function drawCertificate() {
  const ranked = [...G.players].sort((a, b) => score(G, b) - score(G, a));
  const p = G.players[certificateOf] || G.players[G.winner], life = lifeScore(G, p);
  const treasures = Object.keys(TREASURES).filter(id => p.items[id]);
  const tabs = ranked.length < 2 ? '' : `<div class="tabs" role="group" aria-label="Whose certificate">${ranked.map((q, i) => `<button data-cert="${q.id}" aria-pressed="${q === p}">${i + 1}. ${nameTag(q)} <b>${lifeScore(G, q).total}</b></button>`).join('')}</div>`;
  showScreen(`<div class="retired"><div class="row">${tabs}<span class="next">${button('setup', 'New game', 'gold', 'data-focus')}${button('title', 'Title screen')}</span></div>
    <article class="certificate" style="--c:${COLOURS[p.colour].hex}">
      <header><p>The Town of Rent's Due hereby presents this</p><h1>Certificate of Adulthood</h1></header>
      <div class="holder">${playerPortrait(p)}<h2>${esc(p.name)}</h2><div class="seal" aria-label="Grade ${life.grade}">${life.grade}</div><p class="score"><b>${life.total}</b> out of 1000</p><p class="rank">${life.rank}</p><p class="remark">${life.remark}</p></div>
      <div class="record">
        <dl class="stats">${certificateStats(p).map(([label, value]) => `<div><dt>${label}</dt><dd>${value}</dd></div>`).join('')}</dl>
        <ul class="points">${Object.keys(LIFE).map(key => `<li class="${key}"><span>${LIFE[key].name}</span><i class="bar"><i style="width:${life.parts[key] / LIFE[key].points * 100}%"></i></i><b>${life.parts[key]} <small>of ${LIFE[key].points}</small></b></li>`).join('')}</ul>
        <p class="hoard">${treasures.length ? treasures.map(id => `<span title="${esc(TREASURES[id].name)}">${mini('-2 -2 52 52', TREASURE_ART[id]())}</span>`).join('') + `<em>${treasures.length} of ${Object.keys(TREASURES).length} treasures found</em>` : '<em>No treasures found. Some very odd things are for sale in this town.</em>'}</p>
        <footer><span><i>The Landlord</i>Signed, with regret</span><span><i>The Bank</i>Witness, for a fee</span></footer>
      </div>
    </article></div>`);
}

function drawOver() {
  if (G.length === 'unlimited') { drawCertificate(); return; }
  setTimeout(() => { burst('confetti', innerWidth * 0.3, innerHeight * 0.45, 0.6); burst('confetti', innerWidth * 0.7, innerHeight * 0.45, 0.6); }, 200);
  const winner = G.players[G.winner];
  const ranked = [winner, ...G.players.filter(p => p !== winner).sort((a, b) => score(G, b) - score(G, a))];
  const rows = ranked.map((p, i) => { const s = goalStatus(G, p); return `<tr style="--c:${COLOURS[p.colour].hex}"><th scope="row">${i + 1}. ${nameTag(p)}<small>${JOBS[p.job].name}, ${HOMES[p.home].name.toLowerCase()}</small></th>${GOALS.map(g => `<td class="${g}">${goalText(g, s.now[g])} <small>of ${goalText(g, s.target[g])}</small><i class="bar"><i style="width:${s.pct[g] * 100}%"></i></i></td>`).join('')}<td><b>${Math.floor(s.overall * 100)}%</b></td></tr>`; }).join('');
  const awards = AWARDS.map(([key, title, say]) => { const best = [...G.players].sort((a, b) => b.stats[key] - a.stats[key])[0]; return best.stats[key] > 0 ? `<li><b>${title}</b>${nameTag(best)}<small>${say(best.stats[key])}</small></li>` : ''; }).join('');
  showScreen(`<div class="over"><div class="champ" style="--c:${COLOURS[winner.colour].hex}">${playerPortrait(winner)}<div><h1>${esc(winner.name)} wins at adulthood</h1><p>${G.byTime ? `Nobody hit every target by week ${G.week}, so the closest one wins. Very adult.` : `Hit every target in week ${G.week}. Rent is still due on Sunday.`}</p></div></div>
    <table><thead><tr><th>Player</th>${GOALS.map(g => `<th>${GOAL_NAMES[g]}</th>`).join('')}<th>Total</th></tr></thead><tbody>${rows}</tbody></table>
    <ul class="awards">${awards}</ul><div class="row">${button('setup', 'New game', 'big', 'data-focus')}${button('title', 'Title screen')}</div></div>`);
}

const toggle = (act, label, on) => `<button class="switch" data-act="${act}" role="switch" aria-checked="${on}"><span>${label}</span><i></i></button>`;
let sureToRetire = false;
function drawMenu() {
  paused = true;
  showScreen(`<div class="note"><h1>Paused</h1><p class="story">The game saves itself after every move.</p>
    <div class="switches">${toggle('music', 'Music', musicOn)}${toggle('mute', 'All sound', !muted)}${toggle('tips', 'Tips on the map', tipsOn)}</div>
    <div class="row">${button('resume', 'Keep playing', 'big', 'data-focus')}${button('help', 'How to play', 'large')}${button('title', 'Save and quit', 'large')}</div>
    ${G.length === 'unlimited' ? `<p class="retire">${button('retire', sureToRetire ? 'Sure? This ends the game for everyone' : 'Retire and get your certificate')}</p>` : ''}</div>`, 'veil');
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
    else if (G.phase === 'event') { const { title } = popup(G); aiEvent(G); text = `${title}${/[.!?]$/.test(title) ? '' : '.'} ${G.event.result.text}`; closeEvent(G); }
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
  mute: () => { setMuted(!muted); drawTop(); if (paused) { drawMenu(); refocus({ act: 'mute' }); } else $('top').querySelector('[data-act=mute]').focus(); },
  music: () => { setMusic(!musicOn); drawMenu(); refocus({ act: 'music' }); },
  tips: () => { tipsOn = !tipsOn; localStorage.setItem('rentsdue-tips', tipsOn ? '1' : '0'); drawMenu(); refocus({ act: 'tips' }); },
  help: () => { helpBack = paused ? drawMenu : render; drawHelp(); },
  'help-ok': () => { localStorage.setItem('rentsdue-seen-help', '1'); helpBack(); },
  menu: () => { sureToRetire = false; drawMenu(); },
  retire: () => {
    if (!sureToRetire) { sureToRetire = true; drawMenu(); refocus({ act: 'retire' }); return; }
    paused = false; certificateOf = null; closePanel(); retire(G); sfx('win'); render();
  },
  resume: () => { paused = false; render(); if (document.activeElement === document.body) $('top').querySelector('[data-act=menu]').focus(); },
  week: () => { G.phase = 'pass'; render(); },
  begin: beginTurn,
  'event-ok': () => { closeEvent(G); render(); },
  end: () => {
    if (handOpen()) return;
    if (current(G).hours >= 4 && !sureToEnd) { sureToEnd = true; drawHud(); $('hud').querySelector('.end').focus(); return; }
    sureToEnd = false; closePanel(); endTurn(G); sfx(G.receipt.short ? 'bad' : 'coin'); render(); if (G.receipt.short) shake();
  },
  'busted-ok': () => { closePanel(); G.phase = 'turn'; endTurn(G); sfx('bad'); render(); },
  next: () => { nextTurn(G); render(); },
  'weekend-ok': () => { endWeek(G); sfx(G.phase === 'over' ? 'win' : 'news'); render(); },
  skip: () => { skipAI = true; },
  close: () => { if (!handOpen()) closePanel(); },
};

document.addEventListener('click', e => {
  startAudio();
  const place = e.target.closest('.place');
  if (place) { if (e.detail < 2) goTo(place.dataset.loc); return; } // the second half of a double click must not start a trip
  const b = e.target.closest('button');
  if (!b || b.disabled) return;
  const bet = b.dataset.do && [...CASINO_MOVES, 'crime'].includes(b.dataset.do.split(':')[0]);
  if ((b.dataset.act || b.dataset.choice || bet) && e.detail > 1) return; // a double click must not press the next screen's button
  if (b.dataset.act) { if (!['end', 'next', 'begin', 'weekend-ok', 'start'].includes(b.dataset.act)) sfx('click'); ACTS[b.dataset.act](); }
  else if (b.dataset.cert) { certificateOf = Number(b.dataset.cert); sfx('click'); drawCertificate(); refocus({ cert: b.dataset.cert }); }
  else if (b.dataset.do) act(b.dataset.do, b);
  else if (b.dataset.choice) { chooseEvent(G, Number(b.dataset.choice)); sfx(G.event.result.changes.some(c => !c.good) ? 'bad' : 'good'); render(); }
  else if (b.dataset.pick) chooseWeekend(Number(b.dataset.id), b.dataset.pick);
  else if (b.dataset.jump) $(b.dataset.jump).scrollIntoView({ block: 'start', behavior: CALM.matches ? 'auto' : 'smooth' });
  else if (b.dataset.length) { gameLength = b.dataset.length; sfx('click'); const scroll = $('screen').scrollTop; drawSetup(); $('screen').scrollTop = scroll; refocus({ length: gameLength }); }
  else if (b.dataset.seat) setupClick(b);
});
// Hovering a building also lights up its label, and the other way round.
document.addEventListener('mouseover', e => {
  const place = e.target.closest('.place');
  document.querySelectorAll('#map .place').forEach(el => el.classList.toggle('hot', !!place && el.dataset.loc === place.dataset.loc));
});
document.addEventListener('input', e => { if (e.target.dataset.seat) seats[e.target.dataset.seat].name = e.target.value; });
document.addEventListener('keydown', e => {
  if (e.repeat && (e.key === 'Enter' || e.key === ' ') && e.target.closest && e.target.closest('button, .place')) { e.preventDefault(); return; } // holding a key must not skip screens
  if (e.key === 'Escape') { if (paused) ACTS.resume(); else if (!$('panel').hidden) ACTS.close(); return; }
  const place = e.target.closest && e.target.closest('.place');
  if (place && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); goTo(place.dataset.loc); return; }
  if (!G || G.phase !== 'weekend' || e.repeat || paused || e.ctrlKey || e.metaKey || e.altKey) return;
  WEEKEND_KEYS.forEach((keys, id) => {
    const at = keys.indexOf(e.key.toUpperCase());
    if (at >= 0 && G.players[id] && !G.players[id].ai) chooseWeekend(id, at ? 'b' : 'a');
  });
});

addEventListener('resize', () => { if ($('map').firstChild && !$('game').hidden) fitLabels(); });
document.body.insertAdjacentHTML('afterbegin', `<svg width="0" height="0" style="position:absolute" aria-hidden="true">${DEFS}</svg>`);
render();
