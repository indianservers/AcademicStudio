# Firebase setup

The bundled web configuration targets academic-studio-2cc2b. This public configuration identifies the app. It does not provision resources or grant administrative privileges.

1. In [Firebase Authentication](https://console.firebase.google.com/project/academic-studio-2cc2b/authentication/providers), initialize Authentication and enable Google. Add the Vercel hostname and localhost for development to Authorized domains.
2. Create the default Firestore database. Signed-in ingestion requires the configured Storage bucket and [background worker](BACKGROUND_JOBS.md). Provision these before enabling VITE_BRAIN_JOBS. Local mode stores extracted evidence in IndexedDB.
3. Review firestore.rules and storage.rules alongside any existing rules before deployment. From an authorized Firebase CLI session run `firebase deploy --project academic-studio-2cc2b --only firestore:rules`. When Storage is ready run `firebase deploy --project academic-studio-2cc2b --only storage`. Permit Storage to read Firestore membership records when prompted.
4. Sign in, edit and save the workspace, then reload. Settings shows your Firebase UID. To share, the owner grants a second user's UID Viewer or Editor access. The second user switches workspace using the owner's UID. To return, switch to your own UID. Each owner workspace is an access boundary. All institutions inside it are visible to all members.
5. Analytics is opt-in per browser in Settings. If changing projects, adjust all identifiers in firebase-config.js and set VITE_FIREBASE_API_KEY on the server too. Keep AI keys server-only.

## Storage and access limits

Each workspace is a single JSON body at studios/{ownerUID} with a revision counter. Rules prevent stale writers from replacing later revisions. On a failed save export a backup before refreshing. There is no automatic merge. Documents are subject to the Firestore size limit and a 750000 character rule. Originals are optionally stored at studios/{ownerUID}/{sourceID} in Cloud Storage. Resetting the course data does not delete archived originals.

Viewers can read the entire workspace including answer keys. Editors can change all academic content and approvals. Use separate owners for unrelated customers. Do not store confidential exams or learner records until finer permissions, auditing and retention controls are implemented.

## Local testing

Use Node 24, Java 21 and Firebase CLI 14.27.0 for the tested emulator configuration. With the CLI on PATH run npm run emulator. The script uses a demo project and tests Auth and Firestore only. Tests cover separate identities, unauthorized reads, role escalation, viewer and editor permissions, and stale revisions. The separate Storage checks are described in FIREBASE_SECURITY.md. Live Google authentication requires its own check.

## Assessment storage

Back up workspaces before updating. Owners or editors must save once with the updated rules and client before viewers can load a legacy snapshot. Viewers cannot read staff records. See [migration details](QUESTION_DATA_MODEL.md) for batch and document limits.
