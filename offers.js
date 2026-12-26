// RENT'S DUE: the pop-ups. Offers that get better over time, dares, the lottery, taxes and the front page.
// No screen code in here. popup(G) describes the pop-up that is open: its words, and what each choice does.

// ---------- what a player has signed up for ----------

const tierOf = (p, kind) => (p.tiers[kind] ? OFFERS[kind].tiers[p.tiers[kind] - 1] : null);
const cardLimit = p => (p.tiers.card ? tierOf(p, 'card').limit * scaleOf(p) : RULES.borrowLimit);
const loanSize = p => (p.tiers.card ? tierOf(p, 'card').loan * scaleOf(p) : RULES.loan);
const coachOf = p => tierOf(p, 'coach') || RAISE;
const guarded = p => !!p.tiers.pet && !!tierOf(p, 'pet').guard;
// The share of a loss that insurance pays back. what = 'stolen' or 'bills'.
const covered = (p, what) => (p.tiers.insurance ? tierOf(p, 'insurance')[what] : 0);
const tierWellbeing = p => ['pet', 'card'].reduce((sum, kind) => sum + (p.tiers[kind] ? tierOf(p, kind).wb || 0 : 0), 0);

const billName = (kind, tier) => (OFFERS[kind].food ? `Food for your ${tier.name.toLowerCase()}` : kind === 'card' ? `${tier.name} fee` : tier.name);
// This week's bills for all of it. The first week is paid on the spot, and a week you cancel in still counts.
function tierBills(G, p) {
  const running = Object.keys(OFFERS).filter(kind => p.tiers[kind] && !OFFERS[kind].once && !p.did[`paid:${kind}`]);
  return [...running.map(kind => ({ label: billName(kind, tierOf(p, kind)), amount: todays(G, tierOf(p, kind).price) })), ...(p.did.leftover || [])];
}

// Shown at home, next to the other subscriptions.
function addTierCancels(G, p, add) {
  Object.keys(OFFERS).filter(kind => p.tiers[kind] && !OFFERS[kind].once).forEach(kind => {
    const tier = tierOf(p, kind), pet = OFFERS[kind].food;
    add(`drop:${kind}`, 'Weekly subscriptions', pet ? `Find a new home for your ${tier.name.toLowerCase()}` : `Cancel: ${tier.name}`, `${cash$(todays(G, tier.price))} a week. ${tier.gives.replace('{limit}', cash$(cardLimit(p)))}`, 1, 0, () => {
      if (!p.did[`paid:${kind}`]) p.did.leftover = [...(p.did.leftover || []), { label: billName(kind, tier), amount: todays(G, tier.price) }];
      p.tiers[kind] = 0;
      return pet ? 'It looked back once. You did not cry. Much.' : 'Cancelled. You still pay for this week.';
    });
  });
}

// ---------- paying on the spot ----------

const canPay = (p, amount) => amount <= p.cash || (!p.frozen && p.debt + amount - p.cash <= cardLimit(p));
const cardBlock = (p, amount) => (canPay(p, amount) ? '' : p.frozen ? 'Not enough cash, and your card is frozen' : 'Not enough cash, and your card would be declined');
const cardNote = (p, amount) => (amount > p.cash && canPay(p, amount) ? `. ${cash$(amount - Math.max(0, p.cash))} goes on your card` : '');
// Takes the money. Whatever the cash can't cover goes on the card. Returns the labels for the screen.
function payNow(p, amount) {
  p.cash -= amount;
  const short = Math.max(0, -p.cash);
  p.debt += short;
  p.cash += short;
  return [{ label: `-${cash$(amount)}`, good: false }, ...(short ? [{ label: `${cash$(short)} of it went on your card`, good: false }] : [])];
}

// ---------- which pop-up comes next ----------

const paceOf = G => OFFER_PACE[G.length];
// The best version that is out this week, counted from 1. 0 = nothing yet.
const bestTier = (G, kind) => OFFERS[kind].tiers.reduce((best, t, i) => (inGame(G, t) && G.week >= Math.round(t.from * paceOf(G)) ? i + 1 : best), 0);
const bestBox = G => BOXES.reduce((best, b, i) => (inGame(G, b) && G.week >= Math.round(b.from * paceOf(G)) ? i + 1 : best), 0);
const ticketsOf = (G, p) => G.lottery.sold[p.id] || 0;

