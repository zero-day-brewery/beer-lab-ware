import path from 'node:path'
import { expect, type Locator, type Page, test } from '@playwright/test'
import { FIXTURE_RECIPE_NAME } from './fixtures/constants'

/**
 * J2 — "Enter measurements on brew day".
 *
 * The most important path in the product and, until this file, the only T0 journey
 * with no executable proof. `critical-path.spec.ts` drives the guided runner but never
 * types a number into it — grep it for `fill(` and the single hit is a recipe name.
 *
 * This spec asserts the contract v0.2.1 established in
 * `src/components/system/run/step-log-fields.tsx`:
 *
 *   1. a numeric log field is a real <input type="number"> that starts EMPTY;
 *   2. the target is still DISPLAYED, on its own line above the field;
 *   3. a typed value is recorded EXACTLY, including values the old stepper could not
 *      express (its `number` increment is 5);
 *   4. the Δ chip appears only once a value exists;
 *   5. the ± steppers adjust the typed value, and from empty they count from 0 —
 *      never from the target;
 *   6. a gravity field takes 1.051 in one keystroke rather than 1,051 taps.
 *
 * (1) and (5) are the regression that matters. The field used to be pre-filled with
 * the target, so tapping ± satisfied a *required* field with a number nobody measured,
 * and every competition entry from that build is noise.
 *
 * ── Fixture note ────────────────────────────────────────────────────────────────
 * `seed.dump.json`'s recipe has no fermentables, so `calculateRecipe` resolves
 * targetOG to 1.000 and intoFermenter_L to 20.0 (backed out of batchSize_L). Those
 * are the values asserted below. The claim under test is the INPUT contract, not the
 * calc — using the committed fixture keeps this spec independent of the brewing math,
 * which has its own unit tests.
 */

const FIXTURE = path.resolve(__dirname, 'fixtures/seed.dump.json')

// Hot-side step 14 — the step J2 describes. It is the one place in the manual that
// carries a gravity field, a volume field and a targetless numeric field together,
// so the whole contract can be proved on a single screen.
const TARGET_STEP = 'Measure OG, into-fermenter volume & compute efficiency'

// Field labels double as the inputs' aria-labels (see step-log-fields.tsx).
const VOLUME = 'Into-fermenter volume (L)'
const OG = 'OG measured'
const EFFICIENCY = 'Computed brewhouse efficiency (%)'

/**
 * The wrapper StepLogFields renders per numeric field: `div.flex.flex-col.gap-2`,
 * whose FIRST child is the "Target …" line and whose second is the stepper row.
 * Anchoring off the input keeps the locator honest about which field is which —
 * this step renders three of them.
 */
const fieldBlock = (input: Locator): Locator =>
  input.locator('xpath=ancestor::div[contains(@class,"flex-col")][1]')

/** First child of the block — asserting position IS the "target is above it" claim. */
const targetLine = (input: Locator): Locator => fieldBlock(input).locator('xpath=./div[1]')

const deltaChip = (page: Page, key: string): Locator =>
  page.locator(`[data-testid="gs-delta-${key}"]`)

const increment = (page: Page, key: string): Locator =>
  page.getByRole('button', { name: `${key}-increment` })

const decrement = (page: Page, key: string): Locator =>
  page.getByRole('button', { name: `${key}-decrement` })

/**
 * Walk the runner forward with Skip until `title` is the current step.
 *
 * Skip (not Advance) because every intervening step gates Advance behind its own
 * required logs, and this spec is about ONE step's inputs. The water-chemistry gate
 * renders its own footer instead of `.gs-skip`, so it needs its own button.
 *
 * The rail meta ("Prep · step 3 / 66") is the settle signal: it changes on every
 * cursor move, so waiting on it removes the race between the click and the re-render.
 */
async function skipToStep(page: Page, title: string, max = 40): Promise<void> {
  const heading = page.locator('h1.gs-step-title')
  const meta = page.locator('.gs-rail-meta')
  await expect(heading).toBeVisible()

  for (let i = 0; i < max; i++) {
    if ((await heading.textContent())?.trim() === title) return
    const before = (await meta.textContent()) ?? ''
    const waterGateSkip = page.getByRole('button', { name: /got my water/ })
    if (await waterGateSkip.isVisible()) await waterGateSkip.click()
    else await page.locator('button.gs-skip').click()
    await expect(meta).not.toHaveText(before)
  }

  throw new Error(
    `never reached "${title}" in ${max} skips — last step was "${await heading.textContent()}"`,
  )
}

