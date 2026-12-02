/**
 * Everything you would change to make this yours lives here: the
 * brand, the navigation, the ingredients, the dishes on the table and
 * the words in every section below it.
 *
 * Images are cut-outs photographed from directly above:
 *   /public/dishes  one square image per dish, the plate touching all four edges
 *                   (made from the restaurant's photos by scripts/make-plates.py)
 *   ASSETS/ing      small ingredients, any shape
 *   ASSETS/linen.webp  the tablecloth (neutral, so it can be tinted)
 */

/** where the shared cut-outs (ingredients, tablecloth, round table) are served from */
export const ASSETS = "https://studio.smartduke.com/demo/tavola";
/** where the dish photos are served from (this site's /public/dishes) */
export const DISH_DIR = "/dishes";

export const BRAND = {
  name: "DAR AL ACHAB",
  tagline: "Cuisine de la mer · Rabat",
  /** the words stitched in a ring at the middle of the table */
  ring: "DAR AL ACHAB · POISSON AU FEU DE BOIS · RABAT · DAR AL ACHAB · BSSAHA · ",
  currency: "DH",
  /** the round emblem beside the name in the top bar (in /public) */
  logo: "/logo.webp",
};

/**
 * One fixed menu at this price, per person: every course on the table
 * comes with it, and the guest picks one of the fish (`choice: true`).
 */
export const MENU_PRICE = 220;

/** 1200 → "1 200 DH" */
export const money = (n: number) => `${n.toLocaleString("fr-FR")} ${BRAND.currency}`;

/** Each item links to the section with that id. */
export const NAV = [
  { label: "Menu", id: "menu" },
  { label: "La maison", id: "maison" },
  { label: "Avis", id: "avis" },
  { label: "Réserver", id: "reserver" },
  { label: "Nous trouver", id: "trouver" },
];

/** Ingredient cut-outs. `w`/`h` are the image's pixel size. */
export const INGREDIENTS = {
  basil: { file: "ing-01.webp", name: "Herbes", w: 440, h: 376 },
  tomato: { file: "ing-02.webp", name: "Tomate", w: 437, h: 440 },
  lemon: { file: "ing-03.webp", name: "Citron", w: 433, h: 440 },
  chilli: { file: "ing-04.webp", name: "Piment rouge", w: 440, h: 362 },
  garlic: { file: "ing-05.webp", name: "Ail", w: 404, h: 440 },
  rosemary: { file: "ing-06.webp", name: "Romarin", w: 143, h: 440 },
  pomegranate: { file: "ing-07.webp", name: "Grenade", w: 440, h: 439 },
  walnut: { file: "ing-08.webp", name: "Noix", w: 417, h: 440 },
  mint: { file: "ing-09.webp", name: "Menthe", w: 379, h: 440 },
  raspberry: { file: "ing-10.webp", name: "Framboise", w: 429, h: 440 },
  orange: { file: "ing-11.webp", name: "Orange", w: 433, h: 440 },
  fennel: { file: "ing-12.webp", name: "Fenouil", w: 336, h: 440 },
  // our own drawings, in /public/stickers (made by scripts/make-stickers.py)
  loup: { file: "/stickers/loup.webp", name: "Loup (bar)", w: 640, h: 268 },
  dorade: { file: "/stickers/dorade.webp", name: "Dorade", w: 640, h: 287 },
  sole: { file: "/stickers/sole.webp", name: "Sole", w: 640, h: 317 },
  saintPierre: { file: "/stickers/saint-pierre.webp", name: "Saint-Pierre", w: 640, h: 478 },
  olives: { file: "/stickers/olives.webp", name: "Olives", w: 640, h: 437 },
  soupe: { file: "/stickers/soupe.webp", name: "Soupe", w: 640, h: 376 },
  harissa: { file: "/stickers/harissa.webp", name: "Harissa", w: 640, h: 386 },
  pain: { file: "/stickers/pain.webp", name: "Pain", w: 640, h: 398 },
  orge: { file: "/stickers/orge-noix.webp", name: "Orge aux noix", w: 640, h: 470 },
  fruits: { file: "/stickers/fruits.webp", name: "Fruits rouges et grenade", w: 640, h: 454 },
  miel: { file: "/stickers/miel.webp", name: "Miel", w: 523, h: 640 },
  huile: { file: "/stickers/huile.webp", name: "Huile d'olive", w: 640, h: 556 },
  figues: { file: "/stickers/figues.webp", name: "Figues", w: 640, h: 468 },
  raisins: { file: "/stickers/raisins.webp", name: "Raisins secs", w: 640, h: 461 },
  caroube: { file: "/stickers/caroube.webp", name: "Caroube", w: 640, h: 378 },
  calamar: { file: "/stickers/calamar.webp", name: "Calamar", w: 640, h: 212 },
  requin: { file: "/stickers/requin.webp", name: "Requin", w: 640, h: 204 },
  lotte: { file: "/stickers/lotte.webp", name: "Lotte", w: 640, h: 321 },
  epinards: { file: "/stickers/epinards.webp", name: "Épinards", w: 640, h: 556 },
  poissonGrille: { file: "/stickers/poisson-grille.webp", name: "Poisson grillé", w: 640, h: 354 },
  verre: { file: "/stickers/verre.webp", name: "Jus de la maison", w: 325, h: 640 },
} as const;

