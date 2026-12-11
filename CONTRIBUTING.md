# Contributing to Dusk Arena FPS

Thanks for helping! Bug fixes, new features, art, sound, balance ideas and translations are all welcome. Kontribusi dalam Bahasa Indonesia juga boleh: issue dan pull request bisa ditulis dalam bahasa Inggris atau Indonesia.

## Ways to help

- **Play and report bugs.** Open an issue with what you did, what you expected and what happened. Say which map, mode, browser and device you used, and add a screenshot or the text from the error screen if there is one.
- **Pick an issue.** Issues labelled `good first issue` are small and a good place to start. Leave a comment on the issue first so two people don't work on the same thing.
- **Suggest a feature.** Open an issue and describe how it would play. For big changes (a new map, a new mode, a change to the save format), please talk about it in an issue before you write the code.

## Set up

You need [Node.js](https://nodejs.org) 20 or newer.

```sh
git clone https://github.com/FriedrichZeta/Random-game-.git
cd Random-game-
npm install
npx playwright install --with-deps chromium   # only needed to run the tests
```

To play your local copy, open `index.html` in a browser.

## How the code is laid out

- `index.html` is what players get: one file that works offline. **Do not edit it by hand.** It is built from `src/` by `build.mjs`.
- `src/game/` holds the game code, one folder per area (`player`, `weapons`, `enemies`, `maps`, `metro`, `ui`, `audio`, and so on).
- The files in `src/game/` are joined in the order listed in `src/game/order.txt` into one script, so they share variables. A `const` must come before any code that reads it while the game starts up.
- The README's [For developers](README.md#for-developers) section has more detail.

## Making a change

1. Create a branch from `main`.
2. Edit the files in `src/`.
3. Build: `npm run build`. This rewrites `index.html`.
4. If `index.html` changed, bump `CACHE` in `sw.js` (for example `dusk-v19` to `dusk-v20`) so installed copies update.
5. Test: `npm test` runs the smoke test, which plays every map and mode and fails on any page error. `SMOKE_ONLY=metro:survival npm test` runs one combination. Other tests are in `tests/`.
6. Try your change by hand on a computer, and on a phone or with touch emulation if it touches controls or the interface.
7. If players will notice the change, add a line to `README.md` and `CHANGELOG.md`.
8. Open a pull request that says what you changed and why, with a screenshot or short clip for anything visual.

GitHub runs the build check and the tests on every pull request. A pull request is merged only when they pass.

## Guidelines

- Keep the game one offline file: no CDN links or external assets. Make art and sound in code, or embed small files.
- Never break existing saves. If you change what is stored, migrate the old data (see `src/game/save/save.js`).
- Keep phones in mind: check that frame rate does not drop (press F3 for the performance overlay).
- Keep pull requests focused: one fix or feature each.
- AI tools are fine to use, but you are responsible for the change: read it, understand it and test it before you open the pull request.

## Licence

By contributing, you agree that your contribution is released under the [MIT License](LICENSE) of this project.
