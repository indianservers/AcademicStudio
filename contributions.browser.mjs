import { chromium, expect } from "@playwright/test";
import { createServer } from "vite";
const server = await createServer({server:{host:"127.0.0.1",port:4673}});
await server.listen();
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage();
  page.setDefaultTimeout(5000);
  await page.route(/\/community\.js(\?|$)/,route=>route.fulfill({
    contentType:"application/javascript",
    body:'export const callEditor=async()=>({profile:null});export function community(){}'
  }));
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
 const publishedRows={}
 let row;
 export async function submitEdit(uid,scope,index,body,base){
   row={uid,scope,index,body,base,id:"one",status:"pending",at:{toDate:()=>new Date()}}
 }
 export async function edits(uid){return row?[{...row,uid:uid||"writer"}]:[]}
 export async function chapterProgress(){return {7:new Set(),0:new Set(),21:new Set()}}
 export async function duplicateChapter(){return null}
 export async function currentResource(){}
 export async function decideEdit(id,approve){
   if(approve) publishedRows[row.scope] = {[row.index]:{body:row.body,version:1}};
 }

 export async function published(scope){return structuredClone(publishedRows[scope]||{})}
 `,
    }),
  );
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).first().click();
  await page.goto(server.resolvedUrls.local[0]);
  await page.locator('.cxPanel [data-topic="0:1"]').click();
  await expect(page.locator(".teach [role=status]").first()).toBeEmpty();
  await click("Suggest an edit");
  const dialog = page.locator(".contributions");
  await dialog.locator("select").selectOption("22");
  await dialog.locator("textarea").fill("Test tile | Revised explanation");
  await click("Submit for review");
  await expect(dialog).toContainText("Submitted for review");
  await dialog.locator("[data-close]").click();
  await click("My submissions");
  await expect(dialog).toContainText("pending");
  await dialog.locator("[data-close]").click();
  await click("Infographics");
  await expect(page.locator(".studyTiles")).not.toContainText("Test tile");
  await click("Review submissions");
  await dialog.locator("summary").click();
  await dialog.locator("[data-approve]").click();
  await expect(dialog).toContainText("Approved and published");
  await dialog.locator("[data-close]").click();
  await expect(page.locator(".studyTiles")).toContainText("Revised explanation");
  await click("Contribute by chapter");
  const board=page.locator(".chapterBoard");
  await expect(board.locator("output")).toContainText(/29,?258/);
  for(const k of [0,21,7]){
    await board.getByLabel("Contribution type").selectOption(String(k));
    await expect(board.locator("output")).toContainText(k===7?/29,?258/:/35,?198/);
  }
  await board.getByLabel("Search chapters").fill("CBSE Class 1 Mango Treat");
  await expect(board.locator("[data-results] button")).toHaveCount(1);
  // Claiming, drafts, peer review and publication run with real emulator accounts in community.browser.mjs.
  await expect(board.locator("[data-results]")).toContainText("Mango Treat");
  await board.locator("[data-close]").click();
} finally {
  await browser.close();
  await server.close();
}
