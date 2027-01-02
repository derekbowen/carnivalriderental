/** Why somebody signs up. On its own, so the sign-up box brings nothing else to the browser. */
export const SIGNUP_KINDS = [
  { id: "rent", label: "Rent rides for an event", tag: "wants-to-rent" },
  { id: "equipment", label: "Buy or sell equipment", tag: "wants-equipment" },
  { id: "work", label: "Find a carnival job", tag: "wants-to-work" },
  { id: "info", label: "Just looking", tag: "just-looking" },
] as const;
export type SignupKind = (typeof SIGNUP_KINDS)[number]["id"];
