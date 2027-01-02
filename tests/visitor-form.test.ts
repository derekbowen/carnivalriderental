/** The form everybody fills in (founder, 2027-01-02): when it asks, and what counts as a real email and phone number. */
import { describe, expect, it } from "vitest";
import { GATE, isKnown, isOpenPage, knownCookie, mustAnswer, remember } from "@/lib/leads/gate";
import { cleanPhone } from "@/lib/leads/phone";
import { emailProblem, emailTrouble, takesMail } from "@/lib/leads/real-contact";
import { readSignup, SignupProblem } from "@/lib/leads/signup";

const browser = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) }; };

describe("when the form asks", () => {
  it("lets the page somebody lands on through and asks on the next, until it is filled in", () => {
    const b = browser();
    expect(mustAnswer("/categories/ferris-wheels", b)).toBe(false);
    expect(mustAnswer("/categories/ferris-wheels", b)).toBe(false); // the same page again
    expect(mustAnswer("/rides-for-sale", b)).toBe(true);
    expect(mustAnswer("/", b)).toBe(true);
    remember(undefined, b);
    expect(mustAnswer("/rides-for-sale", b)).toBe(false);
  });
  it("is filled in once: the server's cookie still knows them after the browser has cleared what the page wrote", () => {
    const cookie = knownCookie(true);
    expect(cookie).toMatch(/Max-Age=34560000/); // 400 days, the most a browser allows
    expect(cookie).toMatch(/; Secure$/);
    expect(cookie).not.toMatch(/HttpOnly/i); // the page has to read it
    expect(isKnown(browser(), `a=1; ${cookie.split(";")[0]}; b=2`)).toBe(true);
    expect(isKnown(browser(), "crr_known=10; xcrr_known=1")).toBe(false);
  });
  it("keeps name, phone and email for the longer forms, and nothing else", () => {
    const b = browser(), said = new FormData();
    for (const [k, v] of Object.entries({ name: "Sam Lee", phone: "614 228 0177", email: "sam@fairground.org", kind: "rent", website: "" })) said.set(k, v);
    remember(said, b);
    expect(JSON.parse(b.getItem("crr_me")!)).toEqual({ name: "Sam Lee", phone: "614 228 0177", email: "sam@fairground.org" });
  });
  it("never on the pages people must be able to read, for operators, or over another form, and they don't use up the free page", () => {
    const b = browser();
    for (const p of ["/privacy", "/terms", "/accessibility", "/contact", "/operators", "/operators/claim", "/connect", "/connect/abc", "/pass/abc", "/internal/leads", "/rides-for-sale/place-an-ad", "/rides-for-sale/thanks"]) {
      expect(isOpenPage(p), p).toBe(true);
      expect(mustAnswer(p, b), p).toBe(false);
    }
    expect(mustAnswer("/ohio", b)).toBe(false);
    expect(mustAnswer("/texas", b)).toBe(true);
    for (const p of ["/", "/s/abc", "/rides-for-sale/carnival-rides", "/rentals", "/guides/how-to-rent-carnival-rides"]) expect(isOpenPage(p), p).toBe(false);
  });
  it("leaves out browsers that keep nothing, search engines among them, and has an off switch", () => {
    expect(mustAnswer("/texas", null)).toBe(false);
    const no = { getItem: () => null, setItem: () => { throw new Error("refused"); } };
    expect(mustAnswer("/texas", no)).toBe(false);
    for (const p of ["/a", "/b", "/c"]) expect(mustAnswer(p, browser())).toBe(false); // nothing kept between pages
    const b = browser();
    mustAnswer("/a", b);
    GATE.enabled = false;
    expect(mustAnswer("/b", b)).toBe(false);
    GATE.enabled = true;
  });
});

