from __future__ import annotations

import argparse
import json
import sys
import urllib.error
import urllib.request


DEFAULT_BASE_URL = "http://127.0.0.1:8066"
DEFAULT_SELECTORS = "#canvas,.module-library,#runButton,[data-add-module='playwright-skill']"


def post_json(url: str, payload: dict) -> dict:
    request = urllib.request.Request(
        url,
        data=json.dumps(payload).encode("utf-8"),
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    with urllib.request.urlopen(request, timeout=60) as response:
        return json.loads(response.read().decode("utf-8"))


def main() -> int:
    parser = argparse.ArgumentParser(description="Run UIAgent V6 Playwright Browser Skill smoke test.")
    parser.add_argument("base_url", nargs="?", default=DEFAULT_BASE_URL)
    parser.add_argument("--selectors", default=DEFAULT_SELECTORS)
    parser.add_argument("--screenshot", action="store_true", help="Save a screenshot under docs/outputs/playwright.")
    args = parser.parse_args()

    payload = {
        "provider": "playwright-browser",
        "model": "playwright-chromium",
        "runtime_id": "smoke-playwright-browser",
        "connected_modules": ["playwright-skill", "text-output"],
        "use_playwright_skill": True,
        "playwright_url": args.base_url,
        "playwright_action": "ui_check",
        "playwright_selector": args.selectors,
        "playwright_save_screenshot": args.screenshot,
    }
    try:
        data = post_json(args.base_url.rstrip("/") + "/api/run", payload)
    except urllib.error.HTTPError as exc:
        print(f"FAIL Playwright skill smoke: HTTP {exc.code}")
        print(exc.read().decode("utf-8", errors="replace"))
        return 1
    except Exception as exc:
        print(f"FAIL Playwright skill smoke: {exc}")
        return 1

    output = data.get("output", "")
    runtime = data.get("runtime") or {}
    execute_step = next((step for step in runtime.get("steps", []) if step.get("module") == "Playwright Browser Execute"), {})
    status = execute_step.get("output") or {}
    failed_selectors = [
        item for item in status.get("selector_results", [])
        if not item.get("visible")
    ]
    if not data.get("ok") or runtime.get("provider") != "playwright-browser" or not status.get("ok") or failed_selectors:
        print("FAIL Playwright skill smoke")
        print(output)
        if failed_selectors:
            print("Failed selectors:", failed_selectors)
        return 1

    print("PASS Playwright skill smoke")
    print(f"URL: {status.get('final_url')}")
    print(f"Title: {status.get('title')}")
    print(f"Selectors: {args.selectors}")
    for file_info in data.get("output_files", []):
        print(f"File: {file_info.get('url')}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
