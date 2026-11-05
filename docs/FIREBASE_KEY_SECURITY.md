# API key security — Smart Water Tank

## What the alerts mean

GitHub Secret Scanning reported Firebase API keys in the web configuration and
Android `google-services.json`. Those values were committed publicly and must
be treated as exposed until revoked or rotated.

Firebase client API keys are project identifiers, not authorization tokens.
Web and mobile Firebase SDKs need a Firebase API key, so it will be visible in
browser DevTools or a mobile package. Do not treat hiding it in a `.env` file
or build step as protection from users. Protect Firebase data with Security
Rules and restrict each API key in Google Cloud Console.

The Olagon key is different: it is a credential and must never be in a client
bundle or request from the browser. The app now sends AI requests to the
`askOlagonAgent` Cloud Function. The function reads `OLAGON_API_KEY` from
Google Secret Manager and checks Firebase Auth, tank membership, input size,
and per-user request rate before calling Olagon.

The function accepts at most 40 messages, limits each message to 8,000
characters and each request to 24,000 total characters, and allowlists models.

## Work done in this repository

- Removed the hardcoded Olagon key setting from client configuration.
- Switched the AI client to callable Cloud Functions, with separate web and
  React Native Firebase SDK entry points.
- Added server-side secret access, authentication/membership checks, input
  bounds, and a per-user rate limit.
- Moved the Firebase web config to build-time environment values. This keeps
  it out of source files, **not** out of the shipped web app or DevTools.
- Updated the web push service worker to load generated Firebase config.
- Added `.env`, build outputs, Android Firebase config, and service-account
  files to `.gitignore`; untracked the existing Android config and `dist/`
  artifacts. Keep a locally downloaded `android/app/google-services.json`
  for Android builds; retrieve it again from Firebase Console when needed.

## Required actions in Firebase / Google Cloud

These account-level operations cannot be performed from this source-code
workspace. The existing public keys have **not** been rotated or revoked by
these code changes. Do not close the GitHub alerts until completing rotation.

### 1. Rotate and restrict the Firebase API keys

In the Google Cloud Console for project `smart-water-tank-e49d6`, open
[APIs & Services → Credentials](https://console.cloud.google.com/apis/credentials?project=smart-water-tank-e49d6).

For each exposed key:

1. Create or select a replacement key for the relevant Firebase app.
2. Set **Application restrictions**:
   - Web: HTTP referrers for the production and development domains that need
     this key.
   - Android: Android application restriction for package
     `com.smartwatertank` and the SHA-1 signing fingerprints for each build
     certificate (debug, release, and Play App Signing as applicable).
3. Set **API restrictions** to only the Firebase/Google APIs required by that
   app. Check the Firebase product setup before saving; an incorrect
   restriction can break sign-in, Firestore, Realtime Database, or messaging.
4. Update the app configuration, rebuild, and test the affected app.
5. After the replacement is confirmed working, disable/delete the exposed key
   and re-check the GitHub secret-scanning alerts.

For web, put the replacement web key in the local `.env` file:

```text
FIREBASE_API_KEY=<replacement-web-key>
```

For Android, download a fresh `google-services.json` from Firebase Console and
place it at `android/app/google-services.json`. This file is intentionally not
tracked by Git.

### 2. Configure the Olagon server secret

From the project directory, use Firebase CLI to set the secret interactively
(do not put the value in a command argument or source file):

```text
firebase functions:secrets:set OLAGON_API_KEY
firebase deploy --only functions
```

The function deployment requires the project to have the required Firebase
plan, Cloud Functions APIs, and Secret Manager permissions enabled. After
deployment, test the AI feature with a signed-in active tank member.
The repository's deployment notes currently say this Firebase project is on
the Spark plan; if that is still the case, move to a plan that supports Cloud
Functions before the server-side AI proxy can run. Until deployed, the client
will not be able to call `askOlagonAgent`.

### 3. Local web setup

Copy `.env.example` to `.env`, enter the replacement Firebase web config and
VAPID key, then run `npm run web` or `npm run build:web`. `.env` is ignored by
Git. Values shipped to a browser—including the Firebase API key and VAPID
key—are public by design; never put Olagon or other private credentials there.

## Verify the repository state

From PowerShell:

```powershell
git grep -n -I 'AIzaSy'
git ls-files | Select-String 'google-services\.json|^\.env$|^dist/'
```

The first command should not find a literal API key in current source; the
second should not list the ignored configuration/build files. Git history and
GitHub alerts may still contain the old values. Rotation/revocation is what
invalidates those values; deleting current files does not rewrite history.
