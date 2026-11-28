/**
 * Everything you would change to make this yours lives here: the
 * brand, the navigation, the ingredients, the dishes on the table and
 * the words in every section below it.
 *
 * Images are cut-outs photographed from directly above:
 *   /public/dishes  one square image per dish, the plate touching all four edges
 *   /public/ing     small ingredients, any shape
 *   /public/linen.webp  the tablecloth (neutral, so it can be tinted)
 */

export const BRAND = {
  name: "TAVOLA",
  tagline: "Open kitchen · Lisbon",
  /** the words stitched in a ring at the middle of the table */
  ring: "TAVOLA · COZINHA ABERTA · DESDE 1987 · TAVOLA · MESA PARA TODOS · ",
  currency: "€",
};

/** Each label links to the section with the same name in lower case (#menu, #kitchen, #wine, #visit). */
export const NAV = ["Menu", "Kitchen", "Wine", "Visit"];

/** Ingredient cut-outs. `w`/`h` are the image's pixel size. */
export const INGREDIENTS = {
  basil: { file: "ing-01.webp", name: "Basil", w: 440, h: 376 },
  tomato: { file: "ing-02.webp", name: "Vine tomato", w: 437, h: 440 },
  lemon: { file: "ing-03.webp", name: "Lemon", w: 433, h: 440 },
  chilli: { file: "ing-04.webp", name: "Red chilli", w: 440, h: 362 },
  garlic: { file: "ing-05.webp", name: "Garlic", w: 404, h: 440 },
  rosemary: { file: "ing-06.webp", name: "Rosemary", w: 143, h: 440 },
  pomegranate: { file: "ing-07.webp", name: "Pomegranate", w: 440, h: 439 },
  walnut: { file: "ing-08.webp", name: "Walnut", w: 417, h: 440 },
  mint: { file: "ing-09.webp", name: "Mint", w: 379, h: 440 },
  raspberry: { file: "ing-10.webp", name: "Raspberry", w: 429, h: 440 },
  orange: { file: "ing-11.webp", name: "Orange", w: 433, h: 440 },
  fennel: { file: "ing-12.webp", name: "Fennel", w: 336, h: 440 },
} as const;

export type IngredientKey = keyof typeof INGREDIENTS;

export type Dish = {
  file: string;
  course: string;
  /** shown large, one array item per line */
  name: [string, string];
  line: string;
  price: number;
  /** tablecloth tint and floor colour while this dish is at the front */
  linen: string;
  floor: string;
  accent: string;
  /** the four cut-outs that scatter round the plate in the detail view */
  ingredients: [IngredientKey, IngredientKey, IngredientKey, IngredientKey];
  onThePlate: string[];
  allergens: string;
  pairing: string;
};

