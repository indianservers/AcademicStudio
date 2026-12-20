# Academic Brain workspace access

The authenticated owner UID defines the security boundary. Multiple courses or institutions inside one workspace share access. Use independent owners for isolated customers. Browser-only data is outside these rules.

| Resource | Owner | Editor | Viewer |
| --- | --- | --- | --- |
| Workspace snapshot | Create, read, revision-checked update | Read, revision-checked update | Read |
| Membership | Manage individual roles | Read own | Read own |
| Job | Queue, cancel, retry, read | Queue, cancel, retry, read | Read |
| Extracted pages and chunks | Read | Read | Read |
| Storage originals | Create, get, delete | Create, get | Get |

Job documents live under studios/{owner}/jobs/{sourceId}. New jobs use version 1, queued status, matching uploader UID, UTC timestamp, lowercase SHA-256 hex digest and bounded metadata. Clients can change only status from queued or running to cancelled, or failed or cancelled to queued. Derived output and progress are server-managed. Admin SDK workers bypass rules and must independently verify workspace paths, source integrity, content type, authorization and job state before processing. Never expose server credentials in the browser.

Storage accepts nonempty originals up to 15 MiB under studios/{owner}/{sourceId}. Listing and replacement are denied. Keep source IDs opaque and never publish download tokens. Revocation does not retract downloaded data.

## Verification and rollout

Follow FIREBASE_SETUP.md for project configuration and rules deployment. Review both rules files before deployment and enable cross-service Firestore access for Storage. No composite indexes are required for direct document reads and simple collection reads. The default database is assumed.

Run npm run emulator with the tested Firebase CLI and Java environment described in FIREBASE_SETUP.md. The demo project tests authenticated identities, role changes, stale revisions, invalid metadata, forged job completion, immutable fields, cancellation, retry, client result write denial, read authorization on result paths, and revocation. Expected denial logs are normal. Run the separate Storage suite with `firebase emulators:exec --only auth,firestore,storage --project demo-studio "node storage.test.js"`. It tests owner upload and deletion, denied overwrites and listing, invalid size and ID, editor and viewer permissions, outsider isolation and revocation. Test production worker IAM in staging before enabling cloud processing. Workspace members can access all source material in that workspace. Finer visibility controls and confidential exam separation remain outside this stage.

## Assessment storage

Back up workspaces before updating. Owners or editors must save once with the updated rules and client before viewers can load a legacy snapshot. Viewers cannot read staff records. See [migration details](QUESTION_DATA_MODEL.md) for batch and document limits.
