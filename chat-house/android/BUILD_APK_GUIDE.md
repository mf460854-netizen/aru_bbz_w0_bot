# Building the Chat House Android APK

This project environment does not include Java, Gradle, or the Android SDK, so a compiled signed `.apk` binary cannot be generated automatically inside this container. Instead, **Chat House** is configured as an installable Progressive Web App (PWA) and is ready to be wrapped into a real Android APK using **Capacitor** on your local machine or CI/CD runner.

## Option 1: Instant Install on Android (No Build Required)
1. Open your deployed Chat House URL in **Chrome** on Android.
2. Tap the **⋮** menu (or go to **Settings → Install App** inside Chat House).
3. Tap **Add to Home screen / Install app**.
4. Chat House launches full-screen just like a native app.

## Option 2: Build a Real Signed Android `.apk` with Capacitor

### Prerequisites
- Node.js 20+
- Android Studio (with Android SDK & JDK 17+)

### Steps
1. Download / clone this project folder to your computer.
2. Install dependencies and build the web bundle:
   ```bash
   npm install
   npm run build
   ```
3. Install Capacitor and initialize the Android project:
   ```bash
   npm install @capacitor/core @capacitor/cli @capacitor/android
   npx cap init "Chat House" "com.chathouse.app" --web-dir dist
   npx cap add android
   ```
4. Point the APK to your live backend API URL:
   - Edit `capacitor.config.ts` and add:
     ```ts
     server: {
       url: 'https://YOUR_DEPLOYED_CHAT_HOUSE_URL',
       cleartext: false,
     },
     ```
   - Sync the project:
     ```bash
     npx cap sync android
     ```
5. Build the Debug APK:
   ```bash
   cd android
   ./gradlew assembleDebug
   ```
   The generated APK will be located at:
   `android/app/build/outputs/apk/debug/app-debug.apk`

6. Build a Signed Release APK:
   - Open `android/` in **Android Studio**.
   - Go to **Build → Generate Signed Bundle / APK… → APK**.
   - Create or select your keystore, choose `release`, and finish.
   - Your signed APK will be generated in `android/app/release/app-release.apk`.
