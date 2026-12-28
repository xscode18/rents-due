// RENT'S DUE: the drawing tools and the icons. Everything in here is drawn in code. The people are in pictures.js.
// The town and the rooms are isometric. x runs down-right, y runs down-left, z is up. Light comes from the left.
// Five colour families for the city, then a few small accents. Orange is kept for "do this" in the menus.
const INK = '#14233F', WHITE = '#FFFFFF', LIME = '#EADBC2', CLAY = '#BA5A48', HARBOUR = '#3F74A3', TEAL = '#2F877E', SLATE = '#56627A';
const GOLD = '#FFC845', CORAL = '#D9503F', LEAF = '#3E9B57', SKY = '#3BA7D9', PLUM = '#8E3B78', APRICOT = '#F39A3B', GREY = '#C4CBD3', BRICK = CLAY, SAND = '#E8D3AE', NAVY = '#2B4270', WOOD = '#B07A4E';
const SHADE = '#1F3158';

const DEFS = `<defs>
  <radialGradient id="backdrop" cx=".5" cy=".36" r=".78"><stop offset="0" stop-color="#fff" stop-opacity=".5"/><stop offset=".5" stop-color="#14233F" stop-opacity=".08"/><stop offset="1" stop-color="#14233F" stop-opacity=".72"/></radialGradient>
  <linearGradient id="ao" x1="0" y1="0" x2="0" y2="1"><stop offset=".35" stop-color="${INK}" stop-opacity="0"/><stop offset="1" stop-color="${INK}" stop-opacity=".2"/></linearGradient>
  <linearGradient id="round" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#fff" stop-opacity=".28"/><stop offset=".4" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="${INK}" stop-opacity=".3"/></linearGradient>
  <linearGradient id="shine" x1="0" x2=".5" y1="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".42"/><stop offset=".6" stop-color="#fff" stop-opacity="0"/></linearGradient>
  <linearGradient id="shade" x1="0" x2="1" y1="0" y2="0"><stop offset=".5" stop-color="${INK}" stop-opacity="0"/><stop offset="1" stop-color="${INK}" stop-opacity=".17"/></linearGradient>
  <linearGradient id="glass" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#DDEFF5"/><stop offset=".45" stop-color="#A9CFE0"/><stop offset="1" stop-color="#7FB0C9"/></linearGradient>
  <linearGradient id="water" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#7CCFDD"/><stop offset="1" stop-color="#3489B5"/></linearGradient>
  <radialGradient id="lamp"><stop offset="0" stop-color="#FBBE58" stop-opacity=".6"/><stop offset="1" stop-color="#FFB64D" stop-opacity="0"/></radialGradient>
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

// Sunlight and shade. Lit faces lean warm and shaded faces lean cool, measured in OKLab so every colour shifts by the same visible amount.
const shaded = {};
function relight(hex, light, strength, hueTo, hueBy) {
  const key = hex + light;
  if (shaded[key]) return shaded[key];
  const lin = i => { const c = parseInt(hex.slice(i, i + 2), 16) / 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
  const r = lin(1), g = lin(3), b = lin(5);
  const l = Math.cbrt(0.4122 * r + 0.5363 * g + 0.0514 * b), m = Math.cbrt(0.2119 * r + 0.6807 * g + 0.1074 * b), s = Math.cbrt(0.0883 * r + 0.2817 * g + 0.63 * b);
  const L = clamp(0.2105 * l + 0.7936 * m - 0.0041 * s + light, 0, 1);
  const A = 1.978 * l - 2.4286 * m + 0.4506 * s, B = 0.0259 * l + 0.7828 * m - 0.8087 * s;
  const chroma = Math.hypot(A, B) * strength;
  let hue = Math.atan2(B, A) * 180 / Math.PI;
  const gap = ((hueTo - hue + 540) % 360) - 180;
  if (chroma > 0.035) hue += clamp(gap, -hueBy, hueBy); // pale walls stay neutral
  const a2 = chroma * Math.cos(hue * Math.PI / 180), b2 = chroma * Math.sin(hue * Math.PI / 180);
  const l3 = Math.pow(L + 0.3963 * a2 + 0.2158 * b2, 3), m3 = Math.pow(L - 0.1056 * a2 - 0.0639 * b2, 3), s3 = Math.pow(L - 0.0895 * a2 - 1.2915 * b2, 3);
  const out = [4.0767 * l3 - 3.3077 * m3 + 0.231 * s3, -1.2684 * l3 + 2.6098 * m3 - 0.3413 * s3, -0.0042 * l3 - 0.7034 * m3 + 1.7076 * s3]
    .map(c => { const v = clamp(c, 0, 1); return Math.round(255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055)).toString(16).padStart(2, '0'); });
  return (shaded[key] = `#${out.join('')}`);
}
const sunny = hex => relight(hex, 0.075, 0.9, 85, 8);    // faces the sky
const shady = hex => relight(hex, -0.105, 0.95, 265, 10); // faces away from the sun
const recess = hex => relight(hex, -0.2, 0.8, 265, 16);  // tucked in: roof decks, doorways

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

