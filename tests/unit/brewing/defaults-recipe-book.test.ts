import { describe, expect, it } from 'vitest'
import { calculateRecipe } from '@/lib/brewing/calc/pipeline'
import { B40PRO_PROFILE } from '@/lib/brewing/defaults/b40pro'
import {
  BASELINE_EXTRACT_PALE_ALE,
  RECIPE_BOOK,
  RECIPE_BOOK_FERMENTABLE_IDS,
  RECIPE_BOOK_HOP_IDS,
  RECIPE_BOOK_RECIPE_IDS,
  RECIPE_BOOK_YEAST_IDS,
} from '@/lib/brewing/defaults/recipe-book'
import { EXTRACT_5GAL_STOCKPOT_PROFILE } from '@/lib/brewing/defaults/systems'
import { findStyle } from '@/lib/brewing/styles/bjcp-2021'
import type { EquipmentProfile } from '@/lib/brewing/types/equipment'
import { type Recipe, RecipeSchema } from '@/lib/brewing/types/recipe'

const NOW = '2026-01-01T00:00:00.000Z'

/**
 * Every recipe is evaluated against the profile it is BOUND to — the all-grain
 * book against the shipped default, the extract recipe against the stovetop
 * stockpot. Scoring an extract recipe on an all-grain profile is exactly the
 * mismatch the extract recipe exists to prevent.
 */
function profileFor(r: Recipe): EquipmentProfile {
  return r.equipmentProfileId === EXTRACT_5GAL_STOCKPOT_PROFILE.id
    ? EXTRACT_5GAL_STOCKPOT_PROFILE
    : B40PRO_PROFILE
}

const ALL_GRAIN = RECIPE_BOOK.filter((r) => r.type === 'all-grain')

/**
 * Regression pins — the exact numbers `calculateRecipe()` produces for each
 * baseline recipe against the profile it is bound to.
 *
 * These are not brewing truth; they are "the engine still does what it did".
 * A change to efficiency handling, the volume pipeline, Tinseth or Morey will
 * move them, and it should — that is the point of pinning them. Re-derive
 * deliberately, never nudge to make a test green.
 *
 * Keyed by recipe id, not style: 18B is brewed twice, all-grain and extract.
 */
const PINNED: Record<string, { OG: number; FG: number; ABV: number; IBU: number; SRM: number }> = {
  'Baseline American IPA': { OG: 1.06232, FG: 1.01246, ABV: 6.543, IBU: 56.669, SRM: 7.423 },
  'Baseline American Pale Ale': { OG: 1.05561, FG: 1.01112, ABV: 5.839, IBU: 37.701, SRM: 6.347 },
  'Baseline German Pils': { OG: 1.0468, FG: 1.011, ABV: 4.699, IBU: 33.719, SRM: 3.032 },
  'Baseline Irish Stout': { OG: 1.04118, FG: 1.00824, ABV: 4.323, IBU: 34.811, SRM: 28.417 },
  'Baseline Weissbier': { OG: 1.0469, FG: 1.01219, ABV: 4.555, IBU: 12.037, SRM: 3.237 },
  'Baseline Blonde Ale': { OG: 1.04831, FG: 1.00966, ABV: 5.072, IBU: 19.662, SRM: 3.892 },
  'Baseline Extract Pale Ale': { OG: 1.0535, FG: 1.0107, ABV: 5.6173, IBU: 32.2825, SRM: 6.8047 },
}

describe('RECIPE_BOOK — shape', () => {
  it('ships the seven foundational recipes', () => {
    expect(RECIPE_BOOK).toHaveLength(7)
    expect(RECIPE_BOOK.map((r) => r.styleId)).toEqual([
      '21A',
      '18B',
      '5D',
      '15B',
      '10A',
      '18A',
      '18B',
    ])
  })

  it.each(RECIPE_BOOK.map((r) => [r.name, r] as const))('%s passes RecipeSchema', (_name, r) => {
    expect(() => RecipeSchema.parse(r)).not.toThrow()
  })

  it.each(RECIPE_BOOK.map((r) => [r.name, r] as const))(
    '%s is a 19 L batch with notes',
    (_name, r) => {
      expect(r.batchSize_L).toBe(19)
      expect(r.notes_md.length).toBeGreaterThan(0)
    },
  )

  it.each(ALL_GRAIN.map((r) => [r.name, r] as const))(
    '%s is all-grain on the default profile',
    (_name, r) => {
      expect(r.type).toBe('all-grain')
      expect(r.equipmentProfileId).toBe(B40PRO_PROFILE.id)
    },
  )

  it('ships exactly one extract recipe, bound to the extract rig', () => {
    // The blank-page problem cuts both ways: an all-grain-only book leaves an
    // extract entrant computing targets from a mash they will not perform.
    const extract = RECIPE_BOOK.filter((r) => r.type === 'extract')
    expect(extract).toEqual([BASELINE_EXTRACT_PALE_ALE])
    expect(BASELINE_EXTRACT_PALE_ALE.equipmentProfileId).toBe(EXTRACT_5GAL_STOCKPOT_PROFILE.id)
    expect(BASELINE_EXTRACT_PALE_ALE.mashSteps).toEqual([])
  })
})