// Some pop-ups can't wait: a dare to answer, taxes, and a new and better newspaper.
function urgentPopup(G, p) {
  if (G.week === 1) return null;
  const dare = G.bets.find(b => b.to === p.id && b.state === 'asked');
  if (dare) return { kind: 'dared', bet: dare.id, result: null };
  if (G.week % TAX.every === 0 && p.taxed !== G.week) {
    const earned = p.stats.earned - p.taxFrom, due = Math.round(earned * TAX.rate);
    Object.assign(p, { taxed: G.week, taxFrom: p.stats.earned });
    if (due >= 10) return { kind: 'tax', earned, due, result: null };
  }
  const paper = bestTier(G, 'news');
  if (paper <= p.tiers.news || paper <= (p.asked.paper || 0) || p.did.popup) return null;
  Object.assign(p.asked, { paper, news: G.week });
  return { kind: 'offer', id: 'news', tier: paper, result: null };
}

function drawPopup(G, p) {
  const urgent = urgentPopup(G, p);
  if (urgent || G.week === 1 || rand() > POPUPS.chance) return urgent;
  const offers = rand() < POPUPS.offers ? openOffers(G, p) : [];
  if (!offers.length) return drawPersonal(G, p);
  // Things a player has never seen come first.
  const fresh = offers.filter(id => p.asked[id] === undefined);
  const id = pick(fresh.length ? fresh : offers);
  p.asked[id] = G.week;
  if (OFFERS[id]) return { kind: 'offer', id, tier: bestTier(G, id), result: null };
  return { kind: id, tier: id === 'box' ? bestBox(G) : 0, topic: id === 'dare' ? pick(Object.keys(DARES)) : '', result: null };
}

function openOffers(G, p) {
  const ready = id => G.week - (p.asked[id] === undefined ? -99 : p.asked[id]) >= POPUPS.again;
  const wants = {
    card: !p.frozen, coach: p.job !== 'gig' && p.raise < RAISE.raise * RAISE.most,
    lottery: ticketsOf(G, p) < LOTTERY.most, box: bestBox(G) > 0, cousin: !p.loan,
    dare: G.players.length > 1 && G.week + DARE.weeks < LENGTHS[G.length].weeks && !G.bets.some(b => b.by === p.id),
  };
  return [...Object.keys(OFFERS).filter(id => bestTier(G, id) > p.tiers[id]), 'lottery', 'dare', 'box', 'cousin'].filter(id => ready(id) && wants[id] !== false);
}

// After a pop-up is answered. An urgent one can follow another.
function closeEvent(G) {
  const p = current(G);
  p.did.popup = 1;
  G.event = urgentPopup(G, p);
  G.phase = G.event ? 'event' : 'turn';
}

// ---------- what each pop-up says and does ----------

// Built fresh every time, so a saved game only has to remember which one it was.
function popup(G) {
  const e = G.event;
  return e.kind ? POPUP[e.kind](G, current(G), e) : PERSONAL.find(x => x.id === e.id);
}
const no = (label, text) => ({ label, hint: 'Costs nothing', run: () => ({ text: text || pick(NO_THANKS) }) });
const says = (label, good = true) => ({ label, good });

