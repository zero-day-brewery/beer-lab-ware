/**
 * Idempotent first-boot seeder — example starter inventory (generic sample data).
 *
 * Inserts the B40pro EquipmentProfile + the six popular-system profiles + the
 * starter recipe book + example GearItems + pantry InventoryItems
 * (consumables), all with stable IDs. Re-running is safe: existing rows
 * (matched by id) are left untouched so any user edits via the UI survive
 * subsequent seeds, and any id the user has DELETED is tombstoned and never
 * resurrected.
 */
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
import { WATER_PROFILES } from '@/lib/brewing/defaults/water-profiles'
import { type EquipmentProfile, EquipmentProfileSchema } from '@/lib/brewing/types/equipment'
import { type GearItem, GearItemSchema } from '@/lib/brewing/types/gear'
import { WaterSchema } from '@/lib/brewing/types/ingredient'
import { type InventoryItem, InventoryItemSchema } from '@/lib/brewing/types/inventory'
import { RecipeSchema } from '@/lib/brewing/types/recipe'
import { buildStockTransaction } from '@/lib/brewing/types/stock-transaction'
import { makeStockTransactionsRepo } from '@/lib/db/repos/stock-transactions'
import { type BrewDB, db } from '@/lib/db/schema'
import { newId } from '@/lib/utils/id'

export interface SeedResult {
  insertedProfile: boolean
  /** The six popular-system profiles (NOT the B40 Pro — that is `insertedProfile`). */
  insertedSystemProfiles: number
  skippedSystemProfiles: number
  insertedRecipes: number
  skippedRecipes: number
  insertedGear: number
  skippedGear: number
  insertedInventory: number
  skippedInventory: number
  insertedWater: number
  skippedWater: number
}

/**
 * Every profile a fresh install lands with. The B40 Pro is the `isDefault`
 * one and is inserted separately (it predates this list and its own result
 * flag is part of the public SeedResult shape).
 */
const ALL_SYSTEM_PROFILES: readonly EquipmentProfile[] = [...SYSTEM_PROFILES]

const ALL_GEAR: readonly GearItem[] = [
  ...B40PRO_GEAR,
  ...CONICAL_GEAR,
  ...MARKETPLACE_GEAR,
  ...HOMEBREWING_GEAR,
  ...SUPPLIES_GEAR,
  ...CHILLER_GEAR,
  ...MISC_GEAR,
]

const ALL_INVENTORY: readonly InventoryItem[] = [...PANTRY_INVENTORY]

export async function seedDefaults(database: BrewDB = db): Promise<SeedResult> {
  const result: SeedResult = {
    insertedProfile: false,
    insertedSystemProfiles: 0,
    skippedSystemProfiles: 0,
    insertedRecipes: 0,
    skippedRecipes: 0,
    insertedGear: 0,
    skippedGear: 0,
    insertedInventory: 0,
    skippedInventory: 0,
    insertedWater: 0,
    skippedWater: 0,
  }

  // Ids the user has deliberately deleted — never resurrect them.
  const tombstoned = new Set((await database.seedTombstones.toArray()).map((t) => t.id))

  const existingProfile = await database.equipmentProfiles.get(B40PRO_PROFILE.id)
  if (!existingProfile && !tombstoned.has(B40PRO_PROFILE.id)) {
    await database.equipmentProfiles.put(EquipmentProfileSchema.parse(B40PRO_PROFILE))
    result.insertedProfile = true
  }

  // The popular-system profiles. `isDefault: false` on every one of them, so
  // this cannot fight the B40 Pro for the single-default invariant the
  // equipment repo enforces — a fresh install still lands on the B40 Pro.
  for (const profile of ALL_SYSTEM_PROFILES) {
    if (tombstoned.has(profile.id)) {
      result.skippedSystemProfiles += 1
      continue
    }
    const existing = await database.equipmentProfiles.get(profile.id)
    if (existing) {
      result.skippedSystemProfiles += 1
      continue
    }
    await database.equipmentProfiles.put(EquipmentProfileSchema.parse(profile))
    result.insertedSystemProfiles += 1
  }

  // The starter recipe book. Recipes carry no `targets` block on purpose:
  // targets are derived from the brewer's own calibrated profile, and a frozen
  // target copied from the authoring system is exactly the wrong number for a
  // accuracy comparison to be built on.
  for (const recipe of RECIPE_BOOK) {
    if (tombstoned.has(recipe.id)) {
      result.skippedRecipes += 1
      continue
    }
    const existing = await database.recipes.get(recipe.id)
    if (existing) {
      result.skippedRecipes += 1
      continue
    }
    await database.recipes.put(RecipeSchema.parse(recipe))
    result.insertedRecipes += 1
  }

  for (const item of ALL_GEAR) {
    if (tombstoned.has(item.id)) {
      result.skippedGear += 1
      continue
    }
    const existing = await database.gearItems.get(item.id)
    if (existing) {
      result.skippedGear += 1
      continue
    }
    await database.gearItems.put(GearItemSchema.parse(item))
    result.insertedGear += 1
  }

  // Rider fix (E4 QA finding): a freshly-seeded pantry item used to be written
  // with `inventoryItems.put` alone — no matching stockTransaction — so the
  // ledger invariant `amount === Σ deltas` (doctor C1, assertLedgerInvariant)
  // read Σ deltas = 0 against a nonzero seeded `amount` and flagged EVERY
  // pantry item on a brand-new install. Route the write through the SAME
  // atomic item+opening-txn path the v7 migration backfill and the Brewfather
  // importer use (`stockTransactionsRepo.saveItemWithTxn` — one Dexie
  // transaction, item + its opening ledger row land together or not at all),
  // so a fresh install is doctor-clean from the very first launch. Existing
  // installs are NOT migrated here (idempotent re-seed skips rows that
  // already exist) — the doctor's existing C1 auto-fix already repairs those.
  const stockTxRepo = makeStockTransactionsRepo(database)
  for (const item of ALL_INVENTORY) {
    if (tombstoned.has(item.id)) {
      result.skippedInventory += 1
      continue
    }
    const existing = await database.inventoryItems.get(item.id)
    if (existing) {
      result.skippedInventory += 1
      continue
    }
    const validated = InventoryItemSchema.parse(item)
    const opening = buildStockTransaction({
      id: newId(),
      item: validated,
      delta: validated.amount,
      reason: 'opening',
      at: validated.updatedAt,
    })
    await stockTxRepo.saveItemWithTxn(validated, opening)
    result.insertedInventory += 1
  }

  for (const profile of WATER_PROFILES) {
    if (tombstoned.has(profile.id)) {
      result.skippedWater += 1
      continue
    }
    const existing = await database.waterProfiles.get(profile.id)
    if (existing) {
      result.skippedWater += 1
      continue
    }
    await database.waterProfiles.put(WaterSchema.parse(profile))
    result.insertedWater += 1
  }

  return result
}
