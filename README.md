# One Last Fold

[One Last Fold](https://onelastfold.nikkapp.com/) is the Christmas Edition website. Visitors can wrap the Evergreen tree in six taps, watch the puzzles and download the game on the App Store.

## Local preview

Use Python 3 and Node.js 22 or newer with npm. Run `npm start` and open [the local site](http://127.0.0.1:8768/). The server binds to loopback and serves only `docs/`. No build step is required.

## Checks

Install Google Chrome, then run `npm ci` once. With the preview running, use a second terminal for `npm test`. Playwright checks desktop and touch layouts, reduced motion, the six folds, film playback and alternate endings, music, keyboard controls, store links and player help. It also tests rapid taps, resets during playback, slow downloads and missing animation files. Use `npm run lint` to check the scripts or `npm run format` to format them.

## Publishing

GitHub Pages serves `docs/` from `main`. Changes to this branch publish automatically. Keep the custom domain in `docs/CNAME` and the publisher record in `docs/app-ads.txt`. After deployment, run `SITE_URL=https://onelastfold.nikkapp.com/ npm test` to check the live site.

- `docs/index.html` contains the landing page, App Store links and media dialog. Check the listing for each platform before updating availability here and in `docs/support/`. Update the store link checks at the same time.
- `docs/src/site.css` and `docs/src/home.js` style the site and control the recordings. Update the stylesheet and script query versions in the HTML when replacing cached files.
- `docs/src/tree.js` plays the six Evergreen moves in order. Each `roll-*.webp` in `docs/assets/puzzles/` contains frames of the moving area. The final move uses separate strips for the flap, ribbon and bow. Keep the frame dimensions in the script in sync with these files.
- `docs/assets/puzzles/` also contains the `fold-*.webp` stills for reduced motion and failed downloads, three iPhone examples and the link preview.
- `docs/assets/films/` contains the three Last Move campaign clips. Each has a 3:2 JPEG poster and two MP4 exports, one ending on a tricky move and one with the `-solved` suffix. Load the clips on demand. The first gift uses `docs/assets/letter.mp4`.
- `docs/assets/` also contains the game artwork, soundtrack, licensed fonts and Apple’s download badge.
- `docs/support/` and `docs/privacy/` contain player help and privacy information. The older `privacy.html` link opens the same policy.

This is a public website repository. Keep game source, private builds and credentials outside it.
