/**
 * Foundational recipe book — six generic reference builds so a fresh install
 * has somewhere to start instead of a blank page.
 *
 * These are deliberately plain "baseline" versions of six widely-brewed styles,
 * not anyone's signature recipe. Each one is a 5 gal / 19 L all-grain batch —
 * the US homebrew standard — so it fits the widest range of equipment.
 *
 * ## What is measured vs. what is estimated
 *
 * Grain bills, hop weights, timings, mash steps and yeast attenuation ranges are
 * *recipe design* — they are what they are, and they are stated here exactly.
 * The gravity / bitterness / colour a recipe actually hits is NOT a property of
 * the recipe: it is a property of the recipe **times your system**. Every number
 * quoted in the notes below was computed by `calculateRecipe()` against the
 * shipped default profile (72 % brewhouse efficiency, 1.0 L/hr boil-off, 2.0 L
 * kettle dead space). Change any of those and the numbers move.
 *
 * > These recipes carry no `targets` block on purpose. Targets are derived from
 * > YOUR equipment profile, and a frozen target copied from someone else's
 * > system is exactly the kind of wrong number an accuracy check must not be
 * > built on. Calibrate your profile, let the app compute the targets.
 *
 * The style-range checks live in `tests/unit/brewing/defaults-recipe-book.test.ts`,
 * which pins the computed OG / FG / ABV / IBU / SRM as regression values and
 * asserts each recipe lands inside its BJCP 2021 vital statistics.
 */
import { B40PRO_PROFILE_ID } from '@/lib/brewing/defaults/b40pro'
import { EXTRACT_5GAL_STOCKPOT_PROFILE_ID } from '@/lib/brewing/defaults/systems'
import type { Recipe } from '@/lib/brewing/types/recipe'
import type { FermentableUse, HopUse, MashStep, YeastUse } from '@/lib/brewing/types/recipe-parts'

const SEED_STAMP = '2024-01-01T00:00:00.000Z'

/** 5 US gal into the fermenter. */
const BATCH_L = 19

// ---------------------------------------------------------------------------
// Stable IDs
// ---------------------------------------------------------------------------

/**
 * Recipe IDs. Stable so re-running the seed is idempotent and a user who
 * deletes one keeps it deleted (see the tombstone check in `seed.ts`).
 */
export const BASELINE_AMERICAN_IPA_ID = 'bee1b00c-0001-4000-8000-000000000001'
export const BASELINE_AMERICAN_PALE_ALE_ID = 'bee1b00c-0001-4000-8000-000000000002'
export const BASELINE_GERMAN_PILS_ID = 'bee1b00c-0001-4000-8000-000000000003'
export const BASELINE_IRISH_STOUT_ID = 'bee1b00c-0001-4000-8000-000000000004'
export const BASELINE_WEISSBIER_ID = 'bee1b00c-0001-4000-8000-000000000005'
export const BASELINE_BLONDE_ALE_ID = 'bee1b00c-0001-4000-8000-000000000006'
export const BASELINE_EXTRACT_PALE_ALE_ID = 'bee1b00c-0001-4000-8000-000000000007'

export const RECIPE_BOOK_RECIPE_IDS = [
  BASELINE_AMERICAN_IPA_ID,
  BASELINE_AMERICAN_PALE_ALE_ID,
  BASELINE_GERMAN_PILS_ID,
  BASELINE_IRISH_STOUT_ID,
  BASELINE_WEISSBIER_ID,
  BASELINE_BLONDE_ALE_ID,
  BASELINE_EXTRACT_PALE_ALE_ID,
] as const

/**
 * Ingredient catalog IDs. One ID per distinct *ingredient*, deliberately reused
 * across recipes and across multiple additions of the same hop — an
 * `ingredientId` is a catalog reference, so minting a fresh one per addition
 * would fragment the same malt into six unrelated pantry items.
 */