describe('RECIPE_BOOK — stable IDs', () => {
  it('recipe IDs are unique and match the exported constants', () => {
    const ids = RECIPE_BOOK.map((r) => r.id)
    expect(new Set(ids).size).toBe(ids.length)
    expect(ids).toEqual([...RECIPE_BOOK_RECIPE_IDS])
  })

  it('no ID collides with any other ID in the book', () => {
    const all = [
      ...RECIPE_BOOK_RECIPE_IDS,
      ...Object.values(RECIPE_BOOK_FERMENTABLE_IDS),
      ...Object.values(RECIPE_BOOK_HOP_IDS),
      ...Object.values(RECIPE_BOOK_YEAST_IDS),
    ]
    expect(new Set(all).size).toBe(all.length)
  })

  it('every ingredientId referenced resolves to a catalog constant', () => {
    const fermentables = new Set<string>(Object.values(RECIPE_BOOK_FERMENTABLE_IDS))
    const hops = new Set<string>(Object.values(RECIPE_BOOK_HOP_IDS))
    const yeasts = new Set<string>(Object.values(RECIPE_BOOK_YEAST_IDS))

    for (const r of RECIPE_BOOK) {
      for (const f of r.fermentables) expect(fermentables.has(f.ingredientId)).toBe(true)
      for (const h of r.hops) expect(hops.has(h.ingredientId)).toBe(true)
      for (const y of r.yeasts) expect(yeasts.has(y.ingredientId)).toBe(true)
    }
  })

  it('the same ingredient keeps one ID across every use and recipe', () => {
    // An ingredientId is a catalog reference. Cascade at 60 min and Cascade in
    // the dry hop must be the SAME pantry item, or inventory deduction splits.
    const byName = new Map<string, Set<string>>()
    for (const r of RECIPE_BOOK) {
      for (const use of [...r.fermentables, ...r.hops, ...r.yeasts]) {
        const seen = byName.get(use.snapshot.name) ?? new Set<string>()
        seen.add(use.ingredientId)
        byName.set(use.snapshot.name, seen)
      }
    }
    for (const [name, ids] of byName) {
      expect(ids.size, `${name} is referenced by ${ids.size} different ingredient IDs`).toBe(1)
    }
  })
})

describe('RECIPE_BOOK — style binding', () => {
  it.each(RECIPE_BOOK.map((r) => [r.name, r] as const))(
    '%s binds to a real BJCP 2021 style',
    (_name, r) => {
      expect(r.styleId).toBeDefined()
      expect(findStyle(r.styleId as string)).toBeDefined()
    },
  )
})

describe('RECIPE_BOOK — computes in style', () => {
  it.each(RECIPE_BOOK.map((r) => [r.name, r] as const))(
    '%s lands inside its BJCP vital statistics',
    (_name, r) => {
      const style = findStyle(r.styleId as string)
      if (!style) throw new Error(`no style for ${r.name}`)
      const c = calculateRecipe(r, profileFor(r), NOW)
      const v = style.vitalStats

      expect(c.OG, 'OG').toBeGreaterThanOrEqual(v.OG[0])
      expect(c.OG, 'OG').toBeLessThanOrEqual(v.OG[1])
      expect(c.FG, 'FG').toBeGreaterThanOrEqual(v.FG[0])
      expect(c.FG, 'FG').toBeLessThanOrEqual(v.FG[1])
      expect(c.ABV, 'ABV').toBeGreaterThanOrEqual(v.ABV[0])
      expect(c.ABV, 'ABV').toBeLessThanOrEqual(v.ABV[1])
      expect(c.IBU, 'IBU').toBeGreaterThanOrEqual(v.IBU[0])
      expect(c.IBU, 'IBU').toBeLessThanOrEqual(v.IBU[1])
      expect(c.SRM, 'SRM').toBeGreaterThanOrEqual(v.SRM[0])
      expect(c.SRM, 'SRM').toBeLessThanOrEqual(v.SRM[1])
    },
  )

  it.each(RECIPE_BOOK.map((r) => [r.name, r] as const))(
    '%s matches its pinned regression numbers',
    (_name, r) => {
      const pin = PINNED[r.name]
      if (!pin) throw new Error(`no pinned numbers for ${r.name}`)
      const c = calculateRecipe(r, profileFor(r), NOW)
      expect(c.OG).toBeCloseTo(pin.OG, 5)
      expect(c.FG).toBeCloseTo(pin.FG, 5)
      expect(c.ABV).toBeCloseTo(pin.ABV, 3)
      expect(c.IBU).toBeCloseTo(pin.IBU, 3)
      expect(c.SRM).toBeCloseTo(pin.SRM, 3)
    },
  )
})

