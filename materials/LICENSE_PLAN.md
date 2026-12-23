# WebDigest - License plan

- **Model**: one-time buyout ($9.99), external Paddle checkout (no native in-app purchase in Edge/Firefox stores).
- **Checkout**: `https://snapmark-t3-checkout.pages.dev/?priceId=<real>&product=webdigest`. The current build uses the wired Paddle priceId `pri_01mag3mgr827v366ntdst3r2w1`; replace it with the real Paddle price id after product creation (user/Chief action) and rebuild.
- **Activation**: the user pastes the license code in WebDigest settings. The extension POSTs it to our shared license service `https://snapmark-license.463102527.workers.dev/verify` and unlocks Pro only when the service returns `valid: true`. There is no demo unlock and no client-side bypass.
- **License key format**: `wd-...` (matches the proKey/product namespace on the license service).
- **Free tier**: 5 digests per day (soft local limit) - daily counter in `browser.storage.local`, resets by date.
- **Scope**: license verification is a network call to our license service only; it carries no page content.
- **Refunds**: handled by Paddle under its own policy; see `refund.html`.
