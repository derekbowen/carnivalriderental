/**
 * Is this an email address and a phone number somebody can be reached at? (Founder, 2027-01-02: "accurate email, phone
 * number".) Catches typing mistakes, made-up ones and throwaway mailboxes. It can't prove the address is theirs.
 */
import { cleanPhone } from "../access/qualify";

/** What people type when they mean the big ones. */
const MEANT: Record<string, string> = {
  "gmial.com": "gmail.com", "gamil.com": "gmail.com", "gmai.com": "gmail.com", "gmal.com": "gmail.com", "gnail.com": "gmail.com", "gmail.co": "gmail.com", "gmail.cm": "gmail.com", "gmail.con": "gmail.com", "gmail.om": "gmail.com", "gmaill.com": "gmail.com",
  "yaho.com": "yahoo.com", "yahooo.com": "yahoo.com", "yahoo.co": "yahoo.com", "yahoo.con": "yahoo.com", "hotmial.com": "hotmail.com", "hotmai.com": "hotmail.com", "hotmail.co": "hotmail.com", "hotmail.con": "hotmail.com",
  "outlok.com": "outlook.com", "outloo.com": "outlook.com", "outlook.con": "outlook.com", "iclod.com": "icloud.com", "icloud.con": "icloud.com", "aol.con": "aol.com",
};
/** Mailboxes made to be thrown away, and names no mail ever goes to. */
const NOBODY = /(^|\.)(mailinator|guerrillamail|guerrillamailblock|sharklasers|10minutemail|tempmail|temp-mail|throwawaymail|yopmail|trashmail|getnada|maildrop|dispostable|fakeinbox|moakt|tempr|mohmal|emailondeck|burnermail|mintemail|spamgourmet)\.[a-z.]+$|(^|\.)(example|test|invalid|localhost|fake|none|noemail|asdf|domain)\.(com|net|org)$|\.(test|example|invalid|local)$/;
const MADE_UP = /^(test|testing|asdf+|qwerty|none|noone|nobody|fake|fakeemail|noemail|myemail)$/;
/** Made up at Gmail and the like, but a company could have them at its own address. */
const MADE_UP_THERE = /^(abc|abc123|[ax]{1,}|\d{1,7}|na|no|user|email|me)$/;
/** Providers that surely take mail, so nothing has to be looked up. */
const SURE = new Set(["gmail.com", "yahoo.com", "outlook.com", "hotmail.com", "icloud.com", "aol.com", "msn.com", "live.com", "me.com", "comcast.net", "att.net", "verizon.net", "sbcglobal.net", "proton.me", "protonmail.com", "fastmail.com"]);

/** What is wrong with it, in words for the person; null when it looks real. */
export function emailProblem(email: string): string | null {
  const [name, domain] = email.split("@");
  if (MEANT[domain]) return `Did you mean ${name}@${MEANT[domain]}?`;
  if (NOBODY.test(domain) || MADE_UP.test(name) || (SURE.has(domain) && MADE_UP_THERE.test(name))) return "Please use an email address you really read.";
  return null;
}

/** Ten digits that could be a working U.S. number; null otherwise. */
export function realPhone(raw: string): string | null {
  const phone = cleanPhone(raw), d = phone?.replace(/\D/g, "");
  if (!phone || !d) return null;
  const made = /^\d9|^\d11|^\d{3}\d11|^\d{3}555/.test(d) || /(\d)\1{6}$/.test(d) || "0123456789012345".includes(d.slice(3)) || "9876543210".includes(d.slice(3));
  return made ? null : phone;
}

/**
 * Does the domain take mail at all? Only its name is looked up, never the address. Anything unclear counts as yes: a
 * lookup that fails must not keep somebody out.
 */
export async function takesMail(email: string, get: typeof fetch = fetch): Promise<boolean> {
  const domain = email.split("@")[1];
  if (SURE.has(domain)) return true;
  const ask = async (type: "MX" | "A") => {
    const res = await get(`https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(domain)}&type=${type}`, { headers: { Accept: "application/dns-json" }, signal: AbortSignal.timeout(2500) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return (await res.json()) as { Status: number; Answer?: { type: number; data: string }[] };
  };
  try {
    const mx = await ask("MX");
    if (mx.Status === 3) return false; // no such domain
    const hosts = (mx.Answer ?? []).filter((a) => a.type === 15).map((a) => a.data.split(" ")[1]);
    if (hosts.length) return hosts.some((h) => h && h !== "."); // "0 ." says: no mail here
    const a = await ask("A"); // without an MX, mail goes to the domain itself
    return a.Status !== 0 || (a.Answer ?? []).some((x) => x.type === 1);
  } catch {
    return true;
  }
}
