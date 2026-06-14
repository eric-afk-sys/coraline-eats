# Coraline's Meal Picker 🍳💕

A cute English-only mobile web app: Coraline picks a dish by mood / taste / nutrition / cuisine,
then sends the recipe to David as a card image or a read-only link.

## Develop
- `npm install`
- `npm run dev` — local dev server
- `npm test` — run unit tests
- `npm run build` — production build into `dist/`

## Deploy (free static hosting)
Any static host works since there is no backend.
- **Netlify / Vercel:** connect the repo, build command `npm run build`, publish dir `dist`.
- **GitHub Pages:** `npm run build`, then publish `dist/` (a workflow or `gh-pages` branch).
  `vite.config.js` uses `base: './'` so relative asset paths work under subpaths.

## Notes
- Built-in recipes live in `src/data/recipes.json`.
- Coraline's added recipes + history live in the browser (localStorage). Use Export/Import in
  "Browse" to back them up or move to a new device.
- "Copy link for David" uses `?id=` for built-in dishes and `?data=` (base64) for custom ones,
  so David can open any recipe without an account.
