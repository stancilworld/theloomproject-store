// The SAMPLE catalogue the store starts with: products, designers, exhibitions, History
// chapters and News. Everything here is placeholder content to show how the website works:
// edit or delete it in the admin and add the real products, people and stories.
//
// Pictures are renders made for these samples (apps/backend/samples, copied to the uploads
// folder on first setup). Each product has pictures per colour: <handle>-<colour>-<n>.webp.

export type SampleColour = { name: string; hex: string }

export const COLOURS: SampleColour[] = [
  { name: "Saffron", hex: "#e8892b" },
  { name: "Indigo", hex: "#2b3f87" },
  { name: "Natural", hex: "#d9c7a4" },
  { name: "Madder Red", hex: "#b8312f" },
  { name: "Leaf Green", hex: "#3e8e4e" },
  { name: "Ink Black", hex: "#1e1e1e" },
  { name: "Rose", hex: "#e9a6b5" },
  { name: "Haldi Yellow", hex: "#e9b824" },
]

export const MATERIALS = ["Mango Wood", "Sheesham Wood"]

export const CATEGORIES = ["Seating", "Tables", "Beds & Daybeds", "Storage", "Lighting", "Rugs", "Objects"]

export const COLLECTIONS = [
  { title: "Signature Weaves", handle: "signature-weaves" },
  { title: "Everyday Craft", handle: "everyday-craft" },
]

export type SampleProduct = {
  handle: string
  title: string
  // Short line on cards and under the title.
  subtitle: string
  category: string
  collection: string
  designer: string
  year: number
  description: string
  rupees: number
  dollars: number
  // Added to the price for the second material (the hardwood).
  premium_rupees?: number
  premium_dollars?: number
  colours: string[]
  materials: string[]
  // Centimetres and grams.
  length: number
  width: number
  height: number
  weight: number
  material_text: string
  care: string
  make_days: number
  lead_time: string
  assembly: string
  faq: { q: string; a: string }[]
  // How the sample renders were made (render tool only).
  render: { model: string; elevation?: number; azimuth?: number; shadow?: number; palette?: Record<string, string[]> }
}

const CORD_CARE =
  "Brush off dust with a soft brush or vacuum on low. Blot spills straight away with a damp cloth; don't rub. Keep out of strong, direct sun to keep the colour deep. Indoors only."
const WOOD_CARE = "Wipe the wood with a dry, soft cloth. Once or twice a year, a little furniture wax keeps it from drying out."

