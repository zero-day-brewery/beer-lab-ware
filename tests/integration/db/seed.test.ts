import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { B40PRO_GEAR, B40PRO_PROFILE } from '@/lib/brewing/defaults/b40pro'
import { CHILLER_GEAR } from '@/lib/brewing/defaults/chiller-gear'
import { CONICAL_GEAR } from '@/lib/brewing/defaults/conical-gear'
import { HOMEBREWING_GEAR } from '@/lib/brewing/defaults/homebrewing'
import { MARKETPLACE_GEAR } from '@/lib/brewing/defaults/marketplace-gear'
import { MISC_GEAR } from '@/lib/brewing/defaults/misc-gear'
import { PANTRY_INVENTORY } from '@/lib/brewing/defaults/pantry'
import { RECIPE_BOOK } from '@/lib/brewing/defaults/recipe-book'
import { SUPPLIES_GEAR } from '@/lib/brewing/defaults/supplies-gear'
import { SYSTEM_PROFILES } from '@/lib/brewing/defaults/systems'
import { EquipmentProfileSchema } from '@/lib/brewing/types/equipment'
import { GearItemSchema } from '@/lib/brewing/types/gear'
import { InventoryItemSchema } from '@/lib/brewing/types/inventory'
import { RecipeSchema } from '@/lib/brewing/types/recipe'
import { makeRecipeRepo } from '@/lib/db/repos/recipe'
import { BrewDB } from '@/lib/db/schema'
import { seedDefaults } from '@/lib/db/seed'

const ALL_GEAR = [
  ...B40PRO_GEAR,
  ...CONICAL_GEAR,
  ...MARKETPLACE_GEAR,
  ...HOMEBREWING_GEAR,
  ...SUPPLIES_GEAR,
  ...CHILLER_GEAR,
  ...MISC_GEAR,
]

const ALL_INVENTORY = [...PANTRY_INVENTORY]

