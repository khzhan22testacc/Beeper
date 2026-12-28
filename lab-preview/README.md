# Beeper Lab previews

Copies of the microbe game prototype branches, so each can be opened on a phone through GitHub Pages
(which only serves `main`). The live app at the root is unchanged.

- Built by copying each branch's `index.html`, `app.js`, `styles.css`, `manifest.webmanifest`, `lab/`, `icons/` and `fonts/`.
- In each copy, `app.js` reads shared banks from `../../banks/` and does not register a service worker,
  so a preview never replaces or clears the main app's offline copy.
- Previews share the main app's on-phone storage (same site), so questions and progress are the same.
  Each prototype keeps its Lab data under its own key.
- To retire the previews, delete this folder.