export const PRODUCTS: SampleProduct[] = [
  {
    handle: "taana-lounge-chair",
    title: "Taana",
    subtitle: "Lounge chair",
    category: "Seating",
    collection: "signature-weaves",
    designer: "loom-studio",
    year: 2026,
    description:
      "<p>A deep, soft lounge chair wound by hand in thick cotton cord, band after band, over a solid sheesham frame. Taana is the warp of a loom: the threads that hold everything else together.</p><p>Each chair takes three days of winding. The cord is dyed in small batches, so every chair has its own depth of colour.</p>",
    rupees: 48500,
    dollars: 720,
    colours: ["Saffron", "Indigo", "Natural"],
    materials: ["Sheesham Wood"],
    length: 86,
    width: 80,
    height: 74,
    weight: 24000,
    material_text: "Hand-wound cotton cord over a sheesham wood frame, high-resilience foam, sheesham feet.",
    care: `${CORD_CARE} ${WOOD_CARE}`,
    make_days: 21,
    lead_time: "Made to order in 3 weeks",
    assembly: "Arrives ready to use.",
    faq: [
      { q: "Is the cord comfortable to sit on?", a: "Yes. The cord is soft, 8 mm cotton wound over foam, so it gives a little like a firm cushion." },
      { q: "Can the cord be replaced?", a: "Yes. Write to us and we re-wind worn or stained bands at our workshop." },
    ],
    render: { model: "taana" },
  },
  {
    handle: "baana-bench",
    title: "Baana",
    subtitle: "Woven bench",
    category: "Seating",
    collection: "everyday-craft",
    designer: "weavers-circle",
    year: 2025,
    description:
      "<p>A long, light bench with a seat woven over and under like cloth on a loom. Baana is the weft: the thread that travels across. Use it at the end of a bed, in a hallway or along a dining table.</p>",
    rupees: 34900,
    dollars: 520,
    premium_rupees: 4000,
    premium_dollars: 60,
    colours: ["Indigo", "Madder Red", "Natural"],
    materials: ["Mango Wood", "Sheesham Wood"],
    length: 150,
    width: 42,
    height: 45,
    weight: 14000,
    material_text: "Solid wood frame with a hand-woven cotton cord seat.",
    care: `${CORD_CARE} ${WOOD_CARE}`,
    make_days: 14,
    lead_time: "Made to order in 2 weeks",
    assembly: "Arrives ready to use.",
    faq: [{ q: "How much weight does it hold?", a: "Two to three adults sitting side by side, up to 250 kg in total." }],
    render: { model: "baana", elevation: 20 },
  },
  {
    handle: "khaat-daybed",
    title: "Khaat",
    subtitle: "Woven daybed",
    category: "Beds & Daybeds",
    collection: "signature-weaves",
    designer: "weavers-circle",
    year: 2025,
    description:
      "<p>The village cot, made for the city: turned sheesham legs, a hand-strung bed in a two-colour diamond weave and a cotton bolster. For an afternoon nap, a guest, or a long book.</p>",
    rupees: 58000,
    dollars: 860,
    colours: ["Madder Red", "Natural", "Ink Black"],
    materials: ["Sheesham Wood"],
    length: 190,
    width: 90,
    height: 42,
    weight: 26000,
    material_text: "Turned solid sheesham frame, hand-strung cotton cord, cotton bolster.",
    care: `${CORD_CARE} ${WOOD_CARE} The cord can be tightened again after a few years of use; ask us how.`,
    make_days: 21,
    lead_time: "Made to order in 3 weeks",
    assembly: "Legs screw in; no tools needed.",
    faq: [{ q: "Is the weave strong enough to sleep on?", a: "Yes. It is strung the way cots have been strung for generations, and holds up to 150 kg." }],
    render: { model: "khaat", elevation: 22 },
  },
  {
    handle: "gola-pouf",
    title: "Gola",
    subtitle: "Coiled pouf",
    category: "Seating",
    collection: "everyday-craft",
    designer: "weavers-circle",
    year: 2026,
    description: "<p>One single rope, almost 120 metres long, coiled and stitched into a soft dome. A seat, a footrest or a side table for a tray of tea.</p>",
    rupees: 12900,
    dollars: 190,
    colours: ["Haldi Yellow", "Rose", "Leaf Green", "Natural"],
    materials: [],
    length: 55,
    width: 55,
    height: 40,
    weight: 6000,
    material_text: "Coiled and hand-stitched cotton rope.",
    care: CORD_CARE,
    make_days: 7,
    lead_time: "Ships in 1 week",
    assembly: "Arrives ready to use.",
    faq: [],
    render: { model: "gola", elevation: 20 },
  },
  {
    handle: "bunai-pendant",
    title: "Bunai",
    subtitle: "Woven pendant lamp",
    category: "Lighting",
    collection: "everyday-craft",
    designer: "lightwork",
    year: 2026,
    description: "<p>A sphere of hand-split cane, woven in crossing rings so the light falls through it in a soft pattern on the walls. Bunai means weaving.</p>",
    rupees: 9800,
    dollars: 150,
    colours: ["Natural", "Ink Black"],
    materials: [],
    length: 48,
    width: 48,
    height: 48,
    weight: 2500,
    material_text: "Hand-woven cane, black fabric cable (1.5 m), ceiling canopy. E27 holder; bulb not included.",
    care: "Dust with a soft, dry brush. Switch off and let the bulb cool before cleaning.",
    make_days: 10,
    lead_time: "Ships in 10 days",
    assembly: "Needs fixing to the ceiling by an electrician.",
    faq: [{ q: "Which bulb should I use?", a: "A warm white LED bulb (2700K), E27 fitting, up to 10 W." }],
    render: { model: "bunai", elevation: 8, shadow: 0 },
  },
  {
    handle: "chakra-rug",
    title: "Chakra",
    subtitle: "Round coiled rug",
    category: "Rugs",
    collection: "signature-weaves",
    designer: "loom-studio",
    year: 2026,
    description: "<p>A two-metre circle of coiled cotton rope in bands of colour, stitched by hand from the centre outwards. Each rug is one continuous spiral.</p>",
    rupees: 27500,
    dollars: 410,
    colours: ["Saffron", "Indigo"],
    materials: [],
    length: 200,
    width: 200,
    height: 2,
    weight: 9000,
    material_text: "Coiled and hand-stitched cotton rope.",
    care: "Vacuum without the beater brush. Turn it a quarter every few months so it wears evenly. Spot-clean only.",
    make_days: 14,
    lead_time: "Made to order in 2 weeks",
    assembly: "Rolls out flat within a day.",
    faq: [],
    render: {
      model: "chakra",
      elevation: 42,
      palette: {
        Saffron: ["#e8892b", "#b8312f", "#e9b824", "#f1e7d0", "#e8892b", "#f1e7d0"],
        Indigo: ["#2b3f87", "#f1e7d0", "#1e1e1e", "#2b3f87", "#e9a6b5", "#f1e7d0"],
      },
    },
  },
  {
    handle: "peti-side-table",
    title: "Peti",
    subtitle: "Woven side table",
    category: "Tables",
    collection: "everyday-craft",
    designer: "woodshop-no-7",
    year: 2025,
    description: "<p>A drum of woven cord with a solid mango wood top. Light enough to carry from the sofa to the bedside.</p>",
    rupees: 14900,
    dollars: 220,
    colours: ["Leaf Green", "Saffron", "Ink Black"],
    materials: ["Mango Wood"],
    length: 45,
    width: 45,
    height: 50,
    weight: 7000,
    material_text: "Solid mango wood top and base, hand-woven cotton cord sides.",
    care: `${CORD_CARE} ${WOOD_CARE} Use a coaster under hot cups.`,
    make_days: 10,
    lead_time: "Ships in 10 days",
    assembly: "Arrives ready to use.",
    faq: [],
    render: { model: "peti" },
  },
  {
    handle: "jharokha-mirror",
    title: "Jharokha",
    subtitle: "Arched floor mirror",
    category: "Objects",
    collection: "signature-weaves",
    designer: "loom-studio",
    year: 2026,
    description: "<p>A tall arched mirror inside a thick frame of wrapped cord, shaped like the window balconies of old havelis. Lean it against a wall or fix it.</p>",
    rupees: 18500,
    dollars: 275,
    colours: ["Rose", "Madder Red", "Natural"],
    materials: [],
    length: 66,
    width: 10,
    height: 116,
    weight: 9000,
    material_text: "Cotton cord wrapped over a plywood frame, 4 mm mirror glass.",
    care: "Clean the glass with a soft cloth and glass cleaner sprayed on the cloth, not on the mirror. Brush the cord to remove dust.",
    make_days: 10,
    lead_time: "Ships in 10 days",
    assembly: "Comes with wall fixings.",
    faq: [],
    render: { model: "jharokha", azimuth: 25 },
  },
  {
    handle: "loop-coat-stand",
    title: "Loop",
    subtitle: "Coat stand",
    category: "Storage",
    collection: "everyday-craft",
    designer: "loom-studio",
    year: 2025,
    description: "<p>A cord-wrapped stand that opens into five loops at the top: for coats, bags, scarves and hats. A small sculpture by the door.</p>",
    rupees: 15800,
    dollars: 235,
    colours: ["Madder Red", "Leaf Green", "Ink Black"],
    materials: [],
    length: 50,
    width: 50,
    height: 176,
    weight: 7500,
    material_text: "Cotton cord wrapped over a steel frame, weighted base.",
    care: CORD_CARE,
    make_days: 10,
    lead_time: "Ships in 10 days",
    assembly: "The pole screws into the base.",
    faq: [],
    render: { model: "loop", elevation: 10 },
  },
  {
    handle: "kursi-armchair",
    title: "Kursi",
    subtitle: "Woven armchair",
    category: "Seating",
    collection: "everyday-craft",
    designer: "woodshop-no-7",
    year: 2025,
    description: "<p>An upright armchair with a solid wood frame and a seat and back woven by hand. Made for long dinners and slow mornings.</p>",
    rupees: 29500,
    dollars: 440,
    premium_rupees: 3500,
    premium_dollars: 50,
    colours: ["Natural", "Indigo"],
    materials: ["Mango Wood", "Sheesham Wood"],
    length: 64,
    width: 62,
    height: 80,
    weight: 9000,
    material_text: "Solid wood frame, hand-woven cotton cord seat and back.",
    care: `${CORD_CARE} ${WOOD_CARE}`,
    make_days: 14,
    lead_time: "Made to order in 2 weeks",
    assembly: "Arrives ready to use.",
    faq: [],
    render: { model: "kursi", azimuth: 32 },
  },
  {
    handle: "tokri-planters",
    title: "Tokri",
    subtitle: "Coiled planters, set of two",
    category: "Objects",
    collection: "everyday-craft",
    designer: "weavers-circle",
    year: 2026,
    description: "<p>Two coiled baskets for plants in their nursery pots, or for blankets, toys and magazines.</p>",
    rupees: 5400,
    dollars: 80,
    colours: ["Natural", "Haldi Yellow", "Indigo"],
    materials: [],
    length: 36,
    width: 36,
    height: 44,
    weight: 1800,
    material_text: "Coiled and hand-stitched cotton rope. Large: 36 × 44 cm; small: 26 × 30 cm.",
    care: `${CORD_CARE} Keep plants in a pot with a saucer inside the basket.`,
    make_days: 5,
    lead_time: "Ships in 5 days",
    assembly: "Arrives ready to use.",
    faq: [],
    render: { model: "tokri" },
  },
  {
    handle: "tala-shelf",
    title: "Tala",
    subtitle: "Open shelf",
    category: "Storage",
    collection: "signature-weaves",
    designer: "loom-studio",
    year: 2026,
    description: "<p>Four solid wood shelves and three woven panels at the back, so books and objects stand against a field of colour.</p>",
    rupees: 42000,
    dollars: 620,
    premium_rupees: 6000,
    premium_dollars: 90,
    colours: ["Natural", "Saffron"],
    materials: ["Mango Wood", "Sheesham Wood"],
    length: 94,
    width: 39,
    height: 160,
    weight: 32000,
    material_text: "Solid wood frame and shelves, hand-woven cotton cord back panels.",
    care: `${WOOD_CARE} ${CORD_CARE}`,
    make_days: 21,
    lead_time: "Made to order in 3 weeks",
    assembly: "Shelves slot in; fix to the wall with the bracket provided.",
    faq: [{ q: "How much can each shelf hold?", a: "Up to 30 kg, spread evenly." }],
    render: { model: "tala", azimuth: 28 },
  },
]

