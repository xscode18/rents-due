// RENT'S DUE: the drawing tools, the people and the icons. No image files: everything is drawn in code.
// The town and the rooms are isometric. x runs down-right, y runs down-left, z is up. Light comes from the left.
const INK = '#1B2440', WHITE = '#FFFFFF', TEAL = '#159A9C', APRICOT = '#FFA630', CORAL = '#EF6351', LEAF = '#4FA65B', SKY = '#5DB7E8', GREY = '#C6CFDB', BRICK = '#C8583F', SAND = '#F4D9A8', NAVY = '#33416E', PLUM = '#6B3FA0', GOLD = '#FFC93C', WOOD = '#B9794A';

const DEFS = `<defs>
  <linearGradient id="ao" x1="0" y1="0" x2="0" y2="1"><stop offset=".35" stop-color="${INK}" stop-opacity="0"/><stop offset="1" stop-color="${INK}" stop-opacity=".2"/></linearGradient>
  <linearGradient id="round" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#fff" stop-opacity=".28"/><stop offset=".4" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="${INK}" stop-opacity=".3"/></linearGradient>
  <linearGradient id="shine" x1="0" x2=".5" y1="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".42"/><stop offset=".6" stop-color="#fff" stop-opacity="0"/></linearGradient>
  <linearGradient id="shade" x1="0" x2="1" y1="0" y2="0"><stop offset=".5" stop-color="${INK}" stop-opacity="0"/><stop offset="1" stop-color="${INK}" stop-opacity=".17"/></linearGradient>
  <linearGradient id="glass" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#E4F7FF"/><stop offset=".5" stop-color="#9AD3EE"/><stop offset="1" stop-color="#6FB4DA"/></linearGradient>
  <linearGradient id="water" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#7FD6EC"/><stop offset="1" stop-color="#3C9CCB"/></linearGradient>
  <radialGradient id="lamp"><stop offset="0" stop-color="#FFE9A8" stop-opacity=".55"/><stop offset="1" stop-color="#FFD15C" stop-opacity="0"/></radialGradient>
</defs>`; // added to the page once, by ui.js

// ---------- isometric tools ----------
const num = n => Math.round(n * 10) / 10;
const P = (x, y, z = 0) => [num(x - y), num((x + y) / 2 - z)];
const quad = (points, fill, extra = '') => `<polygon points="${points.map(p => P(...p).join()).join(' ')}" fill="${fill}" ${extra}/>`;

// Lighter (by > 0) or darker (by < 0) version of a colour.
function tint(hex, by) {
  const to = by > 0 ? 255 : 0;
  const mix = i => { const c = parseInt(hex.slice(i, i + 2), 16); return Math.round(c + (to - c) * Math.abs(by)).toString(16).padStart(2, '0'); };
  return `#${mix(1)}${mix(3)}${mix(5)}`;
}

// Decals are ordinary flat drawings laid onto a wall, a roof or the ground.
// Anything pushed into "lights" is drawn again on top when night falls.
let lights = [];
function decal(matrix, draw) {
  const before = lights;
  lights = [];
  const flat = draw();
  const lit = lights.join('');
  lights = before;
  if (lit) lights.push(`<g transform="${matrix}">${lit}</g>`);
  return `<g transform="${matrix}">${flat}</g>`;
}
const onLeft = (x, y, z) => `matrix(1 .5 0 1 ${P(x, y, z).join(' ')})`;   // a wall facing down-left: u goes along x
const onRight = (x, y, z) => `matrix(1 -.5 0 1 ${P(x, y, z).join(' ')})`; // a wall facing down-right: u goes back along y
const onTop = (x, y, z) => `matrix(1 .5 -1 .5 ${P(x, y, z).join(' ')})`;