export const RECIPE_BOOK_FERMENTABLE_IDS = {
  pale2Row: 'bee1b00c-0002-4000-8000-000000000001',
  paleAleMalt: 'bee1b00c-0002-4000-8000-000000000002',
  pilsnerMalt: 'bee1b00c-0002-4000-8000-000000000003',
  wheatMalt: 'bee1b00c-0002-4000-8000-000000000004',
  munichLight: 'bee1b00c-0002-4000-8000-000000000005',
  crystal40: 'bee1b00c-0002-4000-8000-000000000006',
  carapils: 'bee1b00c-0002-4000-8000-000000000007',
  flakedBarley: 'bee1b00c-0002-4000-8000-000000000008',
  roastedBarley: 'bee1b00c-0002-4000-8000-000000000009',
  paleDME: 'bee1b00c-0002-4000-8000-000000000010',
} as const

export const RECIPE_BOOK_HOP_IDS = {
  magnum: 'bee1b00c-0003-4000-8000-000000000001',
  centennial: 'bee1b00c-0003-4000-8000-000000000002',
  cascade: 'bee1b00c-0003-4000-8000-000000000003',
  citra: 'bee1b00c-0003-4000-8000-000000000004',
  hallertauMittelfrueh: 'bee1b00c-0003-4000-8000-000000000005',
  eastKentGoldings: 'bee1b00c-0003-4000-8000-000000000006',
  willamette: 'bee1b00c-0003-4000-8000-000000000007',
} as const

export const RECIPE_BOOK_YEAST_IDS = {
  safaleUS05: 'bee1b00c-0004-4000-8000-000000000001',
  wlp830GermanLager: 'bee1b00c-0004-4000-8000-000000000002',
  wlp300Hefeweizen: 'bee1b00c-0004-4000-8000-000000000003',
} as const

// ---------------------------------------------------------------------------
// Ingredient snapshots
//
// A recipe stores a SNAPSHOT of each ingredient's numbers so a saved recipe
// never drifts when a catalog entry is edited. Declaring the snapshots once
// here keeps PPG / colour / alpha consistent across the book — the numbers
// themselves are maltster/supplier typicals, not lab certificates for a
// specific lot. Substitute freely; edit the snapshot when you do.
// ---------------------------------------------------------------------------

type FermentableSnapshot = FermentableUse['snapshot']
type HopSnapshot = HopUse['snapshot']
type YeastSnapshot = YeastUse['snapshot']

const FERMENTABLE: Record<keyof typeof RECIPE_BOOK_FERMENTABLE_IDS, FermentableSnapshot> = {
  pale2Row: { name: 'Pale Malt (2-Row)', type: 'base', ppg: 37, color_L: 1.8 },
  paleAleMalt: { name: 'Pale Ale Malt (Maris Otter)', type: 'base', ppg: 37, color_L: 3 },
  pilsnerMalt: { name: 'Pilsner Malt', type: 'base', ppg: 37, color_L: 1.6 },
  wheatMalt: { name: 'Wheat Malt (White)', type: 'base', ppg: 39, color_L: 2 },
  munichLight: { name: 'Munich Malt (Light)', type: 'base', ppg: 37, color_L: 9 },
  crystal40: { name: 'Crystal Malt 40 °L', type: 'specialty', ppg: 34, color_L: 40 },
  carapils: { name: 'Carapils / Dextrine Malt', type: 'specialty', ppg: 33, color_L: 1.5 },
  flakedBarley: { name: 'Flaked Barley', type: 'adjunct', ppg: 32, color_L: 2.2 },
  roastedBarley: { name: 'Roasted Barley', type: 'specialty', ppg: 25, color_L: 450 },
  paleDME: { name: 'Pale Dry Malt Extract', type: 'extract', ppg: 44, color_L: 4 },
}

