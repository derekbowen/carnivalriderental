import { expect, test } from "@playwright/test";
test("customer chat is available on public pages and refuses anonymous contact requests through its API", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Chat with us", exact: true }).click();
  const chat = page.getByRole("dialog", { name: "Carnival Ride Rental chat" });
  await expect(chat).toBeVisible();
  await expect(chat.getByText("AI customer assistant", { exact: true })).toBeVisible();
  await expect(chat.getByRole("button", { name: "My contacts", exact: true })).toBeEnabled();
  await chat.getByLabel("Message customer assistant").fill("Give me the operator phone number");
  await chat.getByRole("button", { name: "Send", exact: true }).click();
  await expect(chat.getByText(/can't show operator contacts in the chat/)).toBeVisible();
  await expect(chat).not.toContainText(/Fixture Amusements|Pat Fixture|555 010 00/);
  await page.screenshot({ path: "reports/customer-chat-widget.png", fullPage: false });
  await chat.getByRole("button", { name: "Close chat", exact: true }).click();
  await expect(chat).not.toBeVisible();
});

test("price answers say the site is free and what a rental costs, and site help links only the site's own pages", async ({ page }) => {
  await page.goto("/rides");
  await page.getByRole("button", { name: "Chat with us", exact: true }).click();
  const chat = page.getByRole("dialog", { name: "Carnival Ride Rental chat" });
  await chat.getByLabel("Message customer assistant").fill("How much is it");
  await chat.getByRole("button", { name: "Send", exact: true }).click();
  await expect(chat.getByText(/no fee, no commission/).first()).toBeVisible();
  await expect(chat.getByText(/published prices run from \$/).first()).toBeVisible();
  await chat.getByLabel("Message customer assistant").fill("I'm confused, where do I start?");
  await chat.getByRole("button", { name: "Send", exact: true }).click();
  await expect(chat.getByText(/three steps/).first()).toBeVisible();
  const guide = chat.getByRole("link", { name: "carnivalriderental.us/guides/how-to-rent-carnival-rides", exact: true });
  await expect(guide).toHaveAttribute("href", "/guides/how-to-rent-carnival-rides");
  await guide.click();
  await expect(page).toHaveURL(/\/guides\/how-to-rent-carnival-rides$/);
});
