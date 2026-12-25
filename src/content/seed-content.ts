/**
 * Authentic content imported from https://killarary.com (scraped 2026-12-13).
 *
 * Every string here comes from the original site's HTML or its LV/EN dictionary
 * (assets/source/killarary/site-i18n.json). Nothing biographical, no exhibitions,
 * no prices beyond what the site states. LV alt texts are translations of the
 * site's English alt texts and are flagged for the artist to review.
 *
 * This file IS the site's content (there is no database): edit it, commit, and the
 * next deploy publishes the change. Images are referenced by their key in
 * src/content/image-manifest.json (built by `npm run images`).
 */
import type { Localized } from "@/lib/i18n/config";

export type SeedCategory = { slug: string; name: Localized; sort: number };
export type SeedCollection = { slug: string; name: Localized; description: Localized; sort: number };

export type SeedArtwork = {
  slug: string;
  image: string; // key in image-manifest.json
  category: string;
  collections?: string[];
  title: Localized;
  caption?: Localized; // short line, e.g. "Golden hour"
  description?: Localized;
  story?: Localized;
  process?: Localized;
  location?: Localized;
  year?: number;
  medium?: Localized;
  dimensions?: string;
  availability?: "available" | "sold" | "commission";
  priceNote?: Localized;
  featured?: boolean;
  alt: Localized;
};

export const categories: SeedCategory[] = [
  { slug: "walls", name: { lv: "Sienas", en: "Walls" }, sort: 1 },
  { slug: "cars", name: { lv: "Auto", en: "Cars" }, sort: 2 },
  { slug: "canvas", name: { lv: "Audekli", en: "Canvas" }, sort: 3 },
];

export const collections: SeedCollection[] = [
  {
    slug: "collectors",
    name: { lv: "Kolekcionāriem", en: "Collectors items" },
    description: {
      lv: "Oriģināls — aerosols uz audekla. Viens vienīgs, parakstīts, tieši no manis. Raksti, lai rezervētu.",
      en: "Original spray on canvas. One of one, signed, straight from me. DM to claim.",
    },
    sort: 1,
  },
  {
    slug: "selected",
    name: { lv: "Darbu izlase", en: "Selected walls" },
    description: { lv: "Tikko no sienas", en: "Fresh off the wall" },
    sort: 2,
  },
];

const DM_PRICE: Localized = { lv: "Cenu jautā DM", en: "DM for price" };

