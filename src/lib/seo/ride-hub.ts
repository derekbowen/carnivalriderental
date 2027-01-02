import { categoryPageById } from "../content/category-pages";
import { rideCategoryId } from "../inventory";
import { partyCategory } from "../party/categories";
import { paths } from "./routes";

/** The one page for a ride's whole kind, linked from every ride and ride + city page of that kind. */
export function rideHub(r: { rideType: string | null; rideClass?: string | null }): { href: string; label: string } {
  const id = rideCategoryId(r);
  const page = id ? categoryPageById(id) ?? partyCategory(id) : undefined;
  return page ? { href: paths.category(page.id), label: page.h1 } : { href: paths.rides(), label: "All kinds of rides" };
}
