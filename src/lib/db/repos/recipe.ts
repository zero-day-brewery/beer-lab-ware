import { type Recipe, RecipeSchema } from '@/lib/brewing/types/recipe'
import { type BrewDB, db } from '@/lib/db/schema'

export function makeRecipeRepo(database: BrewDB) {
  return {
    async get(id: string): Promise<Recipe | null> {
      const row = await database.recipes.get(id)
      return row ? RecipeSchema.parse(row) : null
    },
    async list(): Promise<Recipe[]> {
      const rows = await database.recipes.orderBy('updatedAt').reverse().toArray()
      return rows.map((r) => RecipeSchema.parse(r))
    },
    async save(r: Recipe): Promise<Recipe> {
      const stamped = { ...r, updatedAt: new Date().toISOString() }
      const validated = RecipeSchema.parse(stamped)
      await database.recipes.put(validated)
      return validated
    },
    async delete(id: string): Promise<void> {
      const deletedAt = new Date().toISOString()
      await database.transaction(
        'rw',
        database.recipes,
        database.seedTombstones,
        database.rowTombstones,
        async () => {
          await database.recipes.delete(id)
          // Recipes became seedable when the starter recipe book shipped, so a
          // delete now needs the SAME seed tombstone gear/equipment/inventory
          // already write — without it `seedDefaults()` resurrects a deleted
          // baseline recipe on the next launch. Written for every recipe, not
          // just seeded ids: the seeder only ever consults ids it owns, and a
          // stray tombstone for a user recipe is inert.
          await database.seedTombstones.put({ id })
          await database.rowTombstones.put({ id, table: 'recipes', deletedAt })
        },
      )
    },
    liveList: () => database.recipes.orderBy('updatedAt').reverse().toArray(),
  }
}

export const recipeRepo = makeRecipeRepo(db)
