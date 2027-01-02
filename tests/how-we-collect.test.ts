/** The page that says where everything comes from (founder, 2027-01-02): it must be complete, true to the law it quotes, and open to all. */
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/link", () => ({ default: ({ href, children, ...rest }: { href: string; children?: unknown }) => createElement("a", { href, ...rest }, children as never) }));

const { default: Page } = await import("@/app/how-we-collect-data/page");
const { isOpenPage } = await import("@/lib/leads/gate");
const { SITE_PAGES } = await import("@/lib/seo/pseo");
const { paths } = await import("@/lib/seo/routes");
const html = renderToStaticMarkup(createElement(Page));
const text = html.replace(/<script.*?<\/script>/gs, " ").replace(/<[^>]+>/g, "").replace(/&[lr]squo;|[‘’]|&#x27;/g, "'").replace(/&[lr]dquo;|[“”]|&quot;/g, '"');

describe("how we collect our information", () => {
  it("covers every side of the site", () => {
    for (const side of ["Carnival rides for rent", "Party rentals", "Price guides", "Rides for sale", "Carnival jobs", "Fairs", "Parks, ride makers, suppliers and insurers", "Photos"]) expect(text, side).toContain(side);
  });
  it("quotes the law word for word, each with a link to the text", () => {
    for (const quote of [
      "idea, procedure, process, system, method of operation, concept, principle, or discovery", // 17 U.S.C. § 102(b)
      "facts are not copyrightable", "the raw facts may be copied at will", // Feist, 499 U.S. 340
      "is not available for any work of the United States Government", // 17 U.S.C. § 105(a)
      "does not apply to public websites", // hiQ v. LinkedIn, 9th Cir. 2022
      "truthful use of a mark", // Toyota v. Tabari, 9th Cir. 2010
    ]) expect(text, quote).toContain(quote);
    for (const url of ["uscode/text/17/102", "supremecourt/text/499/340", "uscode/text/17/105", "uscode/text/18/1030", "2022/04/18/17-16783.pdf", "2010/07/08/07-55344.pdf"]) expect(html, url).toContain(url);
  });
  it("doesn't claim more than the law gives: photos are not facts, a website's own terms can matter, and it isn't legal advice", () => {
    expect(text).toContain("Photos aren't facts");
    expect(text).toContain("A website's own terms can still matter");
    expect(text).toContain("It isn't legal advice");
  });
  it("says how to get something fixed, and the form never covers it", () => {
    expect(html).toContain("mailto:claims@");
    expect(html).toContain("mailto:support@");
    expect(isOpenPage(paths.howWeCollect())).toBe(true);
    expect(SITE_PAGES).toContain(paths.howWeCollect());
  });
});
