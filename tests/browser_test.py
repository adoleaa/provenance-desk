"""End-to-end smoke test for Provenance Desk.

Runs the page in headless Chromium, mocks the Anthropic API, and checks that
offline scoring, the AI second opinion, the rewrite loop and the PDF report work.

    pip install playwright && playwright install chromium
    python tests/browser_test.py
"""
import asyncio
import json
import pathlib

from playwright.async_api import async_playwright

import os
LAUNCH = {"executable_path": os.environ["CHROME"], "args": ["--no-sandbox"]} if os.environ.get("CHROME") else {}
PAGE = (pathlib.Path(__file__).resolve().parent.parent / "index.html").as_uri()

REWRITE = (
    "Urban heat islands are a real problem. Asphalt and concrete absorb solar radiation during the day "
    "and release it slowly at night, so cities can be several degrees warmer than surrounding rural areas. "
    "Trees help. Their shade and the water they release both cool the surfaces beneath them.\n\n"
    "Green streets make cities cooler and easier to live in."
)


async def mock_anthropic(route):
    req = route.request
    assert req.headers.get("x-api-key") == "test-key", "API key header missing"
    prompt = json.loads(req.post_data)["messages"][0]["content"]
    if '"overall"' in prompt:
        text = json.dumps({"overall": 40, "sentences": [0.4] * 10, "cues": ["uniform rhythm"]})
    elif '"items"' in prompt:
        text = json.dumps({"items": []})
    else:
        text = REWRITE
    events = [
        {"type": "message_start"},
        {"type": "content_block_delta", "delta": {"type": "text_delta", "text": text}},
        {"type": "message_delta", "delta": {"stop_reason": "end_turn"}},
    ]
    body = "".join("data: " + json.dumps(e) + "\n\n" for e in events)
    await route.fulfill(status=200, headers={"content-type": "text/event-stream", "access-control-allow-origin": "*"}, body=body)


async def main():
    errors = []
    async with async_playwright() as p:
        browser = await p.chromium.launch(**LAUNCH)
        page = await browser.new_page(viewport={"width": 1280, "height": 1000})
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
        await page.route("https://api.anthropic.com/**", mock_anthropic)

        await page.goto(PAGE)
        await page.wait_for_timeout(1000)
        assert "offline" in await page.text_content("#claudeState")
        assert (await page.text_content("#aiPct")).endswith("%")
        assert (await page.text_content("#simPct")).endswith("%")

        await page.click("#settingsBtn")
        await page.fill("#setKey", "test-key")
        await page.click("#setSave")
        await page.wait_for_timeout(300)
        assert "AI ready" in await page.text_content("#claudeState")

        await page.click("#judgeBtn")
        await page.wait_for_timeout(500)
        assert "40%" in await page.text_content("#judgeState")

        await page.click("#t-hum")
        await page.select_option("#mode", "natural")
        await page.click("#rewriteBtn")
        await page.wait_for_timeout(2000)
        assert "Done" in await page.text_content("#rwState")

        await page.click("#reportBtn")
        async with page.expect_download() as dl:
            await page.click("#reportGo")
        assert (await dl.value).suggested_filename.endswith(".pdf")

        await browser.close()

    assert not errors, errors
    print("All checks passed")


if __name__ == "__main__":
    asyncio.run(main())
