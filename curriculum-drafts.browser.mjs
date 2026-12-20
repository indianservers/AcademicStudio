import { chromium, expect } from "@playwright/test";

const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage();
page.setDefaultTimeout(4500);
const requests = [];
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
try {
  await page.route(/\/cloud\.js(\?|$)/, (route) =>
    route.fulfill({
      contentType: "application/javascript",
      body: `export const connect=()=>({user:{uid:'teacher'},owner:'teacher',role:'Owner',token:()=> 'test',read:()=>localStorage.getItem('test-store'),write:s=>localStorage.setItem('test-store',s)})`,
    }),
  );
  await page.route("**/api/draft", (route) => {
    const d = route.request().postDataJSON();
    requests.push(d);
    const data = d.knowledge
      ? {
          definition: "Draft definition",
          explanation: "Explanation",
          example: "Example",
        }
      : d.bank
        ? {
            questions: [
              {
                text: "Question about " + d.chapter,
                level: "Easy",
                marks: 2,
                answer: "Worked answer",
              },
            ],
          }
        : { body: "Teaching plan" };
    return route.fulfill({ json: { data } });
  });
  await page.goto(process.env.STUDIO_URL || "http://localhost:4467/");
  await page.getByRole("button",{name:"Account menu"}).click();
  await page.getByRole("button",{name:"Administration",exact:true}).click();
  await page.getByRole("button", { name: "HCF", exact: true }).click();
  const draft = async (kind, scope) => {
    await page.locator('[data-cx="generate"]').click();
    await page.selectOption('dialog [name="kind"]', { label: kind });
    await page.selectOption('dialog [name="scope"]', { label: scope });
    if (kind === "Lesson plan")
      await page.selectOption('dialog [name="span"]', { label: "Weekly" });
    await page
      .getByRole("button", { name: "Generate draft", exact: true })
      .click();
    await expect(page.locator("dialog.cxDrawer")).toBeHidden();
  };
  await draft("Explanation", "Concept");
  await expect(page.locator(".cxReading")).toContainText("Draft definition");
  await draft("Lesson plan", "Subject");
  await draft("Questions", "Topic");
  await draft("Worksheet", "Chapter");
  expect(requests).toHaveLength(8);
  const saved = await page.evaluate(
    () => JSON.parse(localStorage.getItem("test-store")).courses[0],
  );
  expect(saved.teachingNotes[0]).toMatchObject({
    topic: "HCF",
    concept: "Common factors",
    chapter: "Real Numbers",
  });
  expect(saved.lessons.filter((l) => l.span === "Weekly")).toHaveLength(5);
  expect(saved.questions.at(-1)).toMatchObject({
    topic: "HCF",
    chapter: "Real Numbers",
    approved: false,
  });
  expect(saved.sheets[0].sets[0][0].answer).toBe("Worked answer");
  await page.locator(".cxLine button").first().click();
  await page.getByRole("button", { name: "Answer key", exact: true }).click();
  await expect(page.locator(".print")).toContainText("Worked answer");
  expect(errors).toEqual([]);
  console.log(
    "All four generation scopes, curriculum associations and answer key passed with simulated responses.",
  );
} finally {
  if (errors.length) console.log(errors);
  await browser.close();
}