// Black parts of the lights picture stay dark, so anything drawn later can hide the lit windows behind it.
const hide = svg => { if (lights.length) lights.push(svg); };
const blackened = svg => svg.replace(/(fill|stroke)="(?!none)[^"]*"/g, '$1="#000"').replace(/ opacity="[^"]*"/g, '');

// A box. left / right / top are functions that draw decals on that face, from its top-left corner.
function cube(x, y, z, w, d, h, colour, { left, right, top, roof } = {}) {
  const X = x + w, Y = y + d, Z = z + h;
  hide(quad([[x, Y, z], [X, Y, z], [X, y, z], [X, y, Z], [x, y, Z], [x, Y, Z]], '#000'));
  return (z <= 0 && h > 8 ? quad([[x, Y, 0], [x, Y + 3, 0], [X + 3, Y + 3, 0], [X + 3, y, 0], [X, y, 0], [X, Y, 0]], SHADE, 'opacity=".3"') : '')
    + quad([[x, Y, Z], [X, Y, Z], [X, Y, z], [x, Y, z]], colour)
    + quad([[X, Y, Z], [X, y, Z], [X, y, z], [X, Y, z]], shady(colour))
    + quad([[x, y, Z], [X, y, Z], [X, Y, Z], [x, Y, Z]], roof || sunny(colour))
    + (h > 14 ? quad([[x, Y, Z], [X, Y, Z], [X, Y, z], [x, Y, z]], 'url(#ao)') + quad([[X, Y, Z], [X, y, Z], [X, y, z], [X, Y, z]], 'url(#ao)') : '')
    + (left ? decal(onLeft(x, Y, Z), left) : '') + (right ? decal(onRight(X, Y, Z), right) : '') + (top ? decal(onTop(x, y, Z), top) : '')
    + `<polyline points="${[[x, Y, Z], [X, Y, Z], [X, y, Z]].map(p => P(...p).join()).join(' ')}" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width=".9"/>`;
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
  hide(`<path d="${d}" fill="#000"/><ellipse cx="${cx}" cy="${num(cap)}" rx="${num(a2)}" ry="${num(b2)}" fill="#000"/>`);
  return `<path d="${d}" fill="${colour}"/><path d="${d}" fill="url(#round)"/><ellipse cx="${cx}" cy="${num(cap)}" rx="${num(a2)}" ry="${num(b2)}" fill="${top}"/>`;
}
function dome(x, y, z, r, h, colour) {
  const [cx, base] = P(x, y, z), a = num(r * 1.41), b = num(r * 0.707);
  const d = `M${cx - a} ${base}C${cx - a} ${base - h * 1.3} ${cx + a} ${base - h * 1.3} ${cx + a} ${base}A${a} ${b} 0 0 1 ${cx - a} ${base}Z`;
  return `<path d="${d}" fill="${colour}"/><path d="${d}" fill="url(#round)"/>`;
}
// A soft shadow on the ground, thrown to the right.
// In the town they are collected instead, so they can be softened and fall down and to the right.
let casting = null;
const cast = svg => { casting.push(svg); return ''; };
const castBox = (x, y, w, d, h) => { const s = h * 0.62, t = h * 0.1; return cast(quad([[x, y], [x + w, y], [x + w + s, y + t], [x + w + s, y + d + t], [x + s, y + d + t], [x, y + d]], '#000')); };
const shadow = (x, y, w, d, h) => { if (casting) return castBox(x, y, w, d, h); const a = h * 0.42, b = h * 0.34; return quad([[x, y + d], [x + w, y + d], [x + w + a, y + d - b], [x + w + a, y - b], [x + a, y - b], [x, y]], SHADE, 'opacity=".22"'); };
const blob = (x, y, r) => { const [cx, cy] = P(x, y); return `<ellipse cx="${cx + r * 0.35}" cy="${cy}" rx="${num(r * 1.35)}" ry="${num(r * 0.6)}" fill="${INK}" opacity=".2"/>`; };

