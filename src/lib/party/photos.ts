/**
 * A real photo of the same kind of thing for a party rental item (src/lib/photos). The companies' own photos belong to
 * them and stay out, so the page says the photo is not the item itself. Null while the library has none of the kind:
 * the page then keeps our drawing.
 */
import { photoFor, type LibraryPhoto } from "../photos";

const BY_TYPE: Record<string, readonly string[]> = {
  "midway-and-booth-games": ["game-stand"], "booths-and-midway-equipment": ["ticket-box", "game-stand"], golf: ["mini-golf"], "arcade-games": ["arcade"], basketball: ["basketball"],
  "live-animals-and-hay-rides": ["petting-zoo"], "chair-swing-ride": ["swings"], "swinging-pirate-ship": ["pirate-ship"], "zipper-style-ride": ["zipper"], "more-kiddie-rides": ["kiddie-cars", "kiddie-planes"],
  elephants: ["kiddie-planes"], "trackless-train": ["trackless-train", "park-train"],
};
/** Within these kinds the items differ too much for one photo to stand for all: the name decides. */
const BY_NAME: Record<string, readonly [RegExp, readonly string[]][]> = {
  "food-carts-and-machines": [[/pop ?corn|kettle corn/i, ["popcorn"]], [/lemonade/i, ["lemonade"]], [/funnel|corn ?dog|fryer/i, ["funnel-cake"]], [/ice cream|cone\b(?!.*machine)/i, ["ice-cream"]], [/trailer|truck|stand|booth/i, ["food-stand"]]],
};

export function partyPhoto(type: string, key: string, name = ""): LibraryPhoto | null {
  const topics = BY_NAME[type] ? BY_NAME[type].find(([re]) => re.test(name))?.[1] : (BY_TYPE[type] ?? [type]);
  return topics ? photoFor(topics, key) : null;
}
/** One photo that stands for a whole kind, on its own page and in the lists of kinds. */
const FACE: Record<string, readonly string[]> = { "food-carts-and-machines": ["popcorn", "food-stand"] };
export const typePhoto = (type: string): LibraryPhoto | null => (FACE[type] ? photoFor(FACE[type], type) : partyPhoto(type, type));
