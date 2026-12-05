# Code organization decision

The Gemini v329 export arrived as a self-contained 1 MB HTML file with one inline CSS block and one classic JavaScript block. Keeping that exact export in `baseline/v329.html` preserves a known recovery point.

The working page now loads `src/styles.css` and `src/game.js` separately. This keeps the current single-file runtime logic intact while making visual changes, code review, and diffs easier. For ongoing work, this is a safer first step than splitting the tightly coupled game simulation into modules all at once. Once behavior is covered by repeatable browser checks, split the JavaScript incrementally by asset loading, audio, simulation, animation/rendering, and UI.

No game logic was intentionally changed by this extraction.
