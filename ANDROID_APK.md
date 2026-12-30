# CS2DO Android App (`CS2DO.apk`)

A lightweight Kotlin WebView shell (`app.cs2do.android`) that gives **CS2DO** a native Android experience—full-screen with no browser bar, Archival Cream `{✓}` icon & Android 12+ splash screen, adaptive status/navigation bars for **Classic** and **Cosmos**, hardware back-button navigation, persistent cookies, and an offline retry screen.

## Install (for UPM BSCS blockmates)

1. Open the latest release on your Android phone:
   `https://github.com/Zey4n/cs2do/releases/tag/android-latest`
2. Download **`CS2DO.apk`** from **Assets** and tap it to install (allow **Install unknown apps** for your browser or Files app if prompted).
3. Open **CS2DO** and tap **Log in** with your `@up.edu.ph` account.

## How Live Sync & Sign-In Work

- **100% live synced & auto-updating:** The app connects directly to `https://cs2do.vercel.app` (same Vercel + Supabase backend). Every deadline, schedule edit, completion, and website UI update appears automatically inside the app—no APK reinstall needed for web updates.
- **Google Sign-In (`@up.edu.ph`):** Google blocks OAuth inside raw WebViews (`403 disallowed_useragent`). Tapping **Log in** opens `/auth/google?platform=android` in **Android Custom Tabs**, completes verification on your server, and hands the session straight back into the WebView via `cs2do://auth/callback` with a short-lived (60-second) AES-256-GCM encrypted token exchanged at `/auth/mobile/session`.
  - No database migrations and no extra Google Cloud Console redirect URIs are required.
- **Theme-synced system bars:** A `MutationObserver` injected into the WebView notifies `MainActivity` whenever `data-theme` changes between `classic` and `cosmos`, updating the Android status bar and navigation bar immediately.

## Building & Release Automation

The GitHub Actions workflow `.github/workflows/build-android-apk.yml` builds and signs `dist/CS2DO.apk`:

- **On pull requests** touching `android/**` or the workflow file: compiles and uploads the APK as a workflow artifact (`CS2DO-apk`) to verify the build.
- **On push/merge to `main`** (or manual `workflow_dispatch`): publishes `CS2DO.apk` to the `android-latest` GitHub Release.

## Optional: Persistent Signing Keystore

Without repository secrets, each workflow run generates an ephemeral PKCS12 keystore (meaning future APK updates would require uninstalling the old APK first if reinstalled). To let users install future APK updates directly over their existing app:

1. Generate a keystore locally:
   ```bash
   keytool -genkeypair -v -keystore cs2do-release.keystore \
     -storetype PKCS12 -keyalg RSA -keysize 2048 -validity 10000 -alias cs2do
   ```
2. Base64-encode it:
   ```powershell
   [Convert]::ToBase64String([IO.File]::ReadAllBytes("cs2do-release.keystore")) | Set-Clipboard
   ```
3. Add these secrets under **GitHub Repo → Settings → Secrets and variables → Actions**:
   - `ANDROID_KEYSTORE_B64`
   - `ANDROID_KEYSTORE_PASSWORD`
   - `ANDROID_KEY_ALIAS` (`cs2do`)
   - `ANDROID_KEY_PASSWORD` (defaults to `ANDROID_KEYSTORE_PASSWORD` if omitted)

> **Security:** Never commit `.keystore` or `.jks` files to the repository.