test.describe('brew day measurements (J2)', () => {
  test.beforeEach(async ({ page }) => {
    // Import fires one confirm() plus a harmless current-data backup download.
    page.on('dialog', (d) => d.accept())
  })

  test('a numeric log field starts empty, shows its target, and records what is typed', async ({
    page,
  }) => {
    // ── Reach the step ────────────────────────────────────────────────────────
    // Import through the REAL Zod-guarded import path so a recipe exists.
    await page.goto('/settings/')
    await page.getByLabel('Import JSON').setInputFiles(FIXTURE)
    await expect(page.getByText(/Imported backup/i)).toBeVisible()

    // Start a guided brew WITH the recipe attached. This matters: targets are
    // resolved from `calculateRecipe`, so a recipe-less session (what
    // critical-path.spec.ts starts) renders no "Target" line at all and half this
    // contract would be untestable.
    await page.goto('/system/')
    await page.getByRole('button', { name: /Start a brew/ }).click()
    // Not getByLabel: the gate wraps its <select> in the <label>, so the computed
    // label text swallows every <option> ("Recipe— None —E2E Fixture IPA").
    await page
      .locator('label.water-field', { hasText: 'Recipe' })
      .locator('select')
      .selectOption({ label: FIXTURE_RECIPE_NAME })
    const confirmBtn = page.getByRole('button', { name: /Confirm & start/ })
    await expect(confirmBtn).toBeEnabled()
    await confirmBtn.click()
    await expect(page).toHaveURL(/\/system\/run\/\?session=[0-9a-f-]{36}/)

    await skipToStep(page, TARGET_STEP)

    const volume = page.getByLabel(VOLUME, { exact: true })
    const og = page.getByLabel(OG, { exact: true })
    const efficiency = page.getByLabel(EFFICIENCY, { exact: true })

    // ── Contract 1: real number inputs, all EMPTY ─────────────────────────────
    // Not "empty-ish": empty. A pre-filled target here is the whole regression —
    // it lets a brewer satisfy a required field without measuring anything.
    for (const input of [volume, og, efficiency]) {
      await expect(input).toHaveAttribute('type', 'number')
      await expect(input).toHaveClass(/gs-stepper-input/)
      await expect(input).toHaveValue('')
    }

    // ...and an all-empty step cannot be advanced. The gate is real.
    await expect(page.locator('button.gs-advance')).toBeDisabled()

    // ── Contract 2: the target is still DISPLAYED, above the field ────────────
    // The other half of the fix. Removing the pre-fill without keeping the target
    // visible would trade one broken journey for another.
    await expect(targetLine(volume)).toHaveText('Target 20.0 L')
    await expect(targetLine(og)).toHaveText('Target 1.000')

    // ── Contract 4 (before): no value ⇒ no Δ chip ─────────────────────────────
    await expect(deltaChip(page, 'into-fermenter-volume')).toHaveCount(0)
    await expect(deltaChip(page, 'og-measured')).toHaveCount(0)

    // ── Contract 5a: from empty, ± counts from 0 — NOT from the target ────────
    // 0.1, not 20.1. This is the assertion that would fail if the target ever
    // leaked back into the field's value.
    await increment(page, 'into-fermenter-volume').click()
    await expect(volume).toHaveValue('0.1')
    // A value now exists, so the chip appears (contract 4, after).
    await expect(deltaChip(page, 'into-fermenter-volume')).toHaveText('Δ -19.9')

    // ── Contract 3: a typed value is recorded EXACTLY ─────────────────────────
    // Target is 20.0; the brewer measured 20.3. Before v0.2.1 this field stepped in
    // 5 L jumps off a pre-filled target, so 20.3 was structurally unreachable —
    // 15 / 20 / 25 were the only values the UI could produce.
    await volume.fill('20.3')
    await expect(volume).toHaveValue('20.3')
    await expect(deltaChip(page, 'into-fermenter-volume')).toHaveText('Δ +0.3')

    // ── Contract 5b: ± still adjusts the TYPED value ──────────────────────────
    await increment(page, 'into-fermenter-volume').click()
    await expect(volume).toHaveValue('20.4')
    await decrement(page, 'into-fermenter-volume').click()
    await expect(volume).toHaveValue('20.3')

    // ── Contract 6: a gravity field takes 1.051 in one go ─────────────────────
    // Its increment is 0.001. Typing is the only sane way in; before v0.2.1 the
    // alternative was ~51 taps from a pre-filled 1.000 (and 1,051 from zero).
    await og.fill('1.051')
    await expect(og).toHaveValue('1.051')
    await expect(deltaChip(page, 'og-measured')).toHaveText('Δ +0.051')
    await increment(page, 'og-measured').click()
    await expect(og).toHaveValue('1.052')
    await decrement(page, 'og-measured').click()
    await expect(og).toHaveValue('1.051')

    // ── Contract 3 again, on a field whose increment really is 5 ──────────────
    // `computed-efficiency` takes the default `number` increment (5) and has no
    // resolvable target, so it is the cleanest demonstration: from empty the
    // stepper yields 5, and 68.4 is a value the stepper alone can never reach.
    await increment(page, 'computed-efficiency').click()
    await expect(efficiency).toHaveValue('5')
    await efficiency.fill('68.4')
    await expect(efficiency).toHaveValue('68.4')
    // No target for this field ⇒ no Δ chip, ever. Contract 4 is about a missing
    // VALUE; this is the separate "no target to compare against" case.
    await expect(deltaChip(page, 'computed-efficiency')).toHaveCount(0)

    // ── The measurements are recorded, not just displayed ─────────────────────
    // Three typed values satisfy three required fields — the gate opens.
    const advance = page.locator('button.gs-advance')
    await expect(advance).toBeEnabled()
    await advance.click()
    await expect(page.locator('h1.gs-step-title')).not.toHaveText(TARGET_STEP)

    // Step back: the values came from the session, so they survive the round trip.
    // Without this, every assertion above could be satisfied by local input state.
    await page.locator('button.gs-back').click()
    await expect(page.locator('h1.gs-step-title')).toHaveText(TARGET_STEP)
    await expect(page.getByLabel(VOLUME, { exact: true })).toHaveValue('20.3')
    await expect(page.getByLabel(OG, { exact: true })).toHaveValue('1.051')
    await expect(page.getByLabel(EFFICIENCY, { exact: true })).toHaveValue('68.4')
  })
})
