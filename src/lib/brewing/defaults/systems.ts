/**
 * Starting equipment profiles for the popular homebrew systems.
 *
 * WHY THIS FILE EXISTS: a fresh install seeds exactly one profile (the 40 L
 * single-vessel RIMS in `b40pro.ts`). An entrant on a Foundry, a Grainfather, a
 * BrewZilla, a cooler-and-kettle rig, a BIAB kettle or a stovetop extract pot
 * otherwise starts on a blank page and has to hand-build a profile before the
 * app can compute a single target.
 *
 * SCALE COVERAGE: the first six profiles were all ~19 L / 5 US gal US-market
 * rigs. Four more close that gap at the ends of the range — two small-batch
 * (a 2.5 gal stovetop pot and the Anvil Foundry 6.5), one double-batch (a
 * 10 gal 3-vessel HERMS) and one non-US (the Speidel Braumeister 20 L, 230 V).
 * Batch size is not cosmetic here: it moves which branch of the volume dead
 * band binds, and it changes how much of a brewer's extract-yield score is
 * decided by instrument resolution rather than by brewing. Each of the four
 * says so in its own notes, with the arithmetic.
 *
 * HOW TO READ THE NUMBERS — two kinds live in here, and they are NOT equally
 * trustworthy:
 *
 *   1. SPEC-DERIVED (kettle volume, mash-tun capacity, max grist, element
 *      power, and the boil-off figures the manufacturer actually publishes).
 *      These are knowable and are taken from the vendor's own documentation;
 *      the source is named in each profile's `calibrationNotes_md`.
 *
 *   2. EMPIRICAL (evaporation on rigs where the vendor publishes nothing, grain
 *      absorption, dead space, mash & brewhouse efficiency). These vary per
 *      unit, per crush, per brewer, per kitchen. What ships here is a
 *      defensible community-consensus STARTING ESTIMATE, not a measurement of
 *      your rig, and every profile's notes name what to re-measure first.
 *
 * That distinction is load-bearing: target-vs-actual comparisons read this profile and
 * targets are computed FROM this profile, so an unchallenged guess in here
 * silently becomes what a brewer is scored against. Calibrating your profile is
 * how your targets become accurate — none of these numbers are measured truth
 * until you have measured them.
 *
 * `isDefault` is false on every profile in this file — the B40 Pro stays the
 * default. Adding a profile here does not change which one a fresh install
 * lands on.
 */
import type { EquipmentProfile } from '@/lib/brewing/types/equipment'

/* -------------------------------------------------------------------------- */
/* Stable IDs — re-seeding must never mint a duplicate profile.                */
/* Namespaced away from B40PRO_PROFILE_ID (550e8400-…-446655440010).           */
/* -------------------------------------------------------------------------- */

/** Anvil Foundry 10.5 gal — all-in-one electric. */
export const ANVIL_FOUNDRY_105_PROFILE_ID = '7a5e1000-0001-4000-8000-000000000001'
/** Grainfather G30 (110 V) — all-in-one electric. */
export const GRAINFATHER_G30_PROFILE_ID = '7a5e1000-0002-4000-8000-000000000002'
/** BrewZilla / Robobrew 35 L Gen 4 (110 V) — budget all-in-one. */
export const BREWZILLA_35_GEN4_PROFILE_ID = '7a5e1000-0003-4000-8000-000000000003'
/** Traditional 3-vessel: 10 gal cooler mash tun + 10 gal kettle, batch sparge. */
export const COOLER_3V_10GAL_PROFILE_ID = '7a5e1000-0004-4000-8000-000000000004'
/** BIAB: 10 gal kettle on a propane burner, full-volume mash. */
export const BIAB_10GAL_PROPANE_PROFILE_ID = '7a5e1000-0005-4000-8000-000000000005'
/** Extract: 5 gal stockpot on a kitchen stove, partial boil + top-up. */
export const EXTRACT_5GAL_STOCKPOT_PROFILE_ID = '7a5e1000-0006-4000-8000-000000000006'
/** Small-batch all-grain: 5 gal pot on a kitchen stove, 2.5 gal batches. */
export const STOVETOP_SMALL_BATCH_PROFILE_ID = '7a5e1000-0007-4000-8000-000000000007'
/** 3-vessel HERMS, 15/15/20 gal, pumped recirculation, 10 gal batches. */
export const HERMS_3V_10GAL_PROFILE_ID = '7a5e1000-0008-4000-8000-000000000008'
/** Anvil Foundry 6.5 gal — the small sibling of the 10.5. */
export const ANVIL_FOUNDRY_65_PROFILE_ID = '7a5e1000-0009-4000-8000-000000000009'
/** Speidel Braumeister 20 L (230 V) — European automated malt-pipe system. */
export const BRAUMEISTER_20L_PROFILE_ID = '7a5e1000-000a-4000-8000-00000000000a'

/**
 * Appended verbatim to every profile's `calibrationNotes_md`.
 *
 * The efficiency field in this file is not decoration: accuracy tracking reads it
 * directly as the target. Saying that once, in every
 * profile, is the difference between a brewer knowing they are being scored
 * against a stranger's estimate and finding out afterwards.
 */
const COMPETITION_NOTE = [
  '',
  '### The one number your accuracy is measured against',
  '`brewhouseEfficiency_pct` is not a display field. Your extract accuracy is',
  '**this number vs. the efficiency your measured OG and volume imply** — so a value you',
  '— the single biggest lever on how accurate your planned numbers turn out to be. The value shipped',
  'above is an estimate for a *class* of system, not a measurement of *your* system.',
  '',
  'Concretely: the all-grain profiles in this file span 68–76 % (the extract pot ships 62 %, and',
  'only for a partial mash) — a wider spread than the metric’s 5 pp half-credit tolerance. Two',
  'brewers on identical rigs can therefore start a war several points apart purely because they',
  'picked different starting profiles. That is not a scoring',
  'bug — it is the profile being uncalibrated, and one gravity reading at pitch fixes it.',
  '**Calibrate before you enter a war.**',
].join('\n')

/**
 * Appended to the two 2.5 gal / 9.5 L profiles.
 *
 * A small batch is not a scaled-down big batch as far as accuracy is
 * concerned, and the difference is not the one people assume. Both small-batch
 * profiles say so with the same arithmetic so neither brewer has to derive it.
 */
const SMALL_BATCH_NOTE = [
  '',
  '### What a 2.5 gal batch does to your score (and what it does not)',
  'Two of the three accuracy measures behave differently at 9.5 L than at 19 L. One of them is',
  'in your favour. Neither is obvious, so both are spelled out here.',
  '',
  '**Volume — the dead band is proportionally WIDER on a small batch.** The volume dead band is',
  '`max(0.25 L, 1 % of target)`. The 0.25 L floor is a sight-glass/marked-pot resolution and it',
  'wins for every target under 25 L. So it is worth **2.6 % of a 9.5 L batch**, 1.3 % of a 19 L',
  'batch, and on a 38 L batch the 1 % branch takes over instead. You get more free room, in',
  'relative terms, than a 5 gal brewer does. The half-credit tolerance is 4 % of target on every',
  'rig, so past the dead band the metric scales normally.',
  '',
  '**Extract yield, gravity axis — NOT worse. This is the myth.** The sensitivity of the',
  'computed efficiency to a hydrometer tick is',
  '',
  '> `pp of efficiency per 0.001 SG = 100 × brewhouse_efficiency ÷ OG_points`',
  '',
  'Batch size is nowhere in it — halve the volume and you halve the grain bill, and the two',
  'cancel exactly. At ~70 % and OG 1.050 that is **≈ 1.4 pp per 0.001 SG**, the same number a',
  '19 L brewer lives with. (It *does* rise with efficiency and fall with gravity: a 76 % rig',
  'brewing a 1.040 session beer sits at 1.9 pp — above the whole 1.5 pp dead band. Gravity and',
  'efficiency move this number. Scale does not.)',
  '',
  '**Extract yield, volume axis — this one IS worse, in exact inverse proportion to batch size.**',
  'The engine recomputes your efficiency from measured OG *and* measured volume, and a volume read',
  'is absolute: a marked pot reads to about 0.25 L whether it holds 9.5 L or 38 L. Work it through',
  'and the batch size does not cancel this time —',
  '',
  '> `pp of efficiency per 0.25 L misread = 25 × brewhouse_efficiency ÷ batch_litres`',
  '',
  '— which is **~1.8 pp on a 9.5 L batch**, ~0.9 pp on 19 L, ~0.5 pp on 38 L. That 1.8 pp is more',
  'than the entire 1.5 pp dead band, on its own, before you have made a single brewing error.',
  '',
  '**And the dead band does not widen to meet you.** The 1.5 pp figure is a fixed constant, and it',
  'was derived for a ~21 L batch — roughly 1.4 pp of hydrometer plus ~0.7 pp of volume read. At',
  '9.5 L the volume half of that derivation is 1.8 pp rather than 0.7, so the real instrument floor',
  'for a 2.5 gal batch is nearer **3.2 pp** while the band covering it is still 1.5. This is the one',
  'place in the app where batch size, by itself, costs you score.',
  '',
  'Measured through the engine, for a brewer who brewed *perfectly* and whose only error is reading',
  'the instruments to their resolution (0.001 SG, 0.25 L):',
  '',
  '| Batch | Deviation at the instrument floor | extract-yield accuracy |',
  '|---|---|---|',
  '| 9.5 L, eyeballed | 3.2–3.3 pp | **85** |',
  '| 19–20 L, eyeballed | 2.3 pp | 94–95 |',
  '| 38 L, eyeballed | 2.0 pp | 97 |',
  '| **9.5 L, weighed** | **1.5 pp** | **100** |',
  '',
  'So the gap is real — about ten points on the heaviest metric, against brewers who did nothing',
  'better than own a bigger kettle — **and it closes completely the moment you stop eyeballing.**',
  'Wort at OG 1.050 runs ≈ 1.05 kg/L, and a kitchen scale resolves 10 g = 0.01 L. That drops the',
  'volume term from 1.8 pp to under 0.1 pp and puts you back inside the dead band with room spare.',
  'Tare the fermenter, fill it, divide the net weight by 1.05.',
  '',
  '**So: on a small batch, measure volume better than you measure gravity.** Averaging a second',
  'hydrometer reading is worth ~0.7 pp to you. The scale is worth ~1.8 pp and costs less. Weigh it.',
].join('\n')

