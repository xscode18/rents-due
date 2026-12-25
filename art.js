// RENT'S DUE: every picture, drawn in code. The look is a two-ink screen print:
// each shape has a paper base, a colour layer printed slightly off, optional dots, and an ink outline.
const INK = '#1F2A44', PAPER = '#F3F6F0', TEAL = '#00838A', APRICOT = '#F6A04D', LEAF = '#2F7D5B', MINT = '#BFDDD2', SAND = '#FBD9AE', GREY = '#C9D3D2', BRICK = '#D8693A';

const DEFS = `<defs>
  <pattern id="dots" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(30)"><circle cx="2" cy="2" r="1.5" fill="${INK}"/></pattern>
  <pattern id="dotsTeal" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(30)"><circle cx="2" cy="2" r="1.9" fill="${TEAL}"/></pattern>
  <pattern id="dotsPaper" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(30)"><circle cx="2" cy="2" r="2" fill="${PAPER}"/></pattern>
</defs>`; // added to the page once, by ui.js

// tag = the SVG shape without its closing slash, e.g. '<rect x="0" ...'
function print(tag, fill, dots, line = 2.5) {
  const colour = fill ? `${tag} fill="${fill}" transform="translate(2 1.6)"/>` : '';
  const shade = dots ? `${tag} fill="url(#${dots === true ? 'dots' : dots})" opacity="${dots === true ? 0.32 : 0.7}"/>` : '';
  return `${tag} fill="${PAPER}"/>${colour}${shade}${line ? `${tag} fill="none" stroke="${INK}" stroke-width="${line}" stroke-linejoin="round" stroke-linecap="round"/>` : ''}`;
}
const box = (x, y, w, h, fill, dots, line) => print(`<rect x="${x}" y="${y}" width="${w}" height="${h}"`, fill, dots, line);
const poly = (d, fill, dots, line) => print(`<path d="${d}"`, fill, dots, line);
const disc = (x, y, r, fill, dots, line) => print(`<circle cx="${x}" cy="${y}" r="${r}"`, fill, dots, line);
const stroke = (d, w = 2.5, colour = INK) => `<path d="${d}" fill="none" stroke="${colour}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const words = (x, y, text, size, fill = INK) => `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" text-anchor="middle" class="sign">${text}</text>`;
const windows = (x, y, cols, rows, w, h, gx, gy, fill) => Array.from({ length: cols * rows }, (_, i) => box(x + (i % cols) * gx, y + Math.floor(i / cols) * gy, w, h, (i * 7 + cols) % 5 === 0 ? APRICOT : fill, false, 1.8)).join('');
const tree = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">${stroke('M0 0V-18', 4)}${poly('M0 -52C17 -52 22 -38 18 -28C22 -14 10 -9 0 -12C-10 -9 -22 -14 -18 -28C-22 -38 -17 -52 0 -52Z', LEAF, true)}</g>`;

