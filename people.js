// RENT'S DUE: the people. Everyone is a ready-made picture (see pictures.js), so nothing has to be drawn while you play.

let insidePicture = false; // the painted town needs whole pictures instead of links

// Players have a picture for every outfit. The people behind the counters only have one look.
const lookOf = (id, outfit) => (PICTURES[id] ? id : `${id}-${outfit}`);

// Every picture is put on the page once, on a hidden shelf, and shown by reference. That way it never flickers.
const PICTURE_SIZE = { stand: [120, 240], map: [120, 240], face: [100, 100] };
const picture = (look, kind, more = '') => `<image ${more} href="${PICTURES[look][kind]}" width="${PICTURE_SIZE[kind][0]}" height="${PICTURE_SIZE[kind][1]}"/>`;
const shelfOfPeople = Object.keys(PICTURES).flatMap(look => Object.keys(PICTURES[look]).map(kind => picture(look, kind, `id="${kind}-${look}"`)));
document.body.insertAdjacentHTML('afterbegin', `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${shelfOfPeople.join('')}</defs></svg>`);

// Someone in a 120 x 240 box. kind: stand, or map for the small one with a white outline.
const person240 = (id, outfit = 'casual', kind = 'stand') => (insidePicture ? picture(lookOf(id, outfit), kind) : `<use href="#${kind}-${lookOf(id, outfit)}"/>`);

// Someone standing at a spot. height is in screen units.
function standing(x, y, id, height, outfit = 'casual') {
  const [cx, cy] = P(x, y), s = height / 224;
  return `<ellipse cx="${cx + 4}" cy="${cy}" rx="${num(height * 0.22)}" ry="${num(height * 0.08)}" fill="${INK}" opacity=".26"/><g transform="translate(${num(cx - 60 * s)} ${num(cy - 232 * s)}) scale(${num(s * 1000) / 1000})">${person240(id, outfit)}</g>`;
}

// A headshot in front of a lit backdrop, like the character screen of an old console game.
const CLERK_BACKDROP = '#6F8CA6';
const portrait = (id, outfit = 'casual', colour = CLERK_BACKDROP) => `<svg class="portrait" viewBox="0 0 100 100" aria-hidden="true"><rect width="100" height="100" fill="${colour}"/><rect width="100" height="100" fill="url(#backdrop)"/><use href="#face-${lookOf(id, outfit)}"/></svg>`;

const outfitOf = p => wearing(p) || 'none'; // none = their clothes fell apart, so it's the bathrobe
const playerPortrait = p => portrait(p.char, outfitOf(p), COLOURS[p.colour].hex);
