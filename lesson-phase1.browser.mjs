import { chromium, expect } from "@playwright/test";
const browser = await chromium.launch({ channel: "chrome" });
const p = await browser.newPage({ viewport: { width: 1672, height: 941 } });
p.setDefaultTimeout(4000);
const errors = [];
p.on("pageerror", (e) => errors.push(e.message));
const v = p.locator(".lpViewer"),
  sheet = v.locator(".lpSheet"),
  tool = v.locator(".lpTool");
const click = (name) => v.getByRole("button", { name, exact: true }).click();
const page = (i) => v.locator("[data-page='" + i + "']").click();
const open = () => p.locator("[data-view='0']").click();
try {
  await p.goto(process.env.STUDIO_URL || "http://localhost:4467");
  await p.locator(".cx").waitFor();
  if (!(await p.locator(".tp").count()))
    await p.locator("[data-pack-open]").click();
  for (const [label, example] of Object.entries({
    Science: "H₂",
    "English - Language and Literature": "library stayed",
    "Social Science": "1861",
    "Hindi Course-A": "गाँव",
    "Computer Applications": "timetable",
    Mathematics: "Fundamental Theorem",
  })) {
    await open();
    await v.locator(".lpSelectors select").last().selectOption({ label });
    await open();
    await expect(sheet).toContainText(example);
    await click("Review");
    await expect(tool.locator(".lpSources a").first()).toBeVisible();
    await click("Close panel");
    console.log(label, "passed");
    if (label !== "Mathematics") await click("Back to resources");
  }
  await click("Customize");
  await v.locator("[name=span]").selectOption("Weekly");
  await v.locator("[name=weekly]").fill("3");
  await v.locator("[name=date]").fill("2026-12-21");
  await v.locator("[name=duration]").selectOption("45");
  await v.locator("[name=references]").check();
  await click("Apply changes");
  await expect(v.locator("[data-page]")).toHaveCount(8);
  await expect(sheet).toContainText("135 min");
  await p.screenshot({ path: "screenshots/lesson-phase1.png" });
  await page(1);
  expect(
    (await sheet.locator("tbody tr td:first-child").allTextContents()).reduce(
      (n, t) => n + parseInt(t),
      0,
    ),
  ).toBe(45);
  const change = async (text) => {
    await click("Edit section");
    await tool.locator("[name=content]").fill(text);
    await click("Apply section");
    await expect(sheet).toContainText(text);
  };
  await change("Test objective");
  await click("Versions");
  await click("Save version");
  await click("Versions");
  await click("Duplicate");
  await expect(v.locator(".lpName")).toContainText("(copy)");
  await click("Review");
  await tool.locator("[name=reviewer]").fill("Test reviewer");
  for (const box of await tool.getByRole("checkbox").all()) await box.check();
  await click("Approve this version");
  await expect(v.locator(".lpReview")).toContainText("Teacher approved");
  await click("Back to resources");
  await open();
  await expect(v.locator(".lpReview")).toContainText("Teacher approved");
  await page(1);
  await change("Changed objective");
  await expect(v.locator(".lpReview")).toContainText("Draft");
  await click("Versions");
  await tool.getByText("Restore", { exact: true }).first().click();
  await page(1);
  await expect(sheet).toContainText("Test objective");
  await click("Customize");
  await v.locator("[name=span]").selectOption("Chapter");
  await v.locator("[name=periods]").fill("6");
  await click("Apply changes");
  await expect(v.locator("[data-page]")).toHaveCount(12);
  await page(11);
  await expect(sheet).toContainText("Curriculum references");
  await p.route(/\/cloud\.js(\?|$)/, (route) =>
    route.fulfill({
      contentType: "application/javascript",
      body: 'export const connect=()=>({user:{uid:"test"},role:"Owner",owner:"test",read:()=>null,token:async()=>"test"})',
    }),
  );
  await p.route(/\/publication\.js(\?|$)/, (route) =>
    route.fulfill({
      contentType: "application/javascript",
      body: "export const published=async()=>({})",
    }),
  );
  let request;
  await p.route("**/api/draft", (route) => {
    request = route.request().postDataJSON();
    return route.fulfill({
      json: { data: { body: "Mock objective for review" } },
    });
  });
  await p.reload();
  await p.locator("[data-pack-open]").click();
  await open();
  await click("Edit section");
  await tool.locator("summary").click();
  await click("Generate section");
  await expect(tool.locator("[name=content]")).toHaveValue(
    "Mock objective for review",
  );
  expect(request.academicContext).toContain("Mathematics");
  await expect(sheet).not.toContainText("Mock objective");
  await click("Apply section");
  await expect(sheet).toContainText("Mock objective");
  await click("Edit section");
  await click("Reset section");
  await click("Apply section");
  await expect(sheet).not.toContainText("Mock objective");
  expect(errors).toEqual([]);
  console.log("Schedules, editing, history, review and references passed");
} finally {
  await browser.close();
}