// ---------- buildings: drawn around x = 0, standing on y = 0 ----------
const BUILDINGS = {
  home: () => box(-52, -118, 74, 118, BRICK, false) + windows(-42, -106, 3, 4, 14, 17, 20, 26, MINT) + box(-24, -26, 18, 26, TEAL)
    + box(22, -82, 48, 82, SAND) + windows(30, -72, 2, 2, 12, 15, 18, 26, MINT) + poly('M18 -82L46 -104L74 -82Z', TEAL, true)
    + box(30, -24, 16, 24, BRICK) + stroke('M-46 -118V-134M-46 -132H-34M-46 -127H-36') + stroke('M-62 -58H-52M-62 -58V-44H-52M-60 -51H-52', 2),
  jobs: () => box(-70, -72, 140, 72, MINT) + poly('M-78 -72H78L66 -94H-66Z', TEAL, true) + box(-14, -36, 28, 36, APRICOT) + stroke('M0 -36V0')
    + windows(-60, -56, 2, 1, 18, 24, 23, 0, PAPER) + windows(20, -56, 2, 1, 18, 24, 23, 0, PAPER)
    + box(-44, -118, 88, 24, SAND) + words(0, -100, 'NOW HIRING-ISH', 11.5) + stroke('M44 -14c6 -8 14 4 20 -4M50 0V-10M62 0V-10', 2),
  tims: () => box(-72, -66, 122, 66, SAND) + box(-72, -84, 122, 20, BRICK) + words(-11, -69, 'Tim Hortons', 14, PAPER)
    + box(-62, -48, 46, 28, MINT) + stroke('M-39 -48V-20') + box(-6, -44, 22, 44, TEAL) + box(24, -48, 18, 24, MINT)
    + poly('M52 -54H82L78 -4H56Z', PAPER) + poly('M53 -40H81L79 -18H55Z', BRICK, false) + box(49, -62, 36, 9, BRICK)
    + stroke('M60 -70c-5 -7 5 -9 0 -17M72 -70c-5 -7 5 -9 0 -17', 2.2),
  walmart: () => box(-84, -64, 168, 64, GREY) + poly('M-84 -64L-40 -64L-32 -88H32L40 -64H84V-52H-84Z', '#5FA8D6', true) + words(0, -69, 'Walmart', 18)
    + box(-24, -36, 48, 36, MINT) + stroke('M0 -36V0') + windows(-74, -40, 2, 1, 18, 16, 22, 0, SAND) + windows(34, -40, 2, 1, 18, 16, 22, 0, SAND)
    + stroke('M58 -16H64L68 -4H82L85 -13H66M70 0h1M80 0h1', 2.4),
  campus: () => box(-76, -62, 152, 62, BRICK, false) + windows(-68, -48, 2, 1, 14, 26, 20, 0, MINT) + windows(36, -48, 2, 1, 14, 26, 20, 0, MINT)
    + poly('M-32 -62L0 -88L32 -62Z', SAND) + box(-28, -62, 56, 62, SAND) + stroke('M-18 -56V-4M-6 -56V-4M6 -56V-4M18 -56V-4', 3.5)
    + box(-10, -112, 20, 25, TEAL) + poly('M-13 -112L0 -130L13 -112Z', APRICOT, true) + disc(0, -100, 6, PAPER, false, 2) + stroke('M0 -100V-104M0 -100H3', 1.6),
  yard: () => poly('M-84 0V-62L-56 -84V-62L-28 -84V-62L0 -84V0Z', GREY, true) + box(-70, -40, 24, 40, TEAL) + stroke('M-70 -30H-46M-70 -20H-46M-70 -10H-46', 1.8) + windows(-36, -40, 1, 1, 24, 18, 0, 0, APRICOT)
    + box(0, -50, 46, 50, APRICOT) + box(12, -32, 22, 32, INK) + stroke('M58 0V-126M58 -118H88M58 -126L88 -118M58 -118H34M80 -118V-92', 3) + box(72, -92, 17, 13, BRICK) + box(50, -110, 16, 14, SAND),
  hospital: () => box(-70, -74, 96, 74, PAPER) + windows(-62, -64, 4, 2, 13, 15, 22, 26, MINT) + box(26, -106, 46, 106, MINT)
    + poly('M43 -98H55V-88H65V-76H55V-66H43V-76H33V-88H43Z', BRICK) + box(38, -30, 22, 30, TEAL) + stroke('M49 -30V0') + box(-34, -14, 30, 14, SAND) + stroke('M-70 -80H26', 3),
  office: () => box(-28, -134, 56, 134, TEAL, 'dotsPaper') + windows(-20, -124, 3, 7, 10, 10, 15, 15, SAND) + box(-72, -86, 44, 86, SAND) + windows(-65, -76, 2, 4, 12, 11, 18, 17, MINT)
    + box(28, -64, 44, 64, GREY, true) + windows(36, -54, 2, 2, 11, 12, 17, 20, APRICOT) + box(-10, -20, 20, 20, INK) + stroke('M0 -134V-150M-6 -142H6'),
  bank: () => box(-68, -12, 136, 12, GREY) + box(-60, -60, 120, 48, PAPER) + [-50, -26, -2, 22, 46].map(x => box(x - 6, -60, 12, 48, MINT)).join('')
    + poly('M-72 -60L0 -100L72 -60Z', LEAF, true) + disc(0, -76, 11, APRICOT) + words(0, -70, '$', 17) + stroke('M0 -100V-122') + poly('M0 -122H26L20 -115L26 -108H0Z', APRICOT, false, 2),
  rec: () => poly('M-76 0V-40C-76 -92 26 -92 26 -40V0Z', TEAL, 'dotsPaper') + stroke('M-25 -79V0M-52 -70C-58 -40 -58 -20 -56 0M2 -70C8 -40 8 -20 6 0', 2) + box(-40, -24, 30, 24, SAND)
    + box(26, -52, 52, 52, APRICOT) + words(52, -34, 'REC', 14) + box(40, -26, 24, 26, MINT) + stroke('M-84 0V-28M-84 -28c-7 -12 9 -20 12 -8c2 8 -6 12 -12 8', 2.6),
};

