# संगम · Sangam

Offline-first React music player with an Android WebView shell. Tap + to import audio from your device. Tracks are copied to IndexedDB. Clearing app data removes imports and likes. Built-in music consists of three 30-second instrumental demos generated with Sound. Names and artists are sample labels from the mockups. Albums currently group by track title. There is no streaming service or background playback service.

## Web
Use Node 24 and run `npm ci`, then `npm run dev`. For production run `npm run build`. Serve dist on port 5173 and run `npm test` with Chromium installed at /usr/bin/chromium.

## Android
Android 8 or newer with an updated Android System WebView (Chromium 111+ recommended). Install Android SDK platform 35, build tools 35.0.0 and JDK 17+. Set ANDROID_HOME, KEYSTORE (path to your own signing keystore) and KS_PASS (password, same for key and store) in the environment. Run `npm run build && bash apk.sh` on Linux. The output is Sangam.apk. Signing credentials are deliberately excluded. Updates must use the original signing key.

## Credits
GlassLayer and supporting kit copied from bilalgursen/liquid-glass. Software rendering uses a CSS fallback. SF Pro Display and New York from 1mehdifaraji/apple-fonts. See glass/LICENSE and public/FONT-LICENSE.txt. Check Apple font redistribution rights before public distribution. The logo and launcher icon were redrawn from the supplied references. Run `node art.mjs` to regenerate the original landscape illustrations.

## Sangam Island
On Android, tap the pill icon beside + and choose Turn on. Allow Sangam to display over other apps. Play a song and return to the Home screen. Tap the compact pill to expand it. Controls fold back up after four idle seconds. Tap the title to collapse early, × to hide it, or the same setting in Sangam to turn it off. The Android overlay loads the bundled Liquid Glass controls in a local WebView. Native gradients carry the transition and act as a fallback. On Android 11 and later Sangam requests top center placement when the status bar and cutout allow it. The system may reserve that area or intercept taps. Select Move below bar in Island settings if needed. On older devices it opens below the status bar. Run node overlay-test.mjs against the built site to test both sizes without hardware acceleration. It follows this activity's WebView playback session. Android can suspend or terminate background playback. The overlay cannot appear on protected surfaces. Run node island-test.mjs against localhost port 5173 to exercise the web controls with a mock bridge. Verify actual permission handling and background behavior on a device.