const POPUP = {
  offer(G, p, e) {
    const offer = OFFERS[e.id], t = offer.tiers[e.tier - 1], old = tierOf(p, e.id), price = todays(G, t.price);
    return {
      title: t.title, text: t.pitch, who: t.who || offer.who, deal: t.name,
      gives: `${t.gives.replace('{limit}', cash$((t.limit || 0) * scaleOf(p)))}${old ? ` Replaces your ${old.name}.` : ''}`,
      choices: [{
        label: offer.yes, hint: `${cash$(price)}${offer.once ? ', once' : offer.food ? ' a week for food' : ' a week'}${cardNote(p, price)}`, block: cardBlock(p, price),
        run: () => {
          p.tiers[e.id] = e.tier;
          p.did[`paid:${e.id}`] = 1;
          if (e.id === 'news') needStories(G, t.tips);
          if (e.id === 'pet') note(G, p, 'pet', 1, t.name.toLowerCase());
          return { text: offer.done, changes: [says(t.name), ...payNow(p, price)] };
        },
      }, no(offer.no)],
    };
  },

  dare(G, p, e) {
    const others = G.players.filter(q => q !== p);
    return {
      title: 'Feeling competitive?', text: `Pick someone and dare them: "${DARES[e.topic].brag}." After ${DARE.weeks} full weeks, the loser pays the winner.`,
      choices: [...others.map(q => ({
        label: `Dare ${q.name}`, hint: `For ${cash$(stakeOf(G, p, q))}`,
        run: () => {
          G.bets = [...G.bets, { id: `${G.week}-${p.id}`, by: p.id, to: q.id, topic: e.topic, stake: stakeOf(G, p, q), state: 'asked' }];
          return { text: `You slide a note across the table. ${q.name} has to answer on their next turn.` };
        },
      })), no('Stay humble', 'Very mature. Nobody noticed.')],
    };
  },

  dared(G, p, e) {
    const bet = G.bets.find(b => b.id === e.bet), rival = G.players[bet.by];
    return {
      title: `${rival.name} dares you!`, player: rival.id, text: `"${DARES[bet.topic].brag}." It starts next week, and ${DARE.weeks} weeks later the loser pays ${cash$(bet.stake)}.`,
      choices: [{
        label: 'You are on', hint: `Win or lose ${cash$(bet.stake)}`,
        run: () => { Object.assign(bet, { state: 'on', from: G.week + 1, due: G.week + 1 + DARE.weeks }); return { text: `You shake on it. ${rival.name} is already grinning.` }; },
      }, {
        label: 'Back out', hint: `-${DARE.chicken} Wellbeing, and some clucking`,
        run: () => {
          G.bets = G.bets.filter(b => b !== bet);
          p.wb = clamp(p.wb - DARE.chicken, 0, 100);
          note(G, rival, 'chicken', 1, '', p.id);
          return { text: 'Cluck cluck cluck.', changes: [says(`-${DARE.chicken} Wellbeing`, false)] };
        },
      }],
    };
  },

  lottery(G, p) {
    const price = todays(G, LOTTERY.price), most = LOTTERY.most - ticketsOf(G, p);
    const buy = n => ({
      label: n === 1 ? 'Buy one ticket' : `Buy ${n} tickets`, hint: `${cash$(price * n)}${cardNote(p, price * n)}`, block: cardBlock(p, price * n),
      run: () => { sellTickets(G, p, n); return { text: n === 1 ? 'You rub it for luck. It is not that kind of ticket.' : 'You fan them out like a losing hand of cards.', changes: payNow(p, price * n) }; },
    });
    return { who: 'lottohost', title: `The jackpot is ${cash$(G.lottery.pot)}`, text: '"It has to be somebody! It is usually nobody!" The draw is at the end of the week.', choices: [buy(1), ...(most > 1 ? [buy(most)] : []), no('Keep your money')] };
  },

  box(G, p, e) {
    const price = todays(G, BOXES[e.tier - 1].price);
    return {
      who: 'boxman', title: 'A man with a van and a box', text: '"No, you can\'t look inside. Yes, it is making that noise on purpose."', gives: 'It could be junk, cash, clothes or something for your home.',
      choices: [{ label: 'Buy the box', hint: `${cash$(price)}${cardNote(p, price)}`, block: cardBlock(p, price), run: () => { const paid = payNow(p, price), found = openBox(G, p, price); return { text: found.text, changes: [...paid, ...found.changes] }; } }, no('Walk on', 'Behind you, the box sneezes.')],
    };
  },

  cousin(G, p) {
    const ask = todays(G, COUSIN.ask[Math.min(p.cousin, COUSIN.ask.length - 1)]);
    return {
      who: 'cousin', title: 'Your cousin needs a favour', text: p.cousin ? '"Remember how I paid you back last time? This idea is even better."' : '"It is a sure thing. I can\'t say what it is. That is how sure it is."', gives: `He promises to pay back double in ${COUSIN.weeks} weeks.`,
      choices: [{ label: `Lend him ${cash$(ask)}`, hint: `He says you get ${cash$(ask * COUSIN.back)} back${cardNote(p, ask)}`, block: cardBlock(p, ask), run: () => { p.loan = { amount: ask, due: G.week + COUSIN.weeks }; return { text: 'He hugs you for slightly too long.', changes: payNow(p, ask) }; } },
        no('Pretend to be asleep', 'He waits for a while. You snore. It works.')],
    };
  },

  tax(G, p, e) {
    const cheap = Math.round(e.due * TAX.bluff), fine = Math.round(e.due * TAX.fine);
    return {
      who: 'taxofficer', title: 'Tax time', text: `"You earned ${cash$(e.earned)} since we last spoke. We would like ${cash$(e.due)} of it."`,
      choices: [
        { label: 'Pay it honestly', hint: `${cash$(e.due)}${cardNote(p, e.due)}`, run: () => ({ text: 'She stamps a form. You feel oddly proud.', changes: payNow(p, e.due) }) },
        { label: 'Get creative', hint: `Pay only ${cash$(cheap)}. If they check, it's ${cash$(fine)} and ${TAX.wb} Wellbeing`, run: () => {
          if (rand() < TAX.works) return { text: 'She raises one eyebrow, then moves on to the next victim.', changes: payNow(p, cheap) };
          p.wb = clamp(p.wb - TAX.wb, 0, 100);
          note(G, p, 'audited');
          return { text: '"A goose is not a dependant." You have been audited.', changes: [...payNow(p, fine), says(`-${TAX.wb} Wellbeing`, false)] };
        } },
      ],
    };
  },
};

