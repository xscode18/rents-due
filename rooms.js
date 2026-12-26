// RENT'S DUE: the inside of every place. Each room is a 150 x 150 floor with two walls, 140 high.
const ROOM = 150, TALL = 140;
const wallLeft = draw => decal(onRight(0, ROOM, TALL), draw);  // from the left corner to the back corner
const wallRight = draw => decal(onLeft(0, 0, TALL), draw);     // from the back corner to the right corner
const planks = c => rect(0, 0, ROOM, ROOM, c) + Array.from({ length: 10 }, (_, i) => rect(0, i * 15, ROOM, 0.9, tint(c, -0.22)) + rect((i * 53) % 130 + 10, i * 15, 0.9, 15, tint(c, -0.22))).join('');
const tiles = (a, b, n = 6) => rect(0, 0, ROOM, ROOM, a) + Array.from({ length: n * n }, (_, i) => ((i % n) + Math.floor(i / n)) % 2 ? rect((i % n) * ROOM / n, Math.floor(i / n) * ROOM / n, ROOM / n, ROOM / n, b) : '').join('');
const rug = (x, y, w, d, c, edge = WHITE) => decal(onTop(x, y, 0), () => rect(0, 0, w, d, c, 4) + `<rect x="4" y="4" width="${w - 8}" height="${d - 8}" fill="none" stroke="${edge}" stroke-width="2.500" rx="2"/>`);
const shell = (wall, floor, trim = WHITE) => quad([[0, ROOM, -8], [ROOM, ROOM, -8], [ROOM, ROOM, 0], [0, ROOM, 0]], '#8792A6') + quad([[ROOM, ROOM, -8], [ROOM, 0, -8], [ROOM, 0, 0], [ROOM, ROOM, 0]], '#6C778D')
  + quad([[0, ROOM, 0], [0, 0, 0], [0, 0, TALL], [0, ROOM, TALL]], wall) + quad([[0, 0, 0], [ROOM, 0, 0], [ROOM, 0, TALL], [0, 0, TALL]], tint(wall, -0.1))
  + decal(onTop(0, 0, 0), floor) + wallLeft(() => rect(0, 132, ROOM, 8, trim)) + wallRight(() => rect(0, 132, ROOM, 8, tint(trim, -0.08)))
  + quad([[-5, ROOM, TALL], [0, ROOM, TALL], [0, 0, TALL], [ROOM, 0, TALL], [ROOM, -5, TALL], [-5, -5, TALL]], tint(wall, 0.4)) + quad([[0, 0, 0], [28, 0, 0], [0, 28, 0]], INK, 'opacity=".12"');
const frame = (x, y, w, h, art, edge = WOOD) => rect(x + 2, y + 3, w, h, INK, 1, 'opacity=".18"') + rect(x, y, w, h, edge, 1) + rect(x + 3, y + 3, w - 6, h - 6, WHITE) + `<svg x="${x + 3}" y="${y + 3}" width="${w - 6}" height="${h - 6}" viewBox="0 0 40 40" preserveAspectRatio="xMidYMid slice">${art}</svg>`;
const bigWindow = (x, y, w, h) => rect(x - 4, y - 4, w + 8, h + 8, WHITE, 2) + rect(x, y, w, h, 'url(#glass)') + `<svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="0 0 60 40" preserveAspectRatio="xMidYMax slice">${rect(4, 18, 9, 22, '#5F8FB8')}${rect(15, 9, 11, 31, '#4F7FAA')}${rect(29, 22, 12, 18, '#6E9CC2')}${rect(44, 13, 10, 27, '#5586AF')}</svg>` + rect(x + w / 2 - 1.2, y, 2.4, h, WHITE) + shape(`M${x} ${y + h * 0.7}L${x + w * 0.45} ${y}H${x + w * 0.62}L${x} ${y + h}Z`, WHITE, 'opacity=".22"') + rect(x - 6, y + h + 3, w + 12, 4, WHITE);
const plant = (x, y, s = 1) => cylinder(x, y, 0, 7 * s, 13 * s, CORAL) + (() => { const [cx, cy] = P(x, y, 12 * s); return `<g transform="translate(${cx} ${cy}) scale(${s})">${['M0 0C-6 -14 -22 -18 -24 -30C-10 -28 -2 -18 0 0Z', 'M0 0C6 -14 22 -18 24 -28C10 -28 2 -18 0 0Z', 'M0 0C-9 -18 -8 -34 0 -46C8 -34 9 -18 0 0Z'].map((d, i) => shape(d, ['#3F8D62', '#4C9A56', '#5DAA4F'][i])).join('')}</g>`; })();
const shelf = (x, y, w, d, h, colour, rows, item) => cube(x, y, 0, w, d, h, colour, { left: () => Array.from({ length: rows }, (_, r) => rect(3, 4 + r * h / rows, w - 6, h / rows - 6, tint(colour, -0.45)) + item(r, w, 4 + r * h / rows, h / rows - 6)).join('') });
const counter = (x, y, w, d, colour, front, top = WHITE) => shadow(x, y, w, d, 10) + cube(x, y, 0, w, d, 34, colour, { left: front }) + cube(x - 2, y - 2, 34, w + 4, d + 4, 4, top);
const stool = (x, y, c) => cylinder(x, y, 0, 2, 16, '#8792A6') + cylinder(x, y, 16, 8, 5, c);
const screenBox = (x, y, z, c = SKY) => cube(x, y, z, 20, 3, 15, '#2B3558', { left: () => rect(1.5, 1.5, 17, 11, c) });