/* -------------------------------------------------------------------------- */
/* 1. Anvil Foundry 10.5 gal                                                    */
/* -------------------------------------------------------------------------- */

export const ANVIL_FOUNDRY_105_PROFILE: EquipmentProfile = {
  id: ANVIL_FOUNDRY_105_PROFILE_ID,
  name: 'Anvil Foundry 10.5 gal (120 V)',
  isDefault: false,

  // Single vessel: the malt pipe sits inside the kettle, so mash tun == kettle.
  // 10.5 US gal = 39.7 L (published total volume).
  mashTunVolume_L: 39.7,
  mashTunDeadSpace_L: 0, // malt pipe drains back into the same kettle — no separate lauter loss
  kettleVolume_L: 39.7,
  kettleDeadSpace_L: 1.5, // ESTIMATE — wort under the false bottom + in the pump/recirc hose
  fermenterVolume_L: 30,
  fermenterDeadSpace_L: 1.0,

  evaporationRate_LperHr: 1.9, // ≈ ½ US gal/hr — the figure Anvil's own manual gives for 120 V
  coolingShrinkage_pct: 4,
  topUpKettle_L: 0,
  topUpWater_L: 0,
  grainAbsorption_LperKg: 1.0, // ESTIMATE — basket lifted and drip-drained, not squeezed

  mashEfficiency_pct: 78, // ESTIMATE
  brewhouseEfficiency_pct: 70, // ESTIMATE — typical no-/light-sparge basket result

  ibuFormula: 'tinseth',
  srmFormula: 'morey',
  abvFormula: 'simple',
  hopUtilizationMultiplier: 1,

  calibrationNotes_md:
    [
      '## Anvil Foundry™ 10.5 gal — all-in-one electric',
      '',
      '### From the manufacturer (spec, not guesswork)',
      '- **Total volume 10.5 US gal (39.7 L)**; ideal batch 5 gal, brews 5–6.5 gal',
      '- **Max grist 16 lb (7.3 kg)** — the hard ceiling on how big a beer this rig can make',
      '- Dual voltage: **1600 W @ 120 V / 2800 W @ 240 V**, triple low-watt-density elements',
      '- **Boil-off ≈ ½ US gal/hr (1.9 L/hr) at 120 V, full power** — Anvil manual figure,',
      '  used as `evaporationRate_LperHr` here. On 240 V you will boil harder; expect more.',
      '',
      '### Starting estimates — NOT measured on your unit',
      '| Field | Ships as | Why |',
      '|---|---|---|',
      '| `kettleDeadSpace_L` | 1.5 | wort below the false bottom + held in pump and recirc hose |',
      '| `grainAbsorption_LperKg` | 1.0 | basket drip-drained, no squeeze (≈ 0.5 qt/lb) |',
      '| `brewhouseEfficiency_pct` | 70 | typical no-sparge / light-sparge basket result |',
      '| `mashEfficiency_pct` | 78 | recirculated mash, shop crush |',
      '| `fermenterVolume_L` | 30 | generic paired fermenter, not part of the Foundry |',
      '',
      '### Measure these first, in this order',
      '1. **Boil-off.** Boil plain water 60 min at your usual power setting and lid position,',
      '   measure before and after. Lid cracked vs. off changes this more than anything else.',
      '2. **Kettle dead space.** After transferring, measure what you could not get out.',
      '3. **Brewhouse efficiency.** Take a gravity reading at pitch and let the app back it out.',
      '4. **Grain absorption.** Weigh or measure the wort you actually recover vs. water in.',
      '',
      '> Estimates, not measurements. Recalibrate after brew day one — your targets are',
      '> computed from these numbers, and your accuracy is only as honest as they are.',
    ].join('\n') + COMPETITION_NOTE,

  schemaVersion: 1,
}

/* -------------------------------------------------------------------------- */
/* 2. Grainfather G30                                                          */
/* -------------------------------------------------------------------------- */

export const GRAINFATHER_G30_PROFILE: EquipmentProfile = {
  id: GRAINFATHER_G30_PROFILE_ID,
  name: 'Grainfather G30 (110 V)',
  isDefault: false,

  mashTunVolume_L: 30, // grain basket sits in the same 30 L boiler
  mashTunDeadSpace_L: 0, // basket drains into the boiler
  kettleVolume_L: 30,
  kettleDeadSpace_L: 2.0, // ESTIMATE — under the false bottom + pump + counterflow chiller hold-up
  fermenterVolume_L: 30,
  fermenterDeadSpace_L: 1.0,

  evaporationRate_LperHr: 2.25, // Grainfather publishes 2–2.5 L/hr for 110 V units (3 L/hr on 220 V)
  coolingShrinkage_pct: 4,
  topUpKettle_L: 0,
  topUpWater_L: 0,
  grainAbsorption_LperKg: 1.0, // ESTIMATE

  mashEfficiency_pct: 80, // ESTIMATE
  brewhouseEfficiency_pct: 74, // ESTIMATE

  ibuFormula: 'tinseth',
  srmFormula: 'morey',
  abvFormula: 'simple',
  hopUtilizationMultiplier: 1,

  calibrationNotes_md:
    [
      '## Grainfather G30 — all-in-one electric, recirculating',
      '',
      '### From the manufacturer (spec, not guesswork)',
      '- **30 L boiler**, batch range ~**10–23 L** of finished beer per brew',
      '- **Max recommended boil volume 28 L (7.4 US gal)** — keep pre-boil under this.',
      '  (The G30³ spec sheet quotes a 30 L max pre-boil; 28 L is the figure the Grainfather',
      '  help centre gives for the G30, and it is the safer one to plan against.)',
      '- **Grain basket 4.5–9 kg** — expandable; ~8 kg (18 lb) standard, 9 kg (20 lb) with the',
      '  top plate. Below **4.5 kg** Grainfather tells you to adjust water manually.',
      '- **Element: 1600 W at 120 V** on this US/CA unit (the 230 V unit is the 2000 W + 500 W',
      '  pair — do not read that spec onto a 110 V machine); 6 W recirculation pump',
      '- **Boil-off: 2–2.5 L/hr on 110–120 V, 3 L/hr on 220–240 V.** This profile is the 110 V',
      '  unit and ships the 2.25 L/hr midpoint. **On a 220 V G30, change this to 3.0.**',
      '- Recommended mash thickness **2.4–3.0 L/kg** — the pipeline default of 2.6 sits inside it',
      '',
      '### Starting estimates — NOT measured on your unit',
      '| Field | Ships as | Why |',
      '|---|---|---|',
      '| `kettleDeadSpace_L` | 2.0 | below the false bottom + pump + counterflow chiller hold-up |',
      '| `grainAbsorption_LperKg` | 1.0 | basket drip-drained after the sparge |',
      '| `mashEfficiency_pct` | 80 | recirculated mash + sparge |',
      '| `brewhouseEfficiency_pct` | 74 | 80 % mash less kettle/chiller losses |',
      '',
      'Grainfather advertises efficiencies **"up to 85 %"** — that is a ceiling under a good',
      'crush and a favourable grain bill, not a number to plan a competition target around.',
      'Shipping 80/74 under-claims deliberately; raise it once your own readings justify it.',
      '',
      '### Measure these first, in this order',
      '1. **Kettle + chiller dead space** — the G30 loses more here than most rigs, and it is',
      '   the single biggest reason G30 brewers miss their into-fermenter volume.',
      '2. **Boil-off** at your voltage and lid position (60 min water boil, measure both ends).',
      '3. **Brewhouse efficiency** from a pitch-time gravity reading.',
      '4. **Grain absorption**, including whatever you do or do not squeeze out of the basket.',
      '',
      '> Estimates, not measurements. Recalibrate after brew day one.',
    ].join('\n') + COMPETITION_NOTE,

  schemaVersion: 1,
}

