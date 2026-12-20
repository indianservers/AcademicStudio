import { chromium, expect } from "@playwright/test";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage();
  page.setDefaultTimeout(5000);
  await page.route(/\/cloud\.js(\?|$)/, (route) =>
    route.fulfill({
      contentType: "application/javascript",
      body: `export const connect=()=>({user:{uid:"editor",getIdTokenResult:async()=>({claims:{academicPublisher:true}})},owner:"editor",role:"Owner",token:async()=>"demo",read:async()=>null})`,
    }),
  );
  await page.route(/\/publication\.js(\?|$)/, (route) =>
    route.fulfill({
      contentType: "application/javascript",
      body: `
 const publishedRows={},drafts={}
 const flags={}
 export async function corrections(scope){return structuredClone(flags[scope]||{})}
 export async function flagCorrection(scope,id,reason){(flags[scope]??={})[id]=reason}
 export async function published(scope,pending=false){return structuredClone((pending?drafts:publishedRows)[scope]||{})}
 export async function draftOnce(scope,id,produce){
   if(publishedRows[scope]?.[id] || drafts[scope]?.[id]) return;
   const body=await produce();
   await saveDraft(scope,id,body);
   return body;
 }
 export async function saveDraft(scope,id,body){(drafts[scope]??={})[id]={body}}
 export async function publish(scope,id,body,previous){(publishedRows[scope]??={})[id]={body,version:previous+1};delete drafts[scope][id]}
 `,
    }),
  );
  let requests = 0;
  await page.route("**/api/draft", (route) => {
    const data = route.request().postDataJSON();
    requests++;
    return route.fulfill({
      json: { data: { body: "Shared " + data.resource } },
    });
  });
  page.on("dialog", (dialog) => dialog.accept());
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).first().click();
  await page.goto(process.env.STUDIO_URL || "http://localhost:4467");
  await click("Account menu");
  await click("Administration");
  await click("Review & publish");
  await click("Draft missing resources");
  await expect(page.locator(".materialGrid")).toContainText("Editorial draft");
  await expect(page.locator(".teach [role=status]")).toContainText(
    "15 new drafts",
  );
  await click("Review");
  await click("Approve & publish");
  await expect(page.locator(".teachPreview [role=status]")).toContainText(
    "complete the review",
  );
  await page.locator("[data-approved]").check();
  await click("Approve & publish");
  await expect(page.locator(".materialGrid")).toContainText("Published · v1");
  await click("Draft missing resources");
  await expect(page.locator(".teach [role=status]")).toContainText(
    "0 new drafts",
  );
  expect(requests).toBe(0);
  await click("Content coverage");
  const coverage = page.locator(".packCoverage");
  await expect(coverage.locator(".packMetrics")).toContainText(
    "Needs correction",
  );
  await coverage.locator("input").fill("Real Numbers / Prime factors");
  await coverage
    .getByRole("button", { name: "Prepare missing pack drafts" })
    .click();
  await expect(coverage.locator("[role=status]")).toContainText(
    "pack drafts prepared",
  );
  await coverage.locator("summary").first().click();
  await coverage.locator('[data-kind="19"]').first().click();
  const editor = page.locator(".tpDialog:has(.packEdit)");
  await editor
    .locator("input[type=text],input:not([type])")
    .fill("Check item 2");
  await editor.getByText("Flag correction").click();
  await coverage.locator("select").selectOption("Needs correction");
  await expect(coverage.locator(".coverageRows")).toContainText(
    "Interactive quiz",
  );
  await coverage.locator("[data-close]").click();
  await click("Teacher workspace");
  if (await page.locator(".tp").count()) await click("All resources");
  await click("Prime factors");
  await expect(page.locator(".materialGrid")).toContainText("Reviewed · v1");
  await expect(page.locator(".materialGrid")).not.toContainText(
    "Editorial draft",
  );
  await click("Preview");
  await expect(page.locator(".lpSheet")).toContainText("Prime factors");
  expect(requests).toBe(0);
  console.log(
    "Simulated generation, review, reuse and skipping existing resources passed",
  );
} finally {
  await browser.close();
}