// ---------- flat pieces for decals ----------
const rect = (x, y, w, h, fill, r = 0, extra = '') => `<rect x="${num(x)}" y="${num(y)}" width="${num(w)}" height="${num(h)}" fill="${fill}"${r ? ` rx="${r}"` : ''} ${extra}/>`;
const dot = (x, y, r, fill, extra = '') => `<circle cx="${num(x)}" cy="${num(y)}" r="${r}" fill="${fill}" ${extra}/>`;
const line = (d, w = 2, colour = INK, extra = '') => `<path d="${d}" fill="none" stroke="${colour}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
const shape = (d, fill, extra = '') => `<path d="${d}" fill="${fill}" ${extra}/>`;
const words = (x, y, text, size, fill = INK, anchor = 'middle') => `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" text-anchor="${anchor}" class="sign">${text}</text>`;
const lamp = svg => { lights.push(svg); return ''; };
const pane = (x, y, w, h, lit = true, frame = WHITE) => { if (lit) lamp(rect(x, y, w, h, '#F9B846')); return rect(x - 1.2, y - 1.2, w + 2.4, h + 2.4, frame) + rect(x, y, w, h, 'url(#glass)'); };
// A grid of windows. About two in three light up at night.
const windows = (x, y, cols, rows, w, h, gx, gy, frame) => Array.from({ length: cols * rows }, (_, i) => pane(x + (i % cols) * gx, y + Math.floor(i / cols) * gy, w, h, (i * 7 + cols * 3) % 5 > 1, frame)).join('');
const door = (x, bottom, w, h, colour) => rect(x - 1.5, bottom - h - 1.5, w + 3, h + 1.5, WHITE) + rect(x, bottom - h, w, h, colour) + dot(x + w - 3, bottom - h / 2, 1.1, GOLD);
const board = (x, y, w, h, text, size, back, fore = WHITE) => { const s = rect(x, y, w, h, back, 2) + words(x + w / 2, y + h / 2 + size * 0.35, text, size, fore); lamp(s); return s; };
const awning = (x, y, w, h, a, b, n = 7) => Array.from({ length: n }, (_, i) => rect(x + i * w / n, y, w / n + 0.3, h, i % 2 ? b : a) + dot(x + (i + 0.5) * w / n, y + h, num(w / n / 2), i % 2 ? b : a)).join('');