export type IngredientKey = keyof typeof INGREDIENTS;

/** where an ingredient's picture is: ours are in /public, the template's on its CDN */
export const ingSrc = (key: IngredientKey) => {
  const f: string = INGREDIENTS[key].file;
  return f.startsWith("/") ? f : `${ASSETS}/ing/${f}`;
};

export type Dish = {
  file: string;
  course: string;
  /** shown large, one array item per line */
  name: [string, string];
  line: string;
  /**
   * true for the fish: the guest picks one per menu. Every other course
   * comes with every menu and is not chosen.
   */
  choice?: boolean;
  /** tablecloth tint and floor colour while this dish is at the front */
  linen: string;
  floor: string;
  accent: string;
  /** the four cut-outs that scatter round the plate in the detail view */
  ingredients: [IngredientKey, IngredientKey, IngredientKey, IngredientKey?];
  onThePlate: string[];
  allergens: string;
  pairing: string;
};

export const DISHES: Dish[] = [
  { file: "dish-01.webp", course: "Pour commencer", name: ["Olives", "& fruits secs"],
    line: "Olives marinées et fruits secs grillés, sur la table dès votre arrivée.",
    linen: "#efe3cf", floor: "#241a0c", accent: "#c9a227",
    ingredients: ["olives", "huile", "rosemary"],
    onThePlate: ["Olives noires et vertes", "Amandes grillées", "Cacahuètes", "Huile d'olive"],
    allergens: "Fruits à coque, arachides", pairing: "Pain chaud et harissa" },
  { file: "dish-10.webp", course: "Pour commencer", name: ["Pain chaud,", "harissa maison"],
    line: "Le pain marocain du four, la harissa maison et la soupe : la table est servie.",
    linen: "#f1e2c8", floor: "#2a1a0a", accent: "#d9772c",
    ingredients: ["pain", "harissa", "olives", "huile"],
    onThePlate: ["Pain marocain du four", "Harissa maison", "Olives et fruits secs", "Soupe de poisson"],
    allergens: "Gluten, fruits à coque", pairing: "Jus maison à volonté" },
  { file: "dish-02.webp", course: "L'entrée", name: ["Soupe", "de poisson"],
    line: "À l'orge naturelle, au maïs et au millet, avec du requin et de la lotte.",
    linen: "#f3e7c6", floor: "#2a1f07", accent: "#e0b43a",
    ingredients: ["soupe", "requin", "lemon", "basil"],
    onThePlate: ["Orge naturelle", "Maïs et millet", "Requin et lotte", "Épices douces"],
    allergens: "Poisson, gluten", pairing: "Pain marocain chaud" },
  { file: "dish-03.webp", course: "Le plat", name: ["Tajine", "aux épinards"],
    line: "Épinards fondants, lotte, calamars et requin, servis dans la terre cuite.",
    linen: "#e3e8d4", floor: "#141f0f", accent: "#8fb23a",
    ingredients: ["calamar", "requin", "lotte", "epinards"],
    onThePlate: ["Épinards", "Lotte", "Calamars", "Requin"],
    allergens: "Poisson, mollusques", pairing: "Jus maison à volonté" },
  { file: "dish-04.webp", course: "Poisson au choix", name: ["Loup (bar),", "au charbon"], choice: true,
    line: "Le bar entier, grillé sur charbon de bois naturel, avec des brochettes de requin.",
    linen: "#f2dccb", floor: "#2c160d", accent: "#e2622c",
    ingredients: ["loup", "requin", "lemon", "garlic"],
    onThePlate: ["Loup (bar) entier", "Brochettes de requin aux épices", "Farce aux herbes", "Citron"],
    allergens: "Poisson", pairing: "Jus maison à volonté" },
  { file: "dish-09.webp", course: "Poisson au choix", name: ["Dorade,", "grillée entière"], choice: true,
    line: "La dorade entière, farcie aux herbes et grillée sur la braise, avec des brochettes de requin.",
    linen: "#f4e4c4", floor: "#2a1c08", accent: "#d9a13a",
    ingredients: ["dorade", "requin", "lemon", "basil"],
    onThePlate: ["Dorade entière", "Farce aux herbes", "Brochettes de requin", "Citron"],
    allergens: "Poisson", pairing: "Jus maison à volonté" },
  { file: "dish-05.webp", course: "Poisson au choix", name: ["Sole", "grillée"], choice: true,
    line: "La sole entière sur la braise, herbes fraîches et citron, à partager.",
    linen: "#e1e8ec", floor: "#0e1a22", accent: "#5f9fc4",
    ingredients: ["sole", "requin", "lemon", "fennel"],
    onThePlate: ["Sole entière", "Herbes fraîches", "Brochettes de requin", "Citron"],
    allergens: "Poisson", pairing: "Jus maison à volonté" },
  { file: "dish-06.webp", course: "Poisson au choix", name: ["Saint-Pierre,", "feu de bois"], choice: true,
    line: "Grillé entier au feu de bois : une chair blanche, fine et ferme.",
    linen: "#e1ecdd", floor: "#0f211b", accent: "#5fb38a",
    ingredients: ["saintPierre", "requin", "lemon", "rosemary"],
    onThePlate: ["Saint-Pierre entier", "Brochettes de requin", "Herbes et épices", "Citron"],
    allergens: "Poisson", pairing: "Jus maison à volonté" },
  { file: "dish-07.webp", course: "À boire", name: ["Tisane", "aux herbes fraîches"],
    line: "Une infusion d'herbes fraîches du marché, servie chaude en petits verres.",
    linen: "#f6e2c4", floor: "#2b1408", accent: "#e8892c",
    ingredients: ["mint", "miel", "lemon", "rosemary"],
    onThePlate: ["Herbes fraîches", "Servie chaude", "En petits verres", "À volonté"],
    allergens: "Aucun", pairing: "Tout le repas" },
  { file: "dish-11.webp", course: "À boire", name: ["Jus", "de la maison"],
    line: "Raisins secs, figue et caroube, préparés à la maison et servis à volonté.",
    linen: "#efdcdc", floor: "#240b10", accent: "#b8435a",
    ingredients: ["caroube", "pomegranate", "figues", "orange"],
    onThePlate: ["Raisins secs", "Figue", "Caroube", "À volonté"],
    allergens: "Aucun", pairing: "Tout le repas" },
  { file: "dish-08.webp", course: "Pour finir", name: ["Orge au miel,", "fruits de saison"],
    line: "Orge au miel naturel, melon jaune, fruits de saison et fruits secs grillés.",
    linen: "#f2dbe3", floor: "#2b0e1b", accent: "#d94a6a",
    ingredients: ["orge", "miel", "fruits", "walnut"],
    onThePlate: ["Orge au miel naturel", "Melon jaune", "Fruits de saison", "Fruits secs grillés"],
    allergens: "Gluten, fruits à coque", pairing: "Tisane aux herbes fraîches" },
];

