# Provenance Desk

**Check a draft for AI-style writing and for overlap with your own sources, then revise it without losing a single number, citation or quotation.** Everything runs in your browser. No server, no account, no build step.

![Provenance Desk scoring an example draft](docs/screenshot.png)

## What it does

| Check | How it works | Needs an AI key? |
|---|---|---|
| **AI-style signal** | Scores overlapping 5-sentence windows on seven style signals from the detection literature: sentence-length variation, stock vocabulary, template phrases, transition openers, contractions, word length and three-item lists. Each sentence is highlighted and you can click it to see why it was flagged. | No |
| **Similarity** | Compares your draft only with sources you paste or upload. Finds exact runs (n-gram seed and extend), overall overlap (winnowed 5-gram fingerprints, the MOSS method) and likely paraphrases (bag-of-words cosine). One click wraps a match in quotes and adds a citation. | No |
| **Rewrite** | A first rewrite with concrete rhythm and wording rules, then up to three rounds where each still-flagged sentence gets three alternatives and the best one is kept, then a deterministic finishing pass you can undo edit by edit. Numbers, citations and quotations are checked at every step, and the result never scores worse than your original. | Yes |
| **AI second opinion** | An optional expert-reader prompt that rates each sentence, blended with the style score. | Yes |
| **Report** | PDF or Word report of any of the above, built in the browser. | No |

Uploads: `.docx`, `.pdf` (text layer) and `.txt` / `.md`.

## Quick start

```bash
git clone https://github.com/adoleaa/provenance-desk.git
cd provenance-desk
python3 -m http.server 8000   # or any static file server
# open http://localhost:8000
```

Opening `index.html` directly from disk also works for scoring and similarity.

To use the rewrite and second opinion, click **AI settings** and pick a provider:

- **Anthropic (Claude):** paste an API key from console.anthropic.com. The default model is `claude-sonnet-5-5`; change it to any model your key can use.
- **OpenAI-compatible:** OpenAI, OpenRouter, or a local server such as Ollama (`http://localhost:11434/v1`) or LM Studio. Set the base URL and model name. Local servers need no key.

## Privacy

- Your draft and sources stay in the page. Scoring, similarity and reports never leave your browser.
- The rewrite and second opinion send text only to the provider URL you configure, straight from your browser.
- Your key is kept in `sessionStorage` (cleared when the tab closes) unless you tick **Remember on this device**, which uses `localStorage`. Do not use "remember" on a shared computer.

## Limits, honestly

- The AI-style score is a **style estimate**, not a Turnitin, GPTZero or Pangram result. Those use trained classifiers. Formal or non-native human writing can score high. A score from this tool is not evidence of misconduct.
- Similarity only covers the sources you add. It does not search the web or past submissions.
- No rewriter can promise to pass commercial detectors, which train on rewriting-tool output.

## Responsible use

Provenance Desk is built for writers who want plainer prose and clean attribution: catching stock phrasing, spotting passages that follow a source too closely, and fixing them with proper quotes and citations. If your school, journal or client requires you to disclose AI assistance, disclose it. Rewording a source is not citing it.

## Project layout

```
index.html        the app (HTML, CSS and the scoring, similarity, rewrite and report code)
llm.js            bring-your-own-key provider layer (Anthropic and OpenAI-compatible, streaming)
vendor/           bundled jsPDF, JSZip, Mammoth and PDF.js so the app works offline
tests/            headless browser smoke test with a mocked API
docs/             screenshot
```

## Running the tests

```bash
pip install playwright && playwright install chromium
python tests/browser_test.py
```

## Contributing

Issues and pull requests are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md) and the issues labelled `good first issue`.

## References

- Kobak et al. (2025), excess vocabulary in LLM-era scientific writing (source of the stock-word list).
- Russell et al. (2025), cues expert readers use to spot AI-generated text.
- Schleimer, Wilkerson and Aiken (2003), *Winnowing: local algorithms for document fingerprinting* (the MOSS method).

## License

[MIT](LICENSE). Bundled libraries keep their own licenses, listed in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
