/**
 * Operators held out of Event Access matching until someone confirms they are still operating
 * (founder decision 2026-10-18). A held operator's listings stay published and browsable; they are
 * simply never counted, offered or sold. Keyed by the same opaque operator key as the public
 * snapshot and the operator directory (src/lib/inventory/operators.json), so this file names no company.
 *
 * To release a hold, delete its line (and note who confirmed the operator is active, and how).
 */
export const OPERATOR_HOLDS: Readonly<Record<string, string>> = {
  "9de3757d2e45": "possibly inactive: national gap audit 2026-10-06 found no 2025-26 activity; confirm before selling",
};

export const isHeldOperator = (operatorKey: string) => Object.hasOwn(OPERATOR_HOLDS, operatorKey);
