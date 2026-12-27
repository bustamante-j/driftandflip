# Visual overhaul: work plan

Written 27 Dec 2026. Status: **stages 0 to 6 are built on the `visual-overhaul` branch and tested on a computer. Not published yet.**

**The idea:** every movement on the site either *drifts* (slides sideways) or *flips* (turns over). The site stays black and chrome, and it is designed for phones first.

## Rules for every stage

- **All in one go.** The owner asked for every stage to be built and tested together (27 Dec), instead of one release per stage.
- **Test copy, then live.** `node scripts/deploy.mjs --preview` publishes a separate test copy. It uses the real product database, so changes made in its owner app are real.
- **One big effect on screen at a time.** No live blur. Animations only move, turn or fade things, which phones handle well.
- **Always usable.** If an effect can't run (weak phone, data saver, reduced-motion setting), the shop still works with a simple fade or no movement.
- **Ordering is never blocked** by an animation. Buttons respond immediately.

### Targets

Measured with the same simulated slower phone each time (390 × 844, processor slowed 4×).

| What | Before | Target | New version |
|---|---|---|---|
| Longest freeze on the first scroll through the shop | 1.0 s | under 0.2 s | 0.13 s |
| Frames per second while scrolling the shop | 14 | as high as possible | 40 |
| All 22 main card photos together | about 17 MB | under 1.5 MB | about 1.5 MB, then compressed a little more |
| Photos reused on a repeat visit | no | yes | yes, for 30 days |

Middle of three runs each, 27 Dec, with `scripts/speed-test.js`. The new version ran from a local copy that shrinks photos the way Cloudflare will, so repeat the test once it is on Cloudflare.

## Stage 0: Set up safely

No visible change.

- [x] Work on a separate branch, so the live site isn't touched.
- [x] Add a preview option to `scripts/deploy.mjs` that publishes to a separate Cloudflare address, hidden from search engines.
- [x] Move the styles and script out of the 2,700-line `index.html` into their own files, and add them to the list of files `deploy.mjs` publishes.
- [x] Save the phone-speed test as a script, so every stage is measured the same way.

**Done when:** the preview looks and behaves exactly like the live site, including a full order up to the Messenger button.

## Stage 1: Light photos

Everything else depends on this.

- [x] Serve photos from our own address (`/img/…`) through the existing Cloudflare worker, in two sizes: small for cards, large for the product view.
- [x] Give each photo a permanent address, so phones and Cloudflare can keep it. Today the address changes on every visit.
- [x] Load the back photo only when it's about to be needed.
- [x] Fix uploads in the owner app: when a phone can't save WebP, save JPG instead of a very large PNG.
- [x] Fall back to the original photo if resizing ever fails.

**Cost:** Cloudflare's free plan includes 5,000 resized photos a month and doesn't charge past that. We need about 106 (53 photos × 2 sizes).

**Still to check on Cloudflare:** that it counts each photo once, not again on every request. The photo's source address must stay the same for that.

**Done when:** the photo targets above are met and photos still look sharp in the product view.

## Stage 2: Flip the shirt (the signature)

- [x] Swipe a card sideways, or tap a small flip button, to turn the shirt over and see the back.
- [x] Tapping the photo still opens the product. Scrolling up and down must never flip a card by accident.
- [x] The first shirt turns slightly by itself once, so people discover it.
- [x] Only pieces with a second photo can flip (17 of 22 today). The others show no button.
- [x] Use the same flip in the product view.
- [x] Remove the repeated fade-up on every card.
- [x] Show "New" only on the latest drop, and stop it running under the + button.

**Done when:** flipping feels instant, works on iPhone and Android, and the scroll target still holds.

## Stage 3: The card becomes the product page

- [x] The tapped photo grows from its place in the grid into the full product view.
- [x] Swipe down to close, and the photo returns to its card.
- [x] Keep working: the phone's Back button, shared links, size selection, zoom and photo swiping.

**Done when:** opening and closing ten products in a row stays smooth and always returns to the same place in the shop.

## Stage 4: The new opening

- [x] As you scroll, the cross turns edge-on, flips, and becomes the newest shirt in a chrome frame.
- [x] Add a clear "Shop the drop" button, visible without scrolling.
- [x] Close the empty gaps above and below the cross.
- [x] If products haven't loaded yet, or the phone can't show 3D, the flat cross stays and the button still works.

**Done when:** a first-time visitor sees clothes within one swipe, and the page doesn't jump while loading.

## Stage 5: "Just dropped" and colour

- [x] A strip of large shirts above the main grid. It slides under the thumb, leans with the swipe and snaps into place.
- [x] A soft glow behind the shirt, using the shirt's own colour. It ignores the grey fur background.
- [x] The glow appears in the strip and the product view only, not on every card.

**Done when:** the strip never blocks up-and-down scrolling, and the colours look right on every listed piece.

## Stage 6: Finishing touches

- [x] Headings catch one flash of light as they scroll into view.
- [x] Adding to the order: the shirt flips into the bag and the total rolls up.
- [x] The receipt slides out like a print, then gets a chrome stamp.
- [x] "SOLD" stamps onto each Archive piece as it appears.

**Done when:** these add no new freezes. Any that do are cut.

## Checks before each release

1. Speed test against the targets.
2. The full path: browse, filter, open, choose a size, add, review, reach the Messenger button. No test order is sent.
3. iPhone and Android, **including the browser inside Facebook and Messenger**, where many customers will open the link.
4. Reduced-motion setting, keyboard use and a slow connection.
5. The owner app still adds, edits and marks pieces as sold.
6. After release, check the live site again. To undo a stage, publish the previous version.

## Needed from the owner

- **Names:** the owner chose to keep the "DBTK" names as they are.
- [ ] **Back photos** for any piece that has only one photo and should flip.
- [ ] **A try on a real iPhone and Android phone**, including the browser inside Messenger.
- [ ] **Chrome Hearts and Stüssy:** keep or remove them from the homepage text? Neither is in the catalog. Left as it was for now.

## Not in this plan

Saving orders, lowering stock automatically and showing up better on Google. These matter, but they are separate from the visuals and should get their own plan.