/* -------------------------------------------------------------------------- */
/* 3. BrewZilla / Robobrew 35 L Gen 4                                          */
/* -------------------------------------------------------------------------- */

export const BREWZILLA_35_GEN4_PROFILE: EquipmentProfile = {
  id: BREWZILLA_35_GEN4_PROFILE_ID,
  name: 'BrewZilla 35 L Gen 4 (110 V)',
  isDefault: false,

  mashTunVolume_L: 35, // malt pipe inside the same 35 L vessel
  mashTunDeadSpace_L: 0,
  kettleVolume_L: 35,
  kettleDeadSpace_L: 2.0, // ESTIMATE — under the false bottom + pump + integrated chiller
  fermenterVolume_L: 30,
  fermenterDeadSpace_L: 1.0,

  evaporationRate_LperHr: 2.0, // ESTIMATE — 1500 W on 110 V cannot drive a hard boil
  coolingShrinkage_pct: 4,
  topUpKettle_L: 0,
  topUpWater_L: 0,
  grainAbsorption_LperKg: 1.0, // ESTIMATE

  mashEfficiency_pct: 78, // ESTIMATE
  brewhouseEfficiency_pct: 70, // ESTIMATE

  ibuFormula: 'tinseth',
  srmFormula: 'morey',
  abvFormula: 'simple',
  hopUtilizationMultiplier: 1,

  calibrationNotes_md:
    [
      '## BrewZilla (Robobrew) 35 L Gen 4 — budget all-in-one',
      '',
      '### From the manufacturer / retailers (spec)',
      '- **35 L (9.25 US gal) total capacity**, integrated pump and wort chiller',
      '- **Recommended max boil ≈ 6.5 US gal (24.6 L)** — a 19 L batch sits close to this;',
      '  see the volume note below',
      '- **Elements: 110 V = 1000 W + 500 W (1500 W total); 220 V = 1900 W + 500 W (2400 W)**',
      '- **Max grist:** retailers quote the malt pipe at up to **23.5 lb (10.7 kg)**; in',
      '  practice brewers top out nearer **9 kg** before recirculation stalls',
      '',
      '### Starting estimates — NOT measured on your unit',
      '| Field | Ships as | Why |',
      '|---|---|---|',
      '| `evaporationRate_LperHr` | 2.0 | 1500 W on 110 V gives a gentle boil; KegLand publishes no figure |',
      '| `kettleDeadSpace_L` | 2.0 | below the false bottom + pump + chiller coil hold-up |',
      '| `grainAbsorption_LperKg` | 1.0 | malt pipe drip-drained |',
      '| `mashEfficiency_pct` / `brewhouseEfficiency_pct` | 78 / 70 | typical basket-system result |',
      '',
      '**Volume warning.** A 19 L batch on these numbers computes a pre-boil near 24 L, which is',
      'right at the recommended max boil — and a **90 minute boil** (a Pilsner, say) adds another',
      'litre and puts you at ~24.9 L, *over* it. The vessel is 35 L so nothing overflows, but you',
      'are boiling deeper than KegLand recommends. If you run a **steam condenser** (a very common',
      'Gen 4 accessory) drop `evaporationRate_LperHr` toward **0.5–1.0** — that both frees headroom',
      'and is the largest single error in an uncalibrated BrewZilla profile.',
      '',
      '### Measure these first, in this order',
      '1. **Boil-off**, with and without the condenser lid — 60 min water boil.',
      '2. **Kettle dead space** after transfer.',
      '3. **Brewhouse efficiency** from a pitch-time gravity reading.',
      '4. **Grain absorption.**',
      '',
      '> Estimates, not measurements. Recalibrate after brew day one.',
    ].join('\n') + COMPETITION_NOTE,

  schemaVersion: 1,
}

/* -------------------------------------------------------------------------- */
/* 4. Traditional 3-vessel — 10 gal cooler MLT + kettle                        */
/* -------------------------------------------------------------------------- */

export const COOLER_3V_10GAL_PROFILE: EquipmentProfile = {
  id: COOLER_3V_10GAL_PROFILE_ID,
  name: '3-Vessel — 10 gal cooler MLT + kettle (5 gal batches)',
  isDefault: false,

  mashTunVolume_L: 37.9, // 10 US gal round beverage cooler
  mashTunDeadSpace_L: 1.5, // ESTIMATE — wort under a domed false bottom
  kettleVolume_L: 37.9, // 10 US gal kettle
  kettleDeadSpace_L: 2.0, // ESTIMATE — trub cone left behind at the pickup
  fermenterVolume_L: 23, // 6.5 gal bucket / carboy
  fermenterDeadSpace_L: 1.0,

  evaporationRate_LperHr: 3.8, // ESTIMATE — ≈ 1 US gal/hr, the classic open propane-boil figure
  coolingShrinkage_pct: 4,
  topUpKettle_L: 0,
  topUpWater_L: 0,
  grainAbsorption_LperKg: 1.04, // ESTIMATE — 0.5 qt/lb, Palmer's batch-sparge figure

  mashEfficiency_pct: 80, // ESTIMATE
  brewhouseEfficiency_pct: 72, // ESTIMATE

  ibuFormula: 'tinseth',
  srmFormula: 'morey',
  abvFormula: 'simple',
  hopUtilizationMultiplier: 1,

  calibrationNotes_md:
    [
      '## Traditional 3-vessel — 10 gal cooler mash tun + 10 gal kettle, 5 gal batches',
      '',
      'The classic US setup: hot liquor pot → insulated cooler mash tun → boil kettle, batch',
      'sparged. Nothing here is a branded product, so **there is no manufacturer spec sheet** —',
      'the two volumes are the nominal sizes of the vessels, everything else is an estimate.',
      '',
      '### Known from the vessels themselves',
      '- **Mash tun 10 US gal (37.9 L)** — a round beverage cooler; holds ~7 kg grist plus water',
      '  comfortably at 2.6 L/kg, more if you thin the mash',
      '- **Kettle 10 US gal (37.9 L)** — sized for a 5 gal batch with boil-over headroom',
      '- **Fermenter 23 L (6.5 gal)** — the standard bucket/carboy for a 19 L batch',
      '',
      '### Starting estimates — NOT measured on your rig',
      '| Field | Ships as | Why |',
      '|---|---|---|',
      '| `mashTunDeadSpace_L` | 1.5 | wort under a domed false bottom; a braid loses ~1 L, a tall dome ~2 L |',
      '| `kettleDeadSpace_L` | 2.0 | whirlpool trub cone left below the pickup |',
      '| `evaporationRate_LperHr` | 3.8 | ≈ 1 US gal/hr — open boil on a propane burner, wide kettle |',
      '| `grainAbsorption_LperKg` | 1.04 | 0.5 qt/lb, batch sparge, grain bed not pressed |',
      '| `mashEfficiency_pct` / `brewhouseEfficiency_pct` | 80 / 72 | typical batch-sparge cooler result |',
      '',
      '### Measure these first, in this order',
      '1. **Mash tun dead space.** This one is specific to *your* false bottom or braid and it',
      '   directly moves both efficiency and sparge volume. Fill to the manifold, drain, measure.',
      '2. **Boil-off.** Outdoor propane is wind- and burner-dependent — 3.8 L/hr can be 3 L/hr on a',
      '   still day and 5 L/hr in a breeze. Measure on a day that looks like your normal brew day.',
      '3. **Brewhouse efficiency** from a pitch-time gravity reading (batch vs. fly sparge moves',
      '   this several points).',
      '4. **Kettle dead space** after transfer.',
      '',
      '> Estimates, not measurements. Recalibrate after brew day one.',
    ].join('\n') + COMPETITION_NOTE,

  schemaVersion: 1,
}

/* -------------------------------------------------------------------------- */
/* 5. BIAB — 10 gal kettle, propane                                            */
/* -------------------------------------------------------------------------- */