const tree = (x, y, s = 1, kind = 0) => {
  const [cx, cy] = P(x, y);
  const leaf = ['#5C9160', '#6FA35C', '#43806A', '#D9984A'][kind];
  const body = kind === 2
    ? [[0, 17, 15], [-11, 14, 15], [-22, 10, 15]].map(([dy, w, h]) => shape(`M${-w} ${dy - 6}Q0 ${dy} ${w} ${dy - 6}L0 ${dy - 6 - h - 5}Z`, leaf) + shape(`M0 ${dy - 3}Q${w * 0.6} ${dy - 3.500} ${w} ${dy - 6}L0 ${dy - 11 - h}Z`, INK, 'opacity=".16"')).join('')
    : dot(0, -26, 16, tint(leaf, -0.18)) + dot(-9, -21, 11, leaf) + dot(9, -20, 10.5, tint(leaf, -0.12)) + dot(-3, -31, 12, tint(leaf, 0.1)) + dot(-7, -34, 6, tint(leaf, 0.3), 'opacity=".7"');
  hide(`<g transform="translate(${cx} ${cy}) scale(${s})">${rect(-2.2, -14, 4.4, 14, '#000')}${blackened(body)}</g>`);
  if (casting) cast(`<ellipse cx="${cx + 17 * s}" cy="${cy + 8 * s}" rx="${20 * s}" ry="${8 * s}"/><ellipse cx="${cx}" cy="${cy}" rx="${7 * s}" ry="${3.500 * s}"/>`);
  return `<g transform="translate(${cx} ${cy}) scale(${s})">${casting ? '' : `<ellipse cx="7" cy="0" rx="17" ry="6.500" fill="${INK}" opacity=".2"/>`}${rect(-2.2, -14, 4.4, 14, '#8A5A3B', 1)}${body}</g>`;
};
const bush = (x, y, s = 1, c = '#6FA35C') => { const [cx, cy] = P(x, y); return `<g transform="translate(${cx} ${cy}) scale(${s})"><ellipse cx="3" cy="0" rx="11" ry="4" fill="${INK}" opacity=".18"/>${dot(-5, -5, 5.5, c)}${dot(4, -5, 5, tint(c, -0.12))}${dot(0, -8, 5.5, tint(c, 0.16))}</g>`; };
// A little car, pointing along x or y.
function car(x, y, colour, along = 'x') {
  const [w, d] = along === 'x' ? [26, 13] : [13, 26];
  const wheel = (wx, wy) => { const [cx, cy] = P(wx, wy, 3); return `<ellipse cx="${cx}" cy="${cy}" rx="2.900" ry="3.600" fill="${INK}"/>`; };
  const wheels = along === 'x' ? wheel(x + 6, y + d) + wheel(x + w - 6, y + d) : wheel(x + w, y + 6) + wheel(x + w, y + d - 6);
  const cab = along === 'x' ? cube(x + 6, y + 1.5, 10, 14, d - 3, 6, '#BFE4F5', { roof: tint(colour, 0.2) }) : cube(x + 1.5, y + 6, 10, w - 3, 14, 6, '#BFE4F5', { roof: tint(colour, 0.2) });
  return quad([[x, y + d + 1.5], [x + w, y + d + 1.5], [x + w + 5, y - 2], [x + 5, y - 2]], SHADE, 'opacity=".3"') + cube(x, y, 3, w, d, 7, colour) + wheels + cab;
}