/**
 * Crystal 40 as it behaves when STEEPED rather than mashed.
 *
 * Same malt, same catalogue ID, same pantry item — a different measurement of
 * it. A 30 min steep recovers roughly 35 % of a grain's mash potential, so the
 * snapshot carries 34 ppg × 0.35 ≈ 12 ppg.
 *
 * Why not enter it as a `mash` addition and let the profile's efficiency do the
 * discounting? Because the engine has no "steeping" concept: any `mash`
 * fermentable makes extract-yield accuracy applicable, and it then infers your mash efficiency by
 * subtracting the extract's fixed contribution from your measured gravity. On a
 * 2.7 kg DME batch the remainder attributable to a 0.25 kg steep is ~2 % of the
 * reading, so a ±0.001 hydrometer error swings the computed efficiency by ~25
 * percentage points against a 1.5 pp dead band — an unwinnable coin toss.
 *
 * Putting the discount in the snapshot costs no accuracy — 35 % of 34 ppg IS
 * 12 ppg, the same product either way — and it leaves extract yield correctly
 * not-applicable, so an extract entry scores on fermentation and volume, the
 * two things an extract brewer actually controls. (The extract profile's own
 * efficiency field is a partial-mash figure, not a steeping one, so routing the
 * steep through it would misstate the OG target too.) Asserted in the test.
 */
const CRYSTAL_40_STEEPED: FermentableSnapshot = {
  ...FERMENTABLE.crystal40,
  ppg: 12,
}

const HOP: Record<keyof typeof RECIPE_BOOK_HOP_IDS, HopSnapshot> = {
  magnum: { name: 'Magnum', alphaAcid_pct: 12, form: 'pellet' },
  centennial: { name: 'Centennial', alphaAcid_pct: 10, form: 'pellet' },
  cascade: { name: 'Cascade', alphaAcid_pct: 5.5, form: 'pellet' },
  citra: { name: 'Citra', alphaAcid_pct: 12, form: 'pellet' },
  hallertauMittelfrueh: { name: 'Hallertauer Mittelfrüh', alphaAcid_pct: 4, form: 'pellet' },
  eastKentGoldings: { name: 'East Kent Goldings', alphaAcid_pct: 5, form: 'pellet' },
  willamette: { name: 'Willamette', alphaAcid_pct: 5, form: 'pellet' },
}

const YEAST: Record<keyof typeof RECIPE_BOOK_YEAST_IDS, YeastSnapshot> = {
  // Fermentis publishes 78–82 % apparent attenuation for SafAle US-05.
  safaleUS05: {
    name: 'Fermentis SafAle US-05',
    attenuation_min_pct: 78,
    attenuation_max_pct: 82,
    form: 'dry',
  },
  // White Labs publishes 74–79 % for WLP830.
  wlp830GermanLager: {
    name: 'White Labs WLP830 German Lager',
    attenuation_min_pct: 74,
    attenuation_max_pct: 79,
    form: 'liquid',
  },
  // White Labs publishes 72–76 % for WLP300.
  wlp300Hefeweizen: {
    name: 'White Labs WLP300 Hefeweizen Ale',
    attenuation_min_pct: 72,
    attenuation_max_pct: 76,
    form: 'liquid',
  },
}

// ---------------------------------------------------------------------------
// Builders — keep every recipe literal in the same shape
// ---------------------------------------------------------------------------

function grain(key: keyof typeof RECIPE_BOOK_FERMENTABLE_IDS, amount_kg: number): FermentableUse {
  return {
    ingredientId: RECIPE_BOOK_FERMENTABLE_IDS[key],
    snapshot: FERMENTABLE[key],
    amount_kg,
    usage: 'mash',
    afterBoil: false,
  }
}

function hop(
  key: keyof typeof RECIPE_BOOK_HOP_IDS,
  amount_g: number,
  time_min: number,
  use: HopUse['use'],
): HopUse {
  return { ingredientId: RECIPE_BOOK_HOP_IDS[key], snapshot: HOP[key], amount_g, time_min, use }
}

function yeast(
  key: keyof typeof RECIPE_BOOK_YEAST_IDS,
  amount: number,
  pitchTemp_C: number,
): YeastUse {
  return { ingredientId: RECIPE_BOOK_YEAST_IDS[key], snapshot: YEAST[key], amount, pitchTemp_C }
}

/** Dry-hop contact time. BeerXML expresses hop time in minutes throughout. */
const DAYS_min = (days: number) => days * 24 * 60

