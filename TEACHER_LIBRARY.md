# Academic Studio teaching library

Teachers start in **Ready to teach** with **All resources** selected. They can browse the curriculum, choose a chapter or topic and preview the 15 resource formats. Favourites are stored on this device for the current user and selection. Teachers can edit a private copy before export. The local English plan builder works without an AI account. Other generated adaptations use the authenticated draft service. Downloads and printing include the visible text, including any teacher guide.

**Built-in** material uses bundled examples. **Practice template** means the activities may rely on course headings and the teacher's textbook. **Awaiting content** indicates a missing example. **Published** identifies a shared release. No automated check certifies subject accuracy.

## Rollout

1. Deploy the Firestore and Storage rules together to the intended Firebase project. Use the same project for the app and authentication. The admin SDK can grant the Boolean custom claim `academicPublisher` to selected subject reviewers. Preserve existing claims and refresh their login. Institution ownership alone does not grant publication rights.
2. Configure the existing server route `/api/draft` with `OPENAI_API_KEY`, `AI_ALLOWED_UIDS` and optionally `AI_MODEL`. Include the publisher accounts and any teachers authorised for AI personalization. Generation sends the selected curriculum context, text and customization settings to the provider. A reference URL alone does not supply the textbook text.
3. In **Administration**, open **Review & publish**. Select a scope and draft missing formats, or draft the entire subject. The browser processes chapters and topics sequentially. Leave the view to stop after the current request. Restarting skips published resources and saved drafts. Publish the updated Firestore rules before using bulk generation. A five-minute generation lease per scope and format prevents concurrent publishers from starting the same draft while the lease is active. Retry after expiry if a publisher disconnects.
4. Check each draft against the official syllabus and source text. Solve questions independently, check age suitability and correct any issues. Save for further review or confirm the review and publish. The same reviewer can draft and publish. Use **Requests** for the latest 50 teacher requests.
5. Check the released version from a separate teacher login. A selection is shared across institutions when its curriculum path, subject, course code, chapter and topic match. Renaming these values changes the lookup. Keep the ordering of `types` in `materials.js` stable because its numeric indices are persisted.

Firestore holds the current release, private drafts and immutable version records. Cloud Storage holds publisher-only text archives. An upload that precedes a rejected Firestore commit can leave an unreferenced archive. Reopen the selection before publishing after a version conflict.

## Checks

Run the Vite server on port 4467 or set STUDIO_URL. Run `node teacher.browser.mjs` for customization, file exports and navigation, and `node publication.browser.mjs` for simulated generation and review. The latter uses mock data and makes no paid requests.

Run the Firebase permissions and version checks in the local emulators.

```sh
npx --yes firebase-tools@14.27.0 emulators:exec --only auth,firestore,storage --project demo-studio "node publication.test.js"
```

## Coverage and review

The built-in library composes material from the curriculum. Guided recall uses mapped terms and an answer key when a worked example is unavailable. Unmapped courses may only have templates. A private edit takes precedence over an approved release, which takes precedence over the built-in version. Only reviewed releases should be treated as expert-approved.

Run node --test catalog/teaching-pack.test.js to check format availability and the Class 10 Mathematics and Science worked examples. Structural checks cannot establish academic correctness or textbook completeness. Run node publication.browser.mjs for a simulated publication and reuse test. This does not test Firebase permissions.

## Teaching packs

Open a subject in Ready to teach and choose Download chapter pack. Scope switches between one chapter, one topic, a whole subject and a dated weekly selection. Plan week allows multiple lessons per day and repeated chapters. The default Essentials pack contains eight resources. More expands each teaching stage. Complete Chapter contains 19 resources including a mock test. Download complete pack includes all eligible formats, even when individual items are unchecked. Download teaching pack respects the selection.

Teacher and student editions can be saved separately. Student mode excludes plans, teacher reference notes, teaching aids, objectives and misconception notes, and turns off answer keys. Worked examples and study explanations are intentional. Review handouts before sharing, especially externally authored or translated text. If a published assessment lacks a separate answer section, the UI warns before using a template. Put keys after a standalone Teacher guide heading.

Customize sets the lesson duration, method, difficulty, logo, teacher name, header, footer and optional HTTPS QR destination. QR codes are generated locally. Use a link your students can open. Edit copy changes only the chosen language, difficulty, edition and key setting. Save pack retains changes. Saved packs store settings and private edits. Unedited resources use the current publication on the next visit. Teaching history records the last 250 events on the current device. Use Present or Run interactive quiz, navigate with arrow keys and choose Mark taught when finished.

Signed-in saves require the new teacherPacks Firestore rules. Save on each device before switching. Saved Resources merges cloud and local entries using the latest save time. The cloud payload limit is 740 KB. A local copy remains available if the cloud write fails.

Open Academic Command Center or Review & publish and choose Content coverage. The dashboard covers the selected subject and all its chapter and topic selections. Choose a different subject from the curriculum selectors to switch coverage. The publisher role can prepare missing drafts from existing material, flag a correction, save changes, verify and publish. Missing means there is no central draft or release. A template may still be present. The generated or authored count is the number of distinct resources with a draft or a release. Publishing a new version clears its correction flag. Bulk preparation creates drafts only and does not sign off their academic accuracy.

Run node pack-features.browser.mjs, node teaching-pack.browser.mjs, node teaching-pack-keys.browser.mjs and node publication.browser.mjs against the Vite server to verify packs, answer separation, saved settings and moderation.