export type SampleDesigner = { handle: string; name: string; role: string; location: string; since: string; bio: string; portrait: string }

export const DESIGNERS: SampleDesigner[] = [
  {
    handle: "loom-studio",
    name: "The Loom Project Studio",
    role: "In-house design studio",
    location: "India",
    since: "2025",
    portrait: "designer-loom-studio.webp",
    bio: "The studio draws every piece at full size before a single cord is cut, then works it out with the weavers and carpenters who make it.\n\n*Sample profile: replace it with your own studio's story in the admin under Studio.*",
  },
  {
    handle: "weavers-circle",
    name: "Weavers' Circle",
    role: "Artisan collective",
    location: "India",
    since: "2025",
    portrait: "designer-weavers-circle.webp",
    bio: "A group of weavers who string cots, coil rope and weave seats by hand, using techniques passed down in their families.\n\n*Sample profile: replace it in the admin under Studio.*",
  },
  {
    handle: "woodshop-no-7",
    name: "Woodshop No. 7",
    role: "Woodworking workshop",
    location: "India",
    since: "2025",
    portrait: "designer-woodshop.webp",
    bio: "Joiners who turn legs, cut frames and finish solid mango and sheesham wood for the woven pieces.\n\n*Sample profile: replace it in the admin under Studio.*",
  },
  {
    handle: "lightwork",
    name: "Lightwork",
    role: "Lighting studio",
    location: "India",
    since: "2026",
    portrait: "designer-lightwork.webp",
    bio: "Splits and weaves cane into lamps that throw patterns of light and shadow.\n\n*Sample profile: replace it in the admin under Studio.*",
  },
]