export const DISHES: Dish[] = [
  { file: "dish-01.webp", course: "To start", name: ["Burrata,", "heirloom tomato"], price: 16,
    line: "Torn open at the pass, with tomatoes from three farms and a green basil oil.",
    linen: "#f3e4d6", floor: "#2b1410", accent: "#e8553a",
    ingredients: ["basil", "tomato", "garlic", "lemon"],
    onThePlate: ["Burrata from Andria", "Red, orange and yellow tomato", "Basil oil", "Sea salt, black pepper"],
    allergens: "Milk", pairing: "Vinho Verde, Alvarinho" },
  { file: "dish-02.webp", course: "To start", name: ["Charred", "octopus"], price: 21,
    line: "Braised slowly, finished over coals, on a smoked red pepper purée.",
    linen: "#f2dccb", floor: "#2c160d", accent: "#e2622c",
    ingredients: ["chilli", "garlic", "lemon", "rosemary"],
    onThePlate: ["Octopus, coal-grilled", "Smoked paprika pepper purée", "Crushed new potatoes", "Capers, olive oil"],
    allergens: "Molluscs", pairing: "Douro white, Rabigato" },
  { file: "dish-03.webp", course: "From the pan", name: ["Saffron", "risotto"], price: 24,
    line: "Carnaroli stirred to order with saffron, under four grilled prawns.",
    linen: "#f4e9c4", floor: "#2a1f07", accent: "#e9b31f",
    ingredients: ["lemon", "garlic", "fennel", "chilli"],
    onThePlate: ["Carnaroli rice", "La Mancha saffron", "Grilled tiger prawns", "Chive, olive oil"],
    allergens: "Crustaceans, milk", pairing: "Arinto from Bucelas" },
  { file: "dish-04.webp", course: "From the garden", name: ["Beetroot", "carpaccio"], price: 14,
    line: "Two beetroots sliced paper-thin, whipped goat's cheese, walnuts and honey.",
    linen: "#f2dbe3", floor: "#2b0e1b", accent: "#d92b6a",
    ingredients: ["walnut", "basil", "orange", "pomegranate"],
    onThePlate: ["Red and candy beetroot", "Whipped goat's cheese", "Walnuts", "Honey, young leaves"],
    allergens: "Milk, nuts", pairing: "Rosé from the Tejo" },
  { file: "dish-05.webp", course: "From the garden", name: ["Charred", "aubergine"], price: 17,
    line: "Blistered whole, scored and glazed, on tahini with pomegranate.",
    linen: "#e7deec", floor: "#1d1328", accent: "#9b6bd1",
    ingredients: ["pomegranate", "garlic", "mint", "lemon"],
    onThePlate: ["Aubergine, charred whole", "Tahini", "Pomegranate, molasses", "Parsley, toasted sesame"],
    allergens: "Sesame", pairing: "Dão red, Jaen" },
  { file: "dish-06.webp", course: "From the sea", name: ["Sea bass,", "fennel & citrus"], price: 27,
    line: "Skin crisped in the pan, shaved fennel, orange and a citrus butter.",
    linen: "#e1ecdd", floor: "#0f211b", accent: "#5fb38a",
    ingredients: ["fennel", "orange", "lemon", "rosemary"],
    onThePlate: ["Line-caught sea bass", "Shaved fennel", "Orange", "Citrus beurre blanc, dill"],
    allergens: "Fish, milk", pairing: "Alvarinho, Monção" },
  { file: "dish-07.webp", course: "From the fire", name: ["Lamb chops,", "mint pesto"], price: 31,
    line: "Three chops off the grill, warm chickpeas, a stroke of mint pesto.",
    linen: "#e9e3d0", floor: "#1c200f", accent: "#8fb23a",
    ingredients: ["mint", "rosemary", "garlic", "chilli"],
    onThePlate: ["Alentejo lamb chops", "Warm chickpeas", "Mint pesto", "Lamb jus"],
    allergens: "Nuts", pairing: "Alentejo red, Alicante Bouschet" },
  { file: "dish-08.webp", course: "To finish", name: ["Lemon tart,", "torched meringue"], price: 11,
    line: "Sharp lemon curd in a short crust, meringue torched at the table.",
    linen: "#f6ecc8", floor: "#2b1a14", accent: "#f0c63a",
    ingredients: ["raspberry", "lemon", "mint", "orange"],
    onThePlate: ["Lemon curd", "Butter shortcrust", "Italian meringue", "Raspberries, mint"],
    allergens: "Eggs, milk, gluten", pairing: "Moscatel de Setúbal" },
];

/** Ingredients lying on the cloth between the plates, purely for show. */
export const SCATTER: { ing: IngredientKey; angle: number; radius: number; size: number; turn: number }[] = [
  { ing: "basil", angle: 22, radius: 410, size: 150, turn: 30 },
  { ing: "lemon", angle: 68, radius: 380, size: 120, turn: 0 },
  { ing: "chilli", angle: 112, radius: 420, size: 150, turn: 200 },
  { ing: "walnut", angle: 158, radius: 390, size: 110, turn: 80 },
  { ing: "mint", angle: 202, radius: 415, size: 130, turn: 140 },
  { ing: "tomato", angle: 248, radius: 385, size: 140, turn: 310 },
  { ing: "rosemary", angle: 292, radius: 410, size: 150, turn: 250 },
  { ing: "orange", angle: 338, radius: 390, size: 120, turn: 0 },
];

/* ── the sections below the table ─────────────────────────────────── */

/** The kitchen: a statement, a paragraph, three numbers, four cut-outs at the edges. */
export const KITCHEN = {
  eyebrow: "The kitchen",
  /** words inside *stars* are set in italic and in the accent colour */
  title: "One kitchen, open on *all sides.* You watch your dinner being *made.*",
  text: "Tavola has had one room and one fire since 1987. There is no door between the pass and the tables, the menu is eight dishes long, and it changes when the market does.",
  facts: [
    { n: "1987", label: "Open since" },
    { n: "38", label: "Seats round the pass" },
    { n: "8", label: "Dishes, changed monthly" },
  ],
  cutouts: ["tomato", "basil", "lemon", "garlic"] as IngredientKey[],
};

/** The strip of ingredients that runs across the page. */
export const MARKET = {
  title: "In this morning",
  items: [
    { ing: "tomato", from: "Oeste" },
    { ing: "lemon", from: "Algarve" },
    { ing: "fennel", from: "Sintra" },
    { ing: "pomegranate", from: "Alentejo" },
    { ing: "mint", from: "The back garden" },
    { ing: "orange", from: "Setúbal" },
    { ing: "walnut", from: "Trás-os-Montes" },
    { ing: "chilli", from: "Ribatejo" },
    { ing: "rosemary", from: "Arrábida" },
    { ing: "raspberry", from: "Fundão" },
  ] as { ing: IngredientKey; from: string }[],
};