/** Ingredients lying on the cloth between the plates, purely for show. */
export const SCATTER: { ing: IngredientKey; angle: number; radius: number; size: number; turn: number }[] = [
  { ing: "basil", angle: 22, radius: 410, size: 150, turn: 30 },
  { ing: "lemon", angle: 68, radius: 380, size: 120, turn: 0 },
  { ing: "chilli", angle: 112, radius: 420, size: 150, turn: 200 },
  { ing: "walnut", angle: 158, radius: 390, size: 110, turn: 80 },
  { ing: "mint", angle: 202, radius: 415, size: 130, turn: 140 },
  { ing: "garlic", angle: 248, radius: 385, size: 130, turn: 310 },
  { ing: "rosemary", angle: 292, radius: 410, size: 150, turn: 250 },
  { ing: "lemon", angle: 338, radius: 390, size: 120, turn: 160 },
];

/* ── the sections below the table ─────────────────────────────────── */

/** The house: a statement, a paragraph, three numbers, four cut-outs at the edges. */
export const KITCHEN = {
  id: "maison",
  eyebrow: "La maison",
  /** words inside *stars* are set in italic and in the accent colour */
  title: "Le poisson du *marché,* grillé au feu de *bois.*",
  text: "Dar Al Achab est une maison marocaine de la mer, au cœur de Rabat. Chaque jour, nous choisissons le poisson le plus frais du marché, et le menu raconte la tradition : une soupe, un tajine, un poisson grillé au charbon, un dessert, une tisane aux herbes fraîches et des jus maison à volonté.",
  facts: [
    { n: "220", label: "DH, le menu complet" },
    { n: "4", label: "Poissons au choix" },
    { n: "6", label: "Jours sur 7" },
  ],
  /** the cut-outs that drift round the words, above the photos (positions in globals.css, .tx-drift-1 …) */
  cutouts: ["olives", "harissa", "pain", "fruits", "miel", "orge", "lemon", "chilli", "huile", "figues", "raisins", "caroube", "poissonGrille", "verre"] as IngredientKey[],
  /** the fish that swim slowly above the title (lanes in globals.css, .tx-fish-1 …), and what a guest reads when pointing at one */
  fishTitle: "Nos poissons",
  fish: [
    { key: "loup", name: "Loup (bar)", benefits: "Riche en oméga-3 et en protéines, une chair fine et peu grasse.", recipe: "Grillé entier au charbon, avec des brochettes de requin." },
    { key: "dorade", name: "Dorade", benefits: "Riche en protéines et en vitamine D, une chair maigre et délicate.", recipe: "Farcie aux herbes et grillée sur la braise." },
    { key: "saintPierre", name: "Saint-Pierre", benefits: "Une chair blanche et ferme, riche en protéines et en phosphore.", recipe: "Grillé entier au feu de bois." },
    { key: "sole", name: "Sole", benefits: "Très maigre et digeste, riche en vitamines B.", recipe: "Entière sur la braise, avec herbes fraîches et citron." },
    { key: "calamar", name: "Calamar", benefits: "Riche en protéines, en zinc et en vitamine B12.", recipe: "Dans le tajine aux épinards." },
    { key: "requin", name: "Requin", benefits: "Une chair ferme, riche en protéines et pauvre en graisses.", recipe: "En brochettes avec chaque poisson grillé, et dans la soupe." },
    { key: "lotte", name: "Lotte", benefits: "Une chair blanche, très maigre et riche en protéines.", recipe: "Dans la soupe de poisson et le tajine aux épinards." },
  ] as { key: IngredientKey; name: string; benefits: string; recipe: string }[],
  /**
   * Photos of the house, in /public/maison (made by scripts/make-maison.py),
   * laid out in two rows under the text. `w`/`h` are the file's pixel size.
   */
  gallery: [
    { file: "grill.webp", w: 972, h: 623, alt: "Le cuisinier au grill, devant le comptoir des épices et des herbes", caption: "Le feu de bois" },
    { file: "chef.webp", w: 457, h: 634, alt: "Le chef sert la soupe de la grande jarre en terre cuite", caption: "La soupe, à la jarre" },
    { file: "epinards.webp", w: 537, h: 634, alt: "Épinards, herbes fraîches et citrons sur le comptoir", caption: "Le marché du jour" },
    { file: "table.webp", w: 618, h: 1100, alt: "Une table servie : poisson grillé, tajine, soupe, olives, fruits et jus", caption: "Une table servie" },
    { file: "marche.webp", w: 918, h: 509, alt: "Herbes, poivrons et oignons devant le grill", caption: "Ce qui part sur la braise" },
  ],
};