export type SampleExhibition = { handle: string; title: string; venue: string; city: string; year: number; cover: string; images: string[]; body: string; products: string[] }

export const EXHIBITIONS: SampleExhibition[] = [
  {
    handle: "open-studio-days-2026",
    title: "Open Studio Days",
    venue: "The Loom Project Studio",
    city: "",
    year: 2026,
    cover: "exhibition-open-studio.webp",
    images: ["exhibition-open-studio.webp", "exhibition-open-studio-2.webp"],
    body: "Three days with the workshop doors open: weaving on the looms, winding cord, and the first pieces of the collection on show.\n\n*Sample exhibition: edit or delete it in the admin under Studio.*",
    products: ["taana-lounge-chair", "gola-pouf", "chakra-rug", "bunai-pendant"],
  },
  {
    handle: "woven-rooms-2026",
    title: "Woven Rooms",
    venue: "The Loom Project pop-up",
    city: "",
    year: 2026,
    cover: "exhibition-woven-rooms.webp",
    images: ["exhibition-woven-rooms.webp", "exhibition-woven-rooms-2.webp"],
    body: "A pop-up of furnished rooms, each built around one colour of cord.\n\n*Sample exhibition: edit or delete it in the admin under Studio.*",
    products: ["khaat-daybed", "jharokha-mirror", "tala-shelf", "tokri-planters"],
  },
  {
    handle: "warp-and-weft-2025",
    title: "Warp & Weft",
    venue: "The Loom Project Showroom",
    city: "",
    year: 2025,
    cover: "exhibition-warp-weft.webp",
    images: ["exhibition-warp-weft.webp", "exhibition-warp-weft-2.webp"],
    body: "The first showing of the everyday pieces: benches, chairs, tables and stands, each with its frame drawing beside it.\n\n*Sample exhibition: edit or delete it in the admin under Studio.*",
    products: ["kursi-armchair", "baana-bench", "peti-side-table", "loop-coat-stand"],
  },
]

