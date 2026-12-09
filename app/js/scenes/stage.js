// The story stage (WP-08): places the pets' character clips (WP-04b) and picks which clip each pet plays at a scene
// time. Pets are drawn on the WALL zone, under the backdrop canvas, so the story's lost star (also on the wall, drawn
// after them by star-story.js) stays in front of Connor's mouth and Pooh's pot.
//
// Where they stand (default layout, TREATMENT §07): the dogs on the sideboard top between the tree and the gift tower
// (Alaska, then Connor), the cats on top of the tower (Orion, then Gandalf), so left → right is still Alaska, Connor,
// Orion, Gandalf and nobody is ever over the tree. Sizes are relative to Connor, whose size is fixed by s07: the star
// rides at his mouth along star-story's carry path, so his mouth height above the floor sets his height.
//
// Clip choice: a pet's track is a list of events { at, end, id, loop, time?, then? } (later events win while they
// overlap; `time(local)`, when given, sets the clip time, e.g. a walk cycle driven by the distance walked; `then`
// { id, after, loop } chains a follow-on clip `after` s into the event, so a once-clip never freezes on its last frame
// (WP-14a: look-up → look-loop, hide → peek). Between events the pet plays its idle loop. Every change of clip cross-fades over XFADE seconds. A missing or still-loading
// clip simply isn't drawn.
import { drawClip, preloadClips, EAR_FADE } from '../fx/clips.js';
import { easeInOutSine, clamp, ARRIVE, LEAVE, chimneyPuff, stageSpot, stageRoom, stageFrames } from '../fx/index.js';
import { RETURN_PATH } from './star-story.js';
import { spanAt } from '../stage-model.js';
import { unitToStage } from '../homography.js';

export const PETS = ['alaska', 'connor', 'orion', 'gandalf'];
/**
 * Each pet's one fixed size, relative to Connor (owner, from a family photo 2026-11-18): Connor the biggest, Alaska
 * about ¾ of him, Orion and Gandalf about half and the same as each other. Never change these per scene or per clip:
 * a pet's size only changes if it moves nearer or farther (opts.scale on drawPet / drawPetClip is for depth only).
 */
export const PET_SIZE = { connor: 1, alaska: 0.75, orion: 0.5, gandalf: 0.5 };
const XFADE = 0.3;
// s07: Connor's mouth in the carry clip, at (0.85, 0.30) of the frame. In units of his height: how far it is in front
// of his anchor point, and how high above his feet.
export const CONNOR_MOUTH = (0.85 - 0.493) * 1.222 / 0.944;
const CONNOR_MOUTH_UP = 0.7 / 0.944;

// Every clip of a pet starts from the same start frame (WP-04b), but each is cropped to its own motion, so the pet
// fills a different share of each frame. Measured from each clip's first frame (the matte's bounding box):
// [x of the pet's centre, share of the frame height the pet fills, frame width / height]. A clip is drawn so the pet
// in it has its fixed size and stands on the same spot, whichever clip plays. Re-measure if a clip is re-cut.
// Follow-on clips (a `then`, WP-14a) start on the previous clip's LAST frame, so their row is matched to that frame
// instead (scratch tool in the WP-14a handoff): [anchor x, fill, frame width / height, anchor y], the anchor being the
// feet point, so the pose lands exactly where the previous clip left it.
const FRAME = {
  'pet-alaska-idle': [0.488, 1.0, 0.974], 'pet-alaska-lookup': [0.54, 1.0, 0.974], 'pet-alaska-talk': [0.538, 0.991, 1.044],
  'pet-connor-idle': [0.512, 0.993, 1.093], 'pet-connor-lookup': [0.503, 0.994, 1.07], 'pet-connor-talk': [0.506, 0.994, 1.104],
  'pet-gandalf-idle': [0.57, 0.993, 1.189], 'pet-gandalf-lookup': [0.552, 1.0, 1.185], 'pet-gandalf-talk': [0.619, 1.0, 1.296],
  'pet-orion-idle': [0.6, 1.0, 1.2], 'pet-orion-lookup': [0.573, 0.989, 1.096], 'pet-orion-talk': [0.588, 1.0, 1.193],
  's03-alaska-boss': [0.413, 0.928, 1.137], 's03-alaska-nooo': [0.431, 0.967, 1.185], 's03-gandalf-bat': [0.416, 0.922, 1.607],
  's03-gandalf-oops': [0.54, 1.0, 1.215], 's05-connor-hide': [0.432, 0.994, 1.274], 's05-gandalf-bells': [0.595, 0.933, 1.189],
  's07-connor-brave': [0.444, 0.987, 1.211], 's07-connor-carry': [0.493, 0.944, 1.222], 's07-pooh-float': [0.4, 0.985, 0.563],
  's08-gandalf-soft': [0.547, 0.994, 1.207], 's10-alaska-wave': [0.477, 0.994, 1.178], 's10-connor-wave': [0.454, 0.994, 1.319],
  's10-gandalf-wave': [0.556, 0.998, 1.263], 's10-orion-wave': [0.555, 1.0, 1.419],
  // WP-14a. Start-frame clips, measured like the rows above:
  's03-gandalf-ready': [0.506, 1.0, 1.37], 's05-orion-yawn': [0.578, 0.996, 1.174],
  // Follow-on clips, matched to the last frame of the clip before them (4th value: anchor y).
  'pet-alaska-lookloop': [0.518, 1.0, 0.97, 1], 'pet-connor-lookloop': [0.503, 0.994, 1.122, 1],
  'pet-gandalf-lookloop': [0.6, 1.0, 1.407, 1], 'pet-orion-lookloop': [0.576, 0.989, 1.278, 1],
  's05-connor-peek': [0.467, 1.365, 1.756, 0.998],
  's07-pooh-hold': [0.84, 0.989, 0.47, 0.786], 's07-pooh-wave': [0.872, 0.987, 0.467, 0.801],   // s07 passes the pot as anchor
  // WP-14b public-domain guests (first frame; the gingerbread run is wide because he runs off to the right).
  's04-nutcracker-march': [0.459, 0.998, 0.589], 's04-gingerbread-run': [0.274, 0.952, 1.378],
};
/**
 * The guests' sizes, relative to Connor like PET_SIZE (WP-14b): the toy rabbit and the small rabbit sit between the cats
 * on the gift tower, a little smaller than them. The s04 guests are sized to the boxes instead (s04-magic-boxes.js).
 */
