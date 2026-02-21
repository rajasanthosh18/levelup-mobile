# Level Up Mobile

A habit and todo app with **accountability** and **physical penalties** for missed tasks. Built for [irlhabits.com](https://irlhabits.com).

## What it does

- **Todo-style habits & tasks** — Add tasks and habits you want to complete daily or on schedule.
- **Proof of work (accountability)** — For each completed task, you’re asked to provide **proof of work** (e.g. photo, check-in, or confirmation) so completion is verifiable, not just checked off.
- **Physical penalties for missed tasks** — If you miss a task, you get a **penalty** that improves your body: e.g. push-ups, squats, planks, or other bodyweight exercises. Missed tasks turn into a nudge to move and get stronger instead of only guilt.

## Why it exists

Level Up ties habits to accountability (proof you did it) and to physical consequences (penalties that build fitness). The goal is to make follow-through more real and to turn slip-ups into small wins for your body.

## Tech stack

- [Expo](https://expo.dev) (React Native) with [Expo Router](https://docs.expo.dev/router/introduction/)
- [NativeWind](https://www.nativewind.dev/) (Tailwind-style styling)
- [Supabase](https://supabase.com) auth (Google sign-in only)
- TypeScript

## Auth (Supabase + Google)

1. Copy `.env.example` to `.env` and set your Supabase URL and anon key (from Dashboard → Connect → Mobile).
2. In Supabase Dashboard → **Authentication** → **URL Configuration**:
   - **Site URL**: set to where the app actually runs (e.g. `http://localhost:8081` for Expo web, or your production URL). Do **not** use `http://localhost:3000` unless your app runs on port 3000.
   - **Redirect URLs**: add both `levelupmobile://auth/callback` (for native) and your web origin + path (e.g. `http://localhost:8081/auth/callback`). This avoids "redirect_uri_mismatch" and "localhost refused to connect".
3. In **Authentication** → **Providers**, enable **Google** and add your Google OAuth client ID and secret (from [Google Cloud Console](https://console.cloud.google.com/apis/credentials)).
4. Run the app; the first screen is the login screen with a single **Continue with Google** button.

### Fix "Error 400: redirect_uri_mismatch"

This happens when Google doesn’t recognize the redirect URI that **Supabase** uses. Fix it in **Google Cloud Console**, not in the app:

1. Open [Google Cloud Console → Credentials](https://console.cloud.google.com/apis/credentials).
2. Edit the **OAuth 2.0 Client ID** you use for Supabase (the **Web application** one where you copied Client ID and Secret into Supabase).
3. Under **Authorized redirect URIs**, add this **exact** URI (replace `<PROJECT_REF>` with your Supabase project ref from your project URL):
   ```text
   https://<PROJECT_REF>.supabase.co/auth/v1/callback
   ```
   Example: if your Supabase URL is `https://abcdefghij.supabase.co`, use `https://abcdefghij.supabase.co/auth/v1/callback`.
4. Save. Changes can take a minute; then try sign-in again.

## Get started

1. Install dependencies:

   ```bash
   npm install
   ```

2. Start the app:

   ```bash
   npx expo start
   ```

   For a clean cache (e.g. after config changes):

   ```bash
   npx expo start -c
   ```

You can run the app in a [development build](https://docs.expo.dev/develop/development-builds/introduction/), [Android emulator](https://docs.expo.dev/workflow/android-studio-emulator/), [iOS simulator](https://docs.expo.dev/workflow/ios-simulator/), or [Expo Go](https://expo.dev/go). The UI is built in the **app** directory using file-based routing.

## Development build on Android (USB / ADB)

To run the app on a **physical Android device** via USB debugging (ADB), use a **development build** instead of Expo Go. This project includes `expo-dev-client`, so you get the dev menu and can connect to Metro on your machine.

### Prerequisites

1. **Android Studio** — [Download](https://developer.android.com/studio) and install. During setup, install the **Android SDK** and **Android SDK Platform-Tools** (includes `adb`).
2. **Environment variables** (Windows: System Properties → Environment Variables):
   - `ANDROID_HOME` = your Android SDK path (e.g. `C:\Users\<You>\AppData\Local\Android\Sdk`)
   - Add to `PATH`: `%ANDROID_HOME%\platform-tools` (for `adb`) and `%ANDROID_HOME%\tools`
3. **On your phone** — Enable **Developer options** and **USB debugging**, then connect via USB.

### Build and run on device

From the project root:

```bash
npx expo run:android
```

This will:

- Generate the `android` folder (if missing) via `expo prebuild`
- Build the app with your local Android SDK
- Install the app on the connected device (via ADB) and start Metro

If multiple devices or emulators are connected, choose the target when prompted, or specify one:

```bash
npx expo run:android --device
```

After the **first** build, you usually only need Metro for JS changes:

```bash
npx expo start
```

Then press **a** to open the app on Android. Re-run `npx expo run:android` when you add native dependencies or change app config/plugins.

### Useful ADB commands

- List devices: `adb devices`
- Install an APK manually: `adb install path/to/app.apk`
- Uninstall: `adb uninstall <package.id>` (e.g. `com.yourapp.levelupmobile`)

### Docs

- [Create a debug build locally (Expo)](https://docs.expo.dev/guides/local-app-development/)
- [Set up Android device for development build](https://docs.expo.dev/get-started/set-up-your-environment?platform=android&device=physical&mode=development-build&buildEnv=local)

## Reset to a blank app

To move the current app code aside and start from an empty app:

```bash
npm run reset-project
```

## Learn more

- [Expo documentation](https://docs.expo.dev/)
- [Expo Router](https://docs.expo.dev/router/introduction/)
- [NativeWind](https://www.nativewind.dev/)
- [irlhabits.com](https://irlhabits.com)