/**
 * The strip of ingredients that runs across the page: the real ones of
 * our kitchen, round crops of the restaurant's photos in /public/market
 * (made by scripts/make-maison.py).
 */
export const MARKET = {
  title: "Dans la cuisine",
  dir: "/market",
  items: [
    { file: "epinards.webp", name: "Épinards", from: "Dans le tajine" },
    { file: "citron.webp", name: "Citron", from: "Sur chaque poisson" },
    { file: "oignons.webp", name: "Oignons", from: "Dans la marinade" },
    { file: "poivrons.webp", name: "Poivrons", from: "Sur la braise" },
    { file: "herbes.webp", name: "Herbes fraîches", from: "Dans la tisane" },
    { file: "piments.webp", name: "Piments séchés", from: "Dans la harissa" },
    { file: "epices.webp", name: "Herbes séchées", from: "Dans la farce" },
    { file: "olives.webp", name: "Olives", from: "Pour commencer" },
    { file: "amandes.webp", name: "Fruits secs", from: "Avec les olives" },
    { file: "grenade.webp", name: "Grenade", from: "Fruits de saison" },
    { file: "melon.webp", name: "Melon jaune", from: "Au dessert" },
  ],
};

/** The menu section lists every dish above, grouped by course. */
export const MENU = {
  id: "menu",
  eyebrow: "Le menu · 220 DH par personne",
  title: "Un seul menu, votre poisson.",
  /** the line above the courses */
  lead: "Un menu complet à 220 DH par personne : tout ce qui suit est servi à chacun. Chacun choisit son poisson grillé : ajoutez-en un par personne, ou deux fois le même.",
  note: "Choisissez un poisson pour la table et le nombre de personnes : 220 DH par personne. Signalez-nous vos allergies en réservant.",
  /** beside a course that comes with every menu */
  included: "Compris",
  /** on the heading of the fish */
  pick: "1 par personne",
  /** beside each fish, in place of a price, and beside the one chosen */
  choose: "Au choix",
  chosen: "À table",
  /** your table: the round table beside the menu that fills as menus are added */
  table: {
    title: "Votre table",
    /**
     * A photograph of a round table with its cloth, from directly above,
     * cut out, in ASSETS: a square image with the middle of the table
     * top at its middle. If the file is missing a plain round cloth is
     * drawn instead. `top` is how wide the cloth is as a share of the
     * image's width (less than 1 when wood shows round it): plates are
     * kept inside it, and only it takes the colour of the dish.
     */
    image: "table.webp",
    top: 0.85,
    ring: "VOTRE TABLE · BSSAHA · VOTRE TABLE · BSSAHA · ",
    empty: "Ajoutez un poisson par personne pour dresser la table",
    none: "Poissons à choisir",
    clear: "Tout retirer",
    send: "Réserver cette table",
    sent: "Réservez ci-dessous ou appelez-nous au 05 37 20 20 37 : votre table vous attend.",
  },
  /** the printed menu as it lies on our tables, shown under the courses (in /public) */
  card: {
    image: "/menu-card.webp", w: 944, h: 1128,
    caption: "La carte, telle qu'elle vous attend sur la table",
  },
};

