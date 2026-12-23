# WebDigest - AI Page Summarizer

WebDigest is a browser extension (Edge MV3 + Firefox MV3) that summarizes the current page with AI: a short digest, 5-7 key points and action items. Bring your own Gemini key; local-first; no account.

- **Version**: 1.0.0
- **Category**: Productivity
- **Price**: $9.99 one-time (Pro); Free tier 5 digests/day
- **Monetization**: external Paddle checkout (buyout) + in-extension license activation against our shared license service /verify

## Layout

- `edge/` - Edge (Chromium) MV3 build: `background` service worker, minimal permissions.
- `firefox/` - Firefox MV3 build: `background.scripts` event page + `gecko.id` + `data_collection_permissions` (required: `Website content`).
- `materials/` - store description (Edge/Firefox), README, test steps, license plan.
- `edge.zip` / `firefox.zip` - store-ready ZIPs (forward-slash paths, manifest at root).

## Free vs Pro

| | Free | Pro ($9.99 once) |
| --- | --- | --- |
| Digests per day | 5 (soft limit) | Unlimited |
| Clean page extraction (strip nav/ads) | Yes | Yes |
| Export (.md / .txt / copy) | - | Yes |
| Digest history (browser.storage.local) | - | Yes |
| Long-article segmented summary + merge | - | Yes |
| Video transcript summary (page-provided) | - | Yes |

## Build (reproduce)

The builds are checked in. To rebuild from source after an edit:

```
node zip.cjs   # regenerates edge.zip and firefox.zip with forward-slash entries
```

## Permissions (minimal)

`activeTab` + `scripting` + `storage`; host permissions only for the AI provider (Gemini) and our license service. No `<all_urls>`, no history/tabs tracking.

## Privacy

Your Gemini key, license state and (Pro) history stay on your device (this browser's extension storage). The page text you choose is sent directly from your browser to the AI provider you configure; we are not in the middle and we do not store it. No account, no telemetry, no ads. License code is checked for real against our license service /verify (no demo unlock); payments handled by Paddle.

## Scope

WebDigest summaries are AI-generated, informational only, and may contain errors. They do not replace reading the original page. v1 does not include read-aloud/TTS, translation, bookmark or read-later management, video download or transcription; it does not guarantee a summary for every page (paywalled, dynamic or script-heavy pages may not work).

## Placeholder note

`BUYOUT_LINK` in `background.js` uses the wired Paddle priceId (`pri_01mag3mgr827v366ntdst3r2w1`). After the Paddle product is created (user/Chief action), replace it with the real priceId and rebuild. The license code path is live and verifies against `/verify` for real.