export const artworks: SeedArtwork[] = [
  // ——— Canvas / collectors items ———
  {
    slug: "behind-the-fence",
    image: "collect-behind-the-fence",
    category: "canvas",
    collections: ["collectors"],
    title: { lv: "Aiz sieta", en: "Behind the Fence" },
    caption: { lv: "To var ieslodzīt. Apklusināt — ne.", en: "You can cage it. You can't quiet it." },
    story: {
      lv: "Avīzes, metāla siets un metināts tērauds — tēls izlaužas cauri virsrakstiem.",
      en: "Newspaper, chain-link and welded steel — the character claws through the headlines.",
    },
    medium: { lv: "Jauktā tehnika · avīzes, siets, tērauda rāmis", en: "Mixed media · newspaper, mesh, steel frame" },
    dimensions: "100 × 100 cm",
    availability: "available",
    priceNote: DM_PRICE,
    featured: true,
    alt: {
      lv: "Tēls, uzgleznots pāri Latvijas avīžu kolāžai aiz metāla sieta metinātā tērauda rāmī",
      en: "Character painted over Latvian newspaper collage behind chain-link mesh in a welded steel frame",
    },
  },
  {
    slug: "bleed-through",
    image: "collect-bleed-through",
    category: "canvas",
    collections: ["collectors"],
    title: { lv: "Izsitas cauri", en: "Bleed Through" },
    caption: { lv: "Siena patur rētu.", en: "The wall keeps the scar." },
    story: {
      lv: "Gleznots pāri audeklam un sienai — audekls aizceļo, siena patur rētu.",
      en: "Painted across canvas and wall — take the canvas, the wall keeps the scar.",
    },
    medium: { lv: "Aerosols uz audekla", en: "Spray on canvas" },
    dimensions: "90 × 90 cm",
    year: 2024,
    availability: "available",
    priceNote: DM_PRICE,
    featured: true,
    alt: {
      lv: "Varavīksnes krāsu velna audekls, piestiprināts pāri tam pašam sienas gleznojumam",
      en: "Iridescent devil canvas mounted over a matching wall mural",
    },
  },
  {
    slug: "green-devil",
    image: "collect-green-devil",
    category: "canvas",
    collections: ["collectors"],
    title: { lv: "Zaļais velns", en: "Green Devil" },
    caption: { lv: "Griez lēni. Smidzini vienreiz.", en: "Cut slow. Spray once." },
    story: {
      lv: "Ar roku griezts trafarets, uzsmidzināts vienā piegājienā pār fuksijas–zaļo pāreju.",
      en: "Hand-cut stencil, sprayed once over a magenta-to-green fade.",
    },
    medium: { lv: "Trafarets un aerosols uz paneļa", en: "Stencil & spray on panel" },
    dimensions: "70 × 70 cm",
    year: 2025,
    availability: "available",
    priceNote: DM_PRICE,
    alt: { lv: "Zaļš trafareta dēmons uz fuksijas pārejas", en: "Green stencil demon on magenta fade" },
  },
  {
    slug: "blue-bull",
    image: "collect-blue-bull",
    category: "canvas",
    collections: ["collectors"],
    title: { lv: "Zilais bullis", en: "Blue Bull" },
    caption: { lv: "Pirmais, kas nokāpa no sienas.", en: "The first one off the wall." },
    story: {
      lv: "Gleznots Latvijas ziemā, iznests sniegā, tiklīdz nožuva.",
      en: "Painted through a Latvian winter, carried into the snow the moment it dried.",
    },
    process: {
      lv: "Hroma maska, svaigs sniegs, svaigs audekls — es glezno sienas enerģiju tavām mājām.",
      en: "Chrome mask, fresh snow, fresh canvas — I paint wall energy you can hang at home.",
    },
    medium: { lv: "Aerosols uz audekla", en: "Spray on canvas" },
    dimensions: "100 × 100 cm",
    year: 2023,
    availability: "sold",
    featured: true,
    alt: {
      lv: "Killa Rary hroma maskā tur svaigi uzgleznotu zili melnu audeklu sniegā, aiz muguras sienas darbs",
      en: "Killa Rary in a chrome mask holding a freshly painted blue and black canvas in the snow, wall piece behind",
    },
  },
  {
    slug: "eye-of-the-storm",
    image: "collect-eye-of-the-storm",
    category: "canvas",
    collections: ["collectors"],
    title: { lv: "Vētras acs", en: "Eye of the Storm" },
    caption: { lv: "Paej soli atpakaļ — tā skatās.", en: "Step back — it's watching." },
    story: {
      lv: "Tuvumā — savijušies krāsu pavedieni. No tālienes — acs, kas tevi vēro.",
      en: "Up close, tangled colour threads. Step back — the character's eye locks on you.",
    },
    medium: { lv: "Jauktā tehnika · slīpēta tērauda rāmis", en: "Mixed media · brushed steel frame" },
    availability: "available",
    priceNote: DM_PRICE,
    alt: {
      lv: "Tēla acs tuvplānā savijušos krāsu pavedienos, slīpēta tērauda rāmis",
      en: "Close-up of the character's eye in tangled colour threads, brushed steel frame",
    },
  },

  // ——— Walls ———
  {
    slug: "brain-food",
    image: "wall-brain-food",
    category: "walls",
    collections: ["selected"],
    title: { lv: "Smadzeņu barība", en: "Brain food" },
    description: {
      lv: "Es palaidu tirkīza dēmonu vaļā uz betona, dziļi kādā mirušā rūpnīcā.",
      en: "I let a teal demon loose on raw concrete, deep in a dead factory.",
    },
    location: { lv: "Pamesta vieta · Latvija", en: "Abandoned spot · Latvia" },
    year: 2024,
    featured: true,
    alt: {
      lv: "Killa Rary gleznojums pamestā ēkā — tirkīza dēmons ar sarkanām acīm",
      en: "Killa Rary mural in an abandoned building — teal demon character with red eyes",
    },
  },
  {
    slug: "winter-bridge",
    image: "wall-winter-bridge",
    category: "walls",
    title: { lv: "Ziemas tilts", en: "Winter bridge" },
    year: 2026,
    alt: {
      lv: "Tirkīza grafiti tēls zem betona tilta ziemā, priekšā kailie zari",
      en: "Teal graffiti character painted under a concrete bridge in winter, bare branches in front",
    },
  },
  {
    slug: "night-slab",
    image: "wall-abstract-mask",
    category: "walls",
    title: { lv: "Nakts plātne", en: "Night slab" },
    caption: { lv: "Abstrakcija", en: "Abstract mask" },
    alt: {
      lv: "Rozā un sarkana abstrakta grafiti maska uz salauztas betona plātnes naktī",
      en: "Pink and red abstract graffiti mask painted on a broken concrete slab at night",
    },
  },
  {
    slug: "gulbene-pastel",
    image: "wall-gulbene-pastel",
    category: "walls",
    title: { lv: "Gulbene", en: "Gulbene" },
    caption: { lv: "Pastelis", en: "Pastel wrap" },
    location: { lv: "Gulbene", en: "Gulbene" },
    alt: {
      lv: "Pasteļtoņu varavīksnes grafiti tēls uz koka garāžas durvīm sniegā, Gulbenē",
      en: "Pastel rainbow graffiti character painted on a wooden garage door in the snow, Gulbene",
    },
  },
  {
    slug: "green-brick",
    image: "wall-green-brick",
    category: "walls",
    title: { lv: "Zaļie ķieģeļi", en: "Green brick" },
    caption: { lv: "Pamesta ēka", en: "Abandoned" },
    alt: {
      lv: "Zils un zaļš grafiti tēls uz ķieģeļu sienas pamestā ēkā",
      en: "Blue and green graffiti character painted on a brick wall inside an abandoned building",
    },
  },
  {
    slug: "red-devil-among-tags",
    image: "wall-red-devil-tags",
    category: "walls",
    title: { lv: "Sarkanais velns", en: "Red devil" },
    caption: { lv: "Starp tagiem", en: "Among tags" },
    alt: {
      lv: "Sarkanā velna grafiti tēls citu tagu ielenkumā uz raupja apmetuma",
      en: "Red devil graffiti character surrounded by other tags on a rough plaster wall",
    },
  },
  {
    slug: "signed-original",
    image: "wall-red-devil-clean",
    category: "walls",
    title: { lv: "Parakstīts oriģināls", en: "Signed original" },
    year: 2026,
    featured: true,
    alt: {
      lv: "Sarkanā velna grafiti tēls uz baltas ķieģeļu sienas, parakstīts Killa Rary 2026",
      en: "Red devil graffiti character on a white brick wall, signed Killa Rary 2026",
    },
  },
  {
    slug: "forest-slab",
    image: "wall-pink-pig-forest",
    category: "walls",
    title: { lv: "Meža plātne", en: "Forest slab" },
    caption: { lv: "Vakara gaisma", en: "Golden hour" },
    alt: {
      lv: "Rozā cūkas grafiti tēls uz zila zvaigžņota fona, betona plātne mežā saulrietā",
      en: "Pink pig graffiti character on a blue starry background, concrete slab in a forest at sunset",
    },
  },
  {
    slug: "drip-style",
    image: "wall-drip-forest",
    category: "walls",
    title: { lv: "Pilošais stils", en: "Drip style" },
    caption: { lv: "Meža siena", en: "Forest wall" },
    alt: {
      lv: "Pilošs dzeltens, zaļš un rozā grafiti tēls uz betona sienas mežā",
      en: "Dripping yellow, green and pink graffiti character on a concrete wall in the forest",
    },
  },
  {
    slug: "riverside-blue-devil",
    image: "wall-blue-devil-river",
    category: "walls",
    title: { lv: "Krastmala", en: "Riverside" },
    caption: { lv: "Zilais velns", en: "Blue devil" },
    alt: {
      lv: "Zilā velna grafiti tēls ar sarkaniem ragiem uz sienas upes krastā, aiz muguras koki",
      en: "Blue devil graffiti character with red horns on a riverside wall, trees behind",
    },
  },
  {
    slug: "killa-tag",
    image: "wall-killa-tag",
    category: "walls",
    title: { lv: "Tags", en: "Tag" },
    caption: { lv: "Killa", en: "Killa" },
    alt: {
      lv: "Zils 'KILLA' grafiti burtu tags, uzsmidzināts pāri daudzslāņu sienai",
      en: "Blue 'KILLA' graffiti lettering tag sprayed over a heavily layered wall",
    },
  },
  {
    slug: "underpass-rainbow-drip",
    image: "wall-tunnel-rainbow",
    category: "walls",
    title: { lv: "Pazemes eja", en: "Underpass" },
    caption: { lv: "Varavīksne", en: "Rainbow drip" },
    featured: true,
    alt: {
      lv: "Varavīksnes krāsu pilošas sejas gleznojums gājēju tunelī",
      en: "Rainbow-coloured dripping graffiti face mural painted in an underpass tunnel",
    },
  },

  // ——— Cars ———
  {
    slug: "go-hard",
    image: "wall-bmw-hood",
    category: "cars",
    collections: ["selected"],
    title: { lv: "Go hard!", en: "Go hard!" },
    caption: { lv: "BMW E36 · Go Hard pārsegs", en: "BMW E36 · Go Hard hood" },
    description: {
      lv: "Es uzsmidzināju niknu zilu bulli uz BMW pārsega — grafiti šosejas ātrumā.",
      en: "I sprayed a snarling blue bull on a BMW hood — graffiti that does highway speeds.",
    },
    location: { lv: "Motora pārsegs · BMW E36", en: "Custom hood · BMW E36" },
    featured: true,
    alt: {
      lv: "BMW E36 ar Killa Rary tēlu uz paceltā motora pārsega, naktī",
      en: "BMW E36 with a custom Killa Rary character painted on the raised hood, at night",
    },
  },
  {
    slug: "audi-airdome",
    image: "car-audi-airdome",
    category: "cars",
    title: { lv: "Audi", en: "Audi" },
    caption: { lv: "Airdome", en: "Airdome" },
    location: { lv: "Rīga", en: "Rīga" },
    alt: {
      lv: "Zils Audi ar individuāliem 'Airdome' grafiti burtiem un tēliem, novietots ārā Rīgā",
      en: "Blue Audi wrapped in custom 'Airdome' graffiti lettering and characters, parked outdoors in Rīga",
    },
  },
  {
    slug: "vw-golf-gribtrip",
    image: "car-vw-golf-gribtrip",
    category: "cars",
    title: { lv: "VW Golf", en: "VW Golf" },
    caption: { lv: "Gribtrip", en: "Gribtrip" },
    alt: {
      lv: "VW Golf ar zilām liesmām aerogrāfijā un treknu 'Gribtrip' grafiti logo drifta pasākumā",
      en: "VW Golf airbrushed with blue flame graphics and a bold 'Gribtrip' graffiti logo at a drift event",
    },
  },
  {
    slug: "bmw-e30-drift-livery",
    image: "car-bmw-e30-drift",
    category: "cars",
    title: { lv: "BMW E30", en: "BMW E30" },
    caption: { lv: "Drifta apdare", en: "Drift livery" },
    alt: {
      lv: "BMW E30 drifta auto ar krāsainu grafiti virsbūvi, lukturi spīd sarkanā pūļa priekšā",
      en: "BMW E30 drift car with colourful graffiti bodywork, headlights glowing red in front of a crowd",
    },
  },
  {
    slug: "bmw-e30-cartoon-wrap",
    image: "car-bmw-e30-cartoon",
    category: "cars",
    title: { lv: "BMW E30", en: "BMW E30" },
    caption: { lv: "Multfilmu apdare", en: "Cartoon wrap" },
    alt: {
      lv: "BMW E30 ar aerogrāfijā zīmētiem multfilmu tēliem pāri grafiti zebras rakstam",
      en: "BMW E30 airbrushed with cartoon characters over a graffiti zebra pattern",
    },
  },
  {
    slug: "bmw-wagon-latvian-side",
    image: "car-latvian-side-wagon",
    category: "cars",
    title: { lv: "BMW universālis", en: "BMW wagon" },
    caption: { lv: "Latvian Side", en: "Latvian Side" },
    alt: {
      lv: "BMW universālis violetā un rozā 'Latvian Side' grafiti, fotografēts naktī ar īpašnieku uz jumta",
      en: "BMW wagon painted in purple and pink 'Latvian Side' graffiti, photographed at night with the owner on the roof",
    },
  },
];