/** Reviews, set like a list: `with` is the position in DISHES of the plate shown beside it. */
export const REVIEWS = {
  id: "avis",
  eyebrow: "Avis",
  title: "On en parle *encore.*",
  text: "Ce que nos clients retiennent : la fraîcheur du poisson, la générosité et l'accueil de la maison.",
  list: [
    { name: "Fatima L.", stars: 5, with: 4, text: "Le poisson est incroyablement frais et les portions sont généreuses. Le menu à 220 DH est un excellent rapport qualité-prix !" },
    { name: "Ahmed M.", stars: 5, with: 0, text: "Service chaleureux et accueillant. L'atmosphère familiale rend chaque visite spéciale. Hautement recommandé !" },
    { name: "Sara K.", stars: 5, with: 3, text: "Authentique cuisine marocaine de la mer. Les plats sont préparés avec soin et amour. Un vrai régal !" },
  ],
};

export const VISIT = {
  id: "reserver",
  eyebrow: "Réserver",
  title: "Une table pour",
  text: "Nous vous rappelons pour confirmer. À partir de neuf personnes, merci de nous appeler.",
  maxGuests: 8,
  times: ["12:30", "13:00", "13:30", "14:00", "19:00", "19:30", "20:00", "20:30", "21:00", "21:30"],
  /** getDay() numbers of the days the restaurant is closed (5 = Friday) */
  closedDays: [5],
  closedNote: "Le restaurant est fermé le vendredi : choisissez un autre jour.",
  hours: [
    { days: "Samedi au jeudi", open: "12:30 – 22:30" },
    { days: "Vendredi", open: "Fermé" },
    { days: "Ramadan", open: "Fermé" },
  ],
  address: ["34 Avenue Al Alaouiyine", "(Av. Moulay Hassan), Rabat"],
  map: "https://www.google.com/maps/place/Dar+Al+Achab/@34.0213963,-6.8252394,17z/data=!3m1!4b1!4m6!3m5!1s0xda76b502a19d547:0xc8af18a818e37b71!8m2!3d34.0213963!4d-6.8252394!16s%2Fg%2F11jzvdm671",
  /** the Google Maps view shown under the address */
  embed: "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3307.6157683178285!2d-6.827814024682247!3d34.02139627304507!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0xda76b502a19d547%3A0xc8af18a818e37b71!2sDar%20Al%20Achab!5e0!3m2!1sfr!2sma!4v1731780000000!5m2!1sfr!2sma",
  phones: ["05 37 20 20 37", "06 37 20 20 37", "06 37 93 35 02"],
  /** the plate that turns slowly at the edge of this section: a position in DISHES */
  plate: 3,
};