// ---------- mystery boxes ----------

function openBox(G, p, price) {
  let roll = rand() * Object.values(BOX_PRIZES).reduce((sum, n) => sum + n, 0);
  const kind = Object.keys(BOX_PRIZES).find(k => { roll -= BOX_PRIZES[k]; return roll < 0; }) || 'junk';
  const money = (amount, text) => { p.cash += amount; return { text, changes: [says(`+${cash$(amount)}`)] }; };
  const items = listFor(G, ITEMS).filter(([id, x]) => !p.items[id] && (!x.needs || p.items[x.needs]) && x.price <= price * 4).sort((a, b) => b[1].price - a[1].price).slice(0, 4);
  if (kind === 'junk') { note(G, p, 'box', price); return { text: pick(JUNK), changes: [says('Junk', false)] }; }
  note(G, p, 'boxwin');
  if (kind === 'jackpot') return money(Math.round(price * 8), 'Under the packing foam: a very fat envelope. The man in the van goes pale.');
  if (kind === 'item' && items.length) { const [id, x] = pick(items); p.items[id] = true; return { text: `It works! You own: ${x.name.toLowerCase()}.`, changes: [says(x.name)] }; }
  if (kind === 'suit' && weeksLeft(p, 'suit') < 6) { p.clothes.suit = CLOTHES.suit.weeks; return { text: 'A business suit. In your size. That is a bit worrying.', changes: [says(CLOTHES.suit.name)] }; }
  if (kind === 'food' && p.food < foodRoom(p)) { p.food++; return { text: 'A week of tinned soup. The labels are gone, so every meal is a surprise.', changes: [says('+1 week of food')] }; }
  return money(Math.round(price * between(1.3, 2.4)), 'A shoebox full of coins. You count them twice.');
}

// ---------- the lottery ----------

function sellTickets(G, p, n) { G.lottery.sold = { ...G.lottery.sold, [p.id]: ticketsOf(G, p) + n }; }

// Drawn when a new week starts. If nobody wins, the jackpot grows.
function drawLottery(G) {
  const pool = G.lottery, sold = Object.values(pool.sold).reduce((sum, n) => sum + n, 0);
  const winners = G.players.filter(p => ticketsOf(G, p) && rand() < 1 - (1 - LOTTERY.chance) ** ticketsOf(G, p));
  if (winners.length) {
    const each = Math.floor(pool.pot / winners.length);
    winners.forEach(p => { p.cash += each; note(G, p, 'lottery', each); });
    G.notices.push(`Lottery: ${winners.map(p => p.name).join(' and ')} won ${cash$(pool.pot)}!`);
  } else if (sold) G.notices.push(`Lottery: ${sold} ticket${sold === 1 ? '' : 's'} sold, and nobody won.`);
  const pot = winners.length ? LOTTERY.start[G.length] : pool.pot + between(...LOTTERY.grow[G.length]) + sold * LOTTERY.price / 2;
  G.lottery = { pot: Math.min(LOTTERY.biggest, Math.round(pot / 10) * 10), sold: {} };
}

// ---------- dares ----------

