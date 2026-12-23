# Work plan — 23 Dec 2026

Owner report: a saved size can't be removed; there's no way to record how many pieces of a size are in stock; test browsing and ordering as a customer.

## 1. Remove a saved size (bug)
- Cause: the editor hides "Remove size" on saved sizes, and `save_product_sizes` rejects a save that leaves out a saved size ("changed in another window").
- Fix: new migration — `save_product_sizes` takes `p_removed` (ids and revisions of the sizes removed in the editor) and deletes them in the same transaction. Removing a size from a piece that has others is allowed; the last size can't be removed (delete the product instead).

## 2. Quantity per size
- New column `products.quantity` (whole number, 1–999, default 1) = pieces of that size on hand.
- Owner app: "How many" field on each size; list shows e.g. "L ×3".
- Shop: product view says "3 available" when more than one; the order bag lets a customer choose 1…available; review, receipt picture and Messenger text show "×2" and line totals.
- Order check: before sending, if fewer pieces are left than asked for, the amount is lowered and the customer is told.

## 3. Customer walkthrough (browsing and ordering on a phone)
- Go through: open site → filter → open a product → photos → size → add → bag → details → review → send on Messenger; plus back button, share, archive, sold/empty states.
- Record each problem found below, fix it, and recheck.

## 4. Release
- Push the migration (dry run first), deploy, check live on phone sizes.

## Findings from the walkthrough
Tested on the live site at 390×760 (iPhone, WebKit), then the fixes locally.

| # | Finding | Status |
|---|---------|--------|
| 1 | "The Rack" title broke mid-word ("The Rac / k") — the letter animation let lines break between letters | Fixed: words stay whole; heading wraps the count instead |
| 2 | Size was a dropdown (two taps, small list) | Fixed: one-tap size buttons; sold/reserved sizes crossed out |
| 3 | "DBTK DBTK" in review, receipt and Messenger text when the name equals the brand | Fixed: brand isn't repeated |
| 4 | "Send us a message" label covered prices while browsing | Fixed: label tucks away on first scroll |
| 5 | Back button, required-field errors, review, Messenger text | Worked, no change |
| 6 | Many products are named just "DBTK" (same as the brand) | Owner data — give each piece a short descriptive name |

## Done
- 1, 2, 3 above; migration `20261223000000_size_quantity_and_removal.sql` pushed and tested in a rolled-back transaction (create, remove a saved size, change quantity, refuse a silent drop).