export const GUEST_SIZE = { velveteen: 0.42, rabbit: 0.48 };
// The pet's body width / its height (idle start frame), for laying out slots before the clips load.
const BODY = Object.fromEntries(['alaska', 'connor', 'orion', 'gandalf'].map((p) => [p, FRAME[`pet-${p}-idle`][2] / FRAME[`pet-${p}-idle`][1]]));
/**
 * WP-16: how far each clip reaches left and right of its anchor at its widest frame (the matte's bounding box over every
 * frame, sampled at 10 fps, 2026-11-20), in units of the character's height, as drawn unflipped. The slots are laid out
 * from these rather than from the idle body, so a tail swish, a wave or Connor lying flat never reaches into a
 * neighbour. Re-measure if a clip is re-cut (scratch tool in the WP-16 handoff).
 */
const REACH = {
  'pet-alaska-idle': [0.466, 0.489], 'pet-alaska-lookup': [0.517, 0.439], 'pet-alaska-talk': [0.56, 0.472],
  'pet-connor-idle': [0.554, 0.535], 'pet-connor-lookup': [0.54, 0.533], 'pet-connor-talk': [0.562, 0.549],
  'pet-gandalf-idle': [0.68, 0.513], 'pet-gandalf-lookup': [0.647, 0.524], 'pet-gandalf-talk': [0.802, 0.494],
  'pet-orion-idle': [0.72, 0.48], 'pet-orion-lookup': [0.628, 0.473], 'pet-orion-talk': [0.701, 0.491],
  's03-alaska-boss': [0.504, 0.717], 's03-alaska-nooo': [0.521, 0.697], 's03-gandalf-bat': [0.717, 1.018],
  's03-gandalf-oops': [0.656, 0.559], 's05-connor-hide': [0.554, 0.721], 's05-gandalf-bells': [0.748, 0.514],
  's07-connor-brave': [0.543, 0.68], 's07-connor-carry': [0.63, 0.649], 's08-gandalf-soft': [0.664, 0.55],
  's10-alaska-wave': [0.565, 0.62], 's10-connor-wave': [0.602, 0.724], 's10-gandalf-wave': [0.702, 0.545],
  's10-orion-wave': [0.778, 0.63], 's03-gandalf-ready': [0.693, 0.677], 's05-orion-yawn': [0.664, 0.496],
  'pet-alaska-lookloop': [0.495, 0.46], 'pet-connor-lookloop': [0.566, 0.552],
  'pet-gandalf-lookloop': [0.844, 0.563], 'pet-orion-lookloop': [0.742, 0.546], 's05-connor-peek': [0.601, 0.68],
};

export const idleOf = (p) => `pet-${p}-idle`;
export const talk = (p, at, len) => ({ at, end: at + len, id: `pet-${p}-talk`, loop: true });
/** A clip that, `after` s in, hands over to another clip (default: a loop) for the rest of its event. */
export const chain = (ev, id, after, loop = true) => ({ ...ev, then: { id, after, loop } });
const LOOK_LEN = 5;                      // the look-up clips are 5.03 s; the look-loop starts on their last frame
/** Look up at the star and keep looking (breathing, blinking: the look-loop), never a still picture. */
export const look = (p, at, end) => chain({ at, end, id: `pet-${p}-lookup`, loop: false }, `pet-${p}-lookloop`, LOOK_LEN);
export const act = (id, at, end, loop = false) => ({ at, end, id, loop });

