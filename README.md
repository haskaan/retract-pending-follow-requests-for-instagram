<div align="center">

<img src="extension/icons/icon128.png" width="96" alt="">

# Retract Pending Follow Requests for Instagram

**Clean up the follow requests you sent that are still waiting, in bulk, from your own data export.**

Chrome / Edge extension · Manifest V3 · English & Turkish UI · [MIT](LICENSE)

**English** · [Türkçe](README.tr.md)

</div>

> [!IMPORTANT]
> **This is an unofficial tool.** It is not affiliated with, endorsed by, or sponsored by Instagram or Meta. Automation may violate Instagram's Terms of Use and your account may be restricted. Read [Risks](#risks) first and use it at your own risk.

## Features

- **Runs in your own browser.** Uses the session you are already logged in to: no password, no server, your list is never sent anywhere.
- **Hands-off.** Press Start once; it works through the list in a background tab, with a live countdown.
- **Careful by default.** 30–75 seconds between requests, 80 per day, resumes by itself after midnight. It stops immediately on login, verification or restriction screens.
- **Safe to try.** "Try with 1 person first" processes exactly one person.
- **You stay in control.** Search, multi-status filter, per-person selection, pause and resume.
- **Results you can keep.** Download as CSV or Excel.
- **Desktop notifications** for the events you choose.

## Get your request list

1. In Instagram, open **Accounts Center → Your information and permissions → Download your information**.
2. Request the data in **JSON** format.
3. From the archive you receive, take `pending_follow_requests.json`.

This file is personal data. Do not share it or commit it to a repository. Menu names may change as Instagram updates its interface.

## Install

The extension is not on the Chrome Web Store; load it from source.

1. Download the zip from the [latest release](https://github.com/haskaan/retract-pending-follow-requests-for-instagram/releases/latest) and extract it (or clone this repository).
2. Open `chrome://extensions` (or `edge://extensions`) and enable **Developer mode**.
3. Click **Load unpacked** and select the extracted folder (the `extension` folder if you cloned).
4. Log in to Instagram in the same browser profile, with the account the list belongs to.

## Usage

1. Click the extension icon and choose `pending_follow_requests.json`, or drag it onto the page.
2. Untick the people whose requests you want to keep.
3. Press **Try with 1 person first** and check the result on Instagram.
4. Press **Start**. Leave the Instagram tab open and do not use it for anything else.

The process pauses while your computer sleeps and continues when it wakes. If the browser is closed, it picks up where it left off the next time it opens. Press **Pause** to stop.

> [!TIP]
> Add `instagram.com` to the exceptions of Chrome's Memory Saver, otherwise the background tab may be put to sleep.

**Notifications.** By default you are notified only when something needs you (login or verification, a restriction, repeated errors) and when everything is finished. Change this under **Settings**.

**Language.** The interface follows your browser language (Turkish, otherwise English). Change it under **Settings → Language**.

## What it does and does not do

- It opens each profile and retracts the request only if the button says "Requested" / "İstek Gönderildi".
- It never unfollows people who have accepted your request.
- Accounts that were deleted, renamed or have blocked you are marked and skipped. After 8 such accounts in a row it opens Instagram's official account to check that profiles still load; if they do not, it stops and sets those people back to "Pending".
- It stops after 3 errors in a row.
- It works with the English and Turkish Instagram interfaces.

## Risks

Instagram's terms restrict automated actions. You may get a temporary action block or another penalty. The default pace is a cautious guess, not a guarantee. If Instagram says it has restricted you, wait at least 24–48 hours.

## Permissions

| Permission | Why |
|---|---|
| `https://www.instagram.com/*` | Open profiles and press the retract button |
| `scripting` | Read the page and click buttons in the Instagram tab |
| `storage`, `unlimitedStorage` | Keep your list, results and settings locally |
| `alarms` | Resume long waits |
| `notifications` | Tell you when it stops or finishes |

## Troubleshooting

"Confirm button not found" or "Could not read the profile state" usually means Instagram changed its button texts. They are listed in `LABELS` in [`extension/page.js`](extension/page.js).

## Development

No build step and no dependencies; you only need Node.js.

```sh
npm test            # parser unit tests
npm run test:e2e    # full run in a temporary Chrome profile against a fake Instagram
npm run test:lang   # language detection from the browser language
```

The last two need Chrome, and `test:e2e` also needs `openssl`. Set `CHROME_PATH` if Chrome is installed somewhere else.

To add a language, add a block with the same keys to `DICT` in [`extension/i18n.js`](extension/i18n.js) and list it in `LANGUAGES`.

### Releasing a new version

Bump `version` in `extension/manifest.json`, commit, then push a matching tag (`git tag v1.3.0 && git push origin main v1.3.0`). The [release workflow](.github/workflows/release.yml) packages the extension and publishes the release.

## License

[MIT](LICENSE) © 2026 haskaan

Instagram is a trademark of Meta Platforms, Inc. This project is independent of Meta.
