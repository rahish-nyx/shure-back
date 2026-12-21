import fs from "node:fs";
import { chromium } from "playwright";

const input = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
const jar = input.cookies ?? input;

const browser = await chromium.launch({ headless: false });
const ctx = await browser.newContext();

const cookies = Object.entries(jar).map(([name, value]) => {
  if (name.startsWith("__Host-")) {
    return { name, value, url: "https://accounts.google.com/", path: "/", secure: true, httpOnly: true };
  }
  return { name, value, domain: ".google.com", path: "/", secure: true, httpOnly: true };
});
await ctx.addCookies(cookies);

const page = await ctx.newPage();
await page.goto("https://myaccount.google.com/", { waitUntil: "domcontentloaded" });
await page.waitForTimeout(2500);
await page.screenshot({ path: "proof.png" });
console.log("landed:", page.url());
await page.waitForTimeout(120000);