// A box. left / right / top are functions that draw decals on that face, from its top-left corner.
function cube(x, y, z, w, d, h, colour, { left, right, top, roof } = {}) {
  const X = x + w, Y = y + d, Z = z + h;
  return quad([[x, Y, Z], [X, Y, Z], [X, Y, z], [x, Y, z]], colour)
    + quad([[X, Y, Z], [X, y, Z], [X, y, z], [X, Y, z]], tint(colour, -0.2))
    + quad([[x, y, Z], [X, y, Z], [X, Y, Z], [x, Y, Z]], roof || tint(colour, 0.22))
    + (h > 14 ? quad([[x, Y, Z], [X, Y, Z], [X, Y, z], [x, Y, z]], 'url(#ao)') + quad([[X, Y, Z], [X, y, Z], [X, y, z], [X, Y, z]], 'url(#ao)') : '')
    + (left ? decal(onLeft(x, Y, Z), left) : '') + (right ? decal(onRight(X, Y, Z), right) : '') + (top ? decal(onTop(x, y, Z), top) : '')
    + `<polyline points="${[[x, Y, Z], [X, Y, Z], [X, y, Z]].map(p => P(...p).join()).join(' ')}" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="1"/>`;
}
// Pitched roofs. along 'x': the gable end faces right. along 'y': the gable end faces left.
function gable(x, y, z, w, d, h, colour, along = 'x', wall = SAND) {
  const X = x + w, Y = y + d, Z = z + h, mx = x + w / 2, my = y + d / 2;
  return along === 'x'
    ? quad([[x, y, z], [X, y, z], [X, my, Z], [x, my, Z]], tint(colour, -0.1)) + quad([[X, Y, z], [X, y, z], [X, my, Z]], tint(wall, -0.2)) + quad([[x - 2, Y + 3, z - 2], [X + 3, Y + 3, z - 2], [X + 3, my, Z], [x - 2, my, Z]], tint(colour, 0.08))
    : quad([[x, y, z], [x, Y, z], [mx, Y, Z], [mx, y, Z]], tint(colour, 0.2)) + quad([[x, Y, z], [X, Y, z], [mx, Y, Z]], wall) + quad([[X + 3, Y + 3, z - 2], [X + 3, y - 2, z - 2], [mx, y - 2, Z], [mx, Y + 3, Z]], tint(colour, -0.16));
}
const pyramid = (x, y, z, w, h, colour) => { const X = x + w, Y = y + w, tip = [x + w / 2, y + w / 2, z + h]; return quad([[x, Y, z], [X, Y, z], tip], tint(colour, 0.08)) + quad([[X, Y, z], [X, y, z], tip], tint(colour, -0.2)); };
function cylinder(x, y, z, r, h, colour, top = tint(colour, 0.25), r2 = r) {
  const [cx, base] = P(x, y, z), cap = base - h, a = r * 1.41, b = r * 0.707, a2 = r2 * 1.41, b2 = r2 * 0.707;
  const d = `M${num(cx - a2)} ${num(cap)}L${num(cx - a)} ${num(base)}A${num(a)} ${num(b)} 0 0 0 ${num(cx + a)} ${num(base)}L${num(cx + a2)} ${num(cap)}Z`;
  return `<path d="${d}" fill="${colour}"/><path d="${d}" fill="url(#round)"/><ellipse cx="${cx}" cy="${num(cap)}" rx="${num(a2)}" ry="${num(b2)}" fill="${top}"/>`;
}
function dome(x, y, z, r, h, colour) {
  const [cx, base] = P(x, y, z), a = num(r * 1.41), b = num(r * 0.707);
  const d = `M${cx - a} ${base}C${cx - a} ${base - h * 1.3} ${cx + a} ${base - h * 1.3} ${cx + a} ${base}A${a} ${b} 0 0 1 ${cx - a} ${base}Z`;
  return `<path d="${d}" fill="${colour}"/><path d="${d}" fill="url(#round)"/>`;
}
// A soft shadow on the ground, thrown to the right.
const shadow = (x, y, w, d, h) => { const a = h * 0.42, b = h * 0.34; return quad([[x, y + d], [x + w, y + d], [x + w + a, y + d - b], [x + w + a, y - b], [x + a, y - b], [x, y]], INK, 'opacity=".2"'); };
const blob = (x, y, r) => { const [cx, cy] = P(x, y); return `<ellipse cx="${cx + r * 0.35}" cy="${cy}" rx="${num(r * 1.35)}" ry="${num(r * 0.6)}" fill="${INK}" opacity=".2"/>`; };

