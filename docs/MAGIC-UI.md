# Premium Digital Dopamine design
The palette is midnight #121118, lime #C5FF41, lavender #B9A2FF, pink #FF86B7 and white #F8F7FC. Space Grotesk and Geist are bundled locally via Fontsource. Styling uses Tailwind 4, CSS and Motion. No external font or map requests are required. The simulated geometry and map remain clearly illustrative.

## Upstream Magic UI
Components sourced from https://github.com/magicuidesign/magicui/tree/main/apps/www/registry/magicui under the MIT license (see MAGIC-UI-LICENSE.md). The following source blob IDs identify the exact upstream versions:

- Ripple: 45fb1516ac69536a303b4d52b35add2d0277c6ea
- Shimmer Button: cc6e6f89e0026ed2df696b47ff1b602d6e32186c
- Number Ticker: 4f7400781161bee3ce716f5ff608f2f620919280
- Magic Card: 28d3c2cce43bcffa5811d390e7fc1026e2675d85
- Border Beam: 5de45bfa64a85ba0b3cf673e343da79facc52faf

Imported code is under src/components/magicui. Relative imports replace the upstream alias. Number Ticker has been adapted to update offscreen, with a faster spring and initial values seeded by the real simulator state. The app uses exact unanimated readings for users with reduced motion preferences. Decorative effects respect reduced motion. The app maintains separate hardware and simulator modes; no changes to BLE protocol, audio or simulator state logic.

## Run
npm ci
npm run dev
npm test
npm run demo
npm run test:e2e

The standalone demo keeps fonts and dynamic JS inline. Hardware mode still requires HTTPS or localhost in a compatible browser; no physical board has been validated.
