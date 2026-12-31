"use client";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { supportChatSrc } from "@/lib/concierge/support-chat";

/**
 * The founder's own chat (2026-12-31), in place of the built-in one. This is its embed script's button and window, drawn
 * by us: the script itself is never loaded, because a pass page shows operator contacts and code from another
 * site could read them. A window from another site cannot.
 */
export function SupportChat({ url }: { url: string }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false), [src, setSrc] = useState<string | null>(null);
  useEffect(() => {
    const onMessage = (e: MessageEvent) => { if (e.origin === new URL(url).origin && e.data?.type === "rst-chat-close") setOpen(false); };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [url]);
  if (pathname.startsWith("/internal")) return null;
  const toggle = () => {
    if (!src) setSrc(supportChatSrc(url, window.location)); // loaded at the first click, then kept so the conversation stays
    setOpen(!open);
  };
  return <aside aria-label="Customer support chat">
    {src && <iframe src={src} title="Chat with us" allow="clipboard-write" referrerPolicy="origin" hidden={!open}
      className="fixed inset-0 z-50 h-full w-full border-0 bg-white sm:inset-auto sm:bottom-20 sm:right-4 sm:h-[600px] sm:max-h-[calc(100dvh-110px)] sm:w-[380px] sm:rounded-2xl sm:shadow-2xl" />}
    <button type="button" onClick={toggle} aria-expanded={open} aria-label={open ? "Close chat" : "Chat with us"}
      className={`fixed bottom-4 right-4 z-50 rounded-full bg-[#970bf4] px-4 py-3 text-[15px] font-semibold leading-none text-white shadow-lg sm:px-5 sm:py-3.5 ${open ? "max-sm:hidden" : ""}`}>
      {open ? "Close chat" : <>Chat<span className="max-sm:hidden">&nbsp;with us</span></>}
    </button>
  </aside>;
}
