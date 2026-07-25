import { describe, expect, it } from 'vitest'
import { calcBrewhouseEfficiency } from '@/lib/brewing/batch/efficiency'
import { calculateRecipe } from '@/lib/brewing/calc/pipeline'
import { B40PRO_PROFILE, B40PRO_PROFILE_ID } from '@/lib/brewing/defaults/b40pro'
import {
  ANVIL_FOUNDRY_65_PROFILE,
  ANVIL_FOUNDRY_105_PROFILE,
  BIAB_10GAL_PROPANE_PROFILE,
  BRAUMEISTER_20L_PROFILE,
  BREWZILLA_35_GEN4_PROFILE,
  COOLER_3V_10GAL_PROFILE,
  EXTRACT_5GAL_STOCKPOT_PROFILE,
  GRAINFATHER_G30_PROFILE,
  HERMS_3V_10GAL_PROFILE,
  STOVETOP_SMALL_BATCH_PROFILE,
  SYSTEM_PROFILES,
} from '@/lib/brewing/defaults/systems'
import { BJCP_2021_STYLES } from '@/lib/brewing/styles/bjcp-2021'
import { type EquipmentProfile, EquipmentProfileSchema } from '@/lib/brewing/types/equipment'
import { type Recipe, RecipeSchema } from '@/lib/brewing/types/recipe'
import type { FermentableUse } from '@/lib/brewing/types/recipe-parts'

const NOW = '2026-07-25T12:00:00.000Z'

/* -------------------------------------------------------------------------- */
/* Schema + identity                                                          */
/* -------------------------------------------------------------------------- */