export const BIAB_10GAL_PROPANE_PROFILE: EquipmentProfile = {
  id: BIAB_10GAL_PROPANE_PROFILE_ID,
  name: 'BIAB — 10 gal kettle, propane burner',
  isDefault: false,

  mashTunVolume_L: 37.9, // the kettle IS the mash tun — the bag holds the grain, not the wort
  mashTunDeadSpace_L: 0, // bag is hoisted out over the kettle; everything drains back
  kettleVolume_L: 37.9,
  kettleDeadSpace_L: 1.0, // ESTIMATE — no false bottom, so less is stranded than a 3-vessel kettle
  fermenterVolume_L: 23,
  fermenterDeadSpace_L: 1.0,

  evaporationRate_LperHr: 3.8, // ESTIMATE — same kettle + burner as the 3-vessel profile
  coolingShrinkage_pct: 4,
  topUpKettle_L: 0,
  topUpWater_L: 0,
  grainAbsorption_LperKg: 0.8, // ESTIMATE — lower than a lauter tun because the bag gets squeezed

  mashEfficiency_pct: 76, // ESTIMATE
  brewhouseEfficiency_pct: 68, // ESTIMATE — full-volume, no sparge

  ibuFormula: 'tinseth',
  srmFormula: 'morey',
  abvFormula: 'simple',
  hopUtilizationMultiplier: 1,

  calibrationNotes_md:
    [
      '## BIAB — 10 gal (37.9 L) kettle on a propane burner',
      '',
      'The most common entry to all-grain: one kettle, one bag, no lauter tun. Again **no',
      'manufacturer spec sheet exists** — the kettle size is known, the rest is estimated.',
      '',
      '### Known from the vessel',
      '- **Kettle 10 US gal (37.9 L)**, doubling as the mash tun — `mashTunVolume_L` repeats it',
      '  rather than claiming a second vessel you do not own',
      '- **Grist ceiling is the kettle, not a basket:** a full-volume 19 L batch needs roughly',
      '  28 L of strike water, so ~7–8 kg of grain is the practical top before the bag stops',
      '  fitting under the wort line',
      '',
      '### Starting estimates — NOT measured on your rig',
      '| Field | Ships as | Why |',
      '|---|---|---|',
      '| `grainAbsorption_LperKg` | 0.8 | squeezed bag recovers more wort than a drained grain bed (1.04) |',
      '| `evaporationRate_LperHr` | 3.8 | open propane boil, ≈ 1 US gal/hr, same geometry as the 3-vessel kettle |',
      '| `kettleDeadSpace_L` | 1.0 | no false bottom to strand wort under |',
      '| `mashEfficiency_pct` / `brewhouseEfficiency_pct` | 76 / 68 | full-volume, no sparge, shop crush |',
      '',
      '**Full-volume mash — this profile cannot set it for you.** The volume pipeline splits',
      "water into mash + sparge using the *recipe's* `mashThickness_LperKg` (default 2.6). Real",
      'BIAB mashes the whole volume, so set that field to roughly **6 L/kg** on a BIAB recipe',
      '(strike ÷ grist) and the computed sparge water drops to ~0, which is what you actually do.',
      'Leave it at 2.6 and the app will tell you to sparge 16 L you were never going to heat.',
      '',
      '### Measure these first, in this order',
      '1. **Grain absorption**, because BIAB is where 0.8 vs 1.04 L/kg changes your volume most —',
      '   and it depends entirely on how hard you squeeze. Weigh the drained bag if you can.',
      '2. **Boil-off** on a typical-weather brew day.',
      '3. **Brewhouse efficiency** — a coarse shop crush is the usual reason BIAB lands under 68 %.',
      '   BIAB rewards a finer crush; if you tighten the mill, re-measure this before trusting it.',
      '4. **Kettle dead space** after transfer.',
      '',
      '> Estimates, not measurements. Recalibrate after brew day one.',
    ].join('\n') + COMPETITION_NOTE,

  schemaVersion: 1,
}

/* -------------------------------------------------------------------------- */
/* 6. Extract — 5 gal stockpot, stovetop                                       */
/* -------------------------------------------------------------------------- */

export const EXTRACT_5GAL_STOCKPOT_PROFILE: EquipmentProfile = {
  id: EXTRACT_5GAL_STOCKPOT_PROFILE_ID,
  name: 'Extract — 5 gal stockpot, stovetop (partial boil)',
  isDefault: false,

  // There is no mash tun. The schema requires a positive volume, so this repeats
  // the stockpot — the same pot is where specialty grains get steeped — rather
  // than inventing a vessel. See the notes: these fields are marked N/A there.
  mashTunVolume_L: 18.9,
  mashTunDeadSpace_L: 0,
  kettleVolume_L: 18.9, // 5 US gal stockpot
  kettleDeadSpace_L: 0.5, // ESTIMATE — small; the pot is usually poured out entirely
  fermenterVolume_L: 23,
  fermenterDeadSpace_L: 1.0,

  evaporationRate_LperHr: 1.5, // ESTIMATE — ~11 L on a home range, narrow pot, weak burner
  coolingShrinkage_pct: 4,
  topUpKettle_L: 11.0, // the dilution water — see the notes, this is what makes a partial boil fit
  // 0, NOT a second 11. `topUpKettle_L` is the water that joins the wort; this
  // field is a separate fermenter top-up that no calc reads. Setting both to 11
  // reads to a human as 22 L of dilution on a 19 L batch.
  topUpWater_L: 0,
  grainAbsorption_LperKg: 1.0, // ESTIMATE — steeping bag; only matters for the ~0.2–0.5 kg of specialty grain

  // A partial mash (a small bag of grain on the stove) is the only mashing this
  // rig can do — see the notes. Pure extract never touches these fields.
  mashEfficiency_pct: 70, // ESTIMATE
  brewhouseEfficiency_pct: 62, // ESTIMATE — small stovetop partial mash, no sparge

  ibuFormula: 'tinseth',
  srmFormula: 'morey',
  abvFormula: 'simple',
  hopUtilizationMultiplier: 1,

  calibrationNotes_md:
    [
      '## Extract — 5 gal (18.9 L) stockpot on a kitchen stove, partial boil',
      '',
      'The true beginner path, and **explicitly welcome in the war** — extract entries score on',
      'two metrics with the weights renormalised, so you are not penalised for not mashing.',
      '',
      '### What "equipment profile" even means without a mash',
      'Most fields here describe a mash you do not perform. Rather than stuff in plausible-looking',
      'mash numbers, they are pinned to the truth of the rig and flagged:',
      '',
      '| Field | Ships as | What it actually means here |',
      '|---|---|---|',
      '| `mashTunVolume_L` | 18.9 | **N/A — no mash tun.** Repeats the stockpot because the schema requires a positive volume, and because the same pot is where you steep specialty grains. |',
      '| `mashTunDeadSpace_L` | 0 | **N/A** — nothing lauters. |',
      '| `mashEfficiency_pct` / `brewhouseEfficiency_pct` | 70 / 62 | **Inert on a pure-extract brew.** The engine applies efficiency only to fermentables entered as `mash`/`sparge`; malt extract (LME/DME) contributes its full published yield regardless. These figures describe the one kind of mashing this rig *can* do — a small partial mash in a bag on the stove. |',
      '| `grainAbsorption_LperKg` | 1.0 | applies to the steeping bag only — with 0.2–0.5 kg of grain it is worth ~0.3 L. |',
      '| `topUpWater_L` | 0 | a *fermenter* top-up, separate from `topUpKettle_L` and read by no calculation. Left at 0 so the 11 L of dilution is stated once, not twice. |',
      '',
      '**If you brew full-boil extract** (a bigger pot, no dilution) set `topUpKettle_L` to 0 and',
      're-measure boil-off — a full boil evaporates far more than 1.5 L/hr.',
      '',
      '### Steeping grains — enter them as a BOIL addition, not a mash addition',
      'This is the one thing on this profile worth getting right, because it decides whether your',
      'war entry is scored on a real measurement or on noise.',
      '',
      'The app has no "steeping" concept: a fermentable is either mashed (efficiency applies) or',
      'not (100 % of its published yield applies). A 30 min steep of crystal malt recovers roughly',
      '**35 % of its mash potential**, so enter steeped specialty grain as a **`boil` addition with',
      'its snapshot `ppg` already discounted to ~35 %** of the catalogue figure — Crystal 40 at',
      '34 ppg goes in at **12 ppg**. `BASELINE_EXTRACT_PALE_ALE` in the recipe book is built this',
      'way; copy it.',
      '',
      'The discount is the same arithmetic wherever you apply it — 35 % of 34 ppg *is* 12 ppg — so',
      'putting it in the snapshot costs you no accuracy. **What it buys you is the score.** Mark',
      'extract-yield accuracy is then computed by',
      'subtracting your extract’s fixed contribution from your measured gravity and attributing the',
      'remainder to a 0.25 kg steep. On a 2.7 kg DME batch that remainder is ~2 % of the reading, so',
      'a **±0.001 hydrometer error moves your computed "efficiency" by ~25 percentage points**',
      'against a 1.5 pp dead band. The metric becomes a coin toss you cannot win. And the target it',
      'would score you against — the 62 % above — is a *partial-mash* figure, not a steeping one, so',
      'a `mash` steep would overstate its contribution to your OG target as well.',
      '',
      'Entered as `boil`, the app sees no mashed grain, treats extract yield as **not applicable**,',
      'and renormalises your score over fermentation and volume — the two things an extract brewer',
      'actually controls. That is the honest scoring path, and it is the intended one.',
      '',
      '### The partial boil, and why `topUpKettle_L` is 11',
      'A 5 gal pot cannot boil a 5 gal batch. You boil ~11 L of concentrated wort and top up to',
      '19 L with cold water. The volume pipeline subtracts `topUpKettle_L` when it works back from',
      'your batch size, so **11 L there is what makes the app hand you a ~10.8 L pre-boil target**',
      'that fits the pot with boil-over headroom, instead of an impossible 21 L.',
      'If your pot or your batch is a different size, change this number first — everything',
      'downstream of it is wrong until you do.',
      '',
      '**Two numbers will look wrong on a partial boil. They are not.**',
      '- The reported **post-boil volume (~20 L) exceeds your 18.9 L pot.** It is the *diluted*',
      '  batch — wort plus top-up water — not what is simmering on the stove. What has to fit the',
      '  pot is the **pre-boil** figure (~10.8 L), and it does.',
      '- The reported **sparge water (~10.8 L)** is not a sparge. With nothing entered as a mash',
      '  addition the mash water is zero, so the pipeline books your whole brewing volume under',
      '  "sparge". Read it as "the water that goes in the pot".',
      '',
      '### A note on hop bitterness',
      '`hopUtilizationMultiplier` stays at 1. A partial boil is more concentrated and therefore',
      'less efficient at isomerising hops, but the engine already derives IBUs from the *average',
      'boil gravity* it computes from your pre- and post-boil volumes, so that penalty is applied',
      'for you. Do not double it by dropping the multiplier.',
      '',
      '### Measure these first, in this order',
      '1. **Your actual boil volume and top-up.** Mark your pot. This is the whole ball game on a',
      '   partial boil — get it wrong and every target moves.',
      '2. **Boil-off on your stove.** Ranges vary enormously; 1.5 L/hr is a starting guess, and a',
      '   60 min water boil will tell you the truth in one afternoon.',
      '3. **Steeping extraction (~35 %)** — only if you steep enough specialty grain to matter.',
      '   You calibrate it by editing the discounted `ppg` on the steeped grain, not this profile.',
      '4. **Kettle dead space** after transfer.',
      '',
      '> Estimates, not measurements. Recalibrate after brew day one.',
    ].join('\n') + COMPETITION_NOTE,

  schemaVersion: 1,
}