/** Every clip a set of tracks can play (idle loops included): for a scene's enter(). */
export function trackClips(tracks) {
  const ids = new Set();
  for (const [p, evs] of Object.entries(tracks)) {
    if (PETS.includes(p)) ids.add(idleOf(p));
    for (const e of evs) { ids.add(e.id); if (e.then) ids.add(e.then.id); }
  }
  return [...ids];
}
export const preloadTracks = (tracks) => preloadClips(trackClips(tracks));

/** The pet's clip at `local`: { id, time, loop }. Idle loops are phase-shifted per pet so they never breathe in step. */
function stateAt(pet, events, local) {
  for (let i = events.length - 1; i >= 0; i--) {
    const e = events[i];
    if (local < e.at || local >= e.end) continue;
    if (e.then && local >= e.at + e.then.after) return { id: e.then.id, at: e.at + e.then.after, loop: e.then.loop };
    return { id: e.id, at: e.at, loop: e.loop, time: e.time };
  }
  return { id: idleOf(pet), at: -1.7 * PETS.indexOf(pet), loop: true };
}
const clipTime = (st, local) => (st.time ? st.time(local) : local - st.at);

/** Start of the clip segment `local` is in (the latest event start or end at or before it). */
function segmentStart(events, local) {
  let s = -Infinity;
  for (const e of events) {
    if (e.at <= local && e.at > s) s = e.at;
    if (e.end <= local && e.end > s) s = e.end;
    const h = e.then && e.at + e.then.after;
    if (h && h <= local && h < e.end && h > s) s = h;
  }
  return s;
}

/**
 * Horizontal stretch that undoes the zone's non-square pixels (a zone canvas is stretched onto its quad), so the
 * characters keep their drawn proportions on the wall.
 */
export function aspectFix(env, w, h) {
  const q = env?.zone?.quad;
  if (!q) return 1;
  const sx = Math.hypot(q[1][0] - q[0][0], q[1][1] - q[0][1]) / w;
  const sy = Math.hypot(q[3][0] - q[0][0], q[3][1] - q[0][1]) / h;
  return sx > 0 && sy > 0 ? sy / sx : 1;
}

const at = (env, zone, u, v, fb) => env?.from?.(zone, u, v) || fb;

/** A character's widest [left, right] reach in wall px as it stands (flip swaps the sides), over the clips in `ids`. */
function reachPx(L, who, ids, flip) {
  let l = 0, r = 0;
  for (const id of ids) {
    const q = REACH[id];
    if (q && id.includes(`-${who}-`)) { l = Math.max(l, q[0]); r = Math.max(r, q[1]); }
  }
  const u = L.H * (PET_SIZE[who] ?? GUEST_SIZE[who] ?? 1) * L.k;
  return flip ? [r * u, l * u] : [l * u, r * u];
}
const ALL_CLIPS = Object.keys(REACH);

/**
 * Lays items ([left, right] reaches in px) out left → right between x0 and x1 with equal gaps, the ends included. A gap
 * is at most maxGap; room beyond that is left at the start (packEnd) or shared out evenly. Returns the anchor xs and
 * the spare room (negative: the items overlap by that much in total).
 */
function row(items, x0, x1, maxGap = Infinity, packEnd = false) {
  const need = items.reduce((s, [l, r]) => s + l + r, 0);
  const spare = x1 - x0 - need;
  const gap = Math.min(maxGap, spare / (items.length + 1));
  let x = packEnd ? x1 - need - items.length * gap : x0 + gap;
  const xs = items.map(([l, r]) => { const a = x + l; x += l + r + gap; return a; });
  return { xs, spare };
}

// The tower's ends: a character at an end may reach past the edge (a head or tail in the air) as long as its feet
// stay FOOT of its height inside it. Its right end is also the wall's edge (the small box runs off the wall zone).
const FOOT = 0.3;
// The cottage chimney's half-width (its snow cap, fx/stage.js chimneyPuff, drawn at size H · CHIMNEY_SIZE).
const CHIMNEY_SIZE = 0.5, CHIMNEY_HALF = 0.62 * 0.55 * CHIMNEY_SIZE;

/**
 * Characters in a row along the tower top, left → right, each clear of the next (WP-16). items: { who, flip = true,
 * ids = every clip } for a pet or guest (ids: the clips it can play there), { reach: [left, right] } for a spot, or
 * 'chimney'. Returns one { x, y, flip }
 * per item, plus `spare` (px of room left; negative = the row overlaps by that much).
 */