export type SampleChapter = { handle: string; title: string; eyebrow: string; body: string; images: { file: string; caption: string }[] }

export const CHAPTERS: SampleChapter[] = [
  {
    handle: "what-is-a-loom",
    title: "What is a loom?",
    eyebrow: "The name",
    body: "A loom holds two sets of threads. The warp is stretched tight and stays still; the weft travels across it, over and under, until the threads become cloth. We make furniture the same way: a frame that holds, and a cord that travels.\n\nEvery piece in the collection is woven, wound, coiled or strung by hand.\n\n*Sample chapter: write your own story in the admin under Studio → History.*",
    images: [
      { file: "history-family.webp", caption: "The collection, 2026" },
      { file: "history-weave.webp", caption: "Over and under: a seat in progress" },
    ],
  },
  {
    handle: "made-by-hand",
    title: "Made by hand",
    eyebrow: "The makers",
    body: "Weavers string the seats and beds, rope-makers coil the poufs and rugs, and carpenters turn the legs and cut the frames. A chair passes through several pairs of hands before it leaves the workshop.\n\n*Sample chapter: edit it in the admin under Studio → History.*",
    images: [
      { file: "history-workshop.webp", caption: "Frames waiting for their cord" },
      { file: "history-coil.webp", caption: "A pouf, one rope long" },
    ],
  },
  {
    handle: "colour-is-a-material",
    title: "Colour is a material",
    eyebrow: "The palette",
    body: "Saffron, indigo, madder red, haldi yellow: the cord is dyed in small batches in colours borrowed from spices, markets and festivals. No two batches are quite the same.\n\n*Sample chapter: edit it in the admin under Studio → History.*",
    images: [
      { file: "history-palette.webp", caption: "Cord colours of the first collection" },
      { file: "history-rug.webp", caption: "CHAKRA, from the centre outwards" },
    ],
  },
  {
    handle: "made-to-be-rewoven",
    title: "Made to be re-woven",
    eyebrow: "The promise",
    body: "Cord wears, wood lasts. When a seat sags or a band frays, send it back and we weave it again, so the frame you bought can stay in your home for decades.\n\n*Sample chapter: edit it in the admin under Studio → History.*",
    images: [{ file: "history-repair.webp", caption: "A bench, ready for a new seat" }],
  },
]

export type SampleNews = { handle: string; title: string; topic: string; excerpt: string; cover: string; body_html: string; days_ago: number }

export const NEWS: SampleNews[] = [
  {
    handle: "introducing-the-loom-project",
    title: "Introducing The Loom Project",
    topic: "News",
    excerpt: "Woven furniture, made by hand: the first collection is here.",
    cover: "news-introducing.webp",
    days_ago: 2,
    body_html:
      "<p>The first collection of The Loom Project is online: twelve pieces of furniture, lighting and objects, each one woven, wound, coiled or strung by hand.</p><p><em>Sample article: edit or delete it in the admin under Website → News.</em></p>",
  },
  {
    handle: "how-a-khaat-is-strung",
    title: "How a khaat is strung",
    topic: "Craft",
    excerpt: "From a bare frame to a bed you can sleep on, in one day of weaving.",
    cover: "news-khaat.webp",
    days_ago: 9,
    body_html:
      "<p>A khaat starts as four turned legs and four rails. The weaver ties the cord to one corner and works across the frame, over and under, pulling every pass tight.</p><p><em>Sample article: edit or delete it in the admin under Website → News.</em></p>",
  },
  {
    handle: "caring-for-cord",
    title: "Caring for cord and cane",
    topic: "Care",
    excerpt: "A soft brush, a damp cloth and a little shade keep woven pieces looking new.",
    cover: "news-care.webp",
    days_ago: 16,
    body_html:
      "<p>Woven furniture asks for very little: brush off the dust, blot spills before they soak in, and keep it out of strong sun.</p><p><em>Sample article: edit or delete it in the admin under Website → News.</em></p>",
  },
]

export const slugOf = (s: string) =>
  s
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")

// Product picture file names, in gallery order, for one colour.
export const productImages = (handle: string, colour: string, extra = false) => {
  const base = `${handle}-${slugOf(colour)}`
  return [`${base}-1.webp`, `${base}-2.webp`, ...(extra ? [`${base}-3.webp`] : [])]
}
