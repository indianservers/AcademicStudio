import { createServer } from "vite";
import { chromium, expect } from "@playwright/test";
import assert from "node:assert/strict";
assert.match(
  process.env.FIRESTORE_EMULATOR_HOST || "",
  /^(localhost|127\.0\.0\.1):8080$/,
);
const server = await createServer({
  server: { host: "127.0.0.1" },
  plugins: [
    {
      name: "test-emulators",
      enforce: "pre",
      transform(code, id) {
        if (id.endsWith("/firebase-config.js"))
          return 'export const config={apiKey:"demo",projectId:"demo-studio",storageBucket:"demo-studio.appspot.com"}';
        if (id.endsWith("/cloud.js"))
          return (
            "import {connectAuthEmulator,signInAnonymously} from 'firebase/auth';\n" +
            code
              .replace(
                "auth = getAuth(app);",
                "auth = getAuth(app); if(app.options.projectId!=='demo-studio')throw Error('Test only');connectAuthEmulator(auth,'http://127.0.0.1:9099');",
              )
              .replace(
                "await auth.authStateReady();",
                `
 const {connectFirestoreEmulator}=await import('firebase/firestore/lite')
 const full=await import('firebase/firestore')
 const fn=await import('firebase/functions')
 const storage=await import('firebase/storage')
 if(app.options.projectId!=='demo-studio')throw Error('Test only')
 connectFirestoreEmulator(getFirestore(app),'127.0.0.1',8080)
 full.connectFirestoreEmulator(full.getFirestore(app),'127.0.0.1',8080)
 fn.connectFunctionsEmulator(fn.getFunctions(app),'127.0.0.1',5001)
 storage.connectStorageEmulator(storage.getStorage(app),'127.0.0.1',9199)
 await auth.authStateReady()
 if(!auth.currentUser)await signInAnonymously(auth)
 `,
              )
          );
      },
    },
  ],
});
await server.listen();
const browser = await chromium.launch({ channel: "chrome" });
try {
  const context = await browser.newContext({
    viewport: { width: 1450, height: 920 },
  });
  const p = await context.newPage();
  p.setDefaultTimeout(18000);
  await p
    .context()
    .route("**/*", (r) =>
      /^(https?:\/\/(localhost|127\.0\.0\.1):|blob:|data:)/.test(
        r.request().url(),
      )
        ? r.continue()
        : r.abort(),
    );
  p.on("pageerror", (e) => console.log(e.message));
  p.on("requestfailed", (r) =>
    console.log(
      "Network failure",
      new URL(r.url()).origin,
      r.failure()?.errorText,
    ),
  );
  p.on("dialog", (d) => {
    console.log(d.message());
    d.dismiss();
  });
  p.on("console", (m) => {
    if (m.type() === "error") console.log(m.text().slice(0, 200));
  });
  await p.goto(server.resolvedUrls.local[0]);
  const click = (name) =>
    p.getByRole("button", { name, exact: true }).first().click();
  const open = async () => {
    await click("Tools").catch(async (e) => {
      console.log((await p.locator("body").innerText()).slice(0, 300));
      throw e;
    });
    await click("Mind Mapping Canvas");
    await p.locator(".mm-node").first().waitFor();
  };
  await open();
  await p.locator(".mm-title input").fill("Synthetic emulator map");
  await p.keyboard.press("Enter");
  await click("Save map");
  await expect(p.locator(".mm output")).toContainText("Saved to cloud");
  await p.reload();
  await open();
  await p.locator(".mm [data-do=library]").click();
  await p.locator(".mm [data-open]").first().click();
  await expect(p.locator(".mm-title input")).toHaveValue(
    "Synthetic emulator map",
  );
  console.log("Authenticated map save and reopen passed");
  const second = await p.context().newPage();
  await second.goto(server.resolvedUrls.local[0]);
  for (const name of ["Tools", "Mind Mapping Canvas"])
    await second.getByRole("button", { name, exact: true }).first().click();
  await second.locator(".mm [data-do=library]").click();
  await second.locator(".mm [data-open]").first().click();
  await expect(second.locator(".mm-title input")).toHaveValue(
    "Synthetic emulator map",
  );
  await second.locator(".mm-title input").fill("A second tab changed this");
  await second.keyboard.press("Enter");
  await expect(p.locator(".mm-title input")).toHaveValue(
    "A second tab changed this",
    { timeout: 15000 },
  );
  console.log("Realtime second-tab autosave synchronization passed");
} finally {
  await browser.close();
  await server.close();
}