export function towerRow(L, items) {
  const box = items.map((it) => {
    if (it === 'chimney') { const c = CHIMNEY_HALF * L.H; return [c, c]; }
    if (it.reach) return it.reach;
    return reachPx(L, it.who, it.ids || ALL_CLIPS, it.flip ?? true);
  });
  const t0 = L.towerAt(0)[0], t1 = Math.min(L.towerAt(1)[0], L.w);
  const hang = (it, side) => (it === 'chimney' || it.reach ? 0 : Math.max(0, side - FOOT * L.H * (PET_SIZE[it.who] ?? GUEST_SIZE[it.who]) * L.k));
  const { xs, spare } = row(box, t0 - hang(items[0], box[0][0]), t1 + hang(items.at(-1), box.at(-1)[1]));
  const out = xs.map((x, i) => ({ ...xy(L.towerAt(clamp((x - L.towerAt(0)[0]) / ((L.towerAt(1)[0] - L.towerAt(0)[0]) || 1)))), x, flip: items[i].flip ?? true }));
  out.spare = spare;
  return out;
}

/**
 * The stage in this zone's pixels: floor line, the top of the gift tower, Connor's height, and a slot (feet point,
 * facing) per pet, plus the tower's guest spot and chimney. Uses the backdrop's bottom edge as the floor, kept inside
 * the zone.
 *
 * WP-16 (owner: Alaska stood behind Connor's tail): every slot is laid out from the characters' widest reach (REACH),
 * so nobody overlaps a neighbour in any clip. Floor, left → right between the tree's right edge and the big box: Alaska,
 * Connor, packed toward the box (gaps ≤ MAX_GAP). Tower top: Orion, the guest spot (the door),
 * Gandalf, the chimney. `margin` reports the spare px on each row.
 */