/** Site-wide copy, editable in /admin/settings. Values from killarary.com. */
export const siteSettings = {
  artistName: "Killa Rary",
  handle: "killa.rary",
  instagramUrl: "https://www.instagram.com/killa.rary/",
  dmUrl: "https://ig.me/m/killa.rary",
  email: "",
  location: { lv: "Rīga, Latvija", en: "Rīga, Latvia" },
  role: { lv: "Grafiti mākslinieks · Rīga, Latvija", en: "Graffiti artist · Rīga, Latvia" },
  heroTag: {
    lv: "Māksla ir mana meditācija. Es medīju pamestas vietas un atstāju tās skaļākas, nekā atradu.",
    en: "Art is my meditation. I hunt abandoned places and leave them louder than I found them.",
  },
  heroSub: {
    lv: "Divpadsmit gadi uz sienām, auto, audekliem visā Latvijā.",
    en: "Twelve years deep on walls, cars, canvas across Latvia.",
  },
  surfacesLine: {
    lv: "Vienkārši. Ja ir prasme — man tā ir.",
    en: "It's simple. If you've got the skill — and I do.",
  },
  aboutTitle: { lv: "Mazs motoriņš", en: "A small motor" },
  qna: [
    {
      q: { lv: "Kam man patīk būt?", en: "Who do I like being?" },
      a: {
        lv: "Man patīk būt māksliniekam no Gulbenes, kurš savā izpausmes formā, kapitāli izpaužoties, parāda to, ka apzīmēt visas iespējamās vietas ir iespējams. Lai vai kas – ādas jaka, apakšveļa vai Maserati.",
        en: "I like being an artist from Gulbene — one whose way of expressing himself, going all in, proves that every possible surface can be tagged. Whatever it is: a leather jacket, underwear, or a Maserati.",
      },
    },
    {
      q: { lv: "Ko es zīmēju?", en: "What do I draw?" },
      a: {
        lv: "Cenšos attīstīt savu vīziju. Tā paredz zīmēt Ķirsīti - oriģinālo tēlu, bet kad šis process apnīk, tad ķeros klāt kam jaunam.",
        en: "I'm working on developing my vision. Right now that means drawing the Cherry — my original character — and when that gets old, I move on to something new.",
      },
    },
    {
      q: { lv: "Kur?", en: "Where?" },
      a: {
        lv: "Sākumu sākums meklējams Ziepniekkalnā uz sienām, bet šobrīd izmantoju dotās iespējas ārpus tā.",
        en: "It all started on walls in Ziepniekkalns. These days I take whatever chances come my way, wherever they are.",
      },
    },
    {
      q: { lv: "Kad?", en: "When?" },
      a: {
        lv: "Pirmais darbs tapa pirms divpadsmit gadiem. Ar mašīnu krāsām uz vecas betona sētas uzzīmēju sava mīļākā mākslinieka tēlu.",
        en: "My first piece happened twelve years ago. I used car paint to spray my favourite artist's character onto an old concrete fence.",
      },
    },
    {
      q: { lv: "Uz kā es zīmēju?", en: "What do I paint on?" },
      a: {
        lv: "Sienām, mašīnām, audekla, papīra un žogiem. Visu var apzīmēt.",
        en: "Walls, cars, canvas, paper, fences. Anything can be tagged.",
      },
    },
    {
      q: { lv: "Kāpēc es zīmēju", en: "Why do I draw" },
      a: {
        lv: "Pieskaroties baloniņa uzgalim mani pārņem pasaulē labākā sajūta. Zīmēt! Man patīk un es daru. Citu viedoklis ir visai plaša mēroga viedokļu apkopojums. Ja vai precīzāk sakot, kad cilvēks redz manu zīmējumu tajā sarosās kāda sajūta un tieši tas ir tas, kas man patīk. Man patīk Just! Es labprāt zīmētu profesionāli, kas nozīmē to, ka saņemu naudu par to. Katrā gadījumā es tāpat turpinu apzīmēt mājas, sienas un mašīnas. Maksā vai nē es tāpat apzīmēšu tevi, tavu draudzeni un viņas mašīnu! Iziet no dažādām situācijām, paliekot neitrālā saiknē ar apkārt esošo sabiedrību ir mans talants un to var mazliet apskatīt! Kad zīmējumu izdzēš – tā vairs nav! Tas ir tas \"STILS\" aka Graffiti.",
        en: "The second I touch the cap to the can, I get the best feeling in the world. Drawing! I like it, so I do it. What other people think is its own huge spread of opinions. Or more precisely — when someone sees my work and it stirs some kind of feeling in them, that's exactly what I like. I like to just feel it! I'd love to draw professionally, meaning get paid for it. Either way, I'm still going to keep tagging houses, walls and cars. Paid or not, I'll still tag you, your girlfriend, and her car! Talking my way out of situations while staying on neutral terms with the people around me is my talent, and you can see a little of it right here. Once a piece gets painted over — it's gone. That's the \"STYLE,\" a.k.a. Graffiti.",
      },
    },
    {
      q: { lv: "Cik bieži?", en: "How often?" },
      a: {
        lv: "Vados pēc sava iekšējā pulksteņa un radu to, kas nāk no sirds.",
        en: "I go by my own internal clock, and I make what comes from the heart.",
      },
    },
  ],
  quote: {
    text: {
      lv: "Visi mēģina būt ārpus rāmjiem — bet lai mākslu pārdotu, to jāprot arī ierāmēt.",
      en: "Everyone tries to be outside the frame — but to sell art, you also have to know how to frame it.",
    },
    source: { lv: "Straume fests", en: "Straume fest" },
  },
  facts: [
    { value: "12+", label: { lv: "Gadi uz sienām", en: "Years on walls" } },
    { value: "LV", label: { lv: "Bāzēts Latvijā, glezno visur", en: "Based in Latvia, paints anywhere" } },
    { value: "1", label: { lv: "Paraksta tēls uz katra darba", en: "Signature character on every piece" } },
    { value: "∞", label: { lv: "Izlūkotas pamestas vietas", en: "Abandoned places scouted" } },
  ],
  cherry: {
    title: { lv: "Ķirsītis uz kūkas", en: "The cherry on the cake" },
    text: {
      lv: "Mans paraksta tēls, katrai sienai savā izpildījumā — ieraugi ķirsīti, un zini, ka es te biju.",
      en: "My signature character, remixed for every wall — spot the cherry, and you know I was here.",
    },
  },
  services: [
    { slug: "murals", title: { lv: "Murāļi un fasādes", en: "Murals & facades" }, detail: { lv: "ārsienas, jebkurš mērogs", en: "exterior walls, any scale" } },
    { slug: "interior", title: { lv: "Interjera darbi", en: "Interior pieces" }, detail: { lv: "biroji, bāri, guļamistabas", en: "offices, bars, bedrooms" } },
    { slug: "live", title: { lv: "Gleznošana dzīvajā", en: "Live painting" }, detail: { lv: "festivāli un pasākumi", en: "festivals & events" } },
    { slug: "canvas", title: { lv: "Audekli un pasūtījumi", en: "Canvas & commissions" }, detail: { lv: "māksla, ko var paņemt līdzi", en: "art you can move house with" } },
    { slug: "apparel", title: { lv: "Apģērbs", en: "Clothing & apparel" }, detail: { lv: "jakas, džinsa audums, individuāli darbi", en: "jackets, denim, custom pieces" } },
  ],
  process: [
    { title: { lv: "Atsūti sienu", en: "Send the wall" }, text: { lv: "Atsūti man foto, aptuveno izmēru un vietu.", en: "Send me a photo, rough size, and where it lives." } },
    { title: { lv: "Skice un cena", en: "Sketch & price" }, text: { lv: "Es atbildēšu ar skices virzienu un skaidru cenu.", en: "I'll come back with a sketch direction and a clear quote." } },
    { title: { lv: "Krāsošanas diena", en: "Paint day" }, text: { lv: "Datums fiksēts — es pabeidzu dienā vai divās.", en: "Date locked, cans packed — I'm done in a day or two." } },
    { title: { lv: "Ķirsītis", en: "The cherry" }, text: { lv: "Es nobeidzu ar ķirsīti virsū. Foto klāt.", en: "I finish with the cherry on top. Final photos included." } },
  ],
  processTag: { lv: "Un tad tā ir tava uz visiem laikiem.", en: "Then it's yours forever." },
  carSession: {
    title: { lv: "Zīmējums tava auto stilam", en: "A drawing for your car's style" },
    text: {
      lv: "Pasūti sesiju, un es uzzīmēšu individuālu dizainu tieši tavam auto — tava būve, tavas krāsas, tava noskaņa. Zīmējums paliek tev; stils ir tavs.",
      en: "Order a session and I'll draw a custom design made for your car — your build, your colours, your vibe. You get the drawing; the style is yours.",
    },
    steps: [
      { lv: "Samaksā €30, lai rezervētu sesiju, un atsūti man sava auto foto.", en: "Pay €30 to book the session and DM me photos of your car." },
      { lv: "Es uzzīmēju vienreizēju dizainu manā stilā, pielāgotu tavam auto.", en: "I draw a one-off design in my style, fitted to your car." },
      { lv: "Gribi, lai uzkrāsoju pa īstam? Es pateikšu, cik tas maksās.", en: "Want it painted for real? I'll tell you what that costs." },
    ],
    price: "€30",
    priceSub: { lv: "par dizaina sesiju", en: "per design session" },
    note: {
      lv: "Īstā auto krāsošana tiek cenota katram projektam atsevišķi — Killa Rary pateiks cenu pēc sesijas.",
      en: "Painting the real car is priced per project — Killa Rary will tell you how much after the session.",
    },
  },
  masterclass: {
    title: { lv: "Uzgleznē tēlu no sākuma līdz galam", en: "Paint a character, start to finish" },
    sub: {
      lv: "Viens pret vienu vai mazā grupā — iemācies bundžas, uzgaļus un tēlu tieši no manis.",
      en: "One-on-one or small group — learn cans, caps and character straight from me.",
    },
    text: {
      lv: "Praktiska nodarbība — skice, bundžas kontrole, krāsa, aizpildījums un kontūra. Tu aizej ar pats savu darbu.",
      en: "A hands-on session — sketch, can control, colour, fill and outline. You leave with a piece you painted yourself.",
    },
    steps: [
      { lv: "Rezervē savu laiku un pastāsti par savu pieredzes līmeni.", en: "Book your slot and tell me your experience level." },
      { lv: "Tiekamies Rīgā (vai tavā pilsētā, pēc vienošanās) un gleznojam kopā.", en: "We meet in Rīga (or your city, by arrangement) and paint together." },
      { lv: "Tu aizej ar savu darbu un apgūtiem pamatiem.", en: "You walk away with your own piece and the basics locked in." },
    ],
    note: { lv: "Grupas, nodarbības bērniem un vizītes studijā — vienkārši jautā.", en: "Groups, kids' sessions and studio visits — just ask." },
  },
  shipping: { lv: "Sūtām no Rīgas · Uz visu pasauli pēc pieprasījuma", en: "Ships from Rīga · Worldwide on request" },
  footerTag: { lv: "Sienas. Auto. Audekli. Joprojām vienkārši.", en: "Walls. Cars. Canvas. Still simple." },
  seo: {
    title: { lv: "Killa Rary — grafiti mākslinieks, Rīga", en: "Killa Rary — Graffiti Artist, Rīga, Latvia" },
    description: {
      lv: "Killa Rary — aktīvs ielu mākslinieks un grafiti gleznotājs Latvijā. Sienas, auto, audekli — jebkura virsma, jebkurš izmērs.",
      en: "Killa Rary (Yes Name) — active street artist and graffiti painter based in Latvia. Murals, festival battles, and public projects like a youth-focused library mural in Gulbene.",
    },
  },
};

export type SiteSettings = typeof siteSettings;