// Food boxes for shelves, in a repeating set of colours.
const PACKS = [CORAL, GOLD, TEAL, SKY, '#D64F8C', LEAF, APRICOT];
const packs = (r, w, y, h) => Array.from({ length: Math.floor((w - 8) / 8) }, (_, i) => rect(5 + i * 8, y + h - (h * 0.55 + (i * 3 + r) % 4), 6.2, h * 0.55 + (i * 3 + r) % 4, PACKS[(i * 2 + r * 3) % 7], 0.8)).join('');
const bottles = (r, w, y, h) => Array.from({ length: Math.floor((w - 8) / 7) }, (_, i) => rect(5 + i * 7, y + h * 0.35, 5, h * 0.65, PACKS[(i + r) % 7], 1.5) + rect(6.500 + i * 7, y + h * 0.12, 2, h * 0.3, PACKS[(i + r) % 7])).join('');
const HEART = 'M20 32C8 23 7 17 9 13C12 7 18 9 20 14C22 9 28 7 31 13C33 17 32 23 20 32Z';

const HOME_LOOK = { room: ['#D9CDB4', '#B98F62'], apt: ['#BFE0DA', '#C99A63'], condo: ['#CBD6F0', '#8F6A4A'] };
const ROOMS = {
  home: p => {
    const [wall, floor] = HOME_LOOK[p.home], has = p.items, posh = p.home !== 'room';
    return shell(wall, () => planks(floor))
      + wallLeft(() => (posh ? bigWindow(16, 28, 52, 46) : bigWindow(24, 34, 30, 32) + line('M96 20l6 12-5 9 8 14', 1.5, '#9A8B6C') + rect(92, 70, 16, 10, '#CBBB98')) + (p.home === 'condo' ? frame(86, 30, 44, 34, rect(0, 0, 40, 40, APRICOT) + dot(20, 22, 11, CORAL) + rect(0, 28, 40, 12, NAVY)) : ''))
      + wallRight(() => (posh ? frame(10, 30, 26, 32, rect(0, 0, 40, 40, SKY) + shape('M0 40L14 16L24 30L30 22L40 40Z', NAVY)) : rect(12, 32, 22, 28, '#F7F9FC') + words(23, 44, 'RENT', 7, CORAL) + words(23, 53, 'DUE', 8, CORAL)))
      + cube(48, 0, 0, 58, 26, 34, '#EEF2F7', { left: () => rect(3, 5, 24, 26, '#DCE3EC', 1) + rect(31, 5, 24, 26, '#DCE3EC', 1) }) + cube(46, 0, 34, 62, 28, 4, '#7E8BA3')
      + (has.airfryer ? cube(52, 6, 38, 14, 14, 17, '#2B3558', { left: () => rect(2, 8, 10, 7, '#4A5782', 1) + dot(7, 4, 1.8, APRICOT) }) : '') + (has.coffee ? cube(74, 6, 38, 12, 12, 19, CORAL, { left: () => rect(2, 6, 8, 11, '#5A2A24') + rect(4, 11, 4, 6, WHITE) }) : cylinder(80, 12, 38, 4, 7, WHITE))
      + (has.fridge ? cube(112, 0, 0, 32, 28, 84, '#DDE6EF', { left: () => rect(0, 28, 32, 1.6, '#8792A6') + rect(26, 10, 2.5, 13, '#8792A6') + rect(26, 34, 2.5, 20, '#8792A6') + rect(6, 36, 9, 9, GOLD) + rect(9, 48, 8, 8, SKY) + dot(9, 12, 3, CORAL) }) : cube(114, 4, 0, 24, 20, 20, '#C99A63', { left: () => words(12, 14, 'FOOD?', 6) }))
      + (has.washer ? cube(4, 4, 0, 34, 26, 36, WHITE, { left: () => dot(17, 21, 10, '#8792A6') + dot(17, 21, 7.500, 'url(#water)') + rect(3, 3, 28, 4, '#DCE3EC') + dot(28, 5, 1.500, CORAL) }) : cylinder(20, 18, 0, 12, 16, '#E8EDF3', CORAL) + `<g transform="translate(2 1)">${shape('M-14 2q6-9 13-4q8-6 12 4q-12 9-25 0z', SKY)}</g>`)
      + rug(62, 58, 76, 56, posh ? TEAL : '#A8615A')
      + (has.mattress ? shadow(4, 48, 46, 76, 14) + cube(4, 48, 0, 46, 76, 10, WOOD) + cube(6, 50, 10, 42, 72, 12, WHITE) + cube(6, 72, 14, 43, 51, 11, SKY) + cube(11, 52, 22, 32, 14, 6, '#F7F9FC') + cube(2, 44, 0, 50, 4, 27, WOOD) : cube(4, 54, 0, 42, 70, 6, '#E8EDF3') + cube(4, 78, 2, 43, 46, 7, '#8F9BC0') + cube(9, 57, 6, 28, 13, 5, WHITE))
      + (has.freezer ? cube(4, 128, 0, 40, 20, 26, '#F4F7FC', { left: () => rect(4, 10, 9, 3, SKY) + words(27, 16, 'BRRR', 7, SKY) }) : '')
      + shadow(86, 62, 34, 26, 8) + cube(86, 62, 20, 36, 26, 4, WOOD) + [[87, 86], [119, 86], [119, 63]].map(([x, y]) => cube(x, y, 0, 2.5, 2, 20, tint(WOOD, -0.2))).join('') + (has.laptop ? cube(94, 70, 24, 20, 13, 1.500, '#AEB8C8') + cube(94, 68, 25, 20, 1.500, 14, '#2B3558', { left: () => rect(1.5, 1.5, 17, 10, '#8FE3FF') }) : cube(98, 70, 24, 12, 9, 3, CORAL))
      + (has.ebike ? `<g transform="translate(${P(130, 34).join(' ')}) scale(.92)"><ellipse cx="4" cy="2" rx="34" ry="6" fill="${INK}" opacity=".2"/><g fill="none" stroke="#2B3558" stroke-width="3.500"><circle cx="-20" cy="-13" r="13"/><circle cx="24" cy="-13" r="13"/></g>${line('M-20 -13L-6 -34H15L2 -13ZM15 -34L2 -13M12 -42L24 -13M-9 -40L-2 -13', 3.8, TEAL)}${line('M-15 -41H-3M7 -45L18 -42', 4)}${rect(-8, -30, 13, 7, APRICOT, 2)}</g>` : '')
      + (posh && !has.freezer ? plant(12, 140, 0.9) : '');
  },
  jobs: () => shell('#CDE9E2', () => tiles('#E4EAF1', '#D3DCE7'))
    + wallLeft(() => rect(10, 24, 76, 58, WOOD, 2) + rect(13, 27, 70, 52, '#E8C48F') + [[17, 31, WHITE], [38, 30, GOLD], [60, 33, WHITE], [18, 54, SKY], [41, 53, WHITE], [62, 56, '#F7C9DB']].map(([x, y, c], i) => rect(x, y, 17, 19, c, 1, `transform="rotate(${i % 2 ? 4 : -4} ${x + 8} ${y + 9})"`) + line(`M${x + 4} ${y + 7}h9M${x + 4} ${y + 11}h7`, 1.3, '#6C778D') + dot(x + 8, y + 2.500, 1.8, CORAL)).join('') + rect(100, 34, 32, 40, NAVY, 2) + words(116, 50, 'NOW', 9, GOLD) + words(116, 61, 'SERVING', 6.500, WHITE) + words(116, 71, '4', 9, CORAL))
    + wallRight(() => frame(20, 26, 48, 36, rect(0, 0, 40, 40, '#BFE4F5') + shape('M6 40L20 14L34 40Z', LEAF) + dot(31, 10, 4, GOLD)) + words(44, 74, 'HANG IN THERE', 7, '#4E5B78') + rect(92, 20, 38, 112, '#8792A6') + rect(95, 23, 32, 109, '#B9794A') + dot(122, 82, 2, GOLD))
    + standing(56, 40, 'jobs', TEAL, 'smart', 92) + counter(26, 56, 72, 20, '#4FB3A2', () => board(16, 9, 40, 14, 'NEXT!', 9, WHITE, TEAL)) + screenBox(34, 60, 38) + cube(72, 60, 38, 14, 12, 4, WHITE)
    + cylinder(122, 26, 0, 7, 28, WHITE) + cylinder(122, 26, 28, 7, 22, '#9AD3EE', '#C8EBF7') + [0, 1].map(i => cube(8, 104 + i * 22, 0, 16, 17, 14, CORAL) + cube(6, 104 + i * 22, 14, 5, 17, 15, CORAL)).join(''),
  tims: () => shell('#F2DDBB', () => tiles('#D9B48A', '#CDA377'), '#8A3B2E')
    + wallLeft(() => bigWindow(18, 32, 62, 46) + rect(98, 28, 36, 46, '#8A3B2E', 2) + [38, 48, 58, 67].map((y, i) => line(`M103 ${y}h${[16, 20, 14, 18][i]}M125 ${y}h4`, 1.8, SAND)).join(''))
    + wallRight(() => rect(12, 22, 100, 40, '#4A2A22', 2) + words(62, 34, 'Tim Hortons', 11, WHITE) + [[18, 'COFFEE'], [50, 'BAGEL'], [82, 'TIMBITS']].map(([x, t]) => rect(x, 40, 26, 17, '#F2DDBB', 1) + words(x + 13, 51, t, 5.500)).join('') + rect(18, 78, 90, 3, WOOD) + [24, 38, 52, 66, 80, 94].map((x, i) => rect(x, 67, 9, 11, i % 2 ? '#B23A32' : WHITE, 1) + rect(x - 1, 65, 11, 2.500, '#8A3B2E')).join(''))
    + cube(100, 4, 0, 26, 20, 34, WOOD) + cube(102, 5, 34, 20, 15, 26, '#8792A6', { left: () => rect(4, 11, 12, 12, '#3A4358') + rect(7, 16, 6, 7, WHITE) + dot(5, 5, 1.5, CORAL) + dot(10, 5, 1.5, LEAF) })
    + standing(52, 38, 'tims', '#8A3B2E', 'casual', 92) + counter(20, 54, 86, 22, '#B23A32', () => rect(5, 7, 36, 23, '#F7F9FC', 1) + [[11, 14], [20, 14], [29, 14], [11, 24], [20, 24], [29, 24]].map(([x, y], i) => dot(x, y, 4, [WOOD, '#D64F8C', '#6B4327'][i % 3]) + dot(x, y, 1.300, WHITE)).join('') + board(48, 9, 32, 14, 'DONUTS', 7, SAND, '#8A3B2E'), WOOD) + screenBox(26, 58, 38, '#F2DDBB') + cylinder(78, 65, 38, 4.500, 11, WHITE, '#6B4327') + cylinder(92, 64, 38, 4.500, 11, '#B23A32', '#6B4327')
    + cylinder(32, 122, 0, 3, 20, '#6C778D') + cylinder(32, 122, 20, 19, 3, WOOD) + cylinder(28, 122, 23, 3.500, 8, WHITE, '#6B4327') + cylinder(37, 118, 23, 5, 2, WHITE) + stool(12, 138, '#8A3B2E'),
  walmart: () => shell('#DCEBF7', () => tiles('#F1F4F8', '#E3E9F0', 5), '#2F7FC4')
    + wallLeft(() => rect(0, 16, 150, 24, '#2F7FC4') + words(75, 33, 'Walmart', 17, WHITE)) + wallRight(() => rect(0, 16, 150, 24, '#2F7FC4') + words(75, 32, 'LOW PRICES, LOUD MUSIC', 9.5, GOLD))
    + shelf(8, 2, 58, 16, 82, '#7FA9D6', 4, packs) + shelf(72, 2, 36, 16, 82, '#7FA9D6', 4, bottles) + cube(114, 2, 0, 28, 24, 78, '#EEF2F7', { left: () => rect(3, 4, 22, 20, '#C8EBF7') + rect(3, 28, 22, 46, '#C8EBF7') + rect(22, 40, 1.800, 14, '#8792A6') + words(14, 66, '$300', 8, CORAL) })
    + standing(52, 48, 'walmart', '#2F7FC4', 'casual', 92) + counter(30, 64, 78, 20, '#3E8FD0', () => rect(8, 8, 26, 17, GOLD, 2) + words(21, 20, 'LANE 1', 7.500) + rect(42, 8, 28, 17, '#8792A6', 2) + words(56, 20, 'CLOSED', 7, WHITE), '#3A4358') + screenBox(36, 67, 38, '#8FE3FF') + cube(68, 68, 38, 9, 7, 13, CORAL) + cube(80, 69, 38, 8, 7, 9, GOLD) + cylinder(96, 74, 38, 3.500, 12, WHITE, TEAL)
    + `<g transform="translate(${P(22, 124).join(' ')})"><ellipse cx="3" cy="2" rx="26" ry="8" fill="${INK}" opacity=".18"/>${line('M-25 -44H-18L-9 -12H18', 3.200, '#6C778D')}${shape('M-17 -37H24L18 -17H-11Z', '#B9C6D6', 'opacity=".9"')}${line('M-17 -37H24L18 -17H-11ZM-6 -37l3 20M5 -37l1 20M15 -37l-2 20M-14 -27H21', 1.800, '#6C778D')}${rect(-8, -48, 12, 13, CORAL, 1)}${rect(6, -45, 10, 10, GOLD, 1)}${dot(-7, -4, 4, INK)}${dot(15, -4, 4, INK)}</g>`,
  campus: () => shell('#E6D7F0', () => planks('#C79B6B'), '#7A4B8C')
    + wallLeft(() => rect(12, 26, 104, 58, WOOD, 2) + rect(16, 30, 96, 50, '#2F5D4C') + words(64, 47, 'WELCOME TO', 9, WHITE) + words(64, 59, 'DEBT 101', 12, GOLD) + line('M26 70h20M54 70h30', 2, WHITE, 'opacity=".7"'))
    + wallRight(() => frame(14, 26, 32, 36, rect(0, 0, 40, 40, SAND) + shape('M4 16L20 9L36 16L20 23Z', NAVY) + line('M10 19v9q10 7 20 0v-9', 3, NAVY)) + dot(78, 36, 14, WHITE) + `<circle cx="78" cy="36" r="14" fill="none" stroke="#7A4B8C" stroke-width="3"/>` + line('M78 36V27M78 36L84 39', 2.2))
    + shelf(64, 2, 78, 16, 74, '#8F5F3C', 3, (r, w, y, h) => Array.from({ length: 13 }, (_, i) => rect(5 + i * 5.300, y + (i * 5 + r * 3) % 6, 4.300, h - (i * 5 + r * 3) % 6, PACKS[(i * 3 + r) % 7], 0.5)).join('') )
    + standing(50, 44, 'campus', '#7A4B8C', 'smart', 92) + counter(28, 58, 60, 20, '#8F5F3C', () => rect(6, 6, 48, 23, '#7A4B2E', 1) + dot(30, 17, 8, GOLD) + shape('M23 15l7-3 7 3-7 3z', '#7A4B2E'), WOOD) + cube(36, 62, 38, 16, 11, 4, CORAL) + cube(37, 62, 42, 14, 10, 4, TEAL) + cylinder(70, 68, 38, 3, 6, LEAF)
    + [[14, 112]].map(([x, y]) => shadow(x, y, 34, 24, 8) + cube(x, y, 20, 36, 24, 3, '#E9C48F') + cube(x + 1, y + 21, 0, 2.5, 2.5, 20, '#6C778D') + cube(x + 32, y + 21, 0, 2.5, 2.5, 20, '#6C778D') + cube(x + 10, y + 6, 23, 16, 11, 1.5, WHITE)).join('') + plant(136, 40),
  hospital: () => shell('#D9F0EE', () => tiles('#F4F7FB', '#E4EDF3'), '#5CC0B4')
    + wallLeft(() => rect(0, 92, 150, 5, '#5CC0B4') + rect(14, 28, 40, 50, WHITE, 2) + [['E', 14, 40], ['F P', 10, 52], ['T O Z', 8, 62], ['L P E D', 5.500, 71]].map(([t, s, y]) => words(34, y, t, s)).join('') + frame(76, 28, 50, 38, rect(0, 0, 40, 40, '#F7C9DB') + shape(HEART, CORAL)))
    + wallRight(() => rect(0, 92, 150, 5, '#4FAFA4') + board(20, 24, 78, 22, 'WAIT: LOL', 13, NAVY, CORAL) + rect(114, 40, 22, 26, WHITE, 2) + dot(125, 53, 8, CORAL) + words(125, 57, '+', 13, WHITE))
    + cube(108, 6, 0, 32, 20, 50, WHITE, { left: () => rect(3, 4, 26, 20, 'url(#glass)') + [7, 14, 21].map((x, i) => rect(x, 13, 5, 11, PACKS[i], 1)).join('') + rect(3, 28, 26, 9, '#DCE3EC') + rect(3, 39, 26, 8, '#DCE3EC') })
    + standing(52, 44, 'hospital', '#5CC0B4', 'casual', 92) + counter(26, 58, 70, 20, '#5CC0B4', () => shape(HEART, WHITE, 'transform="translate(16 -2) scale(.9)"'), WHITE) + screenBox(34, 62, 38, '#C8F5EC') + cylinder(80, 68, 38, 3.500, 9, '#C8EBF7')
    + shadow(8, 100, 36, 46, 8) + cube(8, 100, 12, 38, 46, 8, WHITE) + cube(8, 114, 16, 39, 32, 6, '#8FD6CE') + cube(12, 102, 20, 28, 10, 5, '#F7F9FC') + [[10, 143], [41, 143]].map(([x, y]) => cylinder(x, y, 0, 2, 12, '#6C778D')).join('') + line(`M${P(54, 100).join(' ')}V${P(54, 100, 74)[1]}h10`, 2.500, '#8792A6') + rect(P(54, 100)[0] + 5, P(54, 100, 73)[1], 9, 14, '#C8EBF7', 3),
  office: () => shell('#DDE4F2', () => rect(0, 0, 150, 150, '#7E8DB5') + Array.from({ length: 5 }, (_, i) => rect(0, i * 30, 150, 1, '#6B7AA3') + rect(i * 30, 0, 1, 150, '#6B7AA3')).join(''), NAVY)
    + wallLeft(() => bigWindow(12, 22, 122, 66) + rect(53, 22, 2.4, 66, WHITE) + rect(93, 22, 2.4, 66, WHITE)) + wallRight(() => rect(14, 24, 74, 48, WHITE, 2) + line('M22 62L36 50L50 56L64 38L78 32', 3, CORAL) + words(40, 36, 'GROWTH?', 8) + rect(12, 72, 78, 4, '#8792A6') + frame(104, 28, 32, 40, rect(0, 0, 40, 40, NAVY) + words(20, 19, 'TEAM', 11, GOLD) + words(20, 31, '(work)', 8, WHITE)))
    + cube(100, 4, 0, 36, 20, 44, '#8792A6', { left: () => [4, 17, 30].map(y => rect(4, y, 28, 10, '#AEB8C8') + rect(14, y + 4, 8, 2, INK)).join('') }) + cube(104, 6, 44, 22, 14, 14, '#E8EDF3', { left: () => rect(3, 7, 16, 4, INK) + dot(18, 3, 1.500, CORAL) })
    + standing(52, 42, 'office', NAVY, 'suit', 92) + counter(24, 56, 76, 22, '#E9EDF4', () => rect(8, 8, 60, 18, NAVY, 2) + words(38, 21, 'SYNERGY INC', 8.500, GOLD), '#5B6C8F') + screenBox(32, 60, 38) + screenBox(56, 60, 38, '#C8F5EC') + cylinder(90, 68, 38, 3.500, 8, CORAL, '#6B4327') + plant(12, 134, 1.1) + cylinder(44, 134, 0, 9, 14, '#5B6C8F', '#E8EDF3'),
  bank: () => shell('#E9E3D2', () => tiles('#F0EADB', '#D6CDB6', 5), '#2F6B4F')
    + wallLeft(() => dot(58, 60, 38, '#6C778D') + dot(58, 60, 33, '#AEB8C8') + dot(58, 60, 25, '#8792A6') + line('M58 44V76M42 60H74M47 49L69 71M69 49L47 71', 4, '#DDE4EE') + dot(58, 60, 7, GOLD) + rect(108, 30, 30, 44, '#2F6B4F', 2) + words(123, 46, 'SAFE', 8, GOLD) + words(123, 57, '-ISH', 8, GOLD))
    + wallRight(() => rect(16, 24, 104, 32, '#16301F', 2) + [[20, 'INDEX', '+2%', LEAF], [72, 'CRYPTO', '???', CORAL]].map(([x, a, b, c]) => words(x + 22, 38, a, 8, WHITE) + words(x + 22, 50, b, 10, c)).join(''))
    + cylinder(136, 14, 0, 8, 120, '#F7F3E6') + standing(52, 42, 'bank', '#2F6B4F', 'suit', 92) + counter(22, 56, 84, 20, '#2F6B4F', () => [6, 32, 58].map(x => rect(x, 7, 20, 22, '#3F8363', 1)).join(''), WOOD)
    + quad([[22, 75, 40], [106, 75, 40], [106, 75, 74], [22, 75, 74]], '#CFF0FA', 'opacity=".32"') + [22, 63, 104].map(x => cube(x, 74, 38, 2.5, 2.5, 38, GOLD)).join('') + cube(22, 74, 74, 85, 2.5, 3, GOLD) + [0, 1, 2].map(i => cylinder(90, 62, 38 + i * 3, 4, 2.6, GOLD)).join('')
    + [[20, 110], [20, 142]].map(([x, y]) => cylinder(x, y, 0, 6, 2, GOLD) + cylinder(x, y, 2, 1.500, 28, GOLD) + dot(...P(x, y, 32), 3.5, GOLD)).join('') + `<path d="M${P(20, 110, 27).join(' ')}Q${P(20, 126, 6).join(' ')} ${P(20, 142, 27).join(' ')}" fill="none" stroke="#C22F4B" stroke-width="4"/>` + plant(136, 52),
  rec: () => shell('#FFE1B8', () => planks('#E2AE6E') + `<circle cx="80" cy="95" r="34" fill="none" stroke="#fff" stroke-width="3"/>` + rect(78.500, 0, 3, 150, WHITE), CORAL)
    + wallLeft(() => rect(12, 24, 80, 24, NAVY, 2) + words(52, 41, 'HOME 0  AWAY 0', 9.5, GOLD) + [0, 1, 2].map(i => shape(`M${100 + i * 14} 22h10v18l-5-5-5 5z`, [CORAL, TEAL, GOLD][i])).join('') + rect(18, 62, 74, 26, WHITE, 2) + words(55, 73, 'PICKLEBALL', 9, CORAL) + words(55, 83, 'RESISTANCE IS POINTLESS', 5))
    + wallRight(() => rect(18, 20, 56, 56, 'url(#glass)', 2) + `<rect x="18" y="20" width="56" height="56" rx="2" fill="none" stroke="#fff" stroke-width="4"/>` + shape('M20 60L52 22H64L20 74Z', WHITE, 'opacity=".3"') + rect(96, 24, 40, 108, '#C98A4F') + rect(99, 27, 34, 105, TEAL) + words(116, 60, 'POOL', 10, WHITE))
    + cube(18, 4, 0, 58, 12, 4, '#6C778D') + cube(18, 4, 20, 58, 12, 3, '#6C778D') + [24, 38, 52, 66].map((x, i) => [4, 23].map(z => { const [cx, cy] = P(x, 12, z + 5); return line(`M${cx - 5} ${cy - 2}L${cx + 5} ${cy + 3}`, 3, '#3A4358') + dot(cx - 6, cy - 3, 4.5, PACKS[i]) + dot(cx + 6, cy + 3, 4.5, PACKS[i]); }).join('')).join('')
    + standing(50, 46, 'rec', CORAL, 'casual', 92) + counter(26, 60, 62, 18, APRICOT, () => board(9, 9, 44, 15, 'SWEAT HERE', 7, CORAL), WHITE) + cylinder(36, 68, 38, 6, 5, WHITE) + cube(62, 63, 38, 16, 10, 8, SKY)
    + shadow(112, 34, 26, 44, 12) + cube(112, 34, 0, 26, 46, 8, '#3A4358') + cube(115, 34, 8, 3, 3, 38, '#6C778D') + cube(134, 34, 8, 3, 3, 38, '#6C778D') + cube(113, 32, 44, 26, 5, 14, '#2B3558', { left: () => rect(3, 3, 20, 8, '#8FE3FF') })
    + (() => { const [cx, cy] = P(22, 126, 13); return `<ellipse cx="${cx + 5}" cy="${cy + 13}" rx="18" ry="6" fill="${INK}" opacity=".18"/>` + dot(cx, cy, 14, APRICOT) + line(`M${cx - 14} ${cy}h28M${cx} ${cy - 14}v28M${cx - 10} ${cy - 10}q9 10 0 20M${cx + 10} ${cy - 10}q-9 10 0 20`, 1.700, '#8A4B1E') + dot(cx, cy, 14, 'url(#shade)'); })(),
  clothes: () => shell('#F9D9E6', () => planks('#D9AE86'), '#A8326B')
    + wallLeft(() => rect(20, 20, 38, 96, GOLD, 19) + rect(24, 24, 30, 90, 'url(#glass)', 15) + rect(76, 30, 62, 3, '#8792A6') + [[80, CORAL], [94, TEAL], [108, GOLD], [122, SKY]].map(([x, c]) => line(`M${x + 6} 31v4`, 1.500, '#6C778D') + shape(`M${x + 3} 36h6l5 5-2 6-2-1v26H${x + 2}V46l-2 1-2-6z`, c)).join(''))
    + wallRight(() => board(16, 22, 100, 24, 'DRESS CODE', 15, '#A8326B', WHITE) + rect(20, 60, 60, 3, '#8792A6') + [[22, NAVY], [37, WHITE], [52, '#5B6C8F'], [66, PLUM]].map(([x, c]) => line(`M${x + 6} 61v4`, 1.500, '#6C778D') + shape(`M${x + 3} 66h6l4 4v30H${x - 1}V70z`, c) + shape(`M${x + 3} 66h6l-3 12z`, WHITE)).join('') + shape('M100 52h40v80h-40z', '#C22F4B') + [106, 114, 122, 130].map(x => rect(x, 52, 2, 80, '#9C2440')).join('') + rect(97, 49, 46, 4, GOLD))
    + standing(50, 42, 'clothes', '#D64F8C', 'smart', 92) + counter(24, 56, 66, 20, '#D64F8C', () => shape('M33 7c0-3 5-3 5 0 0 2-2 2-2 4M35.500 11L17 24H54Z', 'none', 'stroke="#fff" stroke-width="3" stroke-linejoin="round"'), WHITE) + screenBox(30, 60, 38, '#F9D9E6') + cube(66, 61, 38, 15, 10, 14, GOLD, { left: () => line('M4 0c0-6 7-6 7 0', 1.500, '#8A5A00') })
    + (() => { const [cx, cy] = P(14, 128); return `<ellipse cx="${cx + 4}" cy="${cy}" rx="24" ry="8" fill="${INK}" opacity=".18"/>` + line(`M${cx - 22} ${cy}V${cy - 58}H${cx + 22}V${cy}`, 3, '#6C778D') + [[-16, SKY], [-6, CORAL], [4, LEAF], [13, APRICOT]].map(([dx, c]) => shape(`M${cx + dx - 4} ${cy - 56}h8l3 5v32h-13v-32z`, c) + shape(`M${cx + dx - 4} ${cy - 56}h8l3 5v32h-13v-32z`, 'url(#shade)')).join(''); })(),
  casino: () => shell('#4B2A7A', () => tiles('#8E2445', '#7A1C3A', 6) + Array.from({ length: 9 }, (_, i) => dot(25 + (i % 3) * 50, 25 + Math.floor(i / 3) * 50, 8, GOLD, 'opacity=".5"')).join(''), GOLD)
    + wallLeft(() => board(12, 20, 92, 30, 'LUCKY LOONIE', 13, '#2B1450', GOLD) + Array.from({ length: 12 }, (_, i) => dot(16 + i * 7.600, 17, 2, '#FFF3C4') + dot(16 + i * 7.600, 53, 2, '#FFF3C4')).join('') + rect(114, 26, 26, 34, GOLD, 2) + rect(117, 29, 20, 28, '#2B1450') + words(127, 40, 'NO', 8, WHITE) + words(127, 50, 'CLOCKS', 5.500, WHITE))
    + wallRight(() => rect(100, 26, 36, 106, '#C22F4B') + [106, 115, 124].map(x => rect(x, 26, 2, 106, '#9C2440')).join('') + rect(96, 22, 44, 5, GOLD))
    + [6, 36, 66].map((x, i) => cube(x, 4, 0, 24, 20, 62, [CORAL, TEAL, APRICOT][i], { left: () => rect(3, 5, 18, 8, GOLD, 1) + rect(3, 17, 18, 15, WHITE, 1) + [5, 10.500, 16].map((u, k) => dot(u + 1.500, 24.500, 2.4, PACKS[(k + i * 2) % 7])).join('') + rect(3, 38, 18, 5, '#3A1D66') })).join('')
    + standing(54, 46, 'casino', PLUM, 'suit', 92)
    + (() => { const [cx, cy] = P(74, 84); return `<ellipse cx="${cx + 6}" cy="${cy + 4}" rx="76" ry="36" fill="${INK}" opacity=".28"/>`; })() + cylinder(74, 84, 0, 14, 26, '#5A2A24') + cylinder(74, 84, 24, 50, 7, '#8A4B2E', '#8A4B2E') + `<ellipse cx="${P(74, 84)[0]}" cy="${P(74, 84, 31)[1]}" rx="63" ry="31" fill="#1F7A52"/><ellipse cx="${P(74, 84)[0]}" cy="${P(74, 84, 31)[1]}" rx="52" ry="24" fill="none" stroke="#BFE8D2" stroke-width="1.500"/>`
    + decal(onTop(50, 68, 31), () => [0, 1, 2].map(i => rect(i * 15, 6, 11, 16, WHITE, 1.500) + shape(HEART, i === 1 ? INK : CORAL, `transform="translate(${i * 15 + 1} 9) scale(.23)"`)).join('')) + [[102, 90, CORAL, 4], [94, 104, SKY, 3], [60, 108, GOLD, 5]].map(([x, y, c, n]) => Array.from({ length: n }, (_, i) => cylinder(x, y, 31 + i * 2.500, 4.500, 2.200, i % 2 ? WHITE : c)).join('')).join(''),
};

