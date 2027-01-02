import { expect, type Page } from "@playwright/test";

/** Answers that qualify (src/lib/access/qualify.ts): a real event, permission, a budget that fits any ride, ready now. */
export const READY = {
  city: "Columbus",
  state: "OH",
  eventDate: "2030-06-15",
  stage: "confirmed",
  eventType: "city-festival",
  crowd: "500-2000",
  permission: "yes",
  budget: "10000-20000",
  duration: "day",
  site: "grass",
  name: "Pat Planner",
  phone: "614 228 0142",
  email: "buyer@example.com",
  role: "decide",
  timing: "now",
  ready: "yes",
};
export type Answers = typeof READY;
const STEPS: (keyof Answers)[][] = [
  ["city", "state", "eventDate", "stage", "eventType", "crowd", "permission"],
  ["budget", "duration", "site"],
  ["name", "phone", "email", "role", "timing", "ready"],
];

async function answer(page: Page, name: keyof Answers, value: string) {
  if (name === "ready") return page.locator(`[name="ready"][value="${value}"]`).check();
  const field = page.locator(`#${name}`);
  if ((await field.evaluate((e) => e.tagName)) === "SELECT") await field.selectOption(value);
  else await field.fill(value);
}

/** Fills the form on the page, step by step, and sends it. `steps: false` is the one long form without JavaScript. */
export async function sendForm(page: Page, answers: Partial<Answers> = {}, { steps = true } = {}) {
  const all = { ...READY, ...answers };
  for (const [i, names] of STEPS.entries()) {
    for (const name of names) await answer(page, name, all[name]);
    if (steps && i < STEPS.length - 1) await page.getByTestId("form-next").filter({ visible: true }).click();
  }
  await page.getByTestId("form-send").click();
  await expect(page).toHaveURL(/\/(pass|connect)\/[0-9a-f-]{36}$/);
  return page.url().split("/").pop()!;
}