// ---------- flat pieces for decals ----------
const rect = (x, y, w, h, fill, r = 0, extra = '') => `<rect x="${num(x)}" y="${num(y)}" width="${num(w)}" height="${num(h)}" fill="${fill}"${r ? ` rx="${r}"` : ''} ${extra}/>`;
const dot = (x, y, r, fill, extra = '') => `<circle cx="${num(x)}" cy="${num(y)}" r="${r}" fill="${fill}" ${extra}/>`;
const line = (d, w = 2, colour = INK, extra = '') => `<path d="${d}" fill="none" stroke="${colour}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
const shape = (d, fill, extra = '') => `<path d="${d}" fill="${fill}" ${extra}/>`;
const words = (x, y, text, size, fill = INK, anchor = 'middle') => `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" text-anchor="${anchor}" class="sign">${text}</text>`;
const lamp = svg => { lights.push(svg); return ''; };
const pane = (x, y, w, h, lit = true, frame = WHITE) => { if (lit) lamp(rect(x, y, w, h, '#FFD873')); return rect(x - 1.2, y - 1.2, w + 2.4, h + 2.4, frame) + rect(x, y, w, h, 'url(#glass)'); };
// A grid of windows. About two in three light up at night.
const windows = (x, y, cols, rows, w, h, gx, gy, frame) => Array.from({ length: cols * rows }, (_, i) => pane(x + (i % cols) * gx, y + Math.floor(i / cols) * gy, w, h, (i * 7 + cols * 3) % 5 > 1, frame)).join('');
const door = (x, bottom, w, h, colour) => rect(x - 1.5, bottom - h - 1.5, w + 3, h + 1.5, WHITE) + rect(x, bottom - h, w, h, colour) + dot(x + w - 3, bottom - h / 2, 1.1, GOLD);
const board = (x, y, w, h, text, size, back, fore = WHITE) => { const s = rect(x, y, w, h, back, 2) + words(x + w / 2, y + h / 2 + size * 0.35, text, size, fore); lamp(s); return s; };
const awning = (x, y, w, h, a, b, n = 7) => Array.from({ length: n }, (_, i) => rect(x + i * w / n, y, w / n + 0.3, h, i % 2 ? b : a) + dot(x + (i + 0.5) * w / n, y + h, num(w / n / 2), i % 2 ? b : a)).join('');

const tree = (x, y, s = 1, kind = 0) => {
  const [cx, cy] = P(x, y);
  const leaf = ['#4C9A56', '#5DAA4F', '#3F8D62', '#E59A3C'][kind];
  const body = kind === 2
    ? [[0, 17, 15], [-11, 14, 15], [-22, 10, 15]].map(([dy, w, h]) => shape(`M${-w} ${dy - 6}Q0 ${dy} ${w} ${dy - 6}L0 ${dy - 6 - h - 5}Z`, leaf) + shape(`M0 ${dy - 3}Q${w * 0.6} ${dy - 3.500} ${w} ${dy - 6}L0 ${dy - 11 - h}Z`, INK, 'opacity=".16"')).join('')
    : dot(0, -26, 16, tint(leaf, -0.18)) + dot(-9, -21, 11, leaf) + dot(9, -20, 10.5, tint(leaf, -0.12)) + dot(-3, -31, 12, tint(leaf, 0.1)) + dot(-7, -34, 6, tint(leaf, 0.3), 'opacity=".7"');
  return `<g transform="translate(${cx} ${cy}) scale(${s})"><ellipse cx="7" cy="0" rx="17" ry="6.500" fill="${INK}" opacity=".2"/>${rect(-2.2, -14, 4.4, 14, '#8A5A3B', 1)}${body}</g>`;
};
const bush = (x, y, s = 1, c = '#5DAA4F') => { const [cx, cy] = P(x, y); return `<g transform="translate(${cx} ${cy}) scale(${s})"><ellipse cx="3" cy="0" rx="11" ry="4" fill="${INK}" opacity=".18"/>${dot(-5, -5, 5.5, c)}${dot(4, -5, 5, tint(c, -0.12))}${dot(0, -8, 5.5, tint(c, 0.16))}</g>`; };
// A little car, pointing along x or y.
function car(x, y, colour, along = 'x') {
  const [w, d] = along === 'x' ? [26, 13] : [13, 26];
  const wheel = (wx, wy) => { const [cx, cy] = P(wx, wy, 3); return `<ellipse cx="${cx}" cy="${cy}" rx="2.900" ry="3.600" fill="${INK}"/>`; };
  const wheels = along === 'x' ? wheel(x + 6, y + d) + wheel(x + w - 6, y + d) : wheel(x + w, y + 6) + wheel(x + w, y + d - 6);
  const cab = along === 'x' ? cube(x + 6, y + 1.5, 10, 14, d - 3, 6, '#BFE4F5', { roof: tint(colour, 0.2) }) : cube(x + 1.5, y + 6, 10, w - 3, 14, 6, '#BFE4F5', { roof: tint(colour, 0.2) });
  return quad([[x, y + d + 1], [x + w, y + d + 1], [x + w + 4, y - 2], [x + 4, y - 2]], INK, 'opacity=".22"') + cube(x, y, 3, w, d, 7, colour) + wheels + cab;
}