// Where the player stands in each room.
const VISITOR = { home: [118, 118], casino: [132, 118], rec: [130, 104] };
function scene(G, p) {
  lights = [];
  const [x, y] = VISITOR[p.loc] || [138, 82];
  const art = ROOMS[p.loc](p);
  lights = [];
  return `<svg class="scene" viewBox="-168 -152 336 320" aria-hidden="true">${art}${standing(x, y, p.char, COLOURS[p.colour].hex, outfitOf(p), 92)}</svg>`;
}

// ---------- casino results: reels, cards or the roulette number ----------
const SLOT_ART = {
  cherry: line('M14 26Q18 12 28 8M27 28Q26 16 28 8', 2.500, '#3F8D62') + dot(13, 28, 7, CORAL) + dot(27, 30, 7, '#D13B3B') + dot(11, 26, 2, WHITE), lemon: shape('M6 22C8 10 26 6 34 16C36 26 22 36 10 30Q5 29 6 22Z', GOLD) + shape('M10 20Q16 11 25 13', 'none', 'stroke="#fff" stroke-width="2.500" stroke-linecap="round"'),
  bell: shape('M20 6C30 8 28 20 32 28H8C12 20 10 8 20 6Z', APRICOT) + rect(6, 27, 28, 4, '#C97A12', 2) + dot(20, 33, 3.500, '#8A5A00'), goose: shape('M4 26C8 18 18 18 24 22C25 14 22 8 28 7C34 7 35 12 32 14C33 24 30 34 18 34C10 34 5 32 4 26Z', '#8792A6') + shape('M24 20C25 14 22 8 28 7C34 7 35 12 32 14L31 21Z', INK) + shape('M33 9L39 11L33 13Z', APRICOT),
  loonie: dot(20, 20, 15, '#B57F12') + dot(19, 19, 14, GOLD) + words(19, 25, '$1', 14, '#8A5A00'), seven: words(20, 33, '7', 36, '#D13B3B'),
};
const SUITS = ['M12 21C3 14 4 6 8 5C10 5 12 7 12 9C12 7 14 5 16 5C20 6 21 14 12 21Z', 'M12 3L20 12L12 21L4 12Z', 'M12 3C16 9 21 11 20 16C19 19 15 19 13 17L15 21H9L11 17C9 19 5 19 4 16C3 11 8 9 12 3Z', 'M12 3a4 4 0 0 1 3 7a4 4 0 1 1-2 6l2 5H9l2-5a4 4 0 1 1-2-6a4 4 0 0 1 3-7z'];
const RANKS = ['', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
const playingCard = c => { const ink = c.suit < 2 ? '#C93A2B' : INK; return `<svg class="pcard" viewBox="0 0 44 62" role="img" aria-label="${RANKS[c.rank]} of ${['hearts', 'diamonds', 'spades', 'clubs'][c.suit]}"><rect x="1" y="1" width="42" height="60" rx="5" fill="#fff" stroke="${INK}" stroke-width="1.500"/>${words(12, 20, RANKS[c.rank], 18, ink)}<path d="${SUITS[c.suit]}" fill="${ink}" transform="translate(9 25) scale(1.150)"/></svg>`; };
const CARD_BACK = `<svg class="pcard" viewBox="0 0 44 62" role="img" aria-label="Hidden card"><rect x="1" y="1" width="42" height="60" rx="5" fill="#C22F4B" stroke="${INK}" stroke-width="1.500"/><rect x="6" y="6" width="32" height="50" rx="3" fill="none" stroke="${GOLD}" stroke-width="2"/></svg>`;
function casinoTable(c) {
  if (c.game === 'slots') return `<div class="reels ${c.won ? 'won' : ''}">${c.reels.map((r, i) => `<span style="animation-delay:${i * 0.18}s"><svg viewBox="0 0 40 40" role="img" aria-label="${r}">${SLOT_ART[r]}</svg></span>`).join('')}</div>`;
  if (c.game === 'roulette') return `<div class="wheel"><b class="${c.n ? (isRed(c.n) ? 'red' : 'black') : 'zero'}">${c.n}</b></div>`;
  return `<div class="hands"><p>Dealer <b>${handValue(c.dealer)}</b></p><div>${c.dealer.map(playingCard).join('')}${c.live ? CARD_BACK : ''}</div><p>You <b>${handValue(c.me)}</b></p><div>${c.me.map(playingCard).join('')}</div></div>`;
}

// ---------- small pictures on the shop and casino cards ----------
const mini = (box, art, tall = '') => `<svg class="thumb ${tall}" viewBox="${box}" aria-hidden="true">${art}</svg>`;
const ITEM_ART = {
  fridge: () => cube(0, 0, 0, 30, 26, 74, '#DDE6EF', { left: () => rect(0, 25, 30, 1.6, '#8792A6') + rect(24, 9, 2.5, 12, '#8792A6') + rect(24, 31, 2.5, 18, '#8792A6') + rect(6, 34, 8, 8, GOLD) + dot(9, 12, 3, CORAL) }),
  freezer: () => cube(0, 0, 0, 46, 28, 32, '#F4F7FC', { left: () => rect(0, 7, 46, 1.6, '#AEB8C8') + rect(18, 3, 10, 3, SKY) + words(24, 23, 'BRRR', 9, SKY) }),
  airfryer: () => cube(0, 0, 0, 34, 32, 40, '#2B3558', { left: () => rect(5, 18, 24, 17, '#4A5782', 2) + rect(12, 23, 10, 4, GREY, 2) + dot(17, 9, 4.5, APRICOT) }),
  coffee: () => cube(0, 0, 0, 30, 28, 46, CORAL, { left: () => rect(4, 14, 22, 28, '#5A2A24', 1) + rect(10, 28, 10, 13, WHITE, 1) + dot(8, 7, 2, GOLD) + dot(15, 7, 2, WHITE) }),
  washer: () => cube(0, 0, 0, 40, 34, 46, '#F4F7FC', { left: () => dot(20, 28, 13, '#8792A6') + dot(20, 28, 10, 'url(#water)') + rect(3, 4, 22, 5, '#DCE3EC', 1) + dot(34, 6.5, 2.5, CORAL) }),
  mattress: () => cube(0, 0, 0, 38, 56, 8, WOOD) + cube(1, 1, 8, 36, 54, 13, WHITE) + cube(0, 20, 12, 38, 36, 11, SKY) + cube(5, 3, 21, 28, 13, 6, '#E8EDF3'),
  laptop: () => cube(0, 0, 0, 44, 28, 2.5, '#AEB8C8', { top: () => rect(6, 6, 32, 12, '#6C778D', 1) }) + cube(0, -3, 2, 44, 2.5, 32, '#2B3558', { left: () => rect(3, 3, 38, 25, '#8FE3FF') + rect(8, 8, 18, 3, WHITE) + rect(8, 14, 26, 3, WHITE) }),
  ebike: () => `<g fill="none" stroke="#2B3558" stroke-width="4"><circle cx="-22" cy="20" r="15"/><circle cx="26" cy="20" r="15"/></g>${line('M-22 20L-7 -4H16L2 20ZM16 -4L2 20M13 -12L26 20M-10 -10L2 20', 4.200, TEAL)}${line('M-17 -11H-3M8 -15L20 -12', 5)}${rect(-9, 1, 15, 8, APRICOT, 2)}`,
};
const ITEM_BOX = { fridge: '-34 -80 72 116', freezer: '-34 -38 86 82', airfryer: '-38 -46 78 84', coffee: '-34 -52 70 86', washer: '-40 -52 86 96', mattress: '-62 -34 106 88', laptop: '-34 -40 86 84', ebike: '-42 -24 88 64' };
const bag = n => Array.from({ length: n }, (_, i) => `<g transform="translate(${i * 21} ${i % 2 * 4})">${rect(4, 26, 4, 14, LEAF, 2)}${dot(15, 26, 6, CORAL)}${rect(19, 16, 5, 20, '#E2AE6E', 2.5)}${shape('M1 30H28L26 62H3Z', '#D9A86C')}${shape('M1 30H28L26 62H3Z', 'url(#shade)')}</g>`).join('');
function thumb(id, p) {
  const [kind, what] = id.split(':');
  if (kind === 'wear') return mini('14 0 92 240', person240(p.char, COLOURS[p.colour].hex, what), 'tall');
  if (kind === 'cheapclothes') return mini('14 90 92 96', shape('M36 100L16 116L25 134L34 129V178H86V129L95 134L104 116L84 100Q60 116 36 100Z', '#B9C6A6') + rect(68, 146, 13, 13, '#8FA07C') + line('M68 146l13 13M42 178v-9M52 178v-5', 2, '#6E7E5E'));
  if (kind === 'item') return mini(ITEM_BOX[what], ITEM_ART[what]());
  if (kind === 'food') return mini('-4 12 40 54', bag(1));
  if (kind === 'bulk') return mini('-2 10 76 62', bag(3));
  if (kind === 'slots') return mini('0 0 40 40', rect(1, 1, 38, 38, WHITE, 6) + SLOT_ART.cherry);
  if (kind === 'roulette') return mini('0 0 40 40', dot(20, 20, 19, WOOD) + Array.from({ length: 12 }, (_, i) => `<path d="M20 20L${num(20 + 16 * Math.cos(i * 0.5236))} ${num(20 + 16 * Math.sin(i * 0.5236))}A16 16 0 0 1 ${num(20 + 16 * Math.cos((i + 1) * 0.5236))} ${num(20 + 16 * Math.sin((i + 1) * 0.5236))}Z" fill="${i % 2 ? INK : '#C93A2B'}"/>`).join('') + dot(20, 20, 8, GOLD) + dot(33, 13, 2.500, WHITE));
  if (kind === 'cards') return mini('0 0 60 62', `<g transform="translate(-1 2) rotate(-9 22 31) scale(.92)">${playingCard({ rank: 1, suit: 2 })}</g><g transform="translate(18 2) rotate(8 22 31) scale(.92)">${playingCard({ rank: 13, suit: 0 })}</g>`.replace(/<svg class="pcard"/g, '<svg width="44" height="62"'));
  return '';
}
