# One Last Fold

[Visit One Last Fold](https://onelastfold.nikkapp.com/) to watch the Christmas Edition gameplay preview, get help and read the privacy policy.

## Local preview

Use Python 3 and Node.js 22 or newer with npm. Run `npm start` and open [the local site](http://127.0.0.1:8768/). The server binds to loopback and serves only `docs/`. No build step is required.

## Checks

Install Google Chrome, then run `npm ci` once. With the preview running, use a second terminal for `npm test`. The Playwright tests check desktop and touch layouts, playback and replay, music, navigation, keyboard controls, and the support and privacy pages. Run `npm run lint` to check the scripts or `npm run format` to format them.

## Publishing

GitHub Pages serves `docs/` from `main`. Changes to this branch publish automatically. Keep the custom domain in `docs/CNAME`. After deployment, run `SITE_URL=https://onelastfold.nikkapp.com/ npm test` to check the live site.

- `docs/index.html` contains the seasonal landing page and video dialog.
- `docs/src/` holds the styles, winter scene and media controls.
- `docs/assets/` contains the prerecorded Letter animation, soundtrack, artwork and licensed fonts.
- `docs/support/` and `docs/privacy/` contain player help and privacy information. The older `privacy.html` link opens the same policy.

This is a public website repository. Keep game source, private builds and credentials outside it.