// ---------- people ----------
const HAIR = {
  bob: ['M28 68C18 16 102 16 92 68C92 76 84 80 82 72V50C70 50 56 45 50 36C46 46 40 51 38 52V72C36 80 28 76 28 68Z'],
  spikes: ['M32 52L26 30L42 35L47 17L58 31L71 14L75 32L93 26L88 52C76 40 46 40 32 52Z'],
  bun: ['M60 3C73 3 76 20 65 24H55C44 20 47 3 60 3Z', 'M32 54C27 12 93 12 88 54C78 38 60 35 50 38C42 40 36 46 32 54Z'],
  curls: ['M30 62C15 57 18 40 28 38C23 23 40 16 46 21C52 9 70 11 74 21C87 17 98 30 92 40C102 46 101 59 90 62C90 50 82 42 70 42C54 44 40 40 34 48Z'],
  cap: ['M31 44C31 10 89 10 89 44Z', 'M29 43H103C104 50 93 53 84 50H29Z'],
  long: ['M34 60C26 22 46 15 60 15C78 15 94 24 86 60C84 50 80 44 76 41C64 44 50 40 46 35C42 44 36 50 34 60Z'],
  quiff: ['M32 52C27 30 40 26 43 17C60 28 86 6 92 24C96 34 91 44 88 52C82 40 70 36 60 38C48 40 38 42 32 52Z'],
  beanie: ['M31 46C27 6 93 6 89 46Z', 'M27 37Q60 45 93 37V50Q60 57 27 50Z'],
  bald: [],
};
// skin, hair style, hair colour, clothes colour, extras. The clothes colour is for clerks: players wear their own colour.
const PEOPLE = {
  penny: ['#F6CBA5', 'bob', '#C65332', LEAF, 'glasses'], bill: ['#EAB48A', 'bald', '#6B5548', GREY, 'moustache'], paige: ['#8E5B3D', 'curls', '#2B2130', APRICOT, 'glasses'],
  manny: ['#CC9063', 'cap', TEAL, CORAL, 'stubble bags'], joy: ['#F6CBA5', 'spikes', '#F0A032', TEAL, 'grin'], kam: ['#AC744D', 'bun', '#33242A', SKY, 'calm'],
  chad: ['#F6CBA5', 'quiff', '#E2B65B', NAVY, 'shades grin'], ivy: ['#DDA67F', 'long', '#2E2233', SKY, 'brows'], sunny: ['#8E5B3D', 'beanie', '#F0A032', LEAF, 'calm grin'],
  home: ['#EAB48A', 'bald', '#6B5548', '#C9A26B', 'moustache'], jobs: ['#AC744D', 'bun', '#33242A', TEAL, 'glasses smart'], tims: ['#F6CBA5', 'cap', '#B23A32', '#8A3B2E', 'bags'], walmart: ['#DDA67F', 'bob', '#3A2A2A', '#2F7FC4', 'grin'],
  campus: ['#F6CBA5', 'curls', '#C9CDD6', '#7A4B8C', 'glasses moustache smart'], hospital: ['#8E5B3D', 'bob', '#2B2130', '#5CC0B4', 'calm'],
  office: ['#F6CBA5', 'quiff', '#5A3A28', NAVY, 'grin suit'], bank: ['#AC744D', 'quiff', '#2B2130', '#2F6B4F', 'glasses suit'], rec: ['#EAB48A', 'spikes', '#A9B1BD', CORAL, 'grin'],
  clothes: ['#DDA67F', 'long', '#8C2F5B', '#D64F8C', 'brows smart'], casino: ['#CC9063', 'quiff', '#2B2130', PLUM, 'moustache suit'],
};

