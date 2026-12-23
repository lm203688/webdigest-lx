# WebDigest - Store metadata and compliance notes

## Store listing (Edge Add-ons)

- **Name**: WebDigest - AI Page Summarizer
- **Description**: One-click AI summary of the current page: a digest, 5-7 key points and action items. Bring your own Gemini key. Local, no account.
- **Category**: Productivity
- **Version**: 1.0.0
- **Price**: Free with $9.99 one-time Pro (external Paddle checkout)
- **Publisher**: LxStudio

## Store listing (Firefox Add-ons / AMO)

- **Name**: WebDigest - AI Page Summarizer
- **Extension ID**: `webdigest@webdigest.io`
- **Minimum version**: Firefox 128.0
- **Data collection permissions (required)**: `Website content`
- **Category**: Productivity / Utilities
- **Version**: 1.0.0

## v1 does not include

- Read-aloud / text-to-speech.
- Translation.
- Bookmark or read-later management.
- Video download or transcription.
- A guaranteed summary for every page - paywalled, dynamic or script-heavy pages may not work.

No planned feature is described as available in v1. Long-article segmented summaries and transcript summaries are live in v1 behind Pro.

## Permissions and data collection

- Edge: `activeTab`, `scripting`, `storage`; host permissions only for the AI provider (Gemini) and our license service.
- Firefox: the same set, declared under `data_collection_permissions` as `Website content` because the extension reads the current page's text and sends the extracted text to the AI provider you configure. It does not collect history, tabs or tracking data.

## License code disclosure

The extension verifies a license code against our license service endpoint (POST `.../verify`, body `{license}`) to unlock Pro. The code is checked server-side; there is no demo unlock.

## AI accuracy disclaimer (five-place placement)

1. **Terms** (`terms.html`): "WebDigest summarizes the content of the page you are viewing, for your information only. Summaries are machine-generated, may contain errors or omissions, and are not a substitute for reading the original page. WebDigest does not bypass paywalls, does not download or store video, and only uses transcripts the page itself provides. Always verify important information against the original source."
2. **Store description** (both stores): "WebDigest summarizes the current page with AI. Summaries are informational and may contain errors; verify against the original page."
3. **UI caption** (popup, shown under every AI digest): "AI summary, informational only, may contain errors. Verify against the original page."
4. **AI prompt guardrail** (`background.js`): "Summarize only the page content provided. Do not invent facts, do not claim the summary is exhaustive or error-free, do not bypass paywalls, and do not add information not in the source."
5. **About / FAQ / privacy** (`options.html` scope card, `privacy-policy.html`, `README.md`): "WebDigest summaries are AI-generated, informational only, and may contain errors. They do not replace reading the original page."

## Placeholder note

`BUYOUT_LINK` uses the wired Paddle priceId `pri_01mag3mgr827v366ntdst3r2w1` until the Paddle product is created (user/Chief action). The license code path is live.