// ---------- the town ----------
function mapSVG() {
  const road = d => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="31"/><path d="${d}" fill="none" stroke="#DDE5E2" stroke-width="26"/>`;
  const dash = d => `<path d="${d}" fill="none" stroke="${APRICOT}" stroke-width="2.5" stroke-dasharray="12 11"/>`;
  const roads = ['M285 214V414', 'M705 214V414', 'M492 414V618', 'M856 414V618', 'M-300 209H1540', 'M-300 414H1540', 'M-300 619H1540'];
  const places = Object.entries(LOCATIONS).map(([id, l]) => `
    <g class="place" data-loc="${id}" role="button" tabindex="0" transform="translate(${l.x} ${l.y})">
      <rect x="-90" y="-138" width="180" height="162" fill="transparent"/>
      <g class="building"><ellipse cx="4" cy="1" rx="88" ry="7" fill="url(#dots)" opacity=".55"/>${BUILDINGS[id]()}</g>
      <g class="plate"><rect x="${-l.name.length * 4.9 - 34}" y="3" width="${l.name.length * 9.8 + 68}" height="25" fill="${INK}"/>
      <text x="-22" y="21" class="sign" font-size="16.5" fill="${PAPER}" text-anchor="middle">${l.name}</text>
      <text x="${l.name.length * 4.9 + 10}" y="21" class="sign hours" font-size="16.5" fill="${APRICOT}" text-anchor="middle"></text></g>
    </g>`).join('');
  return `<svg viewBox="0 0 1240 645" class="town" preserveAspectRatio="xMidYMid meet" aria-label="City map">
    <rect x="-300" y="-200" width="1840" height="1050" fill="#CBE2D8"/>
    <rect x="-300" y="-200" width="1840" height="405" fill="url(#dotsPaper)" opacity=".55"/>
    <path d="M-300 640H1540V850H-300Z" fill="url(#dotsTeal)" opacity=".3"/>
    ${poly('M985 262C1040 236 1180 250 1300 238V392H1010C968 372 950 292 985 262Z', '#69B7BC', false)}
    ${stroke('M1020 300q10 -7 20 0t20 0M1120 285q10 -7 20 0t20 0M1050 358q10 -7 20 0t20 0M1170 350q10 -7 20 0t20 0', 2.4, PAPER)}
    ${poly('M1092 334H1142L1132 350H1102Z', BRICK)}${poly('M1115 330V288L1140 330Z', PAPER)}${stroke('M1115 334V284')}
    ${poly('M312 238H462V392H312Z', '#93C9A6', 'dotsPaper', 2)}
    ${roads.map(road).join('')}${roads.map(r => `<path d="${r}" fill="none" stroke="#DDE5E2" stroke-width="26"/>`).join('')}${roads.map(dash).join('')}
    ${tree(338, 304, 0.9)}${tree(378, 292, 1)}${tree(434, 306, 0.85)}${tree(338, 378, 0.8)}${tree(560, 166, 0.8)}${tree(592, 172, 0.95)}${tree(880, 168, 0.9)}${tree(1160, 170, 1)}${tree(1192, 164, 0.8)}
    ${tree(265, 160, 0.75)}${tree(60, 580, 1)}${tree(105, 572, 0.85)}${tree(150, 584, 1.05)}${tree(210, 572, 0.8)}${tree(455, 580, 0.8)}${tree(790, 578, 0.9)}${tree(910, 575, 0.85)}${tree(1190, 580, 1)}
    <g transform="translate(398 362)">${poly('M-14 0C-22 -12 -4 -20 8 -12C12 -20 8 -34 15 -36C23 -37 25 -29 21 -27C23 -14 20 2 4 4Z', PAPER)}<path d="M9 -20C10 -28 9 -35 15 -36C23 -37 25 -29 21 -27L20 -16Z" fill="${INK}"/><path d="M22 -33L31 -30L22 -28Z" fill="${APRICOT}" stroke="${INK}" stroke-width="1.5"/>${stroke('M-2 4V11M6 4V11', 2.2)}</g>
    ${places}
    <g id="tokens"></g></svg>`;
}

// ---------- player tokens ----------
const SHAPES = {
  circle: '<circle r="15"', square: '<rect x="-13.5" y="-13.5" width="27" height="27"', triangle: '<path d="M0 -17L17 13H-17Z"',
  diamond: '<path d="M0 -18L17 0L0 18L-17 0Z"', hexagon: '<path d="M-8.5 -15H8.5L17 0L8.5 15H-8.5L-17 0Z"', star: '<path d="M0 -18L5 -6L18 -5L8 3L11 16L0 9L-11 16L-8 3L-18 -5L-5 -6Z"',
};
const tokenShape = c => `${SHAPES[COLOURS[c].shape]} fill="${COLOURS[c].hex}" stroke="${PAPER}" stroke-width="7" stroke-linejoin="round"/>${SHAPES[COLOURS[c].shape]} fill="${COLOURS[c].hex}" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>`;
const badge = (c, size = 28) => `<svg class="badge" width="${size}" height="${size}" viewBox="-22 -22 44 44" role="img" aria-label="${COLOURS[c].name} ${COLOURS[c].shape}">${tokenShape(c)}</svg>`;

// ---------- people ----------
const HAIR = {
  bob: ['M28 66C20 18 100 18 92 66L84 74V48C70 48 56 44 50 36C46 46 40 50 36 50V74Z'],
  spikes: ['M32 50L28 28L42 34L48 18L58 31L70 16L74 32L90 26L87 50C76 40 46 40 32 50Z'],
  bun: ['M60 4C72 4 74 20 64 23H56C46 20 48 4 60 4Z', 'M32 54C28 14 92 14 88 54C78 38 60 36 50 38C42 40 36 46 32 54Z'],
  curls: ['M30 62C16 56 20 40 28 38C24 24 40 18 46 22C52 10 70 12 74 22C86 18 96 30 91 40C100 46 100 58 90 62C90 50 82 42 70 42C54 44 40 40 34 48Z'],
  cap: ['M32 44C32 12 88 12 88 44Z', 'M30 44H100C100 50 92 52 84 50H30Z'],
  long: ['M30 96C22 80 24 16 60 16C96 16 98 80 90 96H80C86 70 84 50 76 42C64 44 50 40 46 36C36 46 34 70 40 96Z'],
  quiff: ['M32 52C28 30 40 26 44 18C60 28 84 8 90 24C94 34 90 44 88 52C82 40 70 36 60 38C48 40 38 42 32 52Z'],
  beanie: ['M31 46C28 8 92 8 89 46Z', 'M28 38H92V50H28Z'],
  bald: [],
};
// skin, hair style, hair colour, clothes, extras
const PEOPLE = {
  penny: ['#F2C299', 'bob', BRICK, LEAF, 'glasses'], bill: ['#E3A878', 'bald', INK, GREY, 'moustache tie'], paige: ['#8A5A3C', 'curls', INK, APRICOT, 'glasses'],
  manny: ['#C98A5B', 'cap', TEAL, BRICK, 'stubble bags'], joy: ['#F2C299', 'spikes', APRICOT, TEAL, 'grin'], kam: ['#A86F48', 'bun', INK, MINT, 'calm'],
  chad: ['#F2C299', 'quiff', SAND, INK, 'shades grin'], ivy: ['#D9A07A', 'long', INK, '#5FA8D6', 'brows'], sunny: ['#8A5A3C', 'beanie', APRICOT, LEAF, 'calm grin'],
  home: ['#E3A878', 'bald', INK, SAND, 'moustache'], jobs: ['#A86F48', 'bun', INK, TEAL, 'glasses'], tims: ['#F2C299', 'cap', BRICK, SAND, 'bags'], walmart: ['#D9A07A', 'bob', INK, '#5FA8D6', 'grin'],
  campus: ['#F2C299', 'curls', GREY, BRICK, 'glasses moustache'], yard: ['#C98A5B', 'cap', APRICOT, TEAL, 'stubble'], hospital: ['#8A5A3C', 'bob', INK, MINT, 'calm'],
  office: ['#F2C299', 'quiff', INK, GREY, 'tie grin'], bank: ['#A86F48', 'quiff', INK, LEAF, 'tie glasses'], rec: ['#E3A878', 'spikes', GREY, APRICOT, 'grin'],
};
function portrait(id, back = MINT) {
  const [skin, hair, hairColour, top, extra] = PEOPLE[id];
  const has = x => extra.split(' ').includes(x);
  const eyes = has('calm') ? stroke('M42 60q5 4 10 0M68 60q5 4 10 0', 3) : has('shades') ? '' : `<circle cx="47" cy="59" r="3.4" fill="${INK}"/><circle cx="73" cy="59" r="3.4" fill="${INK}"/>`;
  const mouth = has('grin') ? poly('M46 76H74C72 90 48 90 46 76Z', PAPER, false, 2.5) : has('bags') ? stroke('M50 82H70', 3) : stroke('M50 79q10 8 20 0', 3);
  return `<svg class="portrait" viewBox="0 0 120 120" aria-hidden="true">
    <rect width="120" height="120" fill="${back}"/><rect width="120" height="120" fill="url(#dotsPaper)" opacity=".6"/>
    ${hair === 'long' ? poly('M30 104C16 60 24 16 60 16C96 16 104 60 90 104Z', hairColour) : ''}
    ${poly('M8 124C10 98 34 94 60 94C86 94 110 98 112 124Z', top, true, 3)}${poly('M50 84H70V98C66 106 54 106 50 98Z', skin, false, 2.5)}
    ${disc(33, 62, 7, skin)}${disc(87, 62, 7, skin)}${poly('M34 50C34 24 86 24 86 50V66C86 84 72 94 60 94C48 94 34 84 34 66Z', skin, false, 3)}
    ${has('stubble') ? `<path d="M36 70C40 92 80 92 84 70L74 72H46Z" fill="url(#dots)" opacity=".5"/>` : ''}
    ${HAIR[hair].map(d => poly(d, hairColour, hairColour !== INK, 3)).join('')}
    ${eyes}${has('brows') ? stroke('M40 51L53 48M67 48L80 51', 3) : ''}${has('bags') ? stroke('M42 66q5 3 10 0M68 66q5 3 10 0', 2) : ''}${stroke('M60 62q5 8 -2 9', 2.5)}${mouth}
    ${has('moustache') ? poly('M42 77C46 68 56 70 60 74C64 70 74 68 78 77C70 80 64 79 60 77C56 79 50 80 42 77Z', hairColour === INK ? INK : hairColour, false, 2) : ''}
    ${has('glasses') ? `<circle cx="47" cy="59" r="10" fill="none" stroke="${INK}" stroke-width="3"/><circle cx="73" cy="59" r="10" fill="none" stroke="${INK}" stroke-width="3"/>${stroke('M57 58H63', 3)}` : ''}
    ${has('shades') ? `<path d="M36 53H84L80 66C72 70 66 66 62 58H58C54 66 48 70 40 66Z" fill="${INK}"/>${stroke('M42 57L48 63', 2, PAPER)}` : ''}
    ${has('tie') ? poly('M55 100H65L62 106L67 124H53L58 106Z', BRICK, false, 2) : ''}</svg>`;
}

const scene = id => `<svg class="scene" viewBox="-112 -168 224 190" aria-hidden="true"><rect x="-112" y="-168" width="224" height="190" fill="#CBE2D8"/>
  <circle cx="70" cy="-128" r="26" fill="${APRICOT}"/><rect x="-112" y="-168" width="224" height="168" fill="url(#dotsPaper)" opacity=".7"/><rect x="-112" y="0" width="224" height="22" fill="#DDE5E2"/>${stroke('M-112 0H112')}${BUILDINGS[id]()}</svg>`;

const ICONS = {
  money: '<circle cx="12" cy="12" r="9"/><path d="M15 8.5c-1-1.300-5.500-1.500-5.500 1s5.500 1.500 5.500 4-4.800 2.400-6 .9M12 5.500v13"/>',
  career: '<path d="M3 8h18v11H3zM8.500 8V5h7v3M3 13h18"/>',
  education: '<path d="M2 9.500 12 5l10 4.500L12 14zM6 12v5c3 2.500 9 2.500 12 0v-5M22 9.500V16"/>',
  wellbeing: '<path d="M12 20C4 14 3 10.500 3 8.500 3 4 9.500 3.500 12 8c2.500-4.500 9-4 9 .5 0 2-1 5.500-9 11.500z"/>',
  sound: '<path d="M4 9v6h4l5 4V5L8 9zM16.500 9c1.500 2 1.500 4 0 6M19 6.500c3 3.500 3 7.500 0 11"/>',
  mute: '<path d="M4 9v6h4l5 4V5L8 9zM16.500 9.500l5 5M21.500 9.500l-5 5"/>',
};
const icon = name => `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name]}</svg>`;