/* -------------------------------------------------------------------------- */
/* 7. Small-batch stovetop all-grain — 5 gal pot, 2.5 gal batches              */
/* -------------------------------------------------------------------------- */

export const STOVETOP_SMALL_BATCH_PROFILE: EquipmentProfile = {
  id: STOVETOP_SMALL_BATCH_PROFILE_ID,
  name: 'Small-batch stovetop all-grain — 5 gal pot, 2.5 gal batches',
  isDefault: false,

  // One pot and a bag. The kettle IS the mash tun, so this repeats rather than
  // claiming a vessel that does not exist — same convention as the BIAB profile.
  mashTunVolume_L: 18.9,
  mashTunDeadSpace_L: 0, // the bag is lifted out over the pot; everything drains back
  kettleVolume_L: 18.9, // 5 US gal stockpot
  kettleDeadSpace_L: 0.75, // ESTIMATE — no false bottom, but the hop/trub bed is a big fraction here
  fermenterVolume_L: 11.4, // 3 US gal bucket / carboy — the standard pair for a 2.5 gal batch
  fermenterDeadSpace_L: 0.5,

  evaporationRate_LperHr: 2.6, // ESTIMATE — ≈ 0.7 US gal/hr, the stovetop-BIAB planning figure
  coolingShrinkage_pct: 4,
  topUpKettle_L: 0,
  topUpWater_L: 0,
  grainAbsorption_LperKg: 0.8, // ESTIMATE — squeezed bag, same as the 10 gal BIAB kettle

  mashEfficiency_pct: 76, // ESTIMATE — same bag, same crush, same method as the 10 gal BIAB kettle
  brewhouseEfficiency_pct: 70, // ESTIMATE — 76 less a proportionally large kettle loss

  ibuFormula: 'tinseth',
  srmFormula: 'morey',
  abvFormula: 'simple',
  hopUtilizationMultiplier: 1,

  calibrationNotes_md:
    [
      '## Small-batch stovetop all-grain — 5 gal (18.9 L) pot, 2.5 gal (9.5 L) batches',
      '',
      'Apartment and city brewing: one pot, one bag, a kitchen range, and a batch small enough',
      'to carry to the sink. This is a **full all-grain** profile — do not confuse it with the',
      'extract stockpot profile, which shares the same pot and almost nothing else.',
      '',
      'Nothing here is a branded product, so **there is no manufacturer spec sheet**. The pot',
      'size is known; every other number is an estimate and is labelled as one.',
      '',
      '### Known from the vessel',
      '- **Pot 18.9 L (5 US gal)**, doubling as the mash tun',
      '- **Fermenter 11.4 L (3 US gal)** — the standard pair for a 2.5 gal batch',
      '- **Practical grist ceiling ~3 kg.** Not the pot wall — the *mash* is the fullest this pot',
      '  ever gets. A full-volume mash of 2.2 kg sits at ~16.4 L of the 18.9 L pot once the grain',
      '  displaces its own ~1.4 L. The boil then starts ~3 L lower, near 13.2 L.',
      '',
      '### Starting estimates — NOT measured on your rig',
      '| Field | Ships as | Why |',
      '|---|---|---|',
      '| `evaporationRate_LperHr` | 2.6 | ≈ 0.7 US gal/hr — the figure small-batch stovetop-BIAB guides plan 2.5 gal recipes around. It is the **bottom** of the reported band; see below |',
      '| `kettleDeadSpace_L` | 0.75 | no false bottom (so less than a 3-vessel kettle), but a whole batch of hops and hot break sits in 10 L instead of 21 |',
      '| `grainAbsorption_LperKg` | 0.8 | squeezed bag — and at this size you *will* squeeze, because 0.3 L is 3 % of the batch |',
      '| `mashEfficiency_pct` | 76 | full-volume, no sparge, shop crush — the same mash the 10 gal BIAB profile describes, because it is the same mash |',
      '| `brewhouseEfficiency_pct` | 70 | 76 × (1 − 0.75 ÷ 10.6 post-boil) ≈ 70.6. The kettle loss is ~7 % of everything you collected |',
      '',
      '**A note on that 70 %, because it looks wrong next to its sibling.** The 10 gal BIAB profile',
      'ships 68 % on an identical mash. This one derives 70 from its own kettle loss; that one was',
      'hand-picked slightly more conservatively. **Neither is a measurement, and the gap is not a',
      'claim that small batches extract better** — a 2.5 gal batch has no extraction advantage over',
      'a 5 gal one. If you moved down to this pot from a 5 gal kettle, expect *your* number, not a',
      'free two points. This is exactly the several-points-apart-on-identical-rigs problem the',
      'competition note at the bottom describes, visible inside one file.',
      '',
      '**Boil-off is the number that will bite you, and this profile ships the optimistic end of it.**',
      '2.6 L/hr is ~20 % of a 13 L pre-boil per hour — proportionally the highest of any profile in',
      'this app, because evaporation tracks the *surface* of the pot while volume tracks its depth,',
      'and a 2.5 gal batch in a 5 gal pot is shallow. (The corollary is the one brewers get wrong:',
      '**boil-off is set by your pot, not by your batch.** The same pot boiling 2.5 gal and 5 gal',
      'loses roughly the same litres per hour — which is exactly why it hurts proportionally more',
      'down here.)',
      '',
      'Reported stovetop rates for 2.5 gal batches run **0.7–1.0 US gal/hr (2.6–3.8 L/hr)** and this',
      'profile ships the 0.7. If your range is closer to 1.0 and you leave this at 2.6, you will boil',
      'off ~1.2 L more than planned and land ~1.2 L **short** into the fermenter — roughly 3× the',
      'volume metric’s half-credit tolerance at this batch size. Kitchen ranges vary more than any',
      'other heat source in this file: a weak electric coil can come in under 2.6 and a high-output',
      'gas burner will beat 3.8. Lid position moves it more than the burner does. **This is the one',
      'field where "I will calibrate later" costs you a war entry.**',
      '',
      '### Two ways to mash, and the field that picks between them',
      "The volume pipeline splits water into mash + sparge from the *recipe's*",
      '`mashThickness_LperKg` (default 2.6), not from this profile.',
      '',
      '- **Full-volume, no sparge** — the usual one-pot method. Set `mashThickness_LperKg` to',
      '  roughly **6.8** (strike ÷ grist) and the computed sparge drops to ~0. The mash then fills',
      '  the pot to ~87 %, which is fine — you are not boiling yet, and the bag comes out before',
      '  you are.',
      '- **Mash + dunk sparge** — leave the default 2.6 and the app asks for a ~9 L rinse, which',
      '  needs a second pot on a second burner. Worth a few points of efficiency if you have the',
      '  space; the 76/70 above assumes you do **not**, so raise both fields if you do.',
      '',
      'Leave it at 2.6 while brewing full-volume and the app will tell you to sparge 9 L you were',
      'never going to heat.',
      '',
      '### Measure these first, in this order',
      '1. **Into-fermenter volume**, and measure it *well* — see the scoring note below. At 9.5 L',
      '   this single reading moves your extract-yield score twice as hard as it moves a 5 gal',
      "   brewer's, and it is the cheapest thing on this list to fix.",
      '2. **Boil-off on your own stove.** 60 min water boil, measure both ends, same lid position',
      '   you actually brew with. The estimate above has the widest error bars of anything here.',
      '3. **Grain absorption** — 0.8 vs 1.0 L/kg is only ~0.45 L on a 2.2 kg bill, but that is',
      '   5 % of this batch.',
      '4. **Brewhouse efficiency** from a pitch-time gravity reading.',
      '',
      '> Estimates, not measurements. Recalibrate after brew day one.',
    ].join('\n') +
    SMALL_BATCH_NOTE +
    COMPETITION_NOTE,

  schemaVersion: 1,
}

