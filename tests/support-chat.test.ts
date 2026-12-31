import fs from "node:fs";
import { describe, expect, it } from "vitest";
import { supportChatSrc, supportChatUrl } from "@/lib/concierge/support-chat";

const URL_ = "https://chat.test/chat/abc123";
const at = (pathname: string) => ({ hostname: "site.test", origin: "https://site.test", pathname, search: "?t=secret", href: `https://site.test${pathname}?t=secret` });

describe("the founder's own chat window", () => {
  it("is used only when a proper chat address is set", () => {
    expect(supportChatUrl({ SUPPORT_CHAT_URL: URL_ })).toBe(URL_);
    for (const v of [undefined, "", "http://chat.test/chat/abc", "javascript:alert(1)", "https://chat.test/"]) expect(supportChatUrl({ SUPPORT_CHAT_URL: v }), String(v)).toBeNull();
  });
  it("is told the public page, never a query string or a customer's private page", () => {
    expect(new URL(supportChatSrc(URL_, at("/texas/dallas"))).searchParams.get("page")).toBe("https://site.test/texas/dallas");
    expect(new URL(supportChatSrc(URL_, at("/connect"))).searchParams.get("page")).toBe("https://site.test/connect");
    for (const p of ["/pass/8f6d", "/pass/open", "/connect/8f6d", "/requests/CRR-1", "/preview/rides/x"]) expect(new URL(supportChatSrc(URL_, at(p))).searchParams.get("page"), p).toBe("https://site.test/");
    expect(supportChatSrc(URL_, at("/pass/8f6d"))).not.toContain("secret");
  });
  it("is a window only: its script, which could read operator contacts on a pass page, is never loaded", () => {
    expect(fs.readFileSync("src/components/SupportChat.tsx", "utf8") + fs.readFileSync("src/app/layout.tsx", "utf8")).not.toMatch(/<script|<Script|next\/script|chat-widget\/script/);
  });
});
