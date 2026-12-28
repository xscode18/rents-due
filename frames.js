// RENT'S DUE: the frames around every panel, card and button, in the style of an old console menu.
// Each one is a tiny picture drawn here once, with stepped corners, a lit top edge and a dark bottom edge.
// retro.css stretches them around things. The colours come from theme.css and style.css.

const DOT = 4; // picture pixels per dot. Dots are shown 2 px wide, so they stay sharp on zoomed screens too

// Shapes, in dots. edge = how thick, corner = the part that never stretches, cut = how much of the corner is missing, lip = how far a button sticks out.
const FRAME_SHAPES = {
  window: { edge: 4, corner: 9, cut: 6, lip: 0 },
  piece: { edge: 2, corner: 6, cut: 3, lip: 2 },
  tile: { edge: 2, corner: 5, cut: 2, lip: 1 },
  pressed: { edge: 2, corner: 5, cut: 2, lip: 0, sunk: true },
  sheet: { edge: 2, corner: 5, cut: 2, lip: 0 },
};

function frameColours(base) {
  const ink = theme('plum');
  return { outline: blend(base, ink, 0.62), light: blend(base, '#FFFFFF', 0.62), face: base, dark: blend(base, ink, 0.3) };
}

// Which ring of the frame a dot is in: 0 is the outline, below 0 is outside.
function ringAt(x, y, size, cut) {
  const far = size - 1, left = Math.min(x, far - x), top = Math.min(y, far - y);
  const slant = left + top - cut;
  return slant < 0 ? -1 : Math.min(left, top, Math.floor(slant / 1.5));
}

function frameDot(x, y, size, { edge, cut, lip, sunk }, colours) {
  const ring = ringAt(x, y, size, cut), below = lip ? ringAt(x, y - lip, size, cut) : -1;
  if (ring < 0) return below < 0 ? null : below === 0 ? colours.outline : colours.dark;
  if (ring >= edge) return null;
  const lit = (x + y < size - 1) !== !!sunk;
  if (ring === 0) return below > 0 && y > size / 2 ? colours.dark : colours.outline;
  if (ring === 1) return lit ? colours.light : colours.dark;
  if (ring === edge - 1) return lit ? colours.dark : colours.light; // the inner edge of a thick frame dips back down
  return colours.face;
}

function drawFrame(shape, base) {
  const size = shape.corner * 2 + 2, canvas = document.createElement('canvas'), colours = frameColours(base);
  canvas.width = size * DOT;
  canvas.height = (size + shape.lip) * DOT;
  const pen = canvas.getContext('2d');
  for (let y = 0; y < size + shape.lip; y++) {
    for (let x = 0; x < size; x++) {
      const colour = frameDot(x, y, size, shape, colours);
      if (!colour) continue;
      pen.fillStyle = colour;
      pen.fillRect(x * DOT, y * DOT, DOT, DOT);
    }
  }
  return canvas.toDataURL();
}

// The whole border-image value: picture, where to cut it, how wide to show it and how far it sticks out.
function frameValue(name, base) {
  const shape = FRAME_SHAPES[name], { corner, edge, lip } = shape, px = dots => `${dots * 2}px`;
  return `url(${drawFrame(shape, base)}) ${corner * DOT} ${corner * DOT} ${(corner + lip) * DOT} / ${px(corner)} ${px(corner)} ${px(corner + lip)} / ${px(edge)} ${px(edge)} ${px(edge + lip)}`;
}

// Every frame the style sheet uses, as --window-navy, --tile-white and so on.
const FRAMES = {
  window: { navy: 'navy', gold: 'amber-lip' },
  piece: { cream: 'panel-edge', amber: 'amber' },
  tile: { white: 'edge', amber: 'apricot', blue: '#9FC3E6', green: '#9CCBB1', red: '#E5AE9E' },
  pressed: { white: 'edge', amber: 'apricot', navy: 'navy', cream: 'panel-edge' },
  sheet: { white: 'edge', amber: 'amber', navy: 'navy', cream: 'panel-edge', leaf: 'leaf', brick: 'brick' },
};
Object.entries(FRAMES).forEach(([shape, colours]) => Object.entries(colours).forEach(([name, from]) => {
  document.documentElement.style.setProperty(`--${shape}-${name}`, frameValue(shape, from.startsWith('#') ? from : theme(from)));
}));
