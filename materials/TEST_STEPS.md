# WebDigest - Test Steps (manual, by the user on a real device)

## Edge (Chromium)

1. Open `edge://extensions`.
2. Turn on **Developer mode** (bottom-left).
3. **Load unpacked** -> select `edge/` folder.
4. Open a long article (e.g. a news or blog post) in a tab.
5. Click the WebDigest toolbar icon -> **Summarize this page**.
6. Expected: a demo digest appears (summary + 5-7 points + action items) with the note that no AI key is set. No key configured = demo, nothing sent anywhere.

## Firefox

1. Open `about:debugging#/runtime/this-firefox`.
2. **Load Temporary Add-on** -> select `firefox/manifest.json`.
3. Confirm the add-on loads and **no `service_worker` error** appears (it uses a `background.scripts` event page).
4. Open a long article, click the toolbar icon -> **Summarize this page** -> demo digest appears.
5. In `about:addons` -> WebDigest -> Preferences, confirm the extension ID is `webdigest@webdigest.io` and data collection shows **Website content**.

## With a real Gemini key

1. WebDigest settings -> paste a Gemini API key -> **Save key**.
2. On a real article, **Summarize this page**.
3. Expected: real digest (not demo) with summary/key points/action items.
4. On a paywalled or heavily dynamic page, expect a clear error or partial content (documented limitation, no false claim).

## Pro path (requires a real Paddle license)

1. Settings -> **Buy WebDigest Pro ($9.99 once)** -> completes Paddle checkout.
2. Paste the license code -> **Activate**.
3. Expected: "Pro activated."; daily limit removed; export and history appear.

## Export and history (Pro)

1. After a real digest: **Export .md** downloads a file; **Copy** puts the text on the clipboard.
2. **History** lists past digests; clicking one reopens it; **Clear** empties it.

## License verification is real (no demo unlock)

- Activating a fake license must fail with "Invalid or expired license." - the code is checked against our license service `/verify`.