const MASH_OUT: MashStep = {
  name: 'Mash-out',
  type: 'temperature',
  temperature_C: 76,
  time_min: 10,
}

function singleInfusion(temperature_C: number, time_min = 60): MashStep {
  return { name: 'Saccharification rest', type: 'infusion', temperature_C, time_min }
}

// ---------------------------------------------------------------------------
// The book
// ---------------------------------------------------------------------------

/**
 * 21A American IPA — the most-brewed craft style, and the one most worth
 * getting a repeatable baseline for.
 */
export const BASELINE_AMERICAN_IPA: Recipe = {
  id: BASELINE_AMERICAN_IPA_ID,
  name: 'Baseline American IPA',
  type: 'all-grain',
  batchSize_L: BATCH_L,
  boilTime_min: 60,
  equipmentProfileId: B40PRO_PROFILE_ID,
  styleId: '21A',
  tags: ['baseline'],
  fermentables: [grain('pale2Row', 4.7), grain('munichLight', 0.35), grain('crystal40', 0.3)],
  hops: [
    hop('magnum', 25, 60, 'boil'),
    hop('centennial', 42, 15, 'boil'),
    hop('cascade', 28, 5, 'boil'),
    hop('citra', 56, DAYS_min(4), 'dry-hop'),
  ],
  yeasts: [yeast('safaleUS05', 11.5, 19)],
  miscs: [],
  mashSteps: [singleInfusion(66), MASH_OUT],
  notes_md: [
    'Teaches the American IPA shape: a clean pale base, one high-alpha bittering',
    'charge, two late charges for flavour, and all of the aroma from the dry hop.',
    'Roughly 93 % base malt — an IPA is a hop delivery vehicle, not a malt showcase.',
    '',
    '**Vary:** swap the dry hop freely (Citra → Simcoe, Mosaic, Amarillo) — it changes',
    'the beer completely and changes the IBU not at all. Mash 65 °C for a drier finish,',
    '68 °C for more body. Drop the crystal malt entirely for a paler, crisper version.',
    '',
    'Dry hop 4 days at fermentation temperature once gravity is stable, then cold-crash.',
  ].join('\n'),
  createdAt: SEED_STAMP,
  updatedAt: SEED_STAMP,
  schemaVersion: 1,
}

/**
 * 18B American Pale Ale — near-SMaSH. One base malt, one hop, three additions.
 */
export const BASELINE_AMERICAN_PALE_ALE: Recipe = {
  id: BASELINE_AMERICAN_PALE_ALE_ID,
  name: 'Baseline American Pale Ale',
  type: 'all-grain',
  batchSize_L: BATCH_L,
  boilTime_min: 60,
  equipmentProfileId: B40PRO_PROFILE_ID,
  styleId: '18B',
  tags: ['baseline'],
  fermentables: [grain('pale2Row', 4.3), grain('munichLight', 0.25), grain('crystal40', 0.22)],
  hops: [
    hop('cascade', 42, 60, 'boil'),
    hop('cascade', 28, 15, 'boil'),
    hop('cascade', 28, 5, 'boil'),
    hop('cascade', 28, DAYS_min(3), 'dry-hop'),
  ],
  yeasts: [yeast('safaleUS05', 11.5, 19)],
  miscs: [],
  mashSteps: [singleInfusion(67), MASH_OUT],
  notes_md: [
    'A single-hop pale ale — deliberately close to a SMaSH so the hop is the only',
    'variable you are tasting. The same 28 g of Cascade at 60, 15 and 5 minutes and',
    'in the dry hop shows exactly what contact time does to one hop.',
    '',
    '**Vary:** this is the recipe to re-brew with a different hop each time. Keep the',
    'grain bill and schedule fixed and you have a controlled hop tasting. Drop the',
    'crystal for a crisper beer, or take it to 0.35 kg for a maltier, more retro APA.',
  ].join('\n'),
  createdAt: SEED_STAMP,
  updatedAt: SEED_STAMP,
  schemaVersion: 1,
}

