# Starter issues

Open each of these as a GitHub issue with the `good first issue` label once the repo is public.

1. **Split index.html into app.js and styles.css.** Pure refactor, no behaviour change. The smoke test must still pass.
2. **German stock-phrase list.** Add a starter list of German template phrases and transition openers (for example "Darüber hinaus", "Zusammenfassend lässt sich sagen") behind a language selector.
3. **Export results as JSON.** A "Download JSON" option in the report drawer with the scores, flagged sentences and matches.
4. **Unit tests for the scoring functions.** Move `analyzeAI`, `analyzeSim` and `winnow` into a module and test them with Node's built-in test runner.
5. **Calibration samples.** Add a small `samples/` folder of clearly licensed human-written and model-written paragraphs, and a script that prints the score for each, so scoring changes can be checked.
6. **Keyboard shortcut to scan.** Ctrl/Cmd+Enter in the draft box runs the scan.
7. **Remember sources between visits (opt-in).** Save pasted sources to localStorage only when the user ticks a box.
8. **Provider presets.** Add OpenRouter and Ollama presets to the AI settings dropdown with sensible default base URLs.