// ---------- player markers ----------
const SHAPES = {
  circle: '<circle r="15"', square: '<rect x="-13.5" y="-13.5" width="27" height="27" rx="3"', triangle: '<path d="M0 -17L17 13H-17Z"',
  diamond: '<path d="M0 -18L17 0L0 18L-17 0Z"', hexagon: '<path d="M-8.5 -15H8.5L17 0L8.5 15H-8.5L-17 0Z"', star: '<path d="M0 -18L5 -6L18 -5L8 3L11 16L0 9L-11 16L-8 3L-18 -5L-5 -6Z"',
};
const marker = c => `${SHAPES[COLOURS[c].shape]} fill="${COLOURS[c].hex}" stroke="${WHITE}" stroke-width="9" stroke-linejoin="round"/>${SHAPES[COLOURS[c].shape]} fill="${COLOURS[c].hex}" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>`;
const badge = (c, size = 28) => `<svg class="badge" width="${size}" height="${size}" viewBox="-22 -22 44 44" role="img" aria-label="${COLOURS[c].name} ${COLOURS[c].shape}">${marker(c)}</svg>`;
const mapFigure = p => `<ellipse cx="5" cy="2" rx="21" ry="8.500" fill="${SHADE}" opacity=".35"/><ellipse cx="2" cy="0" rx="17" ry="7" fill="${COLOURS[p.colour].hex}" stroke="${WHITE}" stroke-width="2.500"/><g transform="translate(-21.600 -84) scale(.36)">${person240(p.char, outfitOf(p), 'map')}</g><g transform="translate(0 -90) scale(.5)">${marker(p.colour)}</g>`;