/**
 * 5D German Pils — the lager slot.
 *
 * Chosen over 1A American Light Lager because it teaches more with less. A Pils
 * is 100 % Pilsner malt and noble hops: the beer is nothing but process, so
 * every flaw in mash control, boil length, fermentation temperature and lagering
 * shows up naked in the glass — which is precisely the lesson. American Light
 * Lager, by contrast, requires an adjunct (rice or flaked maize) and a cereal
 * mash or careful adjunct handling before you learn anything, and then asks you
 * to hit a 2–3 SRM and 8–12 IBU window that punishes rather than teaches.
 */
export const BASELINE_GERMAN_PILS: Recipe = {
  id: BASELINE_GERMAN_PILS_ID,
  name: 'Baseline German Pils',
  type: 'all-grain',
  batchSize_L: BATCH_L,
  // 90 min boil: Pilsner malt is high in SMM, and a long boil drives off the
  // DMS precursor that would otherwise read as cooked corn.
  boilTime_min: 90,
  equipmentProfileId: B40PRO_PROFILE_ID,
  styleId: '5D',
  tags: ['baseline'],
  fermentables: [grain('pilsnerMalt', 4.0)],
  hops: [
    hop('hallertauMittelfrueh', 38, 60, 'boil'),
    hop('hallertauMittelfrueh', 28, 30, 'boil'),
    hop('hallertauMittelfrueh', 28, 10, 'boil'),
  ],
  yeasts: [yeast('wlp830GermanLager', 2, 10)],
  miscs: [],
  mashSteps: [singleInfusion(65), MASH_OUT],
  notes_md: [
    'One malt, one hop, no place to hide. The whole recipe is process: a 90 minute',
    'boil for DMS, a big healthy pitch, 10 °C fermentation, a diacetyl rest at the',
    'tail end, then weeks of cold conditioning.',
    '',
    '**Pitch rate matters more here than in any other recipe in this book** — a lager',
    'needs roughly double an ale pitch. Two liquid packs or a starter, not one pack.',
    '',
    '**Vary:** a 63 °C / 72 °C step mash finishes drier and more snappy. Substitute',
    'Tettnang or Saaz for the Hallertauer. A dry lager strain (W-34/70) is far easier',
    'to source but attenuates higher — expect a lower FG than the app predicts here.',
  ].join('\n'),
  createdAt: SEED_STAMP,
  updatedAt: SEED_STAMP,
  schemaVersion: 1,
}

/**
 * 15B Irish Stout — dark, forgiving, low gravity. Colour and roast do the work.
 */
export const BASELINE_IRISH_STOUT: Recipe = {
  id: BASELINE_IRISH_STOUT_ID,
  name: 'Baseline Irish Stout',
  type: 'all-grain',
  batchSize_L: BATCH_L,
  boilTime_min: 60,
  equipmentProfileId: B40PRO_PROFILE_ID,
  styleId: '15B',
  tags: ['baseline'],
  fermentables: [
    grain('paleAleMalt', 2.85),
    grain('flakedBarley', 0.5),
    grain('roastedBarley', 0.35),
  ],
  hops: [hop('eastKentGoldings', 55, 60, 'boil')],
  yeasts: [yeast('safaleUS05', 11.5, 19)],
  miscs: [],
  mashSteps: [singleInfusion(67), MASH_OUT],
  notes_md: [
    'The classic three-part dry stout: pale base, ~13 % flaked barley for the dense',
    'creamy head, ~9 % roasted barley for colour and the dry coffee finish. One',
    'bittering addition and nothing else — hop character is not part of this style.',
    '',
    'A low-gravity dark beer is the most forgiving thing to brew: roast covers small',
    'process errors, and there is no late-hop aroma to lose. Good first dark batch.',
    '',
    '**Vary:** roasted barley is potent — ±0.1 kg is a visibly different beer. Swap',
    '0.1 kg of it for black malt if you want more chocolate and less coffee. A true',
    'Irish ale strain finishes sweeter and fuller than the US-05 modelled here.',
    '',
    '**Check your roasted barley’s colour.** The snapshot is 450 °L, a mid-Atlantic',
    'figure: UK maltsters ship roast barley near 500 °L, Briess nearer 300 °L. The',
    'style is a wide 25–40 SRM but this recipe computes ~28, so a 300 °L malt entered',
    'honestly will read pale for the style — edit the snapshot to what your bag says and',
    'take the roast to ~0.45 kg if you want the colour back. Colour is a diagnostic here,',
    'not part of the accuracy check, so this changes how the beer looks, never your numbers.',
  ].join('\n'),
  createdAt: SEED_STAMP,
  updatedAt: SEED_STAMP,
  schemaVersion: 1,
}