describe("a real email address", () => {
  it("catches typing mistakes, throwaway mailboxes and made-up ones, and nothing else", () => {
    expect(emailProblem("sam@gmial.com")).toBe("Did you mean sam@gmail.com?");
    for (const e of ["x9@mailinator.com", "x9@in.mailinator.com", "x9@yopmail.com", "x9@guerrillamail.com", "sam@example.com", "test@fairground.org", "asdf@gmail.com", "abc@gmail.com", "sam@mail.test"]) expect(emailProblem(e), e).toMatch(/really read/);
    for (const e of ["sam.lee@gmail.com", "abc@abcrentals.com", "info@stmarys.org", "contest@fairground.org", "sam@email.com", "a@smithfamily.net", "sam@proton.me", "sam@duck.com", "sam@gmx.com", "sam@privaterelay.appleid.com"]) expect(emailProblem(e), e).toBeNull();
  });
  it("looks up whether the domain takes mail, sends nothing but the domain, and lets people in when it can't tell", async () => {
    const asked: string[] = [];
    const dns = (answers: Record<string, unknown>) => (async (url: string) => { asked.push(url); const type = url.split("type=")[1]; return Response.json(answers[type] ?? { Status: 0 }); }) as unknown as typeof fetch;
    expect(await takesMail("sam@fairground.org", dns({ MX: { Status: 0, Answer: [{ type: 15, data: "10 mx.fairground.org." }] } }))).toBe(true);
    expect(await takesMail("sam@nowhere-at-all.org", dns({ MX: { Status: 3 } }))).toBe(false);
    expect(await takesMail("sam@nomail.org", dns({ MX: { Status: 0, Answer: [{ type: 15, data: "0 ." }] } }))).toBe(false);
    expect(await takesMail("sam@old.org", dns({ A: { Status: 0, Answer: [{ type: 1, data: "192.0.2.1" }] } }))).toBe(true);
    expect(await takesMail("sam@parked.org", dns({}))).toBe(false);
    expect(await takesMail("sam@slow.org", (async () => { throw new Error("timeout"); }) as unknown as typeof fetch)).toBe(true);
    const before = asked.length;
    expect(await takesMail("sam@gmail.com", dns({}))).toBe(true);
    expect(asked.length).toBe(before);
    expect(asked.join()).not.toContain("sam");
  });
});

describe("a real phone number", () => {
  it("takes U.S. and Canadian numbers however they are typed", () => {
    for (const p of ["614 228 0177", "(614) 228-0177", "+1 614.228.0177", "16142280177", "614-228-0177 x12"]) expect(cleanPhone(p), p).toBe("(614) 228-0177");
    // Old and new area codes, a territory, Canada, toll free.
    for (const p of ["212 228 0177", "628 228 0177", "945 228 0177", "787 228 0177", "416 228 0177", "800 228 0177"]) expect(cleanPhone(p), p).not.toBeNull();
  });
  it("refuses what people type to get past a form", () => {
    for (const p of ["", "000", "0000000000", "000-000-0000", "12345", "1234567890", "555-555-5555", "614-555-0177", "1111111111", "2222222222", "614-222-2222", "614-000-0000", "614-200-0000", "614-228-0000", "614-231-1111", "911-228-0177", "614-911-0177", "292-228-0177", "999-999-9999", "211-228-0177", "614-234-5678", "614-987-6543", "044 20 7946 0958", "call me"]) expect(cleanPhone(p), p).toBeNull();
  });
});

describe("the same check on the longer forms", () => {
  const none = (async () => Response.json({ Status: 3 })) as unknown as typeof fetch;
  it("says in words what is wrong with the address, also when its domain is a front for a throwaway service", async () => {
    expect(await emailTrouble(" Sam@Gmial.com ", none)).toBe("Did you mean sam@gmail.com?");
    expect(await emailTrouble("nope", none)).toMatch(/doesn’t look right/);
    expect(await emailTrouble("sam@nosuchplace.org", none)).toMatch(/can’t receive mail/);
    expect(await emailTrouble("sam@gmail.com", none)).toBeNull();
    const front = (async () => Response.json({ Status: 0, Answer: [{ type: 15, data: "1 mail.mailinator.com." }] })) as unknown as typeof fetch;
    expect(await takesMail("sam@looks-fine.org", front)).toBe(false);
  });
  it("lets our tests write from example.com, but not on the live site", async () => {
    expect(await emailTrouble("planner@example.com", none)).toBeNull();
    const before = process.env.EMAIL_MODE;
    process.env.EMAIL_MODE = "live";
    try { expect(await emailTrouble("planner@example.com", none)).toMatch(/really read/); } finally { if (before === undefined) delete process.env.EMAIL_MODE; else process.env.EMAIL_MODE = before; }
  });
});

describe("what it saves", () => {
  const good = { form: "everybody", kind: "rent", name: "  Sam   Lee ", email: "Sam@Fairground.org", phone: "614 228 0177", sourcePath: "/ohio" };
  it("needs a name, a phone number and an email address; the small box only the last", () => {
    expect(readSignup(good)).toEqual({ email: "sam@fairground.org", kind: "rent", state: null, sourcePath: "/ohio", name: "Sam Lee", phone: "(614) 228-0177" });
    for (const [field, value] of [["name", "1"], ["phone", "555"], ["email", "nope"], ["kind", ""]]) expect(() => readSignup({ ...good, [field]: value }), field).toThrow(expect.objectContaining({ field }));
    expect(() => readSignup({ ...good, email: "sam@gmial.com" })).toThrow(SignupProblem);
    expect(readSignup({ kind: "info", email: "sam@fairground.org", name: "Sam", phone: "614 228 0177" })).toMatchObject({ name: null, phone: null });
  });
});
