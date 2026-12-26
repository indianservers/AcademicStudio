import { createServer } from "vite";
import { chromium, expect } from "@playwright/test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
const require = createRequire(
  new URL("./functions/package.json", import.meta.url),
);
const admin = require("firebase-admin");
assert.match(
  process.env.FIRESTORE_EMULATOR_HOST || "",
  /^(localhost|127\.0\.0\.1):8080$/,
);
assert.match(
  process.env.FIREBASE_AUTH_EMULATOR_HOST || "",
  /^(localhost|127\.0\.0\.1):9099$/,
);
admin.initializeApp({ projectId: "demo-studio" });

const run = Date.now().toString(36),
  password = "demo-only-" + run;
const users = ["Author", "First", "Second", "Moderator"];
const accounts = await Promise.all(
  users.map(async (name) => {
    const email = name + run + "@example.test";
    const u = await require("firebase-admin/auth")
      .getAuth()
      .createUser({ email, password, emailVerified: true });
    if (name === "Moderator")
      await require("firebase-admin/auth")
        .getAuth()
        .setCustomUserClaims(u.uid, { academicPublisher: true });
    return u;
  }),
);
const server = await createServer({
  server: { host: "127.0.0.1" },
  plugins: [
    {
      name: "isolated-editor-emulators",
      enforce: "pre",
      transform(code, id) {
        if (id.endsWith("/firebase-config.js"))
          return 'export const config={apiKey:"demo",authDomain:"demo-studio.firebaseapp.com",projectId:"demo-studio",storageBucket:"demo-studio.appspot.com"}';
        if (id.endsWith("/cloud.js"))
          return (
            `import {connectAuthEmulator,signInWithEmailAndPassword} from "firebase/auth";
 import {connectFirestoreEmulator} from "firebase/firestore/lite";
 import {getFunctions,connectFunctionsEmulator} from "firebase/functions";
 ` +
            code.replace(
              "await auth.authStateReady();",
              `
 if(app.options.projectId!=="demo-studio")throw Error("Demo only");
 connectAuthEmulator(auth,"http://127.0.0.1:9099");
 connectFirestoreEmulator(getFirestore(app),"127.0.0.1",8080);
 connectFunctionsEmulator(getFunctions(app),"127.0.0.1",5001);
 await auth.authStateReady();
 if(!auth.currentUser&&localStorage.getItem("demoAccount"))await signInWithEmailAndPassword(auth,localStorage.getItem("demoAccount"),"${password}");
 `,
            )
          );
      },
    },
  ],
});
await server.listen();
const browser = await chromium.launch({ channel: "chrome" });
const errors = [],
  pages = [];
const tasks = JSON.parse(readFileSync("functions/chapter-tasks.json", "utf8"));
const book = tasks.find(
  ([prefix, rows]) =>
    prefix[1] === "CBSE" &&
    prefix[2] === "Class 1" &&
    prefix.at(-2) === "Mathematics" &&
    rows.some((r) => r[0] === "Mango Treat"),
);
const [id, other] = ["Mango Treat", "Making 10"].map(
  (name) => book[1].find((r) => r[0] === name)[3],
);
const hub = (p) => p.locator(".editorHub");
const click = (root, name) =>
  root.getByRole("button", { name, exact: true }).first().click();
const btn = (p, name) => click(hub(p), name);
const fill = (p, name, value) =>
  hub(p).getByLabel(name, { exact: true }).first().fill(value);
const wait = async (p, pattern) =>
  expect(hub(p)).toContainText(pattern, { timeout: 20000 });
const rpc = (p, action, data = {}) =>
  p.evaluate(
    async ({ action, data }) => {
      const { callEditor } = await import("/community.js");
      try {
        return await callEditor(action, data);
      } catch (e) {
        return { error: e.message };
      }
    },
    { action, data: { id, index: 7, ...data } },
  );
