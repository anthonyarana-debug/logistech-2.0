# LogisTech Android preview

The Android app reuses the original project's Gradle setup, launcher resources, and CameraX/ML Kit scanning approach. Its application ID is `com.logistech.operations`, so it installs alongside the original APK.

The `debug` build uses `http://127.0.0.1:8016`. The manifest allows cleartext only for that loopback origin. With the isolated Django preview running on the host, reverse the port before launching the APK in an emulator. Use an assigned synthetic account and an existing registered box from that database.

```powershell
$env:ANDROID_HOME="$env:LOCALAPPDATA/Android/Sdk"
.\gradlew.bat --no-daemon assembleDebug
adb -s <emulator-serial> reverse tcp:8016 tcp:8016
adb -s <emulator-serial> install -r -t app/build/outputs/apk/debug/app-debug.apk
```

After signing in, open the camera for a QR label or enter the full internal ID. Confirm the receipt and search for that box in **History** on the web preview. An uncertain receipt can be retried while the same box remains selected. The API gets the same idempotency key. Session tokens and cookies remain in memory.

The release configuration uses the project's HTTPS origin and Android's normal certificate validation. A release APK requires signing and a separate verification against an authorized environment.
