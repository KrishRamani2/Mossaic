# MM Ritual

## Build a shareable Android APK

Install the EAS CLI and sign in to Expo:

```bash
npx eas-cli@latest login
```

Create the APK with the preview profile:

```bash
npx eas-cli@latest build --platform android --profile preview
```

When the cloud build finishes, EAS provides a download URL that can be shared
or used to install the APK directly on an Android device. The `production`
profile creates an Android App Bundle for Google Play submission.

## Local data

The app runs offline with sample data. On iOS and Android, settings, products,
routines, activity logs, and reflections are stored in SQLite. The web build
stores the same data in IndexedDB. Existing data from earlier AsyncStorage
versions is migrated to the local database on first launch.

Add a custom product from **My Products → Add product**. Custom products are
saved on the device and can be added to routines like catalogue products.