// A whole person in a 120 x 240 box. outfit: 'none' (bathrobe), 'casual', 'smart' or 'suit'.
function person240(id, colour, outfit) {
  const [skin, hair, hairColour, , extra] = PEOPLE[id];
  const has = x => extra.split(' ').includes(x);
  const dark = tint(skin, -0.16);
  const top = { none: '#F2B6C6', casual: colour, smart: '#F4F7FC', suit: '#2D3B63' }[outfit];
  const legs = { none: skin, casual: '#4B6EA8', smart: '#8C7B66', suit: '#26325A' }[outfit];
  const shoe = { none: '#E98BA5', casual: '#F4F7FC', smart: '#6B4327', suit: '#15193A' }[outfit];
  const torso = outfit === 'none' ? 'M31 122C32 106 46 101 60 101C74 101 88 106 89 122L94 202Q60 210 26 202Z' : 'M32 122C33 106 46 101 60 101C74 101 87 106 88 122L86 178H34Z';
  const arm = (x1, x2, hand) => line(`M${x1} 120Q${x2} 140 ${x2} 164`, 15, tint(top, hand ? -0.12 : -0.05)) + dot(x2, 172, 7, skin);
  const wear = {
    none: line('M60 104L46 126L58 202', 5, '#D98BA3') + line('M60 104L74 126L62 202', 5, '#D98BA3') + rect(29, 156, 62, 9, '#E0708F', 3) + shape('M54 156h9l5 24h-7l-3-14-5 14h-6z', '#E0708F'),
    casual: shape('M46 103Q60 118 74 103L70 101Q60 109 50 101Z', tint(colour, -0.25)) + rect(46, 148, 28, 17, tint(colour, -0.14), 5) + line('M53 112V126M67 112V126', 2.2, WHITE),
    smart: line('M60 112V176', 1.6, '#B8C4D8') + shape('M60 112L46 101L43 111L53 120ZM60 112L74 101L77 111L67 120Z', WHITE, 'stroke="#C3CEE0" stroke-width="1.500"') + [128, 143, 158].map(y => dot(60, y, 1.7, '#8FA0BC')).join('') + line('M47 104L58 140L71 104', 3, colour) + rect(50, 139, 17, 22, colour, 2.5) + rect(53, 146, 11, 7, WHITE, 1),
    suit: shape('M46 102L60 146L74 102Z', WHITE) + shape('M56 108H64L62 114L66 137L60 146L54 137L58 114Z', colour) + shape('M46 101L38 116L46 121L43 127L60 160L52 122ZM74 101L82 116L74 121L77 127L60 160L68 122Z', '#43537F') + dot(60, 166, 2.2, GOLD) + shape('M73 134h10l-1 5h-8z', colour),
  }[outfit];
  const eye = x => (has('calm') ? line(`M${x - 6} 61q6 5 12 0`, 3.2, INK) : `<ellipse cx="${x}" cy="60" rx="4.200" ry="5.200" fill="${INK}"/>${dot(x + 1.4, 58, 1.6, WHITE)}`);
  const mouth = has('grin') ? shape('M46 75Q60 79 74 75C73 90 47 90 46 75Z', '#7A2733') + shape('M48.500 76.500Q60 80 71.500 76.500L70.500 81Q60 84 49.500 81Z', WHITE) : has('bags') ? line('M52 81Q60 79 68 81', 3, '#7A3B33') : line('M50 78q10 9 20 0', 3, '#7A3B33');
  return `${hair === 'long' ? shape('M32 112C18 66 22 14 60 14C98 14 102 66 88 112Q60 100 32 112Z', tint(hairColour, -0.15)) : ''}
    ${arm(38, 27, 0)}${arm(82, 93, 1)}
    ${outfit === 'none' ? line('M49 196V222M71 196V222', 12, legs) : shape('M35 172H85L83 226H63L60 192L57 226H37Z', legs) + shape('M60 176H85L83 226H63L60 192Z', INK, 'opacity=".12"')}
    ${rect(33, 222, 25, 11, shoe, 5)}${rect(62, 222, 25, 11, shoe, 5)}${rect(33, 230, 25, 3.5, tint(shoe, -0.3), 1.5)}${rect(62, 230, 25, 3.5, tint(shoe, -0.3), 1.5)}
    ${shape(torso, top)}${shape(torso, 'url(#shade)')}${shape('M50 84H70V103C66 111 54 111 50 103Z', dark)}${wear}
    ${dot(33, 63, 7, dark)}${dot(87, 63, 7, dark)}
    ${shape('M34 50C34 24 86 24 86 50V66C86 85 72 95 60 95C48 95 34 85 34 66Z', skin)}${shape('M34 50C34 24 86 24 86 50V66C86 85 72 95 60 95C48 95 34 85 34 66Z', 'url(#shade)')}
    ${dot(43, 72, 5.5, CORAL, 'opacity=".25"')}${dot(77, 72, 5.5, CORAL, 'opacity=".25"')}
    ${has('stubble') ? shape('M36 70C40 92 80 92 84 70Q74 73 60 72Q46 73 36 70Z', INK, 'opacity=".17"') : ''}
    ${HAIR[hair].map(d => shape(d, hairColour) + shape(d, 'url(#shine)')).join('')}
    ${has('shades') ? '' : eye(47) + eye(73)}${line(has('brows') ? 'M39 51L53 48M67 48L81 51' : 'M41 50Q47 46 53 49M67 49Q73 46 79 50', 2.8, hair === 'cap' || hair === 'beanie' ? '#4A342C' : tint(hairColour, -0.35))}
    ${has('bags') ? line('M42 68q5 3 10 0M68 68q5 3 10 0', 2, dark) : ''}${line('M60 63q4 7 -2 8', 2.4, tint(skin, -0.3))}${mouth}
    ${has('moustache') ? shape('M42 78C46 68 56 70 60 74C64 70 74 68 78 78C70 81 64 80 60 77C56 80 50 81 42 78Z', hairColour) : ''}
    ${has('glasses') ? `<g fill="#fff" fill-opacity=".22" stroke="${INK}" stroke-width="2.800"><circle cx="47" cy="60" r="10.500"/><circle cx="73" cy="60" r="10.500"/></g>${line('M57.500 59Q60 57 62.500 59', 2.8)}` : ''}
    ${has('shades') ? shape('M35 53H85L81 66C73 71 66 67 62 59H58C54 67 47 71 39 66Z', INK) + line('M42 57L49 64M69 57L75 63', 2.4, WHITE, 'opacity=".6"') : ''}`;
}
const clerkOutfit = id => { const x = PEOPLE[id][4]; return x.includes('suit') ? 'suit' : x.includes('smart') ? 'smart' : 'casual'; };
// Head and shoulders in a coloured square.
const portrait = (id, back = '#CFE6F5', outfit = clerkOutfit(id), colour = PEOPLE[id][3]) => `<svg class="portrait" viewBox="0 0 120 120" aria-hidden="true"><rect width="120" height="120" fill="${back}"/><circle cx="60" cy="66" r="56" fill="#fff" opacity=".28"/>${person240(id, colour, outfit)}</svg>`;
// Someone standing at a spot. height is in screen units.
function standing(x, y, id, colour = PEOPLE[id][3], outfit = clerkOutfit(id), height = 84) {
  const [cx, cy] = P(x, y), s = height / 236;
  return `<ellipse cx="${cx + 5}" cy="${cy}" rx="${num(height * 0.2)}" ry="${num(height * 0.075)}" fill="${INK}" opacity=".22"/><g transform="translate(${num(cx - 60 * s)} ${num(cy - 234 * s)}) scale(${num(s * 1000) / 1000})">${person240(id, colour, outfit)}</g>`;
}
const outfitOf = p => wearing(p) || 'none';
const playerPortrait = (p, back) => portrait(p.char, back || tint(COLOURS[p.colour].hex, 0.45), outfitOf(p), COLOURS[p.colour].hex);