const MAX_GAP = 0.15;                                        // of Connor's height
export function stageLayout(env, w, h) {
  const k = aspectFix(env, w, h);
  const P = (zone, u, v, fb) => { const q = at(env, zone, u, v, fb); return q ? [q[0] * w, q[1] * h] : null; };
  const paw = P('backdrop', ...RETURN_PATH.paw, [0.65, 0.85]);
  const floorY = Math.min(P('backdrop', RETURN_PATH.paw[0], 1, [0.65, 1])[1], 0.99 * h);
  // Connor's size: his mouth in the s07 carry clip meets the star's carry path above the floor.
  const H = clamp((floorY - paw[1]) / CONNOR_MOUTH_UP, 0.1 * h, 0.3 * h);
  // Tower top: the visible side face's top edge, then the front face's.
  const sideL = P('box1Side', 0, 0, null), sideR = P('box1Side', 1, 0, null);
  const frontL = P('box1', 0, 0, [0.79, 0.52]), frontR = P('box1', 1, 0, [0.9, 0.52]);
  const TL = sideL && sideR ? sideL : frontL;
  const towerAt = (s) => {                                   // s: 0..1 across the whole top edge
    const x = TL[0] + (frontR[0] - TL[0]) * s;
    const seg = x < frontL[0] && TL !== frontL ? [sideL, sideR] : [frontL, frontR];
    const f = clamp((x - seg[0][0]) / ((seg[1][0] - seg[0][0]) || 1));
    return [x, seg[0][1] + (seg[1][1] - seg[0][1]) * f];
  };
  // One true scale for the whole cast (owner 2026-12-08: Alaska on the roof looked smaller than the cats, the cats in
  // the windows bigger than her). Connor's height is fixed once in STAGE px (Hs, from the backdrop: the same for every
  // zone), then turned into this zone's px wherever a pet stands: the wall is seen through a homography, so the same
  // canvas px cover less wall higher up, and a box face's own H above (extrapolated far outside the face) is not a size
  // at all. sizeAt(x, y) is the factor on H that makes a pet at (x, y) its true size on the wall; every slot carries it
  // as `fit`. Pets are never stretched to fill a window.
  const q = env?.zone?.quad;
  const stageDy = (x, y) => {
    if (!q) return 1;
    const d = 2, a = unitToStage(q, x / w, y / h), b = unitToStage(q, x / w, (y - d) / h);
    return Math.hypot(b[0] - a[0], b[1] - a[1]) / d;
  };
  // As the wall zone measures it (the floor kept just inside the wall's bottom edge, floorY above), so Connor stays
  // exactly the size the owner has been reviewing.
  const pS = env?.stageOf?.('backdrop', ...RETURN_PATH.paw), fS = env?.stageOf?.('backdrop', RETURN_PATH.paw[0], 1);
  const w0 = env?.stageOf?.('wall', 0, 0.99), w1 = env?.stageOf?.('wall', 1, 0.99);
  const wallFloor = w0 && w1 && pS ? w0[1] + (w1[1] - w0[1]) * clamp((pS[0] - w0[0]) / ((w1[0] - w0[0]) || 1)) : Infinity;
  const Hs = pS && fS ? clamp((Math.min(fS[1], wallFloor) - pS[1]) / CONNOR_MOUTH_UP, 0.1 * 1080, 0.3 * 1080) : H * stageDy(paw[0], floorY);
  const sizeAt = (x, y) => { const s = stageDy(x, y) * H; return s > 0 ? clamp(Hs / s, 0.05, 20) : 1; };
  const L = { k, H, w, floorY, paw, towerAt, sizeAt };

  // Floor: from the tree's right edge at floor level (the tree is a cone: its tip at the zone's top centre, its widest
  // at the bottom corners) to the big box's left edge. The dogs face right, toward the tower.
  const box = P('box2Side', 0, 1, null) || P('box2', 0, 1, [0.76, 1]);
  const tip = P('tree', 0.5, 0, null), base = P('tree', 1, 1, null);
  const treeR = tip && base ? tip[0] + (base[0] - tip[0]) * clamp((floorY - tip[1]) / ((base[1] - tip[1]) || 1)) : -Infinity;
  // WP-09a: the tree's shadow and the obstacles that stay on the sideboard (occluder zones) cut the floor; the dogs take
  // the rightmost free stretch that fits them (else the widest one).
  const dogs = [reachPx(L, 'alaska', ALL_CLIPS, false), reachPx(L, 'connor', ALL_CLIPS, false)];
  const need = dogs.reduce((s, [l, r]) => s + l + r, 0);
  const blocked = (env?.occluders?.() || []).map((poly) => bandSpan(poly.map(([u, v]) => [u * w, v * h]), floorY - H, floorY)).filter(Boolean);
  const span = freeSpan(treeR, box[0], blocked, need);
  const floor = row(dogs, span[0], span[1], MAX_GAP * H * k, true);

  // WP-20 (owner: nobody on the floor can see the tower top): the cats live in the cottage's windows and the guests in
  // its open door (COTTAGE `stage` items in fx/stage.js). They are drawn on the box face itself (the boxes straddle
  // the room corner and the floor seam, outside the wall zone), clipped to the opening: call stagePets from the box
  // zones. Their slots carry `zone`; drawPets on the wall skips them.
  const spot = (name) => stagePane(env, w, h, name);
  const paneSlot = (sp, who) => {
    if (!sp) return null;
    // A toy cottage: the pet is sized to stand in the opening (head clear of the top, body within its width). fit is
    // the scale drawPets/drawGuest apply round the feet.
    // Owner 2026-12-08: always the pet's true size (no stretching to the opening); COTTAGE openings are sized to hold it.
    const y = sp.sill[1] - 0.02 * sp.paneH, fit = sizeAt(sp.sill[0], y);
    return { x: sp.sill[0], y, flip: true, pane: sp.poly, paneW: sp.paneW, paneH: sp.paneH, fit, zone: sp.zone };
  };
  const onTop = (s, flip = true) => { const [x, y] = L.towerAt(s); return { x, y, flip, fit: sizeAt(x, y) }; };
  const orion = paneSlot(spot('orion'), 'orion'), gandalf = paneSlot(spot('gandalf'), 'gandalf'), door = spot('door');
  // the chimney stays on the roof (scenery: it reads from the floor as a puff of smoke on the wall)
  const chimney = xy(L.towerAt(0.82));
  // window spare: the opening's width less the pet's widest reach at its window size
  const fit = (sl, who) => (sl ? sl.paneW - sl.fit * reachPx(L, who, [`pet-${who}-idle`, `pet-${who}-talk`], true).reduce((a, b) => a + b, 0) : 0);
  return {
    ...L,
    slot: {
      alaska: { x: floor.xs[0], y: floorY, flip: false, fit: sizeAt(floor.xs[0], floorY) },
      connor: { x: floor.xs[1], y: floorY, flip: false, fit: sizeAt(floor.xs[1], floorY) },
      orion: orion || onTop(0.3),                              // the cats face left, toward the team and the tree
      gandalf: gandalf || onTop(0.7),
    },
    guest: door ? paneSlot(door, 'rabbit') : xy(L.towerAt(0.5)),       // the larger guest sets the door's fit
    door,
    atDoor: (who, flip = false) => (door ? { ...paneSlot(door, who), flip } : null),   // a pet in the open door
    // On the cottage roof at full size (owner 2026-12-08: s07 Alaska squeezed into the door read far too small).
    // zone 'wall': the box zones skip her, the wall draws her standing on the snowy roof line.
    onRoof: (s = 0.4, flip = true) => ({ ...onTop(s, flip), zone: 'wall' }),
    panes: [spot('orion'), spot('gandalf'), door].filter(Boolean),
    chimney,
    margin: { floor: floor.spare, tower: Math.min(fit(orion, 'orion'), fit(gandalf, 'gandalf')) },
    floorSpan: span, floorNeed: need, blocked,
  };
}