async function newEditor(i) {
  const p = await browser.newPage({ viewport: { width: 1360, height: 900 } });
  pages.push(p);
  p.setDefaultTimeout(20000);
  await p.route("**/*", (r) =>
    /^(https?:\/\/(localhost|127\.0\.0\.1):|blob:|data:)/.test(
      r.request().url(),
    )
      ? r.continue()
      : r.abort(),
  );
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("dialog", (dialog) => dialog.accept());
  await p.addInitScript(
    (email) => localStorage.setItem("demoAccount", email),
    accounts[i].email,
  );
  await p.goto(server.resolvedUrls.local[0]);
  await p.locator('.cxPanel [data-topic="0:1"]').click();
  await click(p, "Editor community");
  await fill(p, "Public name", users[i] + run);
  await fill(p, "Subjects of interest", "Mathematics");
  await fill(p, "Languages", "English, Telugu");
  await fill(p, "Qualifications (optional)", "Math teacher");
  await btn(p, "Register as editor");
  await wait(p, "Editor profile saved.");
  await wait(p, "Example gaps");
  return p;
}
async function mango(p) {
  if (await hub(p).count()) await btn(p, "Close");
  const board = p.locator(".chapterBoard");
  if (!(await board.count())) await click(p, "Contribute by chapter");
  const filter = board.locator("input[type=checkbox]");
  await filter.uncheck();
  await board.getByLabel("Search chapters").fill("CBSE Class 1 Mango Treat");
  await board.locator("[data-results] button").click();
  await wait(p, "Mango Treat");
}
async function access(p, i, op) {
  await btn(p, "Moderation");
  await wait(p, "Editor access");
  const item = hub(p)
    .locator("details")
    .filter({ hasText: users[i] + run })
    .last();
  await item.locator("summary").click();
  await item.locator("select").selectOption(op);
  await item.locator("input[name=subject]").fill("Mathematics");
  await item.locator("input[name=reason]").fill("Demo credentials reviewed");
  await click(item, "Apply access change");
  await wait(p, "Access updated for");
}
const first = [
  "A basket has three mangoes and two more arrive. How many are there?",
  "Place three counters together. Count four, five as two more join the group.",
  "Five mangoes. Remove two and three remain.",
];
const second = [
  "One mango is hidden under each of four cups. Two more rest on the table. How many are in the room?",
  "Touch each cup and count the hidden fruit, then count on twice from four.",
  "Six. Verify by making three pairs.",
];
async function submit(p, values) {
  await btn(p, "Edit");
  await btn(p, "Claim task");
  await wait(p, "Reserved until");
  await fill(p, "Problem", values[0]);
  await btn(p, "Discussion");
  await btn(p, "Edit");
  await expect(hub(p).getByLabel("Problem")).toHaveValue(values[0]);
  await fill(p, "Solution steps", values[1]);
  await fill(p, "Answer and check", values[2]);
  await fill(
    p,
    "Citation or original-work verification",
    "Original. Checked with counters.",
  );
  await fill(p, "Edit summary", "Use concrete counting.");
  await btn(p, "Submit for peer review");
  await wait(p, "Submitted for peer review.");
}
async function endorse(p) {
  await btn(p, "Review");
  await fill(
    p,
    "Review notes",
    "I checked the count and the reverse operation.",
  );
  await btn(p, "Record review");
  await wait(p, "Review recorded.");
}
async function approve(p) {
  await btn(p, "Review");
  await wait(p, "Publisher decision");
  await fill(p, "Publisher feedback", "Confirmed the independent reviews.");
  await hub(p).locator("select[name=decision]").selectOption("approve");
  await btn(p, "Confirm decision");
  await wait(p, "Approved and published.");
}
async function googleSignIn() {
  const p = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await p
    .context()
    .route("**/*", (r) =>
      r.request().url().startsWith("https://apis.google.com/") ||
      /^(https?:\/\/(localhost|127\.0\.0\.1):|blob:|data:)/.test(
        r.request().url(),
      )
        ? r.continue()
        : r.abort(),
    );
  p.setDefaultTimeout(12000);
  await p.goto(server.resolvedUrls.local[0]);

  p.on("dialog", async (d) => {
    console.log("AUTH", d.message());
    await d.accept();
  });
  p.on("pageerror", (e) => console.log(e.message));
  p.on("console", (m) => {
    if (m.type() === "error") console.log(m.text().slice(0, 200));
  });
  const popup = p.waitForEvent("popup", { timeout: 20000 }).catch(() => null);
  await click(p, "Sign in to register as an editor");
  const auth = await popup;
  await auth.waitForLoadState("domcontentloaded");
  await auth
    .getByText(/Add new account/i)
    .first()
    .click({ timeout: 7000 });
  await auth
    .getByText(/Auto-generate user information/i)
    .first()
    .click();
  await auth
    .getByRole("button", { name: /Sign.in with google/i })
    .click({ timeout: 5000 });
  await click(p, "Editor community");
  await fill(p, "Public name", "Google" + run);
  await fill(p, "Subjects of interest", "Science");
  await fill(p, "Languages", "Hindi");
  await btn(p, "Register as editor");
  await wait(p, "Editor profile saved.");
  assert(await hub(p).evaluate((el) => el.scrollWidth <= el.clientWidth + 1));
  console.log(
    "Google provider emulator sign-in, mobile registration and layout passed",
  );
  await p.close();
}
try {
  await googleSignIn();
  if (process.env.CHECK_GOOGLE_ONLY) process.exitCode = 0;
  else {
    const a = await newEditor(0);
    console.log("Editor registration and dashboard passed");
    const [b, c, m] = await Promise.all([1, 2, 3].map(newEditor));
    await access(m, 1, "verify");
    await access(m, 2, "verify");
    assert(
      (
        await rpc(a, "access", {
          uid: accounts[0].uid,
          operation: "verify",
          subject: "Mathematics",
          reason: "unauthorised",
        })
      ).error,
    );
    await Promise.all([a, b, c, m].map(mango));
    await btn(b, "Follow chapter");
    await wait(b, "Unfollow chapter");
    await btn(c, "Follow subject");
    await wait(c, "Unfollow subject");
    await btn(a, "Claim task");
    await wait(a, "Reserved until");
    assert((await rpc(b, "claim")).error);
    await btn(a, "Release claim");
    await wait(a, "Available to edit");
    await submit(a, first);
    const proposal = (await rpc(a, "chapter")).proposal.id;
    assert(
      (await rpc(a, "review", { proposal, comment: "self", accept: true }))
        .error,
    );
    assert((await rpc(m, "approve", { proposal, comment: "too early" })).error);
    await endorse(b);
    assert(
      (await rpc(b, "review", { proposal, comment: "again", accept: true }))
        .error,
    );
    await endorse(c);
    await approve(m);
    console.log("Claims, independent review, protected publication passed");
    await btn(a, "Dashboard");
    await wait(a, "Your points");
    await expect(hub(a).locator(".ehMetrics strong").last()).toHaveText("10");
    await btn(b, "Watchlist");
    await wait(b, "Published v1");
    await btn(b, "Mark as read");
    await btn(c, "Watchlist");
    await wait(c, "Published v1");
    await btn(a, "Discussion");
    await fill(a, "Comment", "Could we model this with paper fruit?");
    await btn(a, "Post comment");
    await wait(a, "paper fruit");
    await btn(b, "Discussion");
    await wait(b, "paper fruit");
    await hub(b).getByText("Reply", { exact: true }).first().click();
    await fill(b, "Reply", "Yes, use cutouts.");
    await btn(b, "Post reply");
    await wait(b, "use cutouts");
    await hub(b).getByText("Report comment", { exact: true }).first().click();
    await hub(b)
      .locator("details[open] textarea")
      .first()
      .fill("Test case for moderation");
    await btn(b, "Send report");
    await wait(b, "Report sent");
    await btn(m, "Moderation");
    await wait(m, "Test case for moderation");
    await fill(m, "Resolution", "Removed for this test.");
    await hub(m).getByLabel("Hide reported comment").first().check();
    await btn(m, "Resolve report");
    await wait(m, "Report resolved");
    await btn(a, "Discussion");
    await wait(a, "hidden by moderation");
    console.log("Watchlists, points, replies, reports and moderation passed");
    await submit(a, second);
    await endorse(b);
    await endorse(c);
    await approve(m);
    await hub(m).getByText("Compare with v1", { exact: true }).click();
    await expect(hub(m).locator("ins").first()).toBeVisible();
    await fill(
      m,
      "Reason for restoring v1",
      "Return to the basket teaching sequence.",
    );
    await btn(m, "Restore v1");
    await wait(m, "Revision restored.");
    const live = await rpc(a, "chapter");
    assert.equal(live.version, 3);
    assert(live.live.includes(first[0]));
    assert(
      (await rpc(a, "rollback", { version: 1, base: 3, comment: "no" })).error,
    );
    await rpc(a, "claim", { id: other });
    const dup = await rpc(a, "submit", {
      id: other,
      base: 0,
      values: first,
      source: "Another citation",
      summary: "Copy",
    });
    assert.match(dup.error, /same content/);
    const missing = await rpc(a, "submit", {
      id: other,
      base: 0,
      values: second,
      source: "",
      summary: "Not cited",
    });
    assert(missing.error);
    const near = await rpc(a, "submit", {
      id: other,
      base: 0,
      values: [first[0] + " Explain.", first[1], first[2]],
      source: "Original check",
      summary: "Extended prompt",
    });
    assert(near.ok);
    const flagged = (await rpc(m, "chapter", { id: other })).proposal;
    assert(flagged.matches[0].percent >= 35);
    assert(
      (
        await rpc(b, "review", {
          id: other,
          proposal: flagged.id,
          comment: "Overlaps published content",
          accept: false,
        })
      ).ok,
    );
    assert(
      (
        await rpc(m, "reject", {
          id: other,
          proposal: flagged.id,
          comment: "Choose a new approach",
        })
      ).ok,
    );
    assert.equal(
      (await rpc(a, "chapter", { id: other })).returned.feedback,
      "Choose a new approach",
    );
    assert((await rpc(a, "claim", { id: other })).ok);
    await require("firebase-admin/firestore")
      .getFirestore()
      .doc("editorClaims/" + other + "-7")
      .update({ until: 1 });
    assert((await rpc(b, "claim", { id: other })).ok);
    assert((await rpc(a, "release", { id: other })).error);
    await rpc(b, "release", { id: other });
    for (const index of [0, 21]) {
      await hub(a).getByLabel("Chapter resource").selectOption(String(index));
      await btn(a, "Edit");
      await btn(a, "Claim task");
      await wait(a, "Reserved until");
      const form = hub(a)
        .locator("form")
        .filter({ hasText: "Submit for peer review" });
      const fields = form.locator("textarea");
      const content =
        index === 0
          ? [
              "Build a group of eight.",
              "5 min sort fruit, 10 min tally counters, 5 min recount.",
              "Ask a learner to draw eight mangoes.",
            ]
          : [
              "One numeral labels the whole group.",
              "Point to the last counter. Ask which number describes all of them.",
              "Do not count a mango twice. Slide each fruit across the line.",
              "Eight, whether spread apart or grouped.",
            ];
      for (const [i, value] of content.entries())
        await fields.nth(i).fill(value);
      await fill(
        a,
        "Citation or original-work verification",
        "Original teaching demonstration",
      );
      await fill(a, "Edit summary", "Revise the counting lesson");
      await btn(a, "Submit for peer review");
      await wait(a, "Submitted for peer review.");
      await btn(a, "Withdraw proposal");
      await wait(a, "Proposal withdrawn.");
    }
    console.log(
      "Plan and guide submissions, expiry, withdrawal, passage similarity, citation enforcement and rejection passed",
    );
    await access(m, 0, "suspend");
    assert((await rpc(a, "claim")).error);
    await access(m, 0, "restore");
    assert.equal((await rpc(a, "account")).profile.suspended, false);
    assert.deepEqual(errors, []);
    console.log(
      "Citations, duplicate prevention, diff, rollback, suspension and restoration passed",
    );
  }
} catch (e) {
  for (const p of pages)
    console.log((await p.locator("body").innerText()).slice(-560));
  console.log(errors);
  throw e;
} finally {
  await browser.close();
  await server.close();
  await admin.deleteApp(admin.getApp());
}