/* -------------------------------------------------------------------------- */
/* 8. 3-vessel HERMS — 15/15/20 gal, 10 gal batches                           */
/* -------------------------------------------------------------------------- */

export const HERMS_3V_10GAL_PROFILE: EquipmentProfile = {
  id: HERMS_3V_10GAL_PROFILE_ID,
  name: '3-Vessel HERMS — 15/15/20 gal, 10 gal batches',
  isDefault: false,

  mashTunVolume_L: 56.8, // 15 US gal
  mashTunDeadSpace_L: 2.0, // ESTIMATE — under the false bottom + the recirculation loop, see notes
  kettleVolume_L: 75.7, // 20 US gal
  kettleDeadSpace_L: 3.0, // ESTIMATE — whirlpool trub cone + transfer-side chiller/hose hold-up
  fermenterVolume_L: 56.8, // 15 US gal conical — the standard pair for a 10 gal batch
  fermenterDeadSpace_L: 2.0,

  evaporationRate_LperHr: 5.7, // ESTIMATE — ≈ 1.5 US gal/hr, mid of the reported 1–2 gal/hr band
  coolingShrinkage_pct: 4,
  topUpKettle_L: 0,
  topUpWater_L: 0,
  grainAbsorption_LperKg: 1.04, // ESTIMATE — 0.5 qt/lb, drained lauter bed, same as the cooler rig

  mashEfficiency_pct: 82, // ESTIMATE
  brewhouseEfficiency_pct: 76, // ESTIMATE — the highest shipped, and the notes justify it

  ibuFormula: 'tinseth',
  srmFormula: 'morey',
  abvFormula: 'simple',
  hopUtilizationMultiplier: 1,

  calibrationNotes_md:
    [
      '## 3-vessel HERMS — 15 gal HLT + 15 gal mash tun + 20 gal kettle, 10 gal batches',
      '',
      'The advanced tier: a pump recirculates the mash through a coil sitting in the hot liquor',
      'tank, so mash temperature is held by a water jacket instead of by direct fire. Double',
      'batches, fly sparge, and — the actual selling point — **repeatability**.',
      '',
      'This is a *class* of rig (Spike, Ss Brewtech, Blichmann and every welded one-off), not a',
      'single SKU, so the vessel sizes are the standard sizing rather than one vendor’s part',
      'numbers. Everything else is an estimate.',
      '',
      '### Known from the vessel sizing',
      '- **15 / 15 / 20 US gal (56.8 / 56.8 / 75.7 L)** for a 10 gal batch — Blichmann publishes',
      '  exactly this split, and matches HLT to mash tun so sparge water is never the constraint',
      '- **Fill the mash tun to no more than 80 % of capacity** (Blichmann’s own rule) → ~45 L',
      '  usable → a practical **grist ceiling near 14 kg (31 lb)** at 2.6 L/kg once the grain',
      '  displaces its own volume. That covers a 10 gal batch up to roughly OG 1.075.',
      '- The 20 gal kettle is deliberately oversized: a 10 gal batch computes a ~48 L pre-boil,',
      '  which is 64 % of it. That headroom is the whole reason the boil kettle is a size up.',
      '',
      '### Starting estimates — NOT measured on your rig',
      '| Field | Ships as | Why |',
      '|---|---|---|',
      '| `evaporationRate_LperHr` | 5.7 | ≈ 1.5 US gal/hr; 10 gal systems report 1–2 gal/hr depending on element power and how hard you drive it |',
      '| `mashTunDeadSpace_L` | 2.0 | wort under the false bottom **plus the recirculation loop** — see the double-counting note |',
      '| `kettleDeadSpace_L` | 3.0 | whirlpool trub cone in a 16" kettle + the transfer-side chiller and hose |',
      '| `grainAbsorption_LperKg` | 1.04 | 0.5 qt/lb, drained bed, not pressed |',
      '| `mashEfficiency_pct` | 82 | recirculated bed + fly sparge; a good fly sparge is worth 2–3 pp of lauter efficiency over batch sparging |',
      '| `brewhouseEfficiency_pct` | 76 | 82 × (1 − 3.0 ÷ 42.7 post-boil) ≈ 76.2 |',
      '',
      '**76 % is the highest brewhouse efficiency shipped in this app, and that is deliberate.**',
      'Reported HERMS results cluster in the 73–80 % band and 80 %+ is achievable on a tuned rig,',
      'so 76 is a middling figure *for this class*, not an optimistic one. Two structural reasons',
      'it sits above the all-in-ones: a fly sparge rinses a bed that recirculation kept uniform,',
      'and the kettle loss is a smaller share of a 38 L batch than of a 19 L one. It is still an',
      'estimate. Channel the bed by recirculating too fast and you will land under 70 %.',
      '',
      '### Three vessels, three losses — and how not to count one of them twice',
      'All-in-one rigs are easy: one vessel, one dead space. Three vessels are where profiles',
      'quietly double-charge themselves. The split used here:',
      '',
      '| Loss | Where it goes | Why |',
      '|---|---|---|',
      '| Wort under the mash tun false bottom | `mashTunDeadSpace_L` | never reaches the kettle |',
      '| **HERMS coil + hoses + pump head** | `mashTunDeadSpace_L` | it holds *wort*, and whatever you do not blow back at the end of the mash is lost on the mash side |',
      '| Kettle trub cone below the pickup | `kettleDeadSpace_L` | collected, boiled, not transferred |',
      '| Chiller + transfer hose | `kettleDeadSpace_L` | same — it left the kettle and never reached the fermenter |',
      '| **HLT dead space** | **nowhere — on purpose** | it holds *water*, not wort. See below. |',
      '',
      '**Do not add your HLT loss to either dead-space field.** The HLT strands sparge water, and',
      'sparge water is not yet beer — losing 1 L there means you sparged 1 L less, which the app',
      'already accounts for by asking for a specific `spargeWater_L`. Booking it as a wort loss',
      'would inflate every computed volume upstream. The correct handling is operational: **heat',
      'the sparge volume the app asks for, plus your HLT dead space, and no more.**',
      '',
      '**Blow-back changes which number is right.** If you push the recirculation loop back into',
      'the tun with the pump or with CO₂ at the end of the mash, the coil and hoses are not a loss',
      'at all — drop `mashTunDeadSpace_L` toward 1.0 (false bottom only). If you do not, a 25 ft',
      'coil plus hoses is easily 1 L on its own. **Only one of these two is true on your rig, and',
      'this profile has guessed.**',
      '',
      '### Sizing your sparge, and what the app is telling you',
      'A 10 gal batch here computes roughly a 21 L mash and a **~38 L sparge**. That is not a',
      'mistake and it is not a thin mash — it is what a 2.6 L/kg mash on an 8 kg bill plus a 48 L',
      'pre-boil target arithmetically requires. Two consequences worth knowing before brew day:',
      'your HLT has to hold 38 L *plus* its own dead space (a 15 gal one does, comfortably), and',
      'a fly sparge of that volume wants to take close to an hour if you want the 82 % above.',
      '',
      '### Measure these first, in this order',
      '1. **Mash tun dead space, including the recirculation loop.** Specific to your false bottom',
      '   and your plumbing, and the one number above most likely to be wrong on your rig by a',
      '   litre in either direction.',
      '2. **Boil-off.** 1–2 US gal/hr is a factor-of-two range and it is entirely set by how much',
      '   power you leave on. Boil water for 60 min at your normal setting and settle it.',
      '3. **Brewhouse efficiency** from a pitch-time gravity reading. On this rig it should be the',
      '   most *repeatable* number you own — if it moves more than a couple of points between',
      '   brews, suspect the bed (crush, recirculation rate, channeling) before the profile.',
      '4. **Kettle dead space** after transfer, hops and all.',
      '',
      '### One scale effect in your favour, and one that is not',
      'At a 38 L target the volume dead band finally leaves its 0.25 L floor and uses the **1 % of',
      'target** branch instead — 0.38 L. That is the tightest *relative* volume band of any',
      'profile here, so a rig sold on repeatability is also the one held to it.',
      '',
      'Extract yield goes the other way: a 0.25 L volume misread is worth only ~0.5 pp of implied',
      'efficiency at this size, versus ~0.9 pp on a 19 L batch. But the gravity axis does **not**',
      'scale, and it gets slightly *worse* with efficiency: at 76 % and OG 1.050 a single 0.001 SG',
      'tick is 1.52 pp, and on a 1.040 session beer it is **1.9 pp — wider than the entire 1.5 pp',
      'dead band.** Big rig, small beer, one hydrometer tick, half your extract-yield credit gone.',
      'Take a second reading and average it.',
      '',
      '> Estimates, not measurements. Recalibrate after brew day one.',
    ].join('\n') + COMPETITION_NOTE,

  schemaVersion: 1,
}

/* -------------------------------------------------------------------------- */
/* 9. Anvil Foundry 6.5 gal                                                    */
/* -------------------------------------------------------------------------- */