/**
 * A cottage stage opening (window or door) in this zone's px: poly (corners, the door's arch included), sill (bottom
 * centre), top y, pane width and height. Null when its box face isn't in the layout.
 */
export function stagePane(env, w, h, name) {
  const sp = stageSpot(name);
  if (!sp) return null;
  const zone = sp.face === 'front' ? sp.box : `${sp.box}Side`;
  const [u0, v0, u1, v1] = sp.rect;
  let uv = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
  if (sp.kind === 'door') {                                  // round top: the arch spans the door's width
    const r = (u1 - u0) / 2, cu = u0 + r, rv = r;            // faces are physical squares, so u and v share a scale
    uv = [[u0, v1], [u0, v0 + rv]];
    for (let i = 1; i < 12; i++) { const a = Math.PI + (i / 12) * Math.PI; uv.push([cu + Math.cos(a) * r, v0 + rv + Math.sin(a) * rv]); }
    uv.push([u1, v0 + rv], [u1, v1]);
  }
  const poly = uv.map(([u, v]) => { const q = env?.from?.(zone, u, v); return q && [q[0] * w, q[1] * h]; });
  if (!poly.every(Boolean)) return null;
  const pt = (u, v) => { const q = env.from(zone, u, v); return [q[0] * w, q[1] * h]; };
  const sill = pt((u0 + u1) / 2, v1), top = pt((u0 + u1) / 2, v0)[1];
  return { zone, poly, sill, top, paneW: Math.hypot(...pt(u1, v1).map((c, i) => c - pt(u0, v1)[i])), paneH: sill[1] - top, kind: sp.kind };
}

/** WP-20: the warm rooms in the stage openings of box face `zone` (before the pets). */
export function storyRooms(ctx, L, t, alpha = 1, zone = 'wall') {
  (L.panes || []).forEach((p, i) => { if (p.zone === zone) stageRoom(ctx, p.poly, t, { alpha, seed: i * 2.3 }); });
}

/** The box faces that hold stage openings. */
export const STAGE_ZONES = ['box1', 'box2'];

/**
 * WP-20: a story scene's box face: the warm rooms and the pets standing in its windows (and its door), laid out in
 * this zone's own px. opts go to drawPets (inAt, outAt, override(L)); room: window-light factor; closedDoor: the door
 * shut and lit. Returns the layout, or null for other zones.
 * Call the returned L.frames() last (after a guest in the door), to draw the window frames over them.
 */
export function stagePets(zoneId, ctx, w, h, t, env, tracks, local, { alpha = 1, override, room = 1, closedDoor = false, ...opts } = {}) {
  if (!STAGE_ZONES.includes(zoneId)) return null;
  const L = stageLayout(env, w, h);
  storyRooms(ctx, L, t, alpha * room, zoneId);                 // room < 1: softer window light (s08's lullaby)
  drawPets(ctx, L, tracks, local, { ...opts, override: typeof override === 'function' ? override(L) : override, zone: zoneId });
  // after any guest in the door; closedDoor: the door shut and lit (s08, WP-24b)
  L.frames = () => stageFrames(ctx, w, h, { box: zoneId, face: 'front', alpha, closedDoor, t });
  return L;
}

/** The x-range (px) a convex polygon covers within the horizontal band y0..y1 (null: it misses the band). */
function bandSpan(poly, y0, y1) {
  const xs = poly.filter(([, y]) => y >= y0 && y <= y1).map(([x]) => x);
  for (const y of [y0, y1]) { const s = spanAt(poly, y); if (s) xs.push(...s); }
  return xs.length ? [Math.min(...xs), Math.max(...xs)] : null;
}

/** The free stretches of a..b once the blocked ranges are cut out: the rightmost one at least `need` long (the dogs
 *  pack toward the box), else the widest. */
function freeSpan(a, b, blocked, need) {
  const free = [];
  let x = a;
  for (const [l, r] of blocked.filter(([l, r]) => r > a && l < b).sort((p, q) => p[0] - q[0])) {
    if (l > x) free.push([x, l]);
    x = Math.max(x, r);
  }
  if (b > x) free.push([x, b]);
  return free.filter(([l, r]) => r - l >= need).at(-1) || free.sort((p, q) => (q[1] - q[0]) - (p[1] - p[0]))[0] || [a, Math.max(a, b)];
}
const xy = ([x, y]) => ({ x, y });

/** The cottage chimney and its puff (WP-13b), on the roof; draw before the pets. */
export function storyChimney(ctx, L, t, alpha) {
  chimneyPuff(ctx, 0, 0, t, { x: L.chimney.x, y: L.chimney.y, size: L.H * CHIMNEY_SIZE, alpha });
}