/** Where we are: the address, the phones and a large map, just above the footer. */
export const FIND = {
  id: "trouver",
  eyebrow: "Nous trouver",
  /** words inside *stars* are set in italic and in the accent colour */
  title: "Au cœur de *Rabat.*",
  text: "Sur l'avenue Al Alaouiyine, à deux pas de l'avenue Moulay Hassan. Appelez-nous si vous cherchez votre chemin.",
  directions: "Itinéraire",
};

export const FOOTER = {
  /** the large name at the foot of the page, in Arabic, beside the logo (in /public) */
  mark: "مطعم دار العشاب",
  logo: "/logo-mark.webp",
  /** `icon` is one of the icons drawn in sections.tsx */
  links: [
    { label: "Instagram", icon: "instagram", href: "https://www.instagram.com/dar_al_achab/" },
    { label: "Facebook", icon: "facebook", href: "https://www.facebook.com/DarAlAchab/" },
    { label: "TikTok", icon: "tiktok", href: "https://www.tiktok.com/@dar.al.achab" },
    { label: "Itinéraire", icon: "map", href: VISIT.map },
  ] as { label: string; icon: "instagram" | "facebook" | "tiktok" | "map"; href: string }[],
  small: `© ${new Date().getFullYear()} Restaurant Dar Al Achab · دار العشاب`,
};
