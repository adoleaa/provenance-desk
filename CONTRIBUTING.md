# Contributing to Provenance Desk

Thanks for helping. The project is deliberately simple: plain HTML, CSS and JavaScript, no framework and no build step.

## Setup

```bash
git clone https://github.com/<you>/provenance-desk.git
cd provenance-desk
python3 -m http.server 8000
```

Open http://localhost:8000, make your change, reload.

## Before you open a pull request

1. Run the smoke test: `python tests/browser_test.py` (needs `pip install playwright && playwright install chromium`).
2. Check the browser console shows no errors, in light and dark mode.
3. Keep the app usable offline: scoring, similarity and reports must never need a network call.
4. Do not add tracking, analytics or any request to a host the user did not configure.

## Scoring changes need evidence

If you change a weight, add a signal or add words to the stock-vocabulary list, say why in the pull request: link the paper or show before and after scores on a few human-written and model-written samples. The goal is fewer false positives on human writing, not a lower number.

## Style

- Small, focused pull requests. One change per pull request.
- Plain, user-facing wording. No em-dashes in UI text.
- Accessible markup: labels on inputs, keyboard support, visible focus.

## Reporting a bug

Open an issue with the browser and version, what you did, what you expected, and the console output if there is any. Please do not paste confidential drafts.
