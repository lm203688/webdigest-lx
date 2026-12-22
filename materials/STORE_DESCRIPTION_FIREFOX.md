# WebDigest - AI Page Summarizer (Firefox)

**One-click AI summary of the current page: a digest, 5-7 key points and action items. Bring your own Gemini key. Local, no account.**

WebDigest is a browser extension that reads the current page, strips navigation and ads, and generates a short digest with key points and action items using AI. It is built for knowledge workers, researchers, content operators and product managers who are flooded with long articles and videos every day.

## Features

- **One-click summary**: current page text -> short digest (2-4 sentences) + 5-7 key points + up to 3 action items.
- **Clean extraction**: removes navigation, ads and page chrome; keeps the main article.
- **Bring your own key**: uses your own Gemini key; we are not in the middle.
- **Local-first**: your key, license state and (Pro) digest history live only in this browser. No account, no servers, no telemetry.
- **Free**: 5 digests per day (soft limit).
- **Pro ($9.99 once)**: unlimited digests, export as .md / .txt / copy, a local digest history, long-article segmented summaries merged into one, and video transcript summaries when the page provides one.

## Free vs Pro

| | Free | Pro ($9.99 once) |
| --- | --- | --- |
| Digests per day | 5 (soft limit) | Unlimited |
| Clean page extraction | Yes | Yes |
| Export (.md / .txt / copy) | - | Yes |
| Digest history (local) | - | Yes |
| Long-article segmented summary + merge | - | Yes |
| Video transcript summary (page-provided) | - | Yes |

## Scope

WebDigest summarizes the current page with AI. Summaries are informational and may contain errors; verify against the original page. WebDigest does not bypass paywalls, does not download or store video, and only uses transcripts the page itself provides. It does not read pages aloud, does not translate, does not manage bookmarks, and does not guarantee a summary for every page (paywalled, dynamic or script-heavy pages may not work).

## Permissions

WebDigest uses only: `activeTab` (to read the current page when you click it), `scripting` (to extract the page text) and `storage` (to keep your key and history on your device). It does not use `<all_urls>`, history or tabs tracking. Network access is used only to reach the AI provider you configure and our license service.

## Data collection

The extension reads the current page's text in your browser and sends the extracted text to the AI provider you configure; we are not in the middle and we do not store it. This is declared in the manifest under `data_collection_permissions` as required: `Website content`. Your Gemini key, license state and (Pro) history stay on your device. No account, no telemetry, no ads.