describe('RECIPE_BOOK — brewing rigour', () => {
  it.each(RECIPE_BOOK.map((r) => [r.name, r] as const))(
    '%s names exactly one yeast with a sane attenuation range',
    (_name, r) => {
      expect(r.yeasts).toHaveLength(1)
      const y = r.yeasts[0]
      expect(y.snapshot.attenuation_min_pct).toBeLessThan(y.snapshot.attenuation_max_pct)
      expect(y.snapshot.attenuation_min_pct).toBeGreaterThanOrEqual(60)
      expect(y.snapshot.attenuation_max_pct).toBeLessThanOrEqual(90)
    },
  )

  it.each(ALL_GRAIN.map((r) => [r.name, r] as const))(
    '%s keeps a sane base-malt majority',
    (_name, r) => {
      const total = r.fermentables.reduce((a, f) => a + f.amount_kg, 0)
      const base = r.fermentables
        .filter((f) => f.snapshot.type === 'base')
        .reduce((a, f) => a + f.amount_kg, 0)
      expect(total).toBeGreaterThan(0)
      // A dry stout is legitimately ~13 % flaked barley + ~9 % roasted, so the
      // floor is 75 %, not 90 % — but nothing here is carried by specialty malt.
      expect(base / total).toBeGreaterThanOrEqual(0.75)
    },
  )

  it.each(RECIPE_BOOK.map((r) => [r.name, r] as const))(
    '%s keeps crystal/caramel malt under 10 % of the grist',
    (_name, r) => {
      // The "no 40 % crystal" rule. Crystal is a seasoning, not a base.
      const total = r.fermentables.reduce((a, f) => a + f.amount_kg, 0)
      const crystal = r.fermentables
        .filter((f) => /crystal|caramel/i.test(f.snapshot.name))
        .reduce((a, f) => a + f.amount_kg, 0)
      expect(crystal / total).toBeLessThan(0.1)
    },
  )

  it.each(ALL_GRAIN.map((r) => [r.name, r] as const))(
    '%s mashes every fermentable and starts with a mash step',
    (_name, r) => {
      expect(r.mashSteps.length).toBeGreaterThan(0)
      expect(r.fermentables.every((f) => f.usage === 'mash')).toBe(true)
      expect(r.fermentables.every((f) => f.afterBoil === false)).toBe(true)
    },
  )

  it.each(RECIPE_BOOK.map((r) => [r.name, r] as const))(
    '%s has at least one bittering addition with a plausible alpha acid',
    (_name, r) => {
      const bittering = r.hops.filter((h) => h.use === 'boil' && h.time_min >= 30)
      expect(bittering.length).toBeGreaterThan(0)
      for (const h of r.hops) {
        expect(h.snapshot.alphaAcid_pct).toBeGreaterThan(1)
        expect(h.snapshot.alphaAcid_pct).toBeLessThanOrEqual(20)
        expect(h.amount_g).toBeGreaterThan(0)
      }
    },
  )

  it('only the hop-forward styles are dry hopped', () => {
    const dryHopped = RECIPE_BOOK.filter((r) => r.hops.some((h) => h.use === 'dry-hop')).map(
      (r) => r.styleId,
    )
    expect(dryHopped.sort()).toEqual(['18B', '21A'])
  })

  it('the Weissbier keeps its ferulic acid rest as the first step', () => {
    const weiss = RECIPE_BOOK.find((r) => r.styleId === '10A')
    expect(weiss?.mashSteps[0].temperature_C).toBe(43)
  })

  it('the Pils boils 90 minutes for DMS', () => {
    const pils = RECIPE_BOOK.find((r) => r.styleId === '5D')
    expect(pils?.boilTime_min).toBe(90)
  })

  it('the steeped crystal snapshot is the mashed one discounted to ~35 %', () => {
    // The discount lives in the snapshot, not in the profile's efficiency, and
    // it is the same arithmetic: 35 % of 34 ppg is 12 ppg. Same OG, honest score.
    const mashed = RECIPE_BOOK.flatMap((r) => r.fermentables).find(
      (f) => f.usage === 'mash' && /crystal/i.test(f.snapshot.name),
    )
    const steeped = BASELINE_EXTRACT_PALE_ALE.fermentables.find((f) =>
      /crystal/i.test(f.snapshot.name),
    )
    if (!mashed || !steeped) throw new Error('crystal malt missing from the book')

    // Same catalogue item — one pantry line, not two.
    expect(steeped.ingredientId).toBe(mashed.ingredientId)
    expect(steeped.snapshot.color_L).toBe(mashed.snapshot.color_L)
    expect(steeped.snapshot.ppg / mashed.snapshot.ppg).toBeCloseTo(0.35, 1)
  })

  it('no recipe ships a frozen targets block', () => {
    // Targets derive from the brewer's own calibrated profile. Shipping a
    // target copied from this profile would silently mis-score everyone else.
    for (const r of RECIPE_BOOK) expect(r.targets).toBeUndefined()
  })
})