/** A clip's frame reach [left, right] in wall px from its feet, as drawPetClip draws it (FRAME: anchor x, fill, w/h). */
export function frameReach(L, pet, id, scale = 1) {
  const [cx, fill, ar = 1] = FRAME[id] || [0.5, 1, 1];
  const fw = L.H * (PET_SIZE[pet] ?? GUEST_SIZE[pet] ?? 1) * scale / fill * ar * L.k;
  return [cx * fw, (1 - cx) * fw];
}

/** Draws one clip of a pet with its feet (or `anchor`) at x, y. Returns false when the clip isn't available. */
export function drawPetClip(ctx, L, pet, id, time, { x, y, flip = false, alpha = 1, loop = false, anchor, scale = 1 }) {
  const [cx, fill, , ay = 1] = FRAME[id] || [0.5, 1];
  const hh = L.H * (PET_SIZE[pet] ?? GUEST_SIZE[pet] ?? 1) * scale / fill;
  if (!anchor) anchor = [cx, ay];
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(L.k, 1);
  const ok = drawClip(ctx, id, time, { x: 0, y: 0, h: hh, alpha, loop, flip, anchor, topFade: EAR_FADE });
  ctx.restore();
  return ok;
}

/**
 * Opacities [outgoing, incoming] for a cross-fade at e (0..1), the incoming clip drawn on top. Two layers at 1 − e and e
 * only cover 1 − (1 − e)·e of the wall (75 % half-way), so the pet dimmed for a moment at every clip change (owner,
 * 2026-11-20). Instead the incoming clip fades in over the first half while the outgoing one stays solid under it, and
 * the outgoing one fades out over the second half under the now-solid incoming one: the body stays fully opaque.
 */
export const xfadeAlphas = (e, alpha = 1) => [alpha * Math.min(1, 2 * (1 - e)), alpha * Math.min(1, 2 * e)];

/**
 * Draws a pet at `local` from its track: the current clip, cross-faded with the previous one for XFADE seconds
 * after each change. opts: x, y (feet), flip, alpha, scale.
 */
export function drawPet(ctx, L, pet, events, local, opts) {
  if ((opts.alpha ?? 1) <= 0.01) return;
  const cur = stateAt(pet, events, local);
  const s0 = segmentStart(events, local);
  const k = (local - s0) / XFADE;
  if (k < 1) {
    const prev = stateAt(pet, events, s0 - 1e-3);
    if (prev.id !== cur.id) {
      const [a, b] = xfadeAlphas(easeInOutSine(clamp(k)), opts.alpha ?? 1);
      drawPetClip(ctx, L, pet, prev.id, clipTime(prev, local), { ...opts, loop: prev.loop, alpha: a });
      drawPetClip(ctx, L, pet, cur.id, clipTime(cur, local), { ...opts, loop: cur.loop, alpha: b });
      return;
    }
  }
  drawPetClip(ctx, L, pet, cur.id, clipTime(cur, local), { ...opts, loop: cur.loop });
}

// Star-dust entrances and exits (WP-08c, owner: no popping in from nowhere). Arrivals are staggered ARRIVE_GAP s apart
// so the landing glows stay under 2.5 accents/s (DESIGN_SYSTEM §06); exits LEAVE_GAP s apart.
// WP-22: every floor character arrives and leaves in a night-sky way of its own (fx/sky-arrivals.js), so two
// pets arriving together never look alike; a scene may swap them (drawPets `via`).
export const VIA = { alaska: ['meteor', 'rise'], connor: ['flurry', 'flurry'], guest: ['twinkle', 'rise'] };
const SWIRL = 1.2, ARRIVE_GAP = 0.45, LEAVE_GAP = 0.3, DISSOLVE = 0.9, RISE = 1.8;

/**
 * Pet i's presence at `local`: the star-dust swirl starts at inAt + i·ARRIVE_GAP and the pet fades in (growing from
 * 85 %) from the swirl's centre as it lands; from outAt + i·LEAVE_GAP it dissolves into rising sparkles.
 * Returns { alpha, scale, arrive, leave } (arrive / leave: the effects' start times).
 */
export function presence(local, i, inAt, outAt) {
  const arrive = inAt + ARRIVE_GAP * i, leave = outAt + LEAVE_GAP * i;
  const a = easeInOutSine(clamp((local - arrive - 0.75 * SWIRL) / 0.6));
  const b = 1 - easeInOutSine(clamp((local - leave) / DISSOLVE));
  return { alpha: a * b, scale: 0.85 + 0.15 * a, arrive, leave };
}

/**
 * All four pets in their slots (back to front: tower cats, then Alaska, then Connor in front), each arriving and
 * leaving in its own night-sky way (VIA; via[p] = [arrive, leave] swaps it for a scene). override[p]: slot fields
 * (x, y, flip, alpha, hidden, inAt).
 */
