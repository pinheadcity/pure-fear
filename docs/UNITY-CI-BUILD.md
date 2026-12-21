# Free automated Quest APK builds

PURE FEAR now includes an optional GitHub Actions workflow that builds the Unity project into an Android APK using GameCI and a Unity Personal license.

- Workflow: `.github/workflows/quest-apk-build.yml`
- Unity version: `6000.0.32f1`
- Project path: `unity/PureFear`
- Build method: `PureFear.EditorTools.PureFearSetup.BuildForCI`
- Output artifact: `build/Android/PureFear.apk`

The workflow is **manual only**. It does not run on every push and skips the build step when the required secrets are absent. Merge the draft implementation PR into the default branch before GitHub will offer the workflow for manual dispatch. No AI API calls or paid AI services are involved.

## One-time license setup

This uses Unity Personal only if the project owner qualifies under Unity's current Personal license terms.

1. Install and sign in to Unity Hub on a computer.
2. Activate a Unity Personal license for the account.
3. Locate the activated license file. On Windows, GameCI documents the usual path as `C:\ProgramData\Unity\Unity_lic.ulf`.
4. Open the file locally and copy its complete contents.
5. In the GitHub repository, open **Settings → Secrets and variables → Actions** and add these repository secrets:
   - `UNITY_LICENSE`: complete contents of the `.ulf` license file.
   - `UNITY_EMAIL`: email address for the Unity account.
   - `UNITY_PASSWORD`: Unity account password.
6. Never put these values in a commit, issue, prompt, or ChatGPT conversation. Do not send them to an agent.
7. GameCI's Personal-license guide notes that signing out of Unity Hub after copying the license releases the local Personal seat for CI use.

Official instructions:
- GameCI Personal license activation: https://game.ci/docs/github/activation/
- GameCI Unity Builder: https://game.ci/docs/github/builder/

## Run a build

1. Open the repository's **Actions** tab.
2. Select **PURE FEAR — Quest APK Build (Free Unity Personal)**.
3. Choose **Run workflow**.
4. Wait for the build job to finish.
5. Open the run and download the `PURE-FEAR-Quest-APK` artifact (it contains `PureFear.apk`).
6. Extract `PureFear.apk` and install it with Meta Quest Developer Hub.

If the license secrets are not configured, the workflow reports that setup is required and skips the Unity build. It will not try paid AI services or ask for secrets in chat.

## What this CI build proves

A successful GameCI run proves Unity imported the project, ran the setup/build method, and produced an Android package. It does **not** prove the game has been playtested, is comfortable, or performs correctly on Quest 3. Those still require installation and physical-device testing.

## Release signing

The current workflow produces a development/sideload APK. A store-ready signed release needs a dedicated Android keystore and secure GitHub secrets. Do not reuse or commit a private keystore; configure release signing only when preparing an actual store release.
