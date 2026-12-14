#!/usr/bin/env bash
set -euo pipefail
cd "${1:-.}"
# Hosted Ubuntu images often already have the libraries Chromium needs.
# Probe the pinned browser before updating unrelated system package indexes.
npx --no-install playwright install chromium
probe_chromium() {
  node --input-type=module -e '
    import { chromium } from "playwright";
    const browser = await chromium.launch();
    await browser.close();
  '
}
if ! probe_chromium; then
  npx --no-install playwright install-deps chromium
  probe_chromium
fi
