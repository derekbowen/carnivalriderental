/** The form everybody fills in (founder, 2027-01-02): when it asks, and what counts as a real email and phone number. */
import { describe, expect, it } from "vitest";
import { GATE, isOpenPage, mustAnswer, remember } from "@/lib/leads/gate";
import { emailProblem, realPhone, takesMail } from "@/lib/leads/real-contact";
import { readSignup, SignupProblem } from "@/lib/leads/signup";

const browser = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) }; };

describe("when the form asks", () => {
  it("lets the page somebody lands on through and asks on the next, until it is filled in", () => {
    const b = browser();
    expect(mustAnswer("/categories/ferris-wheels", b)).toBe(false);
    expect(mustAnswer("/categories/ferris-wheels", b)).toBe(false); // the same page again
    expect(mustAnswer("/rides-for-sale", b)).toBe(true);
    expect(mustAnswer("/", b)).toBe(true);
    remember(b);
    expect(mustAnswer("/rides-for-sale", b)).toBe(false);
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
    for (const e of ["x9@mailinator.com", "sam@example.com", "test@fairground.org", "asdf@gmail.com", "abc@gmail.com", "sam@mail.test"]) expect(emailProblem(e), e).toMatch(/really read/);
    for (const e of ["sam.lee@gmail.com", "abc@abcrentals.com", "info@stmarys.org", "contest@fairground.org", "sam@email.com", "a@smithfamily.net"]) expect(emailProblem(e), e).toBeNull();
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
  it("takes U.S. numbers however they are typed and refuses made-up ones", () => {
    for (const p of ["614 228 0177", "(614) 228-0177", "+1 614.228.0177", "16142280177"]) expect(realPhone(p), p).toBe("(614) 228-0177");
    for (const p of ["", "12345", "1234567890", "555-555-5555", "614-555-0177", "2222222222", "614-222-2222", "911-228-0177", "614-911-0177", "292-228-0177", "044 20 7946 0958"]) expect(realPhone(p), p).toBeNull();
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