// ---------- player markers ----------
const SHAPES = {
  circle: '<circle r="15"', square: '<rect x="-13.5" y="-13.5" width="27" height="27" rx="3"', triangle: '<path d="M0 -17L17 13H-17Z"',
  diamond: '<path d="M0 -18L17 0L0 18L-17 0Z"', hexagon: '<path d="M-8.5 -15H8.5L17 0L8.5 15H-8.5L-17 0Z"', star: '<path d="M0 -18L5 -6L18 -5L8 3L11 16L0 9L-11 16L-8 3L-18 -5L-5 -6Z"',
};
const marker = c => `${SHAPES[COLOURS[c].shape]} fill="${COLOURS[c].hex}" stroke="${WHITE}" stroke-width="9" stroke-linejoin="round"/>${SHAPES[COLOURS[c].shape]} fill="${COLOURS[c].hex}" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>`;
const badge = (c, size = 28) => `<svg class="badge" width="${size}" height="${size}" viewBox="-22 -22 44 44" role="img" aria-label="${COLOURS[c].name} ${COLOURS[c].shape}">${marker(c)}</svg>`;
const mapFigure = p => `<ellipse cx="2" cy="0" rx="17" ry="7" fill="${COLOURS[p.colour].hex}" stroke="${WHITE}" stroke-width="2.500"/><g transform="translate(-16.800 -65) scale(.28)">${person240(p.char, COLOURS[p.colour].hex, outfitOf(p))}</g><g transform="translate(0 -76) scale(.52)">${marker(p.colour)}</g>`;

