// RENT'S DUE: awards. Things players race for, listed in data.js. No screen code in here.
// G.awards[id] = { first: [player ids], week, all: [player ids] }. first can be more than one player if they got there in the same moment.

const newAwards = () => ({ awards: {}, awardNews: [], wins: [] }); // awardNews waits for the next front page, wins for the screen

const AWARD_COUNTS = {
  worth: (G, p) => netWorth(G, p),
  career: (G, p) => careerPoints(p),
  wellbeing: (G, p) => p.wb,
  worked: (G, p) => p.hoursWorked,
  courses: (G, p) => Object.keys(PATHS).filter(id => eduDone(p, id)).length,
  things: (G, p) => Object.keys(ITEMS).filter(id => p.items[id]).length,
  treasures: (G, p) => Object.keys(TREASURES).filter(id => p.items[id]).length,
  home: (G, p) => Object.keys(HOMES).indexOf(p.home) + 1,
  places: (G, p) => p.been.filter(id => inGame(G, LOCATIONS[id])).length,
  profit: (G, p) => p.stats.profit,
  raises: (G, p) => p.stats.raises,
  studied: (G, p) => p.stats.studied,
  movies: (G, p) => p.stats.movies,
};
const awardSize = G => (G.length === 'medium' ? 0 : 1);
const awardNeed = (G, id) => (AWARDS[id].what === 'places' ? listFor(G, LOCATIONS).length : AWARDS[id].need[awardSize(G)]);
const awardPrize = (G, id) => AWARDS[id].prize[awardSize(G)];
const awardCount = (G, p, id) => AWARD_COUNTS[AWARDS[id].what](G, p);
const awardText = (G, id) => {
  const { text, money } = AWARDS[id], need = awardNeed(G, id);
  return text.replace('{n}', money ? cash$(need) : need).replace('{home}', () => Object.values(HOMES)[need - 1].name.toLowerCase());
};
const prizeText = prize => [prize.cash && `+${cash$(prize.cash)}`, prize.wb && `+${prize.wb} Wellbeing`].filter(Boolean).join(', ');
const awardsOf = (G, p) => Object.keys(G.awards || {}).filter(id => G.awards[id].all.includes(p.id));

// Called after everything that can change a player. Hands out whatever has been reached since last time.
// weekEnd = everybody has paid their bills, so the awards that wait for that count too.
function checkAwards(G, weekEnd = false) {
  if (!G.awards) return; // switched off by some tests
  listFor(G, AWARDS).filter(([, award]) => weekEnd || !award.weekEnd).forEach(([id, award]) => {
    const held = G.awards[id], need = awardNeed(G, id);
    const there = G.players.filter(p => !(held && held.all.includes(p.id)) && awardCount(G, p, id) >= need);
    if (!there.length) return;
    const ids = there.map(p => p.id);
    G.awards[id] = held ? { ...held, all: [...held.all, ...ids] } : { first: ids, week: G.week, all: ids };
    there.forEach(p => {
      const prize = held ? LATE_PRIZE : awardPrize(G, id);
      applyEffect(G, p, prize);
      G.wins.push({ id, player: p.id, first: !held, prize: prizeText(prize) });
      say(G, `${p.name} won an award: ${award.name.toLowerCase()}`, p);
      if (!held) G.awardNews.push(`${p.name} was the first to win ${award.name} (${prizeText(prize)}).`);
    });
  });
}

// Fills in what games saved by an older version don't have yet.
function upgradeSave(G) {
  if (!G) return G;
  if (!G.awards) Object.assign(G, newAwards());
  G.players.forEach(p => {
    if (p.stats.raises === undefined) p.stats.raises = Math.round(p.raise / RAISE.early.pay);
    p.stats = { profit: 0, raises: 0, movies: 0, ...p.stats };
    p.paid = p.paid || {};
    p.been = p.been || [...new Set(['home', p.loc])];
    delete p.tiers.coach;
  });
  if (G.event && G.event.kind === 'offer' && !OFFERS[G.event.id]) Object.assign(G, { event: null, phase: G.phase === 'event' ? 'turn' : G.phase });
  return G;
}