/** The full menu lists every dish above, grouped by course, then these. */
export const MENU = {
  eyebrow: "The menu",
  title: "Set your own table",
  note: "A 10% service charge is added for tables of six or more. Tell us about allergies before you order.",
  /** your table: the round table beside the menu that fills as dishes are added */
  table: {
    title: "Your table",
    /**
     * A photograph of a round table with its cloth, from directly above,
     * cut out, in /public: a square image with the middle of the table
     * top at its middle. If the file is missing a plain round cloth is
     * drawn instead. `top` is how wide the cloth is as a share of the
     * image's width (less than 1 when wood shows round it): plates are
     * kept inside it, and only it takes the colour of the dish.
     */
    image: "table.webp",
    top: 0.85,
    ring: "YOUR TABLE · A SUA MESA · YOUR TABLE · A SUA MESA · ",
    empty: "Tap a dish to set it down here",
    none: "Nothing on the table yet.",
    clear: "Clear table",
    send: "Send to the kitchen",
    sent: "Ready to collect in about 25 minutes.",
  },
  /**
   * More to add, listed under the dishes: sides, drinks, anything.
   * `file` is a cut-out in /public/dishes seen from above, like a dish
   * (a plate, a bowl, a glass). Until the file exists a plain bowl is
   * drawn in its place.
   */
  more: [
    {
      course: "On the side",
      items: [
        { file: "side-01.webp", name: "Sourdough, cultured butter", line: "Baked at five each afternoon.", price: 5 },
        { file: "side-02.webp", name: "Crushed new potatoes", line: "Olive oil, garlic, sea salt.", price: 6 },
        { file: "side-03.webp", name: "Leaves from the garden", line: "Lemon and a little honey.", price: 6 },
      ],
    },
    {
      course: "To drink",
      items: [
        { file: "drink-01.webp", name: "Orange juice", line: "Pressed to order, Setúbal oranges.", price: 5 },
        { file: "drink-02.webp", name: "House lemonade", line: "Lemon, mint, a little sugar, ice.", price: 5 },
        { file: "drink-03.webp", name: "Pomegranate spritz", line: "Pomegranate, soda, rosemary. No alcohol.", price: 6 },
        { file: "drink-04.webp", name: "Espresso", line: "A dark Lisbon roast.", price: 3 },
      ],
    },
  ],
};

/** `with` is the position of a dish in DISHES, counting from 0. */
export const WINE = {
  eyebrow: "The cellar",
  title: "Portuguese, *mostly.*",
  text: "Forty bottles, all from within a day's drive, and every one of them poured by the glass.",
  list: [
    { name: "Alvarinho", from: "Monção e Melgaço", kind: "White", glass: 8, bottle: 38, with: 5 },
    { name: "Arinto", from: "Bucelas", kind: "White", glass: 7, bottle: 34, with: 2 },
    { name: "Rabigato", from: "Douro", kind: "White", glass: 9, bottle: 42, with: 1 },
    { name: "Rosé", from: "Tejo", kind: "Rosé", glass: 7, bottle: 32, with: 3 },
    { name: "Jaen", from: "Dão", kind: "Red", glass: 9, bottle: 44, with: 4 },
    { name: "Alicante Bouschet", from: "Alentejo", kind: "Red", glass: 11, bottle: 54, with: 6 },
    { name: "Moscatel", from: "Setúbal", kind: "Sweet", glass: 6, bottle: 30, with: 7 },
  ],
};

export const VISIT = {
  eyebrow: "Visit",
  title: "A table for",
  text: "We hold a table for fifteen minutes. Parties of nine or more, please telephone.",
  maxGuests: 8,
  times: ["18:30", "19:00", "19:30", "20:00", "20:30", "21:00", "21:30"],
  hours: [
    { days: "Tuesday to Thursday", open: "18:30 – 23:00" },
    { days: "Friday and Saturday", open: "18:30 – 00:00" },
    { days: "Sunday", open: "12:30 – 16:00" },
    { days: "Monday", open: "Closed" },
  ],
  address: ["Rua das Flores 41", "1200-193 Lisboa"],
  phone: "+351 21 000 0000",
  email: "mesa@tavola.example",
  /** the plate that turns slowly at the edge of this section: a position in DISHES */
  plate: 2,
};

export const FOOTER = {
  links: ["Instagram", "Gift cards", "Private dining", "Careers"],
  small: "© Tavola. A fictional restaurant.",
};