// ---------- icons ----------
const ICONS = {
  money: '<circle cx="12" cy="12" r="9"/><path d="M15 8.5c-1-1.300-5.500-1.500-5.500 1s5.500 1.500 5.500 4-4.800 2.400-6 .9M12 5.500v13"/>',
  career: '<path d="M3 8h18v11H3zM8.500 8V5h7v3M3 13h18"/>',
  education: '<path d="M2 9.500 12 5l10 4.500L12 14zM6 12v5c3 2.500 9 2.500 12 0v-5M22 9.500V16"/>',
  wellbeing: '<path d="M12 20C4 14 3 10.500 3 8.500 3 4 9.500 3.500 12 8c2.500-4.500 9-4 9 .5 0 2-1 5.500-9 11.500z"/>',
  sound: '<path d="M4 9v6h4l5 4V5L8 9zM16.500 9c1.500 2 1.500 4 0 6M19 6.500c3 3.500 3 7.500 0 11"/>',
  mute: '<path d="M4 9v6h4l5 4V5L8 9zM16.500 9.500l5 5M21.500 9.500l-5 5"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 6.500V12l4 2.500"/>',
  food: '<path d="M12 8c-5-3.500-9 0-8 5.500C5 18 8 21 12 19.500 16 21 19 18 20 13.500 21 8 17 4.500 12 8zM12 8c0-2.500 1-4.500 3.500-5.500"/>',
  clothes: '<path d="M8.500 4 3 7l2 4.500 2-1V20h10v-9.500l2 1L21 7l-5.500-3c-1 2.500-6 2.500-7 0z"/>',
  bills: '<path d="M5 3h14v18l-2.500-2-2.300 2-2.200-2-2.200 2-2.300-2L5 21zM9 8h6M9 12h6"/>',
  card: '<path d="M2.500 5.500h19v13h-19zM2.500 10h19M6 15h4"/>',
  bulb: '<path d="M9 17c0-3-3.500-4.500-3.500-8.500a6.500 6.500 0 0 1 13 0C18.500 12.500 15 14 15 17zM9.500 20.500h5"/>',
};
const icon = name => `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name]}</svg>`;