export function drawPets(ctx, L, tracks, local, { inAt = 0, outAt = Infinity, override = {}, zone = 'wall', via = {} } = {}) {
  for (const p of ['orion', 'gandalf', 'alaska', 'connor']) {
    const s = { ...L.slot[p], ...(override[p] || {}) };
    if (s.hidden || (s.zone || 'wall') !== zone) continue;   // WP-20: window pets are drawn on their box face
    const i = PETS.indexOf(p);
    const { alpha, scale, arrive, leave } = presence(local, i, s.inAt ?? inAt, outAt);
    // sparkles the same size for every pet (a cat's would be specks), swirls at least Alaska-sized
    const ph = L.H * PET_SIZE[p], cy = s.y - 0.5 * ph, a0 = s.alpha ?? 1, spark = 0.03 * L.H, sw = Math.max(ph, 0.75 * L.H);
    if (s.pane) {                                            // WP-20: in a cottage window or the door
      inPane(ctx, s.pane, local, arrive, leave, () => {
        if (alpha > 0.01) drawPet(ctx, { ...L, H: L.H * (s.fit ?? 1) }, p, tracks[p] || [], local, { x: s.x, y: s.y, flip: s.flip, alpha: alpha * a0 });
      });
      continue;
    }
    if (alpha > 0.01) {
      ctx.save();
      ctx.translate(s.x, cy); ctx.scale(scale, scale); ctx.translate(-s.x, -cy);
      drawPet(ctx, { ...L, H: L.H * (s.fit ?? 1) }, p, tracks[p] || [], local, { x: s.x, y: s.y, flip: s.flip, alpha: alpha * a0 });
      ctx.restore();
    }
    const [inFx, outFx] = via[p] || VIA[p] || VIA.guest, width = ph * BODY[p] * L.k;
    ARRIVE[inFx](ctx, local, { x: s.x, y: cy, size: sw, width, spark, t0: arrive, dur: SWIRL, alpha: a0, seed: i + 1, dir: s.flip ? -1 : 1 });
    LEAVE[outFx](ctx, local, { x: s.x, y: cy, size: ph, width, spark, t0: leave, dur: RISE, alpha: a0, seed: i + 5, dir: s.flip ? -1 : 1 });
  }
}

/**
 * Draws `fn` clipped to a stage opening, with a warm bloom in it while the character arrives (the room light comes up
 * as they step in) and a dimmer one as they leave: no star dust inside the cottage.
 */
function inPane(ctx, pane, local, arrive, leave, fn) {
  ctx.save();
  ctx.beginPath(); pane.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.clip();
  const bloom = Math.max(Math.sin(Math.PI * clamp((local - arrive) / 1.6)), 0.6 * Math.sin(Math.PI * clamp((local - leave) / 1.4)));
  if (bloom > 0.01) stageRoom(ctx, pane, local, { alpha: 0.6 * bloom, glow: 1 });
  fn();
  ctx.restore();
}

/**
 * A WP-14b guest on the stage: arrives and leaves in star dust like the pets (as a 5th, so its swirl comes after
 * theirs), playing one clip from `at` (looped or once). opts: x, y (feet), flip, inAt, outAt, at, loop.
 */
export function drawGuest(ctx, L, guest, id, local, { x, y, flip = false, inAt, outAt = Infinity, at = inAt, loop = false, pane = null, fit = 1, zone = 'wall', here = 'wall' }) {
  if (zone !== here) return;                                 // WP-20: a guest in the door is drawn on that box face
  const { alpha, scale, arrive, leave } = presence(local, 4, inAt, outAt);
  const ph = L.H * GUEST_SIZE[guest], cy = y - 0.5 * ph, spark = 0.03 * L.H;
  if (pane) {                                                // WP-20: steps into the open cottage door
    inPane(ctx, pane, local, arrive, leave, () => { if (alpha > 0.01) drawPetClip(ctx, { ...L, H: L.H * fit }, guest, id, local - at, { x, y, flip, alpha, loop }); });
    return;
  }
  if (alpha > 0.01) {
    ctx.save();
    ctx.translate(x, cy); ctx.scale(scale, scale); ctx.translate(-x, -cy);
    drawPetClip(ctx, L, guest, id, local - at, { x, y, flip, alpha, loop });
    ctx.restore();
  }
  const width = ph * (FRAME[id]?.[2] ?? 1) * 0.5 * L.k;
  ARRIVE[VIA.guest[0]](ctx, local, { x, y: cy, size: Math.max(ph, 0.75 * L.H), width, spark, t0: arrive, dur: SWIRL, seed: 9 });
  LEAVE[VIA.guest[1]](ctx, local, { x, y: cy, size: ph, spark, width, t0: leave, dur: RISE, seed: 13 });
}
