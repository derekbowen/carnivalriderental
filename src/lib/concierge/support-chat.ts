/** The founder's own chat (`SUPPORT_CHAT_URL`, 2026-12-31). While it is set it replaces the built-in chat button. */
export function supportChatUrl(env: Record<string, string | undefined> = process.env): string | null {
  return /^https:\/\/[^/]+\/chat\/\w+$/.test(env.SUPPORT_CHAT_URL ?? "") ? env.SUPPORT_CHAT_URL! : null;
}

/** Pages about one customer: their address is private, so the chat is not told where it was opened. */
const PRIVATE_PAGE = /^\/(connect\/.|pass|requests|request|internal|preview|concierge)/;

/** The chat window's address: which site, and which public page it was opened on (never a query string). */
export function supportChatSrc(url: string, at: { hostname: string; origin: string; pathname: string }): string {
  const src = new URL(url);
  src.searchParams.set("host", at.hostname);
  src.searchParams.set("page", at.origin + (PRIVATE_PAGE.test(at.pathname) ? "/" : at.pathname));
  return src.toString();
}