// ---------- icons ----------
// The map screen's own set: rounded, filled shapes with one line weight. cut = lines carved out of the shape, ink = lines drawn.
const TOYS = {
  money: '<circle cx="12" cy="12" r="10"/><path class="cut" d="M15 8.600c-1.200-1.400-5.700-1.500-5.700 1s5.700 1.700 5.700 4.200-4.800 2.500-6.200.9M12 5.800v12.400"/>',
  cash: '<rect x="1.500" y="5" width="21" height="14" rx="4"/><circle class="cut" cx="12" cy="12" r="3"/><path class="cut" d="M5.500 12h.1M18.400 12h.1"/>',
  career: '<rect x="2" y="7" width="20" height="14" rx="4"/><path class="ink" d="M8.500 7V5a1.500 1.500 0 0 1 1.500-1.500h4A1.500 1.500 0 0 1 15.500 5v2"/><path class="cut" d="M2.500 13h19M12 12v2.500"/>',
  education: '<path d="M12 3.500 1.500 9 12 14.500 22.500 9z" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M5.500 13.500V18c3.500 3.200 9.500 3.200 13 0v-4.500L12 17z"/><path class="ink" d="M21.500 9.500V16"/>',
  wellbeing: '<path d="M12 21C3.500 15 1.500 11 1.500 8a5.700 5.700 0 0 1 10.500-3A5.700 5.700 0 0 1 22.500 8c0 3-2 7-10.500 13z"/><path class="cut" d="M6 8.500A2.500 2.500 0 0 1 8 6.200"/>',
  bills: '<path d="M4.500 4.500a2 2 0 0 1 2-2h11a2 2 0 0 1 2 2v17l-2.600-1.800-2.400 1.800-2.500-1.800-2.500 1.800-2.400-1.800-2.600 1.800z"/><path class="cut" d="M8.500 8h7M8.500 12.500h7"/>',
  food: '<path d="M12 8c-5.500-3.800-10 0-8.800 6C4.200 19 8 22.500 12 20.800c4 1.700 7.800-1.800 8.800-6.800C22 8 17.500 4.200 12 8z"/><path class="ink" d="M12 7c0-2.600 1.200-4.300 3.500-5"/><path class="cut" d="M7 12.500c0-1.500.8-2.500 2-2.800"/>',
  clothes: '<path d="M8 3 2 6.500l2.500 5L7 10.500V20a1.500 1.500 0 0 0 1.500 1.500h7A1.500 1.500 0 0 0 17 20v-9.500l2.500 1 2.500-5L16 3c-1.200 2.800-6.800 2.800-8 0z" stroke="currentColor" stroke-width="1.500" stroke-linejoin="round"/>',
  ride: '<path class="ink" d="M5.500 16.500 9 9h6l3.500 7.500M9 9l4.500 7.500h-8M7.500 7H10M15 9l-1-3.500h3"/><circle cx="5.500" cy="16.500" r="4"/><circle cx="18.500" cy="16.500" r="4"/><path class="cut" d="M5.500 16.500h.1M18.500 16.500h.1"/>',
  chart: '<rect x="2" y="13" width="5.500" height="8.500" rx="2"/><rect x="9.200" y="8" width="5.500" height="13.500" rx="2"/><rect x="16.500" y="2.500" width="5.500" height="19" rx="2"/>',
  card: '<rect x="1.500" y="4.500" width="21" height="15" rx="4"/><path class="cut" d="M2 10h20M6 15.200h4"/>',
  bulb: '<path d="M12 2a7.500 7.500 0 0 0-4.500 13.500c.8.700 1 1.500 1 2.500h7c0-1 .2-1.800 1-2.500A7.500 7.500 0 0 0 12 2z"/><path class="ink" d="M9.500 21.500h5"/>',
  sound: '<path d="M3 9.500a1.500 1.500 0 0 1 1.500-1.500H8l5-4v16l-5-4H4.500A1.500 1.500 0 0 1 3 14.500z" stroke="currentColor" stroke-width="1.500" stroke-linejoin="round"/><path class="ink" d="M16.500 9c1.600 1.800 1.600 4.200 0 6M19.500 6.500c3 3.200 3 7.800 0 11"/>',
  mute: '<path d="M3 9.500a1.500 1.500 0 0 1 1.500-1.500H8l5-4v16l-5-4H4.500A1.500 1.500 0 0 1 3 14.500z" stroke="currentColor" stroke-width="1.500" stroke-linejoin="round"/><path class="ink" d="m17 9.500 5 5M22 9.500l-5 5"/>',
  close: '<path class="ink" d="m6 6 12 12M18 6 6 18" style="stroke-width:3.500"/>',
  trophy: '<path d="M6.500 2.500h11V9a5.500 5.500 0 0 1-11 0z"/><path class="ink" d="M6.500 4.500H3V6a4 4 0 0 0 4 4M17.500 4.500H21V6a4 4 0 0 1-4 4M12 14v5"/><rect x="6.500" y="18" width="11" height="4" rx="1"/>',
  film: '<rect x="2" y="9" width="20" height="12.500" rx="2"/><path d="M2.300 7.500 20.500 2.300l1 3.400L3.300 10z"/><path class="cut" d="m8.500 5.800 2 2.500M14.500 4l2 2.500M10 13l4.500 2.300L10 17.600z"/>',
  home: '<path d="M12 2.500 1.500 11.500h3V21a1 1 0 0 0 1 1h13a1 1 0 0 0 1-1v-9.500h3z" stroke="currentColor" stroke-width="1.500" stroke-linejoin="round"/><path class="cut" d="M10 21v-6h4v6"/>',
  place: '<path d="M12 1.500a7.500 7.500 0 0 0-7.500 7.500c0 5.500 7.500 13.500 7.500 13.500s7.500-8 7.500-13.500A7.500 7.500 0 0 0 12 1.500z"/><circle class="cut" cx="12" cy="9" r="2.300"/>',
};
const toy = name => `<svg class="toy" viewBox="0 0 24 24" aria-hidden="true">${TOYS[name]}</svg>`;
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
  ride: '<circle cx="5.500" cy="16" r="4"/><circle cx="18.500" cy="16" r="4"/><path d="M5.500 16 9 8.500h6.500L12 16zM15.500 8.500 18.500 16M14.500 5.500h2.500M7.500 8.500h3"/>',
  chart: '<path d="M3 20h18M4.500 15.500 9.500 10l4 3.500L20 6M15.500 5.500H20V10"/>',
  bulb: '<path d="M9 17c0-3-3.500-4.500-3.500-8.500a6.500 6.500 0 0 1 13 0C18.500 12.500 15 14 15 17zM9.500 20.500h5"/>',
};
const icon = name => `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name]}</svg>`;