export const ANVIL_FOUNDRY_65_PROFILE: EquipmentProfile = {
  id: ANVIL_FOUNDRY_65_PROFILE_ID,
  name: 'Anvil Foundry 6.5 gal (120 V)',
  isDefault: false,

  // Single vessel: the malt pipe sits inside the kettle, so mash tun == kettle.
  // 6.5 US gal = 24.6 L (published total volume).
  mashTunVolume_L: 24.6,
  mashTunDeadSpace_L: 0, // malt pipe drains back into the same kettle
  kettleVolume_L: 24.6,
  kettleDeadSpace_L: 1.5, // ESTIMATE — same as the 10.5: same 12.5" bore, same 7" spigot height
  fermenterVolume_L: 11.4, // 3 US gal — the honest pair for a 2.5 gal batch
  fermenterDeadSpace_L: 0.5,

  evaporationRate_LperHr: 1.9, // ≈ ½ US gal/hr @ 120 V, 100 % power — Anvil manual, covers both sizes
  coolingShrinkage_pct: 4,
  topUpKettle_L: 0,
  topUpWater_L: 0,
  grainAbsorption_LperKg: 1.0, // ESTIMATE — basket drip-drained, not squeezed

  mashEfficiency_pct: 78, // ESTIMATE — same recirculated basket as the 10.5
  brewhouseEfficiency_pct: 68, // ESTIMATE — below the 10.5's 70; the fixed losses do not shrink

  ibuFormula: 'tinseth',
  srmFormula: 'morey',
  abvFormula: 'simple',
  hopUtilizationMultiplier: 1,

  calibrationNotes_md:
    [
      '## Anvil Foundry™ 6.5 gal — all-in-one electric, 2.5 gal batches',
      '',
      'The small sibling of the 10.5 that already ships in this app. It is **not** a scaled-down',
      '10.5 — and the way it is *not* scaled is the opposite of the intuitive one. Anvil’s own',
      'dimension table says both sizes share a **12.5" tank diameter**, a **17" handle span**, a',
      '**7" spigot height** and the **same dual-voltage element**. The 6.5 is the same cylinder,',
      'shorter (24.5" total vs 33"). Only the height and the grist ceiling changed.',
      '',
      'That one fact decides three of the numbers below, so it is worth stating plainly: **nothing',
      'that depends on bore or on plumbing scales down here.** Boil surface, the wort stranded',
      'under the false bottom, and the wort below the spigot are all the same as on the big unit.',
      'What halves is the batch you are dividing them into.',
      '',
      '### From the manufacturer (spec, not guesswork)',
      '- **Total volume 6.5 US gal (24.6 L)**; **ideal batch size 2.5 gal**, marketed for 2.5–3 gal',
      '- **Max grist 8 lb (3.6 kg)** — half the 10.5’s 16 lb, and the hard ceiling on gravity here',
      '- Dual voltage: **1600 W @ 120 V / 2800 W @ 240 V** — the *same* elements as the 10.5',
      '- **Tank diameter 12.5", total height 24.5", spigot 7" from the base** — bore and spigot',
      '  identical to the 10.5; only the height differs',
      '- **Boil-off ≈ ½ US gal/hr (1.9 L/hr) at 120 V; ≈ 1 US gal/hr (3.8 L/hr) at 240 V**, both',
      '  *at 100 % power* — Anvil’s manual states this once for the Foundry and the manual covers',
      '  both sizes, so it is a published figure for this rig, not a guess copied off the 10.5.',
      '',
      '⚡ **Voltage — the largest single volume error available on this rig.** The Foundry ships',
      'from the factory with the selector set to **240 V**; 120 V is the alternate configuration.',
      'This profile is the **120 V** one and carries the 120 V boil-off. If you run yours on 240 V,',
      '**set `evaporationRate_LperHr` to 3.8** — leave it at 1.9 and the app under-plans your',
      'pre-boil by ~1.9 L on a 9.5 L batch, which is five times the volume metric’s half-credit',
      'tolerance. Same machine, same profile, wrong number.',
      '',
      'Two more caveats on that 1.9, in the honest direction:',
      '',
      '- Anvil’s figure is **at 100 % power**, and the manual tells you to throttle the boil with',
      '  the power percentage. Hold a gentle boil at 70 % and you will evaporate less than 1.9.',
      '- **1.9 L/hr is ~14 % of this rig’s pre-boil per hour**, against ~8 % on the 10.5 — same',
      '  litres, half the batch. The same absolute error in this field costs a 6.5 owner twice as',
      '  much of their beer.',
      '',
      'Sanity-check against physics rather than trusting any of it: vaporising a litre of wort',
      'takes ~630 Wh of latent heat once it is already at temperature, so 1600 W caps you at',
      '**~2.5 L/hr with every watt going to steam**. 1.9 L/hr is ~75 % of that ceiling, the right',
      'order for an open vessel losing the rest through its walls — and 3.8 L/hr on 240 V is ~85 %',
      'of the corresponding 2800 W ceiling. Both published figures survive the energy balance.',
      '',
      '**Measure boil-off before your first war entry.** It is the highest-leverage 60 minutes of',
      'calibration available on this rig.',
      '',
      '### Starting estimates — NOT measured on your unit',
      '| Field | Ships as | Why |',
      '|---|---|---|',
      '| `kettleDeadSpace_L` | 1.5 | **the same as the 10.5, not less.** Same 12.5" bore, same 7" spigot height, same pump and hose — there is no geometry here that shrinks. A Foundry owner who measured a drained 10.5 flat reported ~1.6 L left in the vessel, which is where this figure comes from |',
      '| `grainAbsorption_LperKg` | 1.0 | basket drip-drained, no squeeze (≈ 0.5 qt/lb) |',
      '| `mashEfficiency_pct` | 78 | recirculated basket, shop crush — same mash as the 10.5 |',
      '| `brewhouseEfficiency_pct` | 68 | 78 × (1 − 1.5 ÷ 11.4 post-boil) ≈ 67.7 |',
      '| `fermenterVolume_L` | 11.4 | generic 3 gal pair, not part of the Foundry |',
      '',
      '**Why 68 % and not the 10.5’s 70 %.** Nothing about the mash is worse on the small unit —',
      '`mashEfficiency_pct` is identical, and now demonstrably so: it is the same basket in the same',
      'bore. What changes is only the denominator. The 1.5 L stranded below the false bottom and the',
      'spigot is **13 % of the wort you collected** here versus 7 % on the 10.5. Fixed losses are the',
      'whole story of small-batch brewing, and this is the single line where the app shows it to you.',
      '',
      '**A published cross-check, and where it disagrees.** Anvil’s manual carries its own water',
      'chart for a 2.5 gal no-sparge batch on this unit: **3.8 gal (14.4 L) of total water for a',
      '4.5 lb bill**, ending the boil at **2.75 gal (10.4 L)**. This profile computes ~15.5 L of',
      'water and a ~11.4 L post-boil for a comparable bill — about **1 L more on both**, and every',
      'bit of that gap is `kettleDeadSpace_L`. Anvil’s chart implicitly assumes you recover all but',
      '~0.5 L; the measured figure above says 1.5 L. **Only one of those is true on your unit, and',
      'the difference is worth ~6 pp of your extract-yield target** (78 × (1 − 0.5 ÷ 10.4) ≈ 74 vs.',
      'the 68 shipped here) **and ~2.6× the volume metric’s half-credit tolerance.** Drain',
      'the vessel the way you actually drain it, measure what is left, and put that number here.',
      '',
      '### Measure these first, in this order',
      '1. **Kettle dead space** — promoted to first on this rig, and only on this rig. It is the one',
      '   number where the manufacturer’s own chart and a real measurement disagree by ~1 L, and on',
      '   a 9.5 L batch 1 L is 2.6× the volume metric’s half-credit tolerance. Drain, then measure.',
      '2. **Boil-off**, for the reason above — and check your voltage selector first. 60 min water',
      '   boil at your usual power setting and lid position.',
      '3. **Into-fermenter volume** — and read it properly; see the scoring note below.',
      '4. **Brewhouse efficiency** from a pitch-time gravity reading.',
      '',
      '> Estimates, not measurements. Recalibrate after brew day one — your targets are',
      '> computed from these numbers, and your accuracy is only as honest as they are.',
    ].join('\n') +
    SMALL_BATCH_NOTE +
    COMPETITION_NOTE,

  schemaVersion: 1,
}

/* -------------------------------------------------------------------------- */
/* 10. Speidel Braumeister 20 L                                                */
/* -------------------------------------------------------------------------- */

