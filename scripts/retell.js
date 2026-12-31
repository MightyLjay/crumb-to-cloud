// One bakery in every place. The kitchen was written about a shop with shelves, lamps and hooks, and the town about one with mugs.
// While they are served, they tell about Crumb and its bread. Comparisons ("books on a shelf") and names in the code stay as they are.
const MARK = '\u0001'; // hides what must stay, while the rest is changed

const KITCHEN = {
  // Whole phrases first
  phrases: [
    ['Little Shop', 'Crumb'],
    ['Desk lamp, oak and brass', 'Plum cake with almonds'],
    ['Oak desk lamp with a brass shade', 'Plum cake with a crust of almonds'],
    ['The lamp on a desk', 'The cake on a plate'],
    ['Oak shelf with two hooks', 'Rye loaf on a board'],
    ['/images/lamp.jpg', '/images/cake.jpg'], ['lamp.avif', 'cake.avif'], ['keeps only the shelves?', 'keeps only the loaves?'],
    ['Lamp shade', 'Cake box'],
    ['Desk lamp', 'Plum cake'], ['Floor lamp', 'Layer cake'], ['Reading lamp', 'Honey cake'],
    ['an Oak shelf', 'a rye loaf'], ['Oak shelf', 'Rye loaf'], ['oak shelf', 'rye loaf'], ['Pine shelf', 'Oat loaf'], ['Wall shelf', 'Corn loaf'], ['oak-shelf-9', 'rye-loaf-9'],
    ['Brass hook', 'Cheese roll'], ['Coat hook', 'Seed roll'], ['Wall hook', 'Plain roll'],
    ['Solid oak', 'Whole grain'], ['80 cm wide', '800 grams'], ['Two hooks', 'Baked today'],
    ["(6, 'Stool', 'stool', 29)", "(6, 'Bagel', 'bagel', 29)"],
    ['color=oak', 'flour=rye'], ['[\\"oak\\"]', '[\\"rye\\"]'], ['"Oak…"', '"Rye…"'],
    ['the lamps shelf', 'the cakes shelf'],
    ['You type “la”, then “lamp”', 'You type “ca”, then “cake”'], ['“la”', '“ca”'],
    ['-- products: lamp $30, shelf $85, hook $12', '-- products: cake 30, loaf 85, roll 12'], ['The lamp ($30) and the hook ($12)', 'The cake (30) and the roll (12)'],
    ['<strong>$30</strong>', '<strong>30 coins</strong>'], ["[[1,'$30'],[3,'$12'],[1,'$85']]", "[[1,'30'],[3,'12'],[1,'85']]"],
    ['50 euro is gone', '50 coins are gone'], ['price} euro', 'price} coins'],
  ],
  // What is not merchandise: code of the page itself, and comparisons with a room, a warehouse or a library
  keep: [
    /\blamp(?==|\.|,0,|,\d|\[)/g, /\bshelf(?==grp|\);const rack|\}\)\))/g, /par:shelf/g,
    /(?:warming|warehouse|index|labelled|one|same|a|the|to the|this|which|right|cakes|Customer|empty|on) shel(?:f|ves)(?= for popular|,? (?:to the shop window|so |at once|holds|“|and|it|from|in |,|between|only|how|\.)|[.?”:,;])/g,
    /cakes shelf/g, /The shelf gets the rule/g, /the right shelf/g, /shelf index/g, /onto shelves/g, /storeroom shelves/g, /labelled shelves/g, /Two clerks[^"]*/g, /changes to the shelves/g, /on the shelves only/g,
    /Customer shelf/g, /Shelves in rows/g, /One shelf per/g, /the shelf[ .]/g, /watch the shelf/g, /'The empty shelf[^']*'/g, /'The shelf\. It[^']*'/g, /the same shelf at once/g, /You tell the shelf/g, /the shelf shows/g, /Telling a shelf/g,
    /a shelf with fresh bread/g, /the red lamp/gi, /The lamp','#lamp/g, /“the lamp”/g, /`#lamp`/g, /#lamp/g,
    /[Gg]it hooks/g, /Custom hooks/g, /[Ww]hich hook/g, /name tag on a coat hook[^']*/g, /numbered hooks/g, /whose hook/g,
  ],
  words: [[/\bshelf\b/g, 'loaf'], [/\bShelf\b/g, 'Loaf'], [/\bshelves\b/g, 'loaves'], [/\bShelves\b/g, 'Loaves'], [/\blamp\b/g, 'cake'], [/\bLamp\b/g, 'Cake'], [/\blamps\b/g, 'cakes'], [/\bhook\b/g, 'roll'], [/\bHook\b/g, 'Roll'], [/\bhooks\b/g, 'rolls'], [/\beuro\b/g, 'coins'], [/\b(lamp)(-\d+\.avif)/g, 'cake$2']],
};
const TOWN = {
  phrases: [
    ['These people want to buy something in your online shop.', 'These people want bread from Crumb, your online bakery.'],
    ["['Mug','Lamp','Plate','Chair']", "['Loaf','Cake','Bagel','Roll']"],
  ],
  keep: [],
  words: [[/\bmug\b/g, 'loaf'], [/\bMug\b/g, 'Loaf'], [/\bmugs\b/g, 'loaves'], [/\bMugs\b/g, 'Loaves']],
};
const STORIES = { kitchen: KITCHEN, town: TOWN };

/** `strict`: every phrase must be there. Without it, this also works on small texts, such as the tests of a part. */
export function retell(place, text, strict = true) {
  const story = STORIES[place];
  if (!story) return text;
  for (const [from, to] of story.phrases) {
    if (strict && !text.includes(from)) throw new Error(`The story of the ${place}: cannot find “${from}”`);
    text = text.replaceAll(from, to);
  }
  const kept = [];
  for (const find of story.keep) text = text.replace(find, (same) => `${MARK}${kept.push(same) - 1}${MARK}`);
  for (const [from, to] of story.words) text = text.replace(from, to);
  while (text.includes(MARK)) text = text.replace(new RegExp(`${MARK}(\\d+)${MARK}`, 'g'), (_, i) => kept[i]);
  return text;
}