// A quarter of what the poorer one has in cash, within limits, as a round number.
function stakeOf(G, p, q) {
  const poorer = Math.min(netWorth(G, p), netWorth(G, q)), most = Math.max(DARE.most * scaleOf(p), poorer * 0.02);
  const raw = clamp(Math.min(p.cash, q.cash) * DARE.share, DARE.least, most), step = 10 ** Math.max(1, Math.floor(Math.log10(raw)) - 1);
  return Math.round(raw / step) * step;
}
const dareScore = (G, p, topic) => (topic === 'worth' ? netWorth(G, p) : p.stats[topic]);

function settleDares(G) {
  G.bets.filter(b => b.from === G.week).forEach(b => { b.start = [b.by, b.to].map(id => dareScore(G, G.players[id], b.topic)); });
  const over = G.bets.filter(b => b.due === G.week);
  over.forEach(b => {
    const pair = [b.by, b.to].map(id => G.players[id]);
    const gains = pair.map((p, i) => Math.round(dareScore(G, p, b.topic) - b.start[i]));
    if (gains[0] === gains[1]) { G.notices.push(`Bet: ${pair[0].name} and ${pair[1].name} tied. Nobody pays.`); return; }
    const [winner, loser] = gains[0] > gains[1] ? pair : [...pair].reverse();
    payNow(loser, b.stake);
    winner.cash += b.stake;
    note(G, winner, 'dareWon', b.stake, '', loser.id);
    G.notices.push(`Bet: ${winner.name} beat ${loser.name} on ${DARES[b.topic].unit} and takes ${cash$(b.stake)}.`);
  });
  G.bets = G.bets.filter(b => !over.includes(b));
}

// ---------- the cousin ----------

// Checked with the bills. Returns a line for the receipt, or null.
function cousinPays(G, p) {
  if (!p.loan || G.week < p.loan.due) return null;
  const { amount } = p.loan;
  p.loan = null;
  if (rand() < COUSIN.honest) { p.cousin++; p.cash += amount * COUSIN.back; return { label: 'Your cousin paid you back. Double!', amount: amount * COUSIN.back }; }
  note(G, p, 'cousin', amount);
  return { label: `Your cousin changed his number. ${cash$(amount)} is gone`, amount: 0, warn: true };
}

// ---------- the front page ----------

// Remembers something worth a headline. other = the id of the other player in the story.
function note(G, p, kind, n = 1, what = '', other = null) { G.deeds.push({ kind, id: p.id, n, what, other }); }

// Looks back at the week that just ended and picks the story people will laugh at most.
function frontPage(G) {
  const add = (p, kind, n = 1) => note(G, p, kind, n);
  G.players.forEach(p => {
    const since = key => p.stats[key] - (p.before[key] || 0);
    if (since('casino') >= 100) add(p, 'lost', since('casino'));
    if (since('casino') <= -100) add(p, 'won', -since('casino'));
    if (p.did.caught) add(p, 'caught');
    else if (since('crime') >= 100) add(p, 'crime', since('crime'));
    if (since('robbed') >= 80) add(p, 'robbed', since('robbed'));
    if (!wearing(p)) add(p, 'robe');
    if (p.did.graduated) note(G, p, 'graduated', 1, p.did.graduated);
    if (p.shifts >= 6) add(p, 'overwork', p.shifts);
    if (!p.shifts && !p.studies && !p.did.crime) add(p, 'lazy');
    if (since('takeout')) add(p, 'takeout');
    if (p.debt > 1500) add(p, 'debt', p.debt);
    if (since('fun') >= 12) add(p, 'fun', since('fun'));
    if (since('studied') >= 24) add(p, 'books', since('studied'));
    p.before = { ...p.stats };
  });
  const found = G.deeds;
  G.deeds = [];
  const last = G.front || {};
  const score = d => FRONT_PAGE[d.kind].weight * between(0.7, 1.3) * (d.id === last.id ? 0.6 : 1) * (d.kind === last.kind ? 0.5 : 1);
  const [best] = found.map(d => ({ ...d, score: score(d) })).sort((a, b) => b.score - a.score);
  if (!best) return null;
  const story = FRONT_PAGE[best.kind], other = best.other === null ? null : G.players[best.other];
  const words = { p: G.players[best.id].name, n: story.count ? String(best.n) : cash$(best.n), x: best.what, q: other ? other.name : '' };
  const fill = text => text.replace(/\{(\w)\}/g, (_, key) => words[key]);
  return { id: best.id, kind: best.kind, title: fill(story.title), text: fill(pick(story.text)) };
}