/**
 * 10A Weissbier — yeast-driven. No hop complexity, all fermentation character.
 */
export const BASELINE_WEISSBIER: Recipe = {
  id: BASELINE_WEISSBIER_ID,
  name: 'Baseline Weissbier',
  type: 'all-grain',
  batchSize_L: BATCH_L,
  boilTime_min: 60,
  equipmentProfileId: B40PRO_PROFILE_ID,
  styleId: '10A',
  tags: ['baseline'],
  fermentables: [grain('wheatMalt', 2.0), grain('pilsnerMalt', 1.9)],
  hops: [hop('hallertauMittelfrueh', 25, 60, 'boil')],
  yeasts: [yeast('wlp300Hefeweizen', 1, 18)],
  miscs: [],
  mashSteps: [
    // Ferulic acid rest: liberates the precursor the yeast turns into the
    // 4-vinyl-guaiacol clove note. This is the one recipe where a step mash is
    // load-bearing rather than optional.
    { name: 'Ferulic acid rest', type: 'infusion', temperature_C: 43, time_min: 15 },
    { name: 'Saccharification rest', type: 'temperature', temperature_C: 65, time_min: 60 },
    MASH_OUT,
  ],
  notes_md: [
    'Everything you taste in this beer comes from the yeast: banana (isoamyl acetate)',
    'and clove (4-vinyl-guaiacol). The malt is a neutral 51 % wheat / 49 % Pilsner',
    'canvas and the single hop addition exists only to keep it from tasting sweet.',
    '',
    '**Fermentation temperature is the recipe.** Cooler (17–18 °C) pushes clove;',
    'warmer (21–22 °C) pushes banana. Pitch on the low side and let it free-rise if',
    'you want both. Do not filter or fine — the haze belongs here.',
    '',
    '**Vary:** skip the ferulic rest for a banana-forward, low-clove version. Wheat',
    'has no husk, so expect a slower lauter; rice hulls help if you sparge.',
  ].join('\n'),
  createdAt: SEED_STAMP,
  updatedAt: SEED_STAMP,
  schemaVersion: 1,
}

/**
 * 18A Blonde Ale — the friendliest possible first all-grain batch.
 */
export const BASELINE_BLONDE_ALE: Recipe = {
  id: BASELINE_BLONDE_ALE_ID,
  name: 'Baseline Blonde Ale',
  type: 'all-grain',
  batchSize_L: BATCH_L,
  boilTime_min: 60,
  equipmentProfileId: B40PRO_PROFILE_ID,
  styleId: '18A',
  tags: ['baseline'],
  fermentables: [grain('pale2Row', 3.7), grain('munichLight', 0.25), grain('carapils', 0.2)],
  hops: [hop('willamette', 28, 60, 'boil'), hop('willamette', 14, 10, 'boil')],
  yeasts: [yeast('safaleUS05', 11.5, 19)],
  miscs: [],
  mashSteps: [singleInfusion(66), MASH_OUT],
  notes_md: [
    'Brew this one first. Small grain bill, short hop schedule, a forgiving clean',
    'dry yeast, and a style whose ranges are wide enough that a missed efficiency',
    'number still lands you in style. It teaches the full all-grain sequence without',
    'punishing any single step.',
    '',
    '**Vary:** it is a blank canvas — add 0.2 kg of honey malt, dry hop it lightly, or',
    'move the Munich up to 0.5 kg for a maltier golden ale. The Carapils adds body and',
    'head retention without colour or flavour; drop it if you want a thinner beer.',
  ].join('\n'),
  createdAt: SEED_STAMP,
  updatedAt: SEED_STAMP,
  schemaVersion: 1,
}

