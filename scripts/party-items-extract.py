#!/usr/bin/env python3
"""
Party rental workbook (founder's handoff of 2026-12-31) -> JSON for scripts/party-items.ts.

  python3 -I scripts/party-items-extract.py <carnival_inventory_handoff.xlsx>

Writes imports/party-rentals/source/{companies,types,items}.json, gitignored: they hold company names, contacts,
addresses, prices and links that never go on a public page. Cells are copied as they are.
"""
import json, os, sys

import openpyxl

OUT = "imports/party-rentals/source"
os.makedirs(OUT, exist_ok=True)
os.umask(0o077)
wb = openpyxl.load_workbook(sys.argv[1], read_only=True)
for tab, name in (("Companies", "companies"), ("Type pages", "types"), ("Item pages", "items")):
    rows = wb[tab].iter_rows(values_only=True)
    head = next(rows)
    out = [{k: (None if v is None else str(v)) for k, v in zip(head, r)} for r in rows]
    with open(f"{OUT}/{name}.json", "w") as f:
        json.dump(out, f, ensure_ascii=False)
    print(name, len(out))
