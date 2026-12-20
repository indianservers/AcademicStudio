import { preview } from "vite";
import { chromium, expect } from "@playwright/test";

const server = await preview({ preview: { host: "127.0.0.1" } });
const browser = await chromium.launch({ channel:"chrome" });
try {
  const p=await browser.newPage({viewport:{width:1440,height:920}});
  const errors=[];
  p.on("pageerror",e=>errors.push(e.message));
  p.setDefaultTimeout(10000);
  await p.goto(server.resolvedUrls.local[0],{waitUntil:"domcontentloaded",timeout:60000});
  const nav=p.getByRole("navigation",{name:"Breadcrumb"});
  const course = p.locator(".workspacePath");
  await expect(course).toContainText("CBSE");
  await expect(nav.locator("[aria-current]")).toHaveText("Prime factors");
  await course.getByText("Class 10",{exact:true}).click();
  const dialog=p.getByRole("dialog");
  await dialog.getByPlaceholder("Filter choices").fill("Class 9");
  await dialog.getByRole("button",{name:"Class 9",exact:true}).click();
  await expect(course).toContainText("Class 9");
  await course.getByText("Class 9",{exact:true}).click();
  await dialog.getByRole("button",{name:"Class 10",exact:true}).click();
  await expect(course).toContainText("Class 10");
  await nav.locator("[data-trail-subject]").click();
  await p.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(p.locator(".cxPanel a").filter({hasText:"Curriculum source"})).toHaveAttribute("href",/^https:/);
  await p.setViewportSize({width:390,height:844});
  await expect(p.locator(".readySearch")).toBeInViewport();
  await p.getByText("Browse chapters",{exact:true}).click();
  await expect(p.locator(".cxPanel summary").first()).toBeVisible();
  await p.getByText("Hide chapters",{exact:true}).click();
  await p.locator("[data-pack-open]").click();
  await expect(p.locator(".tpCrumb")).toContainText("CBSE");
  await nav.getByText("All resources").click();
  await expect(p.locator(".readyTitle")).toBeVisible();
  expect(errors).toEqual([]);
} finally {
  await browser.close();
  server.httpServer.close();
}