/**
 * 18B American Pale Ale, extract — the beginner entry into the war.
 *
 * The other six recipes assume a mash. This one does not, and it is bound to
 * the 5 gal stovetop stockpot profile rather than the all-grain default,
 * because an extract brewer opening any of the others gets targets computed
 * from a mash they are not performing.
 *
 * Both fermentables are `boil` additions on purpose — see CRYSTAL_40_STEEPED.
 * Nothing is mashed, so extract yield is not applicable here — accuracy rests on
 * fermentation and volume.
 */
export const BASELINE_EXTRACT_PALE_ALE: Recipe = {
  id: BASELINE_EXTRACT_PALE_ALE_ID,
  name: 'Baseline Extract Pale Ale',
  type: 'extract',
  batchSize_L: BATCH_L,
  boilTime_min: 60,
  equipmentProfileId: EXTRACT_5GAL_STOCKPOT_PROFILE_ID,
  styleId: '18B',
  tags: ['baseline', 'extract'],
  fermentables: [
    {
      ingredientId: RECIPE_BOOK_FERMENTABLE_IDS.paleDME,
      snapshot: FERMENTABLE.paleDME,
      amount_kg: 2.7,
      usage: 'boil',
      afterBoil: false,
    },
    {
      ingredientId: RECIPE_BOOK_FERMENTABLE_IDS.crystal40,
      snapshot: CRYSTAL_40_STEEPED,
      amount_kg: 0.25,
      usage: 'boil',
      afterBoil: false,
    },
  ],
  hops: [hop('cascade', 46, 60, 'boil'), hop('cascade', 28, 15, 'boil')],
  yeasts: [yeast('safaleUS05', 11.5, 19)],
  miscs: [],
  mashSteps: [],
  notes_md: [
    'The same beer as the Baseline American Pale Ale, brewed the way most people',
    'brew their first batch: a partial boil of dry malt extract in a 5 gal stockpot,',
    'a small steep for colour and body, topped up to 19 L with cold water.',
    '',
    '**Steep** the Crystal 40 in a bag at 65–70 °C for 30 min while the water heats,',
    'pull the bag out before the boil, then stir in the DME **off the heat** so it does',
    'not scorch on the pot bottom. Top up to 19 L with cold water in the fermenter —',
    'that is also most of your chilling.',
    '',
    '**Why the steeped grain is entered at 12 ppg, not 34.** A 30 min steep recovers',
    'roughly 35 % of what a mash would; the app has no steeping setting, so the discount',
    'lives in the snapshot instead. That keeps the OG target right AND keeps the app from',
    'inferring a mash efficiency from a batch that has no mash — which on an extract beer',
    'is a measurement of your hydrometer, not your brewing.',
    '',
    '**Vary:** swap 0.5 kg of the DME for 0.6 kg of light liquid extract (LME is ~20 %',
    'water, so it takes more of it). Late-add half the DME at 15 min for a paler beer —',
    'that also lifts bitterness, because the boil is less concentrated for most of the',
    'hour. Dry hop 28 g of Cascade for 3 days and you have the all-grain version’s twin.',
  ].join('\n'),
  createdAt: SEED_STAMP,
  updatedAt: SEED_STAMP,
  schemaVersion: 1,
}

/** The foundational recipes seeded into a fresh install. */
export const RECIPE_BOOK: readonly Recipe[] = [
  BASELINE_AMERICAN_IPA,
  BASELINE_AMERICAN_PALE_ALE,
  BASELINE_GERMAN_PILS,
  BASELINE_IRISH_STOUT,
  BASELINE_WEISSBIER,
  BASELINE_BLONDE_ALE,
  BASELINE_EXTRACT_PALE_ALE,
] as const