describe('SYSTEM_PROFILES', () => {
  it('exports one profile per popular system', () => {
    expect(SYSTEM_PROFILES).toHaveLength(10)
    expect(SYSTEM_PROFILES).toEqual([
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
    ])
  })

  it('covers the batch sizes, not just the brands', () => {
    // The gap this closes: every original profile was a ~19 L US rig. A profile
    // list that is six flavours of one batch size is one profile, six times.
    const kettles = SYSTEM_PROFILES.map((p) => p.kettleVolume_L)
    expect(Math.min(...kettles)).toBeLessThanOrEqual(19) // small-batch / stovetop class
    expect(Math.max(...kettles)).toBeGreaterThanOrEqual(70) // double-batch class
  })

  it.each(SYSTEM_PROFILES.map((p) => [p.name, p] as const))(
    '%s satisfies EquipmentProfileSchema',
    (_name, profile) => {
      expect(() => EquipmentProfileSchema.parse(profile)).not.toThrow()
    },
  )

  it('has unique ids', () => {
    const ids = SYSTEM_PROFILES.map((p) => p.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('never collides with the seeded default profile', () => {
    expect(SYSTEM_PROFILES.map((p) => p.id)).not.toContain(B40PRO_PROFILE_ID)
  })

  it('claims no default — the B40 Pro stays the seeded default', () => {
    for (const profile of SYSTEM_PROFILES) {
      expect(profile.isDefault).toBe(false)
    }
  })

  it('names what to recalibrate, so no estimate reads as measured truth', () => {
    for (const profile of SYSTEM_PROFILES) {
      expect(profile.calibrationNotes_md.length).toBeGreaterThan(200)
      expect(profile.calibrationNotes_md.toLowerCase()).toContain('measure')
      expect(profile.calibrationNotes_md.toLowerCase()).toContain('estimate')
    }
  })

  it('tells every brewer that the efficiency field is the competition target', () => {
    // target at weight 0.40. A brewer must not learn that after the war.
    for (const profile of SYSTEM_PROFILES) {
      expect(profile.calibrationNotes_md).toContain('brewhouseEfficiency_pct')
      expect(profile.calibrationNotes_md).toContain('Calibrate before you enter a war')
    }
  })

  it('ships no efficiency outlier that would systematically skew a war', () => {
    // implies, with half credit 5 pp out. A profile far from its peers hands
    // its users a target that is trivially beaten or impossible to hit.
    const effs = SYSTEM_PROFILES.map((p) => p.brewhouseEfficiency_pct)
    for (const e of effs) {
      expect(e).toBeGreaterThanOrEqual(55)
      expect(e).toBeLessThanOrEqual(80) // >80 % brewhouse on a beginner rig is a fantasy
      // Within 15 pp of the seeded default (72). The extract pot's 62 is the low
      // end and is a partial-mash figure, not a steeping figure; the 3-vessel
      // HERMS's 76 is the high end and its notes state why a fly-sparged,
      // recirculated rig is allowed above the all-in-ones.
      expect(Math.abs(e - B40PRO_PROFILE.brewhouseEfficiency_pct)).toBeLessThanOrEqual(15)
    }
  })

  it('never claims more into the fermenter than it got out of the mash', () => {
    // brewhouse = mash less everything stranded downstream of the lauter, so
    // brewhouse > mash is not a bold estimate, it is an impossible one. Cheap
    // invariant, but it is the one an over-eager new profile would break.
    for (const profile of SYSTEM_PROFILES) {
      expect(profile.brewhouseEfficiency_pct).toBeLessThan(profile.mashEfficiency_pct)
    }
  })

  it('does not scale down what the smaller Foundry does not actually shrink', () => {
    // Anvil publishes the dimensions of both sizes, and they are the SAME
    // cylinder: 12.5" tank diameter, 17" handle span, 7" spigot height, same
    // dual-voltage element. The 6.5 is shorter (24.5" vs 33"), not narrower.
    //
    // So nothing set by bore or by plumbing may be scaled down here — the wort
    // stranded under the false bottom and below the spigot is the same litres
    // on both, and so is the boil surface the element evaporates from. An
    // earlier draft of this profile shaved the dead space to 1.3 L and the
    // evaporation "probably a little lower" on the reasoning that the 6.5 is a
    // narrower vessel. It is not. This is that error, pinned.
    expect(ANVIL_FOUNDRY_65_PROFILE.kettleDeadSpace_L).toBe(
      ANVIL_FOUNDRY_105_PROFILE.kettleDeadSpace_L,
    )
    expect(ANVIL_FOUNDRY_65_PROFILE.evaporationRate_LperHr).toBe(
      ANVIL_FOUNDRY_105_PROFILE.evaporationRate_LperHr,
    )
    expect(ANVIL_FOUNDRY_65_PROFILE.mashEfficiency_pct).toBe(
      ANVIL_FOUNDRY_105_PROFILE.mashEfficiency_pct,
    )
    // What DOES differ is the batch those fixed losses are divided into, which
    // is the whole reason the small unit ships a lower brewhouse number.
    expect(ANVIL_FOUNDRY_65_PROFILE.brewhouseEfficiency_pct).toBeLessThan(
      ANVIL_FOUNDRY_105_PROFILE.brewhouseEfficiency_pct,
    )
  })

  it('states the 240 V boil-off, because the Foundry ships set to 240 V', () => {
    // Anvil's manual: 1/2 US gal/hr at 120 V, 1 full gal/hr at 240 V, and the
    // unit leaves the factory on 240 V. A brewer who never touches the selector
    // and never touches this field under-plans pre-boil by ~1.9 L on a 9.5 L
    // batch — five times the volume metric's half-credit tolerance. The profile
    // has to say the number, not just "expect more".
    expect(ANVIL_FOUNDRY_65_PROFILE.calibrationNotes_md).toContain('3.8')
    expect(ANVIL_FOUNDRY_65_PROFILE.calibrationNotes_md).toContain('240 V')
  })

  it('keeps each new profile’s efficiency consistent with its own kettle loss', () => {
    // Every profile added in the small/large/non-US pass states the same
    // arithmetic in its notes: brewhouse ≈ mash × (1 − kettleDead ÷ post-boil).
    // Assert the shipped integer actually matches it, so a future edit to a
    // dead space cannot silently leave the efficiency — and therefore the
    for (const profile of [
      ANVIL_FOUNDRY_65_PROFILE,
      BRAUMEISTER_20L_PROFILE,
      HERMS_3V_10GAL_PROFILE,
      STOVETOP_SMALL_BATCH_PROFILE,
    ]) {
      const { recipe } = caseFor(profile)
      const postBoil = calculateRecipe(recipe, profile, NOW).volumes.postBoilVolume_L
      const derived = profile.mashEfficiency_pct * (1 - profile.kettleDeadSpace_L / postBoil)
      expect(Math.abs(profile.brewhouseEfficiency_pct - derived)).toBeLessThanOrEqual(1)
    }
  })

  it('never states the same top-up water twice', () => {
    // `topUpKettle_L` joins the wort and IS read by calcVolumes; `topUpWater_L`
    // is a separate fermenter top-up no calc reads. Setting both reads to a
    // human as double the dilution actually being added.
    for (const profile of SYSTEM_PROFILES) {
      if (profile.topUpKettle_L > 0) expect(profile.topUpWater_L).toBe(0)
    }
  })
})

/* -------------------------------------------------------------------------- */
/* Sanity check against the real calc pipeline                                */
/* -------------------------------------------------------------------------- */

const PALE_MALT = {
  ingredientId: '550e8400-e29b-41d4-a716-446655440101',
  snapshot: { name: '2-Row Pale', type: 'base', ppg: 37, color_L: 2 },
  usage: 'mash',
  afterBoil: false,
} as const satisfies Omit<FermentableUse, 'amount_kg'>

function paleAle(
  profile: EquipmentProfile,
  opts: {
    fermentables: FermentableUse[]
    mashThickness_LperKg?: number
    /** Defaults to the 19 L / 5 gal batch the original six profiles were sized for. */
    batchSize_L?: number
    /** Scaled with the batch so IBU stays in style; defaults to the 19 L charge. */
    hops_g?: number
  },
): Recipe {
  return {
    id: '7a5e2000-0001-4000-8000-000000000001',
    name: `Sanity Pale Ale — ${profile.name}`,
    type: 'all-grain',
    batchSize_L: opts.batchSize_L ?? 19,
    boilTime_min: 60,
    equipmentProfileId: profile.id,
    styleId: '18B', // BJCP 2021 American Pale Ale
    mashThickness_LperKg: opts.mashThickness_LperKg,
    fermentables: opts.fermentables,
    hops: [
      {
        ingredientId: '550e8400-e29b-41d4-a716-446655440201',
        snapshot: { name: 'Cascade', alphaAcid_pct: 5.5, form: 'pellet' },
        amount_g: opts.hops_g ?? 42,
        time_min: 60,
        use: 'boil',
      },
    ],
    yeasts: [
      {
        ingredientId: '550e8400-e29b-41d4-a716-446655440301',
        snapshot: { name: 'US-05', attenuation_min_pct: 75, attenuation_max_pct: 82, form: 'dry' },
        amount: 11.5,
      },
    ],
    miscs: [],
    mashSteps: [{ name: 'Sacc', type: 'infusion', temperature_C: 66, time_min: 60 }],
    notes_md: '',
    createdAt: NOW,
    updatedAt: NOW,
    schemaVersion: 1,
  }
}

const grain = (amount_kg: number): FermentableUse => ({ ...PALE_MALT, amount_kg })

/**
 * The same American Pale Ale on every system, scaled to what that system is
 * actually FOR. Handing the 10 gal HERMS and the 2.5 gal stovetop pot the same
 * 19 L grain bill would prove nothing about either — it would only prove the
 * pipeline still multiplies.
 */
const SANITY_CASES: readonly {
  profile: EquipmentProfile
  recipe: Recipe
}[] = [
  {
    profile: ANVIL_FOUNDRY_105_PROFILE,
    recipe: paleAle(ANVIL_FOUNDRY_105_PROFILE, { fermentables: [grain(4.5)] }),
  },
  {
    // 2.5 gal batch on the small Foundry: grain bill scaled to the batch AND to
    // this profile's lower brewhouse efficiency, not the 19 L bill halved.
    profile: ANVIL_FOUNDRY_65_PROFILE,
    recipe: paleAle(ANVIL_FOUNDRY_65_PROFILE, {
      fermentables: [grain(2.2)],
      batchSize_L: 9.46,
      hops_g: 21,
    }),
  },
  {
    profile: GRAINFATHER_G30_PROFILE,
    recipe: paleAle(GRAINFATHER_G30_PROFILE, { fermentables: [grain(4.5)] }),
  },
  {
    profile: BREWZILLA_35_GEN4_PROFILE,
    recipe: paleAle(BREWZILLA_35_GEN4_PROFILE, { fermentables: [grain(4.5)] }),
  },
  {
    // Speidel's own published batch: 20 L of beer from ~23 L of wort. The 4.8
    // L/kg thickness is the mash-and-rinse split the 25 L fill mark forces —
    // full-volume does not fit, and the default 2.6 asks for an 18 L sparge.
    profile: BRAUMEISTER_20L_PROFILE,
    recipe: paleAle(BRAUMEISTER_20L_PROFILE, {
      fermentables: [grain(4.5)],
      batchSize_L: 20,
      hops_g: 44,
      mashThickness_LperKg: 4.8,
    }),
  },
  {
    // The double batch. 10 US gal, thick mash, big fly sparge.
    profile: HERMS_3V_10GAL_PROFILE,
    recipe: paleAle(HERMS_3V_10GAL_PROFILE, {
      fermentables: [grain(8.1)],
      batchSize_L: 38,
      hops_g: 84,
    }),
  },
  {
    profile: COOLER_3V_10GAL_PROFILE,
    recipe: paleAle(COOLER_3V_10GAL_PROFILE, { fermentables: [grain(4.5)] }),
  },
  {
    // Full-volume BIAB: the recipe carries the thick-mash override, not the profile.
    profile: BIAB_10GAL_PROPANE_PROFILE,
    recipe: paleAle(BIAB_10GAL_PROPANE_PROFILE, {
      fermentables: [grain(4.5)],
      mashThickness_LperKg: 6.3,
    }),
  },
  {
    // Full-volume one-pot mash, the usual stovetop method — the profile ships
    // no thickness of its own, exactly like the 10 gal BIAB kettle above.
    profile: STOVETOP_SMALL_BATCH_PROFILE,
    recipe: paleAle(STOVETOP_SMALL_BATCH_PROFILE, {
      fermentables: [grain(2.2)],
      batchSize_L: 9.46,
      hops_g: 21,
      mashThickness_LperKg: 6.8,
    }),
  },
  {
    profile: EXTRACT_5GAL_STOCKPOT_PROFILE,
    recipe: paleAle(EXTRACT_5GAL_STOCKPOT_PROFILE, {
      fermentables: [
        {
          ingredientId: '550e8400-e29b-41d4-a716-446655440102',
          snapshot: { name: 'Pale DME', type: 'extract', ppg: 44, color_L: 4 },
          amount_kg: 2.7,
          usage: 'boil', // extract is not mashed — the engine gives it full yield
          afterBoil: false,
        },
        {
          ingredientId: '550e8400-e29b-41d4-a716-446655440103',
          // Steeped, so the ~35 % steeping yield is baked into the snapshot
          // (34 ppg × 0.35 ≈ 12) and this stays a BOIL addition. Marking it
          // on a batch that has no mash — see EXTRACT_5GAL_STOCKPOT_PROFILE.
          snapshot: { name: 'Crystal 60 (steeped)', type: 'specialty', ppg: 12, color_L: 60 },
          amount_kg: 0.25,
          usage: 'boil',
          afterBoil: false,
        },
      ],
    }),
  },
]

function caseFor(profile: EquipmentProfile) {
  const found = SANITY_CASES.find((c) => c.profile === profile)
  if (!found) throw new Error(`missing sanity case for ${profile.name}`)
  return found
}

const mashedKg = (recipe: Recipe) =>
  recipe.fermentables.reduce((acc, f) => acc + (f.usage === 'mash' ? f.amount_kg : 0), 0)

/**
 * Litres a kilo of grain displaces once wetted. Not a pipeline constant — the
 * volume model tracks water, not the space the grain occupies — but a mash tun
 * has to hold both, so the vessel-fit checks below need it.
 */
const GRAIN_DISPLACEMENT_LperKg = 0.63

describe('SYSTEM_PROFILES × calculateRecipe', () => {
  const apa = BJCP_2021_STYLES.find((s) => s.id === '18B')

  it('binds the sanity recipes to a real BJCP style', () => {
    expect(apa).toBeDefined()
  })

  it.each(SANITY_CASES.map((c) => [c.profile.name, c] as const))(
    '%s lands a believable American Pale Ale',
    (_name, { profile, recipe }) => {
      expect(() => RecipeSchema.parse(recipe)).not.toThrow()
      const r = calculateRecipe(recipe, profile, NOW)

      // In style for 18B (OG 1.045–1.060, ABV 4.5–6.2 %).
      expect(r.OG).toBeGreaterThanOrEqual(apa?.vitalStats.OG[0] ?? 1.045)
      expect(r.OG).toBeLessThanOrEqual(apa?.vitalStats.OG[1] ?? 1.06)
      expect(r.ABV).toBeGreaterThanOrEqual(apa?.vitalStats.ABV[0] ?? 4.5)
      expect(r.ABV).toBeLessThanOrEqual(apa?.vitalStats.ABV[1] ?? 6.2)

      // The volume pipeline has to fit the vessel it claims to describe.
      expect(r.volumes.preBoilVolume_L).toBeGreaterThan(0)
      expect(r.volumes.preBoilVolume_L).toBeLessThanOrEqual(profile.kettleVolume_L)
      expect(r.volumes.intoFermenter_L).toBeLessThanOrEqual(profile.fermenterVolume_L)
      // Water in must cover the kettle. On a mash it must exceed it, because
      // the grain keeps some; with nothing mashed (extract) it equals it.
      const mashed = recipe.fermentables.some((f) => f.usage === 'mash' || f.usage === 'sparge')
      const waterIn = r.volumes.mashWater_L + r.volumes.spargeWater_L
      if (mashed) expect(waterIn).toBeGreaterThan(r.volumes.preBoilVolume_L)
      else expect(waterIn).toBeCloseTo(r.volumes.preBoilVolume_L, 6)
    },
  )

  it('keeps the BrewZilla under its 24.6 L recommended max boil', () => {
    const brewzilla = SANITY_CASES.find((c) => c.profile === BREWZILLA_35_GEN4_PROFILE)
    if (!brewzilla) throw new Error('missing BrewZilla sanity case')
    const r = calculateRecipe(brewzilla.recipe, brewzilla.profile, NOW)
    expect(r.volumes.preBoilVolume_L).toBeLessThanOrEqual(24.6)
  })

  it('keeps the Grainfather under its 28 L published max boil', () => {
    const gf = SANITY_CASES.find((c) => c.profile === GRAINFATHER_G30_PROFILE)
    if (!gf) throw new Error('missing Grainfather sanity case')
    const r = calculateRecipe(gf.recipe, gf.profile, NOW)
    expect(r.volumes.preBoilVolume_L).toBeLessThanOrEqual(28)
  })

  it('fits an extract partial boil in a 5 gal stockpot', () => {
    const extract = SANITY_CASES.find((c) => c.profile === EXTRACT_5GAL_STOCKPOT_PROFILE)
    if (!extract) throw new Error('missing extract sanity case')
    const r = calculateRecipe(extract.recipe, extract.profile, NOW)
    // Boil ~11 L, top up to 19 L — must leave real boil-over headroom.
    expect(r.volumes.preBoilVolume_L).toBeLessThan(
      EXTRACT_5GAL_STOCKPOT_PROFILE.kettleVolume_L * 0.7,
    )
    expect(r.volumes.intoFermenter_L).toBe(19)
  })

  it('drops BIAB sparge water to ~zero on a full-volume mash', () => {
    const biab = SANITY_CASES.find((c) => c.profile === BIAB_10GAL_PROPANE_PROFILE)
    if (!biab) throw new Error('missing BIAB sanity case')
    const r = calculateRecipe(biab.recipe, biab.profile, NOW)
    expect(r.volumes.spargeWater_L).toBeLessThan(1)
  })

  it('fits a full-volume small-batch mash in the same 5 gal pot it boils in', () => {
    // On a stovetop rig the MASH is the fullest the pot ever gets, not the boil.
    // A profile that only checks the pre-boil would happily overflow the mash.
    const c = caseFor(STOVETOP_SMALL_BATCH_PROFILE)
    const r = calculateRecipe(c.recipe, c.profile, NOW)
    expect(r.volumes.spargeWater_L).toBeLessThan(1) // full volume, nothing to sparge

    const mashOccupied_L = r.volumes.mashWater_L + mashedKg(c.recipe) * GRAIN_DISPLACEMENT_LperKg
    expect(mashOccupied_L).toBeLessThan(STOVETOP_SMALL_BATCH_PROFILE.kettleVolume_L)
    // Documented as ~87 % full — tight, but the bag comes out before the boil,
    // which starts ~3 L lower.
    expect(mashOccupied_L / STOVETOP_SMALL_BATCH_PROFILE.kettleVolume_L).toBeGreaterThan(0.8)
    expect(mashOccupied_L / STOVETOP_SMALL_BATCH_PROFILE.kettleVolume_L).toBeLessThan(0.92)
    expect(r.volumes.preBoilVolume_L).toBeLessThan(mashOccupied_L)
  })

  it('keeps the Braumeister under its published 25 L fill mark — and only just', () => {
    const c = caseFor(BRAUMEISTER_20L_PROFILE)
    const r = calculateRecipe(c.recipe, c.profile, NOW)
    expect(r.volumes.preBoilVolume_L).toBeLessThanOrEqual(25)

    // The mash is the other constraint, and it is the tighter-looking one:
    // water + the volume the grain itself displaces, still under the mark.
    const mashOccupied_L = r.volumes.mashWater_L + mashedKg(c.recipe) * GRAIN_DISPLACEMENT_LperKg
    expect(mashOccupied_L).toBeLessThanOrEqual(25)

    // Speidel: "approx. 23 L of wort" for a 20 L batch. The model lands there
    // from the other direction, which is the check that the profile is sane.
    expect(r.volumes.postBoilVolume_L).toBeCloseTo(22.4, 1)
    // And the rinse the malt-pipe process actually calls for — 5-7 L, not a
    // full-volume mash (which does not fit) and not the 2.6-default's ~16 L.
    expect(r.volumes.spargeWater_L).toBeGreaterThan(5)
    expect(r.volumes.spargeWater_L).toBeLessThan(8)
  })

  it('overflows the Braumeister at 90 minutes, exactly as its notes warn', () => {
    // The warning in calibrationNotes_md is only worth writing if it is true.
    // If a future boil-off or dead-space edit makes 90 min fit, this test fails
    // and the note must be corrected rather than quietly left wrong.
    const c = caseFor(BRAUMEISTER_20L_PROFILE)
    const r = calculateRecipe({ ...c.recipe, boilTime_min: 90 }, c.profile, NOW)
    expect(r.volumes.preBoilVolume_L).toBeGreaterThan(25)
    expect(BRAUMEISTER_20L_PROFILE.calibrationNotes_md).toContain('90 minute boil does not fit')
  })

  it('leaves the HERMS real headroom and obeys the 80 % mash-tun rule', () => {
    const c = caseFor(HERMS_3V_10GAL_PROFILE)
    const r = calculateRecipe(c.recipe, c.profile, NOW)

    // The 20 gal kettle on a 10 gal batch is oversized on purpose.
    expect(r.volumes.preBoilVolume_L / HERMS_3V_10GAL_PROFILE.kettleVolume_L).toBeLessThan(0.7)

    // Blichmann's published rule: never fill a mash tun past 80 % of capacity.
    const mashOccupied_L = r.volumes.mashWater_L + mashedKg(c.recipe) * GRAIN_DISPLACEMENT_LperKg
    expect(mashOccupied_L).toBeLessThanOrEqual(HERMS_3V_10GAL_PROFILE.mashTunVolume_L * 0.8)

    // Third vessel, unmodelled: the HLT has to hold the whole sparge. A 15 gal
    // HLT does. If this ever stops being true the profile owes the user a note.
    expect(r.volumes.spargeWater_L).toBeLessThan(56.8)
    expect(r.volumes.spargeWater_L).toBeGreaterThan(30) // it IS a big fly sparge — say so
  })

  it('fits the small Foundry without inheriting the 10.5 gal batch', () => {
    const c = caseFor(ANVIL_FOUNDRY_65_PROFILE)
    const r = calculateRecipe(c.recipe, c.profile, NOW)
    expect(r.volumes.preBoilVolume_L).toBeLessThan(ANVIL_FOUNDRY_65_PROFILE.kettleVolume_L * 0.6)
    // Anvil's published ceiling: 8 lb / 3.6 kg of grain. A sanity recipe that
    // cannot be mashed on the rig it claims to describe proves nothing.
    expect(mashedKg(c.recipe)).toBeLessThanOrEqual(3.6)
  })
})
