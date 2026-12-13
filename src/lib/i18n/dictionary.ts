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
  "nav.contact": { lv: "Pasūtīt darbu", en: "Commission" },
  "nav.menu": { lv: "Izvēlne", en: "Menu" },
  "nav.close": { lv: "Aizvērt", en: "Close" },
  "nav.skip": { lv: "Pāriet uz saturu", en: "Skip to content" },
  "nav.language": { lv: "Valoda", en: "Language" },

  "home.hint": { lv: "Izvēlies ķirsi", en: "Pick a cherry" },
  "home.hintTouch": { lv: "Pieskaries ķirsim", en: "Tap a cherry" },
  "home.world": { lv: "Par mani", en: "About me" },
  "home.worldSub": { lv: "Pasaule, stāsts, pakalpojumi", en: "World, story, services" },
  "home.character": { lv: "Galerija", en: "Gallery" },
  "home.characterSub": { lv: "Sienas, auto, audekli", en: "Walls, cars, canvas" },
  "home.altNav": { lv: "Galvenās sadaļas", en: "Main sections" },
  "home.sceneLabel": {
    lv: "Interaktīva 3D aina: divi ķirši. Kreisais ir Zeme un ved uz sadaļu Par mani, labais ir Ķirsītis un ved uz galeriju.",
    en: "Interactive 3D scene: two cherries. The left one is planet Earth and leads to About me, the right one is the Cherry character and leads to the gallery.",
  },
  "home.gyro": { lv: "Ieslēgt kustību sensoru", en: "Enable motion tilt" },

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
  "artwork.enquire": { lv: "Jautāt par šo darbu", en: "Ask about this work" },
  "artwork.enquireSold": { lv: "Pārdots — pajautā par līdzīgu", en: "Sold — ask for similar" },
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
  "about.contactTitle": { lv: "Pasūti darbu", en: "Commission a piece" },
  "about.contactSub": {
    lv: "Pastāsti par sienu, auto vai audeklu. Atbilde nāks uz tavu e-pastu — vai raksti uzreiz Instagram.",
    en: "Tell me about the wall, the car or the canvas. The answer comes to your e-mail — or DM me straight away.",
  },
  "about.dmCta": { lv: "Raksti @killa.rary", en: "DM @killa.rary" },
  "about.instagram": { lv: "Instagram profils", en: "Instagram profile" },
  "about.toGallery": { lv: "Uz galeriju", en: "To the gallery" },

  "form.name": { lv: "Vārds", en: "Name" },
  "form.email": { lv: "E-pasts", en: "E-mail" },
  "form.type": { lv: "Projekta veids", en: "Project type" },
  "form.message": { lv: "Apraksts", en: "Project description" },
  "form.messageHint": { lv: "Vieta, izmērs, termiņš, noskaņa", en: "Location, size, timing, mood" },
  "form.budget": { lv: "Budžets (nav obligāts)", en: "Budget (optional)" },
  "form.attachment": { lv: "Pielikums (nav obligāts)", en: "Attachment (optional)" },
  "form.attachmentHint": { lv: "Sienas vai auto foto · JPG, PNG, WebP, PDF · līdz 10 MB", en: "Photo of the wall or car · JPG, PNG, WebP, PDF · up to 10 MB" },
  "form.clear": { lv: "Notīrīt", en: "Clear" },
  "form.consent": {
    lv: "Piekrītu, ka mani dati tiek izmantoti tikai, lai atbildētu uz šo pieprasījumu.",
    en: "I agree my details are used only to reply to this enquiry.",
  },
  "form.submit": { lv: "Sūtīt", en: "Send" },
  "form.sending": { lv: "Sūta…", en: "Sending…" },
  "form.sent": { lv: "Nosūtīts", en: "Sent" },
  "form.success": { lv: "Paldies. Ziņa ir pie manis — atbildēšu uz tavu e-pastu.", en: "Thanks. Your message is with me — I'll reply to your e-mail." },
  "form.error": { lv: "Neizdevās nosūtīt. Pamēģini vēlreiz vai raksti Instagram.", en: "Couldn't send. Try again or DM me on Instagram." },
  "form.rateLimited": { lv: "Pārāk daudz mēģinājumu. Pamēģini vēlāk.", en: "Too many attempts. Try again later." },
  "form.err.name": { lv: "Ieraksti savu vārdu", en: "Enter your name" },
  "form.err.email": { lv: "Ieraksti derīgu e-pastu", en: "Enter a valid e-mail" },
  "form.err.type": { lv: "Izvēlies projekta veidu", en: "Choose a project type" },
  "form.err.message": { lv: "Pastāsti vairāk — vismaz 10 rakstzīmes", en: "Tell me more — at least 10 characters" },
  "form.err.consent": { lv: "Nepieciešama piekrišana", en: "Consent is required" },
  "form.err.file": { lv: "Fails par lielu vai neatbalstīts formāts", en: "File too large or unsupported type" },
  "form.type.mural": { lv: "Murālis / fasāde", en: "Mural / facade" },
  "form.type.interior": { lv: "Interjera darbs", en: "Interior piece" },
  "form.type.live": { lv: "Gleznošana dzīvajā", en: "Live painting" },
  "form.type.canvas": { lv: "Audekls / pasūtījums", en: "Canvas / commission" },
  "form.type.apparel": { lv: "Apģērbs", en: "Clothing & apparel" },
  "form.type.car": { lv: "Auto", en: "Car" },
  "form.type.masterclass": { lv: "Meistarklase", en: "Masterclass" },
  "form.type.other": { lv: "Cits", en: "Other" },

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
