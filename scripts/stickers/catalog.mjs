/**
 * The built-in sticker catalogue: characters, their poses, and the comic effects.
 * Each entry knows how to draw itself as a die-cut SVG.
 */
import { chibi } from "./chibi.mjs";
import { createDefs, stickerSvg } from "./svg.mjs";
import * as anime from "./anime.mjs";
import * as cute from "./cute.mjs";
import * as fxs from "./effects.mjs";
import * as game from "./gaming.mjs";
import * as hero from "./superhero.mjs";

/** Character entries: { character, poses } drawn with the chibi rig. */
const RIGGED = [
  { collection: "superhero", ch: hero.threadrunner, poses: hero.threadrunnerPoses, featured: "swing" },
  { collection: "superhero", ch: hero.eclipse, poses: hero.eclipsePoses, featured: "lantern" },
  { collection: "superhero", ch: hero.orbit, poses: hero.orbitPoses },
  { collection: "superhero", ch: hero.rocketRae, poses: hero.rocketRaePoses, featured: "blastoff" },
  { collection: "anime", ch: anime.hana, poses: anime.hanaPoses, featured: "peace" },
  { collection: "anime", ch: anime.ren, poses: anime.renPoses },
  { collection: "anime", ch: anime.yuki, poses: anime.yukiPoses },
  { collection: "gaming", ch: game.sirPip, poses: game.sirPipPoses, featured: "charge" },
  { collection: "gaming", ch: game.mira, poses: game.miraPoses, featured: "cast" },
  { collection: "gaming", ch: game.kit, poses: game.kitPoses },
];

/** Custom-drawn entries (mascots, effects): { collection, character: {id,name,blurb}, items: [{id,label,draw(D)->art, style?}] } */
const CUSTOM = [
  { ...game.bloop, featured: "bounce" },
  { ...fxs.soundFx, featured: "pow" },
  fxs.powerFx,
  fxs.bubbles,
  { ...cute.baoChar, featured: "happy" },
  cute.kumo,
  cute.bobaChar,
  cute.dinoChar,
];

export const CHARACTERS = [
  ...RIGGED.map(({ collection, ch }) => ({ id: ch.id, name: ch.name, collection, blurb: ch.blurb })),
  ...CUSTOM.map(({ collection, character }) => ({ ...character, collection })),
];

export const STICKERS = [
  ...RIGGED.flatMap(({ collection, ch, poses, featured }) =>
    poses.map((pose) => ({
      id: `${ch.id}-${pose.id}`,
      collection,
      character: ch.id,
      pose: pose.label,
      featured: featured === pose.id,
      svg: () => {
        const D = createDefs("s");
        return stickerSvg({ art: chibi(ch, pose, D), defs: D });
      },
    })),
  ),
  ...CUSTOM.flatMap(({ collection, character, items, featured }) =>
    items.map((item) => ({
      id: `${character.id}-${item.id}`,
      collection,
      character: character.id,
      pose: item.label,
      featured: featured === item.id,
      svg: () => {
        const D = createDefs("s");
        return stickerSvg({ art: item.draw(D), defs: D, style: item.style ?? "" });
      },
    })),
  ),
];
