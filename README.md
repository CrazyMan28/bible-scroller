# Closer

An offline Android Bible reader that helps you decide how you want to use your phone. This repository also includes a desktop preview. No account, subscription or server is needed.

<img src="docs/today.png" width="250" alt="Today with the verse of the day"> <img src="docs/reader.png" width="250" alt="Reading the daily verse in context"> <img src="docs/check-in.png" width="250" alt="A timed Android check-in">

## Try the app

[Download Closer for Android](https://github.com/CrazyMan28/bible-scroller/releases/latest/download/Closer.apk) or visit the [latest release](https://github.com/CrazyMan28/bible-scroller/releases/latest) and select **Closer.apk** under Assets. You do not need a GitHub account. Open the APK on Android 9 or newer with an up-to-date Android System WebView.

Install future public releases over the previous public build to keep your data. Older debug previews use a different app ID and signing key. They can stay installed, and their notes and settings remain in the preview. Enable check-ins in only one copy at a time.

- **Today** offers a daily verse, its chapter, a guided starting point in Mark and four topics. The verse changes at local midnight.
- **Bible** opens all 66 books. Search for a passage such as John 3:16 or a word. Tap a verse to bookmark it and add a private note. Use Aa to adjust reading size or the play button for device speech. An English voice must be installed.
- **Saved** keeps verses and notes on the device.
- **Screen time** lets you edit categories, change your free allowance and choose how strictly to handle the limit.

Open [web/index.html](web/index.html) locally in a modern browser to preview the same reader. The browser has sample apps with **Try** buttons. It times sessions in the open tab and cannot intercept other programs. Phone and browser data are separate.

## First launch in version 1.2

Closer follows your phone's light or dark appearance. The first launch after installation or upgrade opens an optional setup. Return to it from **Settings → Personalize Closer**. Your answers and unfinished first-run progress stay on this device. You can skip setup and keep your previous settings.

Enter an estimate or optionally allow Android Usage access. Closer estimates foreground activity today and averages the prior days with records, up to seven days. Counts can differ from Digital Wellbeing, especially with split screen, lock screens or incomplete history. Choose **Use average** to apply the estimate. The lifetime example multiplies daily minutes by an editable lifespan (80 years by default) and divides by 1,440.

Setup highlights the three most used installed apps over the available days, or suggests apps when history is unavailable. Tap an app to change its category or add an entertainment cap. Choose **All apps** to search. Each entertainment session uses both the shared allowance and any individual cap. Limits count timed entertainment from when you set them. Time spent earlier and purposeful sessions are excluded.

Pick a goal and a two-, five- or ten-minute reading habit. Preview the seven passages and choose a mixed or distracting app where Closer can offer your reading during check-ins. The Today card shows your next passage. Mark one reading complete per day. Missed days keep your place. A different goal starts a new week and preserves reading streak history.

Review Usage access, app check-ins and the experimental YouTube Shorts blocker separately. Each needs approval in Android settings. Reading works without any of these. The last screen summarizes your settings before you finish. Android permissions you enable remain active even if you cancel the setup. Manage them in Android settings.

An animated 3D chapel follows your progress. Reduced motion keeps the scene still, and devices without WebGL 2 use a painted landscape instead.

## Reading and screen time in version 1.1

- **Reading streaks.** Finish a chapter, pause to pray in the reader or tap **I read today** on Today. Each local date counts once. Tap the streak to see your best streak or undo a mistaken entry.
- **Weekly report.** Screen time shows the most recent seven days with three earlier weeks available. Tap **Details** for daily totals. Only sessions timed by Closer count. The report stores entertainment and purposeful time locally. There is no attempt to reconstruct untracked days.
- **Daily verse widget.** In Settings select **Daily verse widget**, or add Closer through your Android launcher's Widgets menu. Tap to open the day's passage. Resize the widget if a verse is cut short. Android schedules the refresh, which can be delayed in battery saving mode.
- **YouTube Shorts.** This separate optional accessibility service requests window access. It checks visible player view IDs in the official YouTube app and sends Back when it recognizes Shorts. The feature is experimental. YouTube versions can change the view IDs. No video titles, page text or images are recorded. To leave longer videos unrestricted, set YouTube to Useful. Disable **Closer Shorts blocker** in Android Accessibility settings to stop the feature. Browser playback is unaffected.

## Optional Android check-ins

Go to **Screen time → Set up**. Review the local disclosure. If you want the prompts, enable **Closer check-ins** in Android Accessibility settings. This is a sensitive permission. You can disable it at any time. If the device restricts this setting for sideloaded apps, the Bible still works without it.

The regular check-in service listens for window switches, uses app package names and elapsed time, and draws a temporary prompt. It works independently of the Shorts service and does not request window content. Closer stores daily session totals and the current day's entertainment counters for capped apps locally. Usage history from Android stays in memory. Chosen limits, the reading cue and your selected estimate stay on your device. Closer requests no internet permission. Device speech is handled by your selected text-to-speech engine.

- Useful apps open freely. Essentials and messaging are suggested as useful.
- Mixed apps such as browsers and YouTube ask for a duration and purpose. Faith, study and personal tasks do not deduct minutes. Entertainment does.
- Games and social apps are suggested as distracting. They use the entertainment allowance. Review suggestions as Android metadata varies. The launcher, system settings and Closer stay available.
- The default is 60 free minutes per local day. Gentle offers five extra minutes, Balanced adds a 15-second pause before the extension, and Firm does not offer an extension.
- Check-ins apply while the app is in front. Switching to another recognized app or turning off the screen ends the session. Reopening prompts again. The service trusts the intention you choose and cannot distinguish Shorts from a sermon. Split-screen, system overlays and device power management may affect timing. This is a voluntary companion, not a parental lock.

## Build and test

Every push to `main`, including a merged pull request, runs [Release Closer](.github/workflows/release.yml). The security checks, Chrome tests and Android lint must pass before publishing. Each successful run creates a release at its exact commit with `Closer.apk` and `Closer.apk.sha256`. The workflow run number supplies the patch version and increasing Android version code. Re-running a workflow keeps its version. Keep the workflow path stable to preserve the counter.

Only the publishing job uses the `android-release` GitHub environment, restricted to `main`. It receives `ANDROID_KEYSTORE_BASE64` and `ANDROID_KEYSTORE_PASSWORD` and checks the signer fingerprint. Never commit the signing key or password. Keep a secure backup of both to preserve update compatibility.

Use JDK 17, Android SDK platform 37.1 and Build Tools 36 with ANDROID_HOME set. Gradle is pinned in the wrapper. Run `node tools/widget-data.cjs` after changing the Bible text or daily selection to refresh the widget data.

```powershell
npm ci
npm run scene
npm test
.\gradlew.bat :app:assembleDebug :app:lintDebug
```

The APK is written to `app/build/outputs/apk/debug/app-debug.apk`. The bundled scene is included in the app. Rebuild it after edits to `tools/chapel.js`. Browser tests use isolated Chrome profiles. They cover setup, theme changes, saved preferences, simulated Android permission responses, navigation, saved notes, search, timed sessions, allowance modes, persistence, day rollover and five screen widths.

For a device check, activate check-ins on a test device, mark a browser as mixed and launch it. Select one minute of Entertainment. Wait for the check-in, open today's Scripture and verify one minute was charged. Repeat with a study session and verify the allowance remains unchanged. Open a useful app and verify it opens freely.

## Sources

[World English Bible Updated](https://ebible.org/bible/details.php?id=engwebp) from eBible.org is public domain. The bundled 66-book edition contains 1,189 chapters. The source's five empty verse entries are omitted without renumbering. Use `python tools/import_bible.py` to refresh it. Reading prompts are separate from Scripture.

DM Sans and Source Serif 4 are distributed under their respective SIL Open Font Licenses in the web directory. Landscape illustrations are drawn locally in web/art.js.

The chapel uses [Three.js](web/three-LICENSE.txt) under the MIT license.
