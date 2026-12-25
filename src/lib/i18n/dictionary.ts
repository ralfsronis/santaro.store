import type { Locale, Localized } from "./config";

/**
 * Interface strings. Site copy that came from killarary.com lives in site_settings;
 * these are labels for navigation, controls and states. Any key can be overridden
 * per locale from /admin/translations without a deploy.
 */
export const dictionary = {
  "nav.home": { lv: "Sākums", en: "Home" },
  "nav.about": { lv: "Par mani", en: "About me" },
  "nav.gallery": { lv: "Galerija", en: "Gallery" },
  "nav.journal": { lv: "Žurnāls", en: "Journal" },
  "nav.menu": { lv: "Izvēlne", en: "Menu" },
  "nav.close": { lv: "Aizvērt", en: "Close" },
  "nav.skip": { lv: "Pāriet uz saturu", en: "Skip to content" },
  "nav.language": { lv: "Valoda", en: "Language" },

  "home.lensLine": { lv: "Skaties caur ķirsi.", en: "Look through the cherry." },
  "home.insideLine": { lv: "Tagad redzi.", en: "Now you see it." },
  "home.dive": { lv: "Ienirt", en: "Dive in" },
  "home.back": { lv: "Atpakaļ pie ķirša", en: "Back to the cherry" },
  "home.worlds": { lv: "Caur ķirsi", en: "Through the cherry" },
  "home.gallery": { lv: "Galerija", en: "Gallery" },
  "home.about": { lv: "Par mani", en: "About me" },
  "home.dragHint": { lv: "Velc ķirsi ar pirkstu", en: "Drag the cherry with your finger" },
  "home.sceneLabel": {
    lv: "Sākuma aina: stikla ķirsis kā lēca, caur kuru redzama grafiti siena ar uzrakstu Killa Rary.",
    en: "Opening scene: a glass cherry works as a lens onto a graffiti wall painted with the name Killa Rary.",
  },

  "sound.on": { lv: "Skaņa ieslēgta", en: "Sound on" },
  "sound.off": { lv: "Skaņa izslēgta", en: "Sound off" },

  "gallery.title": { lv: "Galerija", en: "Gallery" },
  "gallery.intro": { lv: "Sienas, auto un audekli — kopš sākuma līdz pēdējai bundžai.", en: "Walls, cars and canvas — from the first wall to the last can." },
  "gallery.all": { lv: "Visi", en: "All" },
  "gallery.filterCategory": { lv: "Virsma", en: "Surface" },
  "gallery.filterCollection": { lv: "Kolekcija", en: "Collection" },
  "gallery.filterYear": { lv: "Gads", en: "Year" },
  "gallery.viewExhibition": { lv: "Izstāde", en: "Exhibition" },
  "gallery.viewGrid": { lv: "Režģis", en: "Grid" },
  "gallery.count": { lv: "darbi", en: "works" },
  "gallery.empty": { lv: "Šajā filtrā darbu nav.", en: "No works match this filter." },
  "gallery.reset": { lv: "Notīrīt filtrus", en: "Clear filters" },
  "gallery.open": { lv: "Atvērt pilnekrānā", en: "Open full screen" },
  "gallery.archive": { lv: "Pilns arhīvs Instagram", en: "Full archive on Instagram" },

  "lightbox.close": { lv: "Aizvērt", en: "Close" },
  "lightbox.prev": { lv: "Iepriekšējais darbs", en: "Previous work" },
  "lightbox.next": { lv: "Nākamais darbs", en: "Next work" },
  "lightbox.zoom": { lv: "Tuvināt", en: "Zoom" },
  "lightbox.details": { lv: "Darba lapa", en: "Artwork page" },

  "artwork.year": { lv: "Gads", en: "Year" },
  "artwork.medium": { lv: "Tehnika", en: "Medium" },
  "artwork.dimensions": { lv: "Izmērs", en: "Dimensions" },
  "artwork.location": { lv: "Vieta", en: "Location" },
  "artwork.category": { lv: "Virsma", en: "Surface" },
  "artwork.availability": { lv: "Pieejamība", en: "Availability" },
  "artwork.available": { lv: "Pieejams", en: "Available" },
  "artwork.sold": { lv: "Pārdots", en: "Sold" },
  "artwork.commission": { lv: "Pasūtījums", en: "Commission" },
  "artwork.price": { lv: "Cena", en: "Price" },
  "artwork.story": { lv: "Stāsts", en: "The story" },
  "artwork.process": { lv: "Kā tas tapa", en: "How it was made" },
  "artwork.dm": { lv: "Rakstīt Instagram", en: "DM on Instagram" },
  "artwork.related": { lv: "Vēl no šīs virsmas", en: "More from this surface" },
  "artwork.prev": { lv: "Iepriekšējais", en: "Previous" },
  "artwork.next": { lv: "Nākamais", en: "Next" },
  "artwork.journal": { lv: "Žurnālā par šo darbu", en: "In the journal" },
  "artwork.back": { lv: "Atpakaļ uz galeriju", en: "Back to gallery" },
  "artwork.photos": { lv: "foto", en: "photos" },

  "about.cherryEyebrow": { lv: "Ķirsītis / Paraksts", en: "The Cherry / Signature" },
  "about.qnaEyebrow": { lv: "Par autoru", en: "About the artist" },
  "about.quoteLabel": { lv: "Killa Rary reiz teica", en: "Killa Rary once said" },
  "about.servicesTitle": { lv: "Ko es daru", en: "What I paint" },
  "about.processTitle": { lv: "No ziņas līdz gatavai sienai", en: "From DM to done" },
  "about.processEyebrow": { lv: "Rezervē sienu · Kā tas notiek", en: "Book a wall · How it works" },
  "about.carEyebrow": { lv: "Auto stila sesija", en: "Car style session" },
  "about.mcEyebrow": { lv: "Meistarklase", en: "Masterclass" },
  "about.mcTitle": { lv: "Rezervē meistarklasi", en: "Book a masterclass" },
  "about.surfaces": { lv: "Virsmas", en: "Surfaces" },
  "about.dmCta": { lv: "Raksti @killa.rary", en: "DM @killa.rary" },
  "about.toGallery": { lv: "Uz galeriju", en: "To the gallery" },


  "journal.title": { lv: "Žurnāls", en: "Journal" },
  "journal.intro": { lv: "Stāsti aiz sienām, auto un audekliem.", en: "Stories behind the walls, cars and canvases." },
  "journal.empty": { lv: "Žurnālā vēl nav ierakstu.", en: "No journal entries yet." },
  "journal.read": { lv: "Lasīt", en: "Read" },
  "journal.related": { lv: "Darbi šajā stāstā", en: "Works in this story" },
  "journal.back": { lv: "Visi ieraksti", en: "All entries" },

  "footer.rights": { lv: "Visas tiesības paturētas", en: "All rights reserved" },
  "notFound.title": { lv: "Šī siena ir nokrāsota", en: "This wall got buffed" },
  "notFound.text": { lv: "Lapa, ko meklē, vairs nav šeit.", en: "The page you're after isn't here anymore." },
  "notFound.cta": { lv: "Uz sākumu", en: "Back home" },
} satisfies Record<string, Localized>;

export type DictKey = keyof typeof dictionary;
export type Dict = Record<DictKey, string>;

export function buildDict(locale: Locale, overrides: Record<string, Localized> = {}): Dict {
  const out = {} as Dict;
  for (const key of Object.keys(dictionary) as DictKey[]) {
    out[key] = overrides[key]?.[locale] || dictionary[key][locale];
  }
  return out;
}

/** Runtime pick: only these strings are serialised into client components. */
export function pick<K extends keyof Dict>(dict: Dict, keys: readonly K[]): Pick<Dict, K> {
  return Object.fromEntries(keys.map((k) => [k, dict[k]])) as Pick<Dict, K>;
}
