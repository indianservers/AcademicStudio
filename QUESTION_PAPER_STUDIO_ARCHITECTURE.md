# QUESTION PAPER STUDIO ARCHITECTURE

Paper Studio remains on page 5. Classic papers stay in course.papers. New records use course.exams and the same staff partition as Phase 3. The main window owns workspace persistence. exam/ui.js calls domain modules, a dedicated solver worker and browser exporters. exam/contracts.d.ts describes stored records and handoffs.

Migration steps
1. Export a staff backup and test old workspaces in an emulator.
2. Deploy updated Firestore rules and client together. Old manifests without exams default to an empty list. Saving adds the exams list to the private manifest. Avoid running older clients after migration.
3. Enable Google sign-in and authorized domains per FIREBASE_SETUP.md. Verify the owner and editor accounts separately. No new composite indexes are required.
4. Test with a small practice course before expanding. Existing per-document 750,000-character rule and client batch cap of 450 writes apply. Large embedded histories can reach those limits. No always-on rendering server is required.