describe('default profile and gear shape', () => {
  it('the B40pro profile is a valid EquipmentProfile', () => {
    expect(() => EquipmentProfileSchema.parse(B40PRO_PROFILE)).not.toThrow()
  })

  it('every Brewtools gear item is a valid GearItem', () => {
    for (const item of B40PRO_GEAR) {
      expect(() => GearItemSchema.parse(item)).not.toThrow()
    }
  })

  it('every conical gear item is a valid GearItem', () => {
    for (const item of CONICAL_GEAR) {
      expect(() => GearItemSchema.parse(item)).not.toThrow()
    }
  })

  it('every marketplace gear item is a valid GearItem', () => {
    for (const item of MARKETPLACE_GEAR) {
      expect(() => GearItemSchema.parse(item)).not.toThrow()
    }
  })

  it('every homebrewing gear item is a valid GearItem', () => {
    for (const item of HOMEBREWING_GEAR) {
      expect(() => GearItemSchema.parse(item)).not.toThrow()
    }
  })

  it('every supplies gear item is a valid GearItem', () => {
    for (const item of SUPPLIES_GEAR) {
      expect(() => GearItemSchema.parse(item)).not.toThrow()
    }
  })

  it('every chiller gear item is a valid GearItem', () => {
    for (const item of CHILLER_GEAR) {
      expect(() => GearItemSchema.parse(item)).not.toThrow()
    }
  })

  it('every misc gear item is a valid GearItem', () => {
    for (const item of MISC_GEAR) {
      expect(() => GearItemSchema.parse(item)).not.toThrow()
    }
  })

  it('every pantry inventory item is a valid InventoryItem', () => {
    for (const item of PANTRY_INVENTORY) {
      expect(() => InventoryItemSchema.parse(item)).not.toThrow()
    }
  })

  it('every id is unique across all gear and inventory', () => {
    const ids = [...ALL_GEAR, ...ALL_INVENTORY].map((x) => x.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('the profile is marked default', () => {
    expect(B40PRO_PROFILE.isDefault).toBe(true)
  })

  it('every seeded system profile is a valid EquipmentProfile and claims no default', () => {
    for (const profile of SYSTEM_PROFILES) {
      expect(() => EquipmentProfileSchema.parse(profile)).not.toThrow()
      expect(profile.isDefault).toBe(false)
    }
  })

  it('every seeded recipe is a valid Recipe', () => {
    for (const recipe of RECIPE_BOOK) {
      expect(() => RecipeSchema.parse(recipe)).not.toThrow()
    }
  })

  it('no seeded id collides across profiles, recipes, gear and inventory', () => {
    // One tombstone table serves all four. A shared id would mean deleting one
    // seeded row silently suppresses an unrelated one.
    const ids = [
      B40PRO_PROFILE.id,
      ...SYSTEM_PROFILES.map((p) => p.id),
      ...RECIPE_BOOK.map((r) => r.id),
      ...ALL_GEAR.map((x) => x.id),
      ...ALL_INVENTORY.map((x) => x.id),
    ]
    expect(new Set(ids).size).toBe(ids.length)
  })
})

describe('seedDefaults', () => {
  let db: BrewDB

  beforeEach(async () => {
    db = new BrewDB('test-seed')
    await db.open()
  })

  afterEach(async () => {
    db.close()
    await BrewDB.delete('test-seed')
  })

  it('inserts profile + all gear on an empty database', async () => {
    const result = await seedDefaults(db)
    expect(result.insertedProfile).toBe(true)
    expect(result.insertedGear).toBe(ALL_GEAR.length)
    expect(result.skippedGear).toBe(0)
    expect(result.insertedInventory).toBe(ALL_INVENTORY.length)
    expect(result.skippedInventory).toBe(0)

    const profile = await db.equipmentProfiles.get(B40PRO_PROFILE.id)
    expect(profile?.name).toBe('B40pro (US110V)')

    const gear = await db.gearItems.toArray()
    expect(gear).toHaveLength(ALL_GEAR.length)

    const inventory = await db.inventoryItems.toArray()
    expect(inventory).toHaveLength(ALL_INVENTORY.length)
  })

  it('lands a usable profile for every popular rig, not just the B40 Pro', async () => {
    // The Phase 1 failure this fixes: a Foundry / Grainfather / cooler / BIAB /
    // extract entrant used to open a blank page and hand-build a profile before
    // the app could compute a single target.
    const result = await seedDefaults(db)
    expect(result.insertedSystemProfiles).toBe(SYSTEM_PROFILES.length)
    expect(result.skippedSystemProfiles).toBe(0)

    const stored = await db.equipmentProfiles.toArray()
    expect(stored).toHaveLength(SYSTEM_PROFILES.length + 1)
    for (const p of stored) expect(() => EquipmentProfileSchema.parse(p)).not.toThrow()

    // Exactly one default survives — the seeded system profiles never fight it.
    expect(stored.filter((p) => p.isDefault)).toHaveLength(1)
    expect(stored.find((p) => p.isDefault)?.id).toBe(B40PRO_PROFILE.id)
  })

  it('lands a profile for every batch SIZE, not just every brand', async () => {
    // The second half of the same blocker. Seeding ten profiles that all brew
    // ~19 L still sends an apartment brewer on a 2.5 gal stovetop rig — or a
    // 10 gal three-vessel brewer — to a blank page. `seedDefaults` takes this
    // list wholesale, so this asserts on what actually reaches IndexedDB.
    await seedDefaults(db)
    const stored = await db.equipmentProfiles.toArray()
    const kettles = stored.map((p) => p.kettleVolume_L)

    expect(Math.min(...kettles)).toBeLessThanOrEqual(19) // 5 gal pot class
    expect(Math.max(...kettles)).toBeGreaterThanOrEqual(70) // 20 gal boil-kettle class
    // A non-US rig, so the first-run list is not four flavours of one market.
    expect(stored.some((p) => /braumeister/i.test(p.name))).toBe(true)
  })

  it('lands the starter recipe book, with no frozen targets', async () => {
    const result = await seedDefaults(db)
    expect(result.insertedRecipes).toBe(RECIPE_BOOK.length)
    expect(result.skippedRecipes).toBe(0)

    const stored = await db.recipes.toArray()
    expect(stored).toHaveLength(RECIPE_BOOK.length)
    for (const r of stored) {
      expect(() => RecipeSchema.parse(r)).not.toThrow()
      // Targets derive from the brewer's own calibrated profile. A target
      // frozen from the authoring system would mis-score everyone else.
      expect(r.targets).toBeUndefined()
    }
  })

  it('is idempotent — re-running inserts nothing and preserves user edits', async () => {
    await seedDefaults(db)

    // Simulate user renaming the profile and editing items via UI
    await db.equipmentProfiles.put({
      ...B40PRO_PROFILE,
      name: 'My Renamed B40',
      brewhouseEfficiency_pct: 80,
    })
    const primaryGear = B40PRO_GEAR.find((g) => g.name.startsWith('All-in-One Brewing System'))
    if (!primaryGear) throw new Error('All-in-One Brewing System missing from fixture')
    await db.gearItems.put({ ...primaryGear, location: 'Storage room' })

    const fermenter = CONICAL_GEAR.find((g) => g.name.startsWith('Jacketed Conical Fermenter'))
    if (!fermenter) throw new Error('Jacketed Conical Fermenter missing from conical fixture')
    await db.gearItems.put({ ...fermenter, condition: 'worn' })

    const second = await seedDefaults(db)
    expect(second.insertedProfile).toBe(false)
    expect(second.insertedSystemProfiles).toBe(0)
    expect(second.skippedSystemProfiles).toBe(SYSTEM_PROFILES.length)
    expect(second.insertedRecipes).toBe(0)
    expect(second.skippedRecipes).toBe(RECIPE_BOOK.length)
    expect(second.insertedGear).toBe(0)
    expect(second.skippedGear).toBe(ALL_GEAR.length)
    expect(second.insertedInventory).toBe(0)
    expect(second.skippedInventory).toBe(ALL_INVENTORY.length)

    const profile = await db.equipmentProfiles.get(B40PRO_PROFILE.id)
    expect(profile?.name).toBe('My Renamed B40')
    expect(profile?.brewhouseEfficiency_pct).toBe(80)

    const editedGear = await db.gearItems.get(primaryGear.id)
    expect(editedGear?.location).toBe('Storage room')

    const editedFermenter = await db.gearItems.get(fermenter.id)
    expect(editedFermenter?.condition).toBe('worn')
  })

  it('does not resurrect a seeded item the user deleted (tombstone)', async () => {
    await seedDefaults(db)
    const victim = B40PRO_GEAR[0]
    // Simulate a UI delete: remove the row + tombstone it (as the repo does).
    await db.gearItems.delete(victim.id)
    await db.seedTombstones.put({ id: victim.id })

    const second = await seedDefaults(db)
    expect(second.insertedGear).toBe(0)
    expect(await db.gearItems.get(victim.id)).toBeUndefined()
    expect(await db.gearItems.count()).toBe(ALL_GEAR.length - 1)
  })

  it('does not resurrect a seeded equipment profile the user deleted', async () => {
    await seedDefaults(db)
    const victim = SYSTEM_PROFILES[0]
    await db.equipmentProfiles.delete(victim.id)
    await db.seedTombstones.put({ id: victim.id })

    const second = await seedDefaults(db)
    expect(second.insertedSystemProfiles).toBe(0)
    expect(second.skippedSystemProfiles).toBe(SYSTEM_PROFILES.length)
    expect(await db.equipmentProfiles.get(victim.id)).toBeUndefined()
  })

  it('does not resurrect a seeded recipe the user deleted THROUGH THE REPO', async () => {
    // Deliberately goes through makeRecipeRepo().delete rather than writing the
    // tombstone by hand: recipes only became seedable when the recipe book
    // shipped, and the repo's delete had to start writing a seedTombstone with
    // it. Hand-writing the tombstone here would test the seeder while hiding
    // the gap that actually resurrects a user's deleted recipe on next launch.
    await seedDefaults(db)
    const victim = RECIPE_BOOK[0]
    await makeRecipeRepo(db).delete(victim.id)

    const second = await seedDefaults(db)
    expect(second.insertedRecipes).toBe(0)
    expect(second.skippedRecipes).toBe(RECIPE_BOOK.length)
    expect(await db.recipes.get(victim.id)).toBeUndefined()
    expect(await db.recipes.count()).toBe(RECIPE_BOOK.length - 1)
  })

  it('preserves a user-edited seeded recipe across a re-seed', async () => {
    await seedDefaults(db)
    const target = RECIPE_BOOK[0]
    await makeRecipeRepo(db).save({ ...target, name: 'My Tweaked IPA' })

    await seedDefaults(db)
    const stored = await db.recipes.get(target.id)
    expect(stored?.name).toBe('My Tweaked IPA')
  })
})