export const BRAUMEISTER_20L_PROFILE: EquipmentProfile = {
  id: BRAUMEISTER_20L_PROFILE_ID,
  name: 'Speidel Braumeister 20 L (230 V)',
  isDefault: false,

  // Malt pipe sits inside the same vessel, so mash tun == kettle. Both carry the
  // published 25 L MAX FILL mark, not a shell volume — see the notes.
  mashTunVolume_L: 25,
  mashTunDeadSpace_L: 0, // the malt pipe drains into the vessel it is standing in
  kettleVolume_L: 25,
  kettleDeadSpace_L: 1.5, // ESTIMATE — trub + what sits below the outlet + the pump and its hose
  fermenterVolume_L: 30,
  fermenterDeadSpace_L: 1.0,

  evaporationRate_LperHr: 1.8, // ESTIMATE — owners report 1.5–2 L/hr; Speidel publishes none
  coolingShrinkage_pct: 4,
  topUpKettle_L: 0,
  topUpWater_L: 0,
  grainAbsorption_LperKg: 0.85, // ESTIMATE — 0.853 L/kg is the figure BM owners back-fit from real brews

  mashEfficiency_pct: 78, // ESTIMATE
  brewhouseEfficiency_pct: 72, // ESTIMATE — with the malt-pipe rinse Speidel's process calls for

  ibuFormula: 'tinseth',
  srmFormula: 'morey',
  abvFormula: 'simple',
  hopUtilizationMultiplier: 1,

  calibrationNotes_md:
    [
      '## Speidel Braumeister 20 L — automated malt-pipe system, 230 V',
      '',
      'The European counterpart to the all-in-ones above, and the first non-US-market profile in',
      'this app. The malt pipe sits in the wort and the pump drives wort *up* through the grain',
      'bed rather than draining it down — which is why its water arithmetic does not match any',
      'other rig here.',
      '',
      '### From the manufacturer (spec, not guesswork)',
      '- **Max fill 25 L** (the upper mark on the centre tie rod) — the number that actually',
      '  constrains you, and what `kettleVolume_L` carries here',
      '- **≈ 23 L of wort → ≈ 20 L of beer** per brew; **minimum 16 L** of beer (a shortened malt',
      '  pipe is sold to take the 20 L unit down to ~10 L test batches)',
      '- **Max malt 6.0 kg** (7 kg with the LOB set)',
      '- **2000 W heating coil, 230 V ~, 1 × 9 W pump, min. fuse protection 10 A** — the 2017',
      '  operating manual’s technical-data table for the 20 L. Later PLUS models list a larger pump;',
      '  nothing in this profile reads pump wattage, so it is here for identification only.',
      '- **Speidel’s own water figures:** mash in with **23 L** in the vessel, and budget **25–30 L**',
      '  of brewing water for the batch. Those two bracket the rinse at ~2–7 L. They matter — see',
      '  the mash-thickness section below, which is the one setting that makes this rig behave.',
      '',
      '⚡ **Voltage — read this before copying the wattage anywhere.** This profile is the **230 V**',
      'unit, and 2000 W at 230 V is Speidel’s own published figure. A **110 V** version is sold in',
      'North America; retailer listings for it quote the same 2000 W *and* "protection at least',
      '10 amp", which cannot both be true — 2000 W at 110 V draws ~18 A. We can now say which half',
      'is suspect: **Speidel’s manual gives "10 Amp" as the fuse rating of the 230 V machine**, where',
      '2000 W draws 8.7 A and a 10 A fuse is exactly right. The US listing has copied the European',
      'electrical line wholesale, so the amperage is the part that does not belong. That does *not*',
      'promote the 2000 W to verified for the 110 V unit — it only means the contradiction is not',
      'evidence against it. **Read the plate on your own machine.** Element power drives boil-off,',
      'and boil-off drives every volume target below; a wattage copied off the wrong regional',
      'variant is the single easiest way to make this whole profile lie to you.',
      '',
      '### `kettleVolume_L` is the fill mark, not the shell — deliberately',
      'Other profiles in this file carry a vessel’s total volume. This one carries Speidel’s 25 L',
      'max-fill mark instead, because that is the limit the machine actually enforces and the shell',
      'volume above the mark is not usable brewing space. It also makes the app’s own warnings land',
      'on the right number.',
      '',
      '### Starting estimates — NOT measured on your unit',
      '| Field | Ships as | Why |',
      '|---|---|---|',
      '| `evaporationRate_LperHr` | 1.8 | owners report 1.5–2 L/hr; Speidel publishes no figure, and by their own account the boil is kept gentle on purpose to avoid boil-overs |',
      '| `kettleDeadSpace_L` | 1.5 | trub, what sits below the outlet valve, and the pump plus its hose |',
      '| `grainAbsorption_LperKg` | 0.85 | 0.853 L/kg is the value 20 L owners back-fit from measured brews — lower than a drained lauter bed because the pipe is lifted and drains hard |',
      '| `mashEfficiency_pct` | 78 | typical of the recirculated malt pipe at a ~1.2 mm crush |',
      '| `brewhouseEfficiency_pct` | 72 | 78 × (1 − 1.5 ÷ 22.4 post-boil) ≈ 72.8. Owners report 72–75 % *with* the rinse below; without it, lower |',
      '',
      '### The 25 L mark is the whole design, and it forces a rinse',
      'Work the numbers for the standard 20 L batch and the machine’s published limits fall out of',
      'the arithmetic:',
      '',
      '- 20 L into the fermenter + 1.5 L kettle loss, ÷ 0.96 chill shrinkage → **22.4 L post-boil**',
      '  (Speidel says "approx. 23 L of wort" — the model and the spec sheet agree)',
      '- + 1.8 L boiled off over 60 min → **~24.2 L pre-boil**, against a 25 L mark',
      '',
      'That leaves **0.8 L of headroom**, which is why the next part matters:',
      '',
      '**This is NOT a full-volume BIAB rig, and setting it up as one will not fit.** A true',
      'full-volume mash for a 20 L batch needs ~28 L in the vessel — 3 L *over* the fill mark. The',
      'Braumeister’s answer, and Speidel’s documented process, is to mash with most of the water',
      'and **rinse the malt pipe** as it drains. Set the recipe’s `mashThickness_LperKg` to about',
      '**4.8** and the app computes a ~21.6 L mash and a **~6.4 L rinse**, ~28 L of water in total.',
      'Check that against Speidel’s own numbers rather than against forum lore: the manual says mash',
      'in with **23 L** and budget **25–30 L** of brewing water. The 4.8 setting lands inside both —',
      'a mash 1.4 L under Speidel’s fill and a total inside their band — and it is the process that',
      'gets the 72 % above. Leave it at the 2.6 default and the app plans an 11.7 L mash and a',
      '**~16 L rinse**: a fifth of your grain bill mashing in a puddle, and a rinse two and a half',
      'times the size of the real one.',
      '',
      'Why 4.8 and not the 5.1 that would put the mash exactly on Speidel’s 23 L: fit. 21.6 L of',
      'water plus 4.5 kg of grain displacing ~2.8 L is **~24.4 L in the vessel during the mash** —',
      'just under the mark. Dial it to 23 L of mash water and the same sum reads ~25.8 L, *over* it.',
      'Speidel and this model are using slightly different grain-displacement assumptions and there',
      'is no way to settle that from a spec sheet, so the profile takes the side with headroom.',
      'Either way Speidel’s 6 kg malt ceiling and 20 L output are not arbitrary — they are where',
      'this sum stops working.',
      '',
      '⚠️ **A 90 minute boil does not fit at 20 L.** Another 30 min at 1.8 L/hr puts pre-boil at',
      '**~25.1 L — over the mark.** Pilsner brewers: drop the batch to ~18.5 L, or accept a lower',
      'into-fermenter volume, or measure a lower real boil-off and prove you have the room. Do not',
      'just fill past the line.',
      '',
      '### Measure these first, in this order',
      '1. **Boil-off at your voltage.** Everything above is downstream of it, and with only 0.8 L',
      '   of headroom at 20 L you have less room to be wrong than on any other profile here.',
      '2. **Grain absorption.** 0.85 L/kg is a back-fit from other people’s brews, and on a 4.5 kg',
      '   bill the difference between 0.85 and 1.0 is 0.7 L — most of your headroom.',
      '3. **Brewhouse efficiency** from a pitch-time gravity reading, *with* the rinse you actually',
      '   perform. Rinsing or not is worth several points and the app cannot see which you did.',
      '4. **Kettle dead space** after transfer.',
      '',
      '> Estimates, not measurements. Recalibrate after brew day one.',
    ].join('\n') + COMPETITION_NOTE,

  schemaVersion: 1,
}

/**
 * Every non-default system profile, in the order they are offered to a new user.
 * All-in-ones first (largest installed base), then multi-vessel, then entry-level.
 *
 * The numbered sections above are stable identity — section N owns profile id
 * `…-000N-…` forever. This array is presentation order and is free to change, so
 * the four profiles added after the first six slot in beside the rigs they are
 * most often cross-shopped against rather than trailing on the end.
 */
export const SYSTEM_PROFILES: readonly EquipmentProfile[] = [
  ANVIL_FOUNDRY_105_PROFILE,
  ANVIL_FOUNDRY_65_PROFILE,
  GRAINFATHER_G30_PROFILE,
  BREWZILLA_35_GEN4_PROFILE,
  BRAUMEISTER_20L_PROFILE,
  HERMS_3V_10GAL_PROFILE,
  COOLER_3V_10GAL_PROFILE,
  BIAB_10GAL_PROPANE_PROFILE,
  STOVETOP_SMALL_BATCH_PROFILE,
  EXTRACT_5GAL_STOCKPOT_PROFILE,
] as const
