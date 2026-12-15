import { expect, test } from "@playwright/test";

test.beforeEach(async ({page})=>{
  await page.route('**/favicon.ico',route=>route.fulfill({status:204}));
});
test("boots a visible clean Neon Harbor scene", async ({ page }) => {
  const consoleErrors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") {
      consoleErrors.push(message.text());
    }
  });

  await page.goto("/src/index.dev.html");

  await expect(page.getByTestId("boot-card")).toContainText(
    "Vesper Key scene online"
  );
  await expect(page.getByTestId("game-canvas")).toBeVisible();
  await expect(page.locator(".game-shell")).toHaveAttribute("data-rapier", "ready");
  expect(consoleErrors).toEqual([]);
});

test("walks and sprints through the on-foot control path", async ({ page }) => {
  await page.goto("/src/index.dev.html");
  const shell = page.locator(".game-shell");

  await expect(shell).toHaveAttribute("data-rapier", "ready");
  const initialZ = Number(await shell.getAttribute("data-player-z"));
  await page.keyboard.down("w");
  await expect.poll(async()=>Number(await shell.getAttribute("data-player-z"))).toBeLessThan(initialZ);
  await page.keyboard.up("w");

  const walkedZ = Number(await shell.getAttribute("data-player-z"));
  await expect(page.getByTestId("player-readout")).toContainText("On foot");
  expect(walkedZ).toBeLessThan(initialZ);

  await page.keyboard.down("Shift");
  await page.keyboard.down("w");
  await page.waitForTimeout(120);
  await expect(page.getByTestId("player-readout")).toContainText("sprinting");
  await page.keyboard.up("w");
  await page.keyboard.up("Shift");
});

test("claims, drives, and exits the Sunray vehicle", async ({ page }) => {
  await page.goto("/src/index.dev.html");
  const shell = page.locator(".game-shell");

  await page.keyboard.press("e");
  await expect(shell).toHaveAttribute("data-camera-mode", "chase");
  await expect(page.getByTestId("player-readout")).toContainText("Driving Sunray");

  await page.keyboard.down("w");
  await page.waitForTimeout(300);
  await page.keyboard.up("w");
  const speed = Number(await shell.getAttribute("data-vehicle-speed"));
  expect(speed).toBeGreaterThan(0);

  await page.keyboard.press("q");
  await expect(shell).toHaveAttribute("data-camera-mode", "orbit");
  await expect(page.getByTestId("player-readout")).toContainText("On foot");
});

test("renders Vesper Key city life density targets", async ({ page }) => {
  await page.goto("/src/index.dev.html");
  const shell = page.locator(".game-shell");

  await expect(shell).toHaveAttribute("data-traffic-count", "12");
  await expect(shell).toHaveAttribute("data-pedestrian-count", "20");
  await expect(page.getByTestId("city-readout")).toContainText(
    "12 traffic / 20 pedestrians"
  );
});

test("completes the Delivery Run with Heat pursuit and safehouse reward", async ({
  page
}) => {
  await page.goto("/src/index.dev.html");
  const shell = page.locator(".game-shell");

  await page.keyboard.press("m");
  await expect(shell).toHaveAttribute("data-mission-stage", "started");

  await page.keyboard.press("e");
  await page.keyboard.press("p");
  await expect(shell).toHaveAttribute("data-mission-stage", "package-collected");
  await expect(shell).toHaveAttribute("data-heat-level", "2");
  await expect(shell).toHaveAttribute("data-pursuit", "active");

  await page.keyboard.press("o");
  await expect(shell).toHaveAttribute("data-mission-stage", "delivered");
  await page.keyboard.press("h");
  await expect(shell).toHaveAttribute("data-pursuit", "clear");

  await page.keyboard.press("r");
  await expect(shell).toHaveAttribute("data-mission-stage", "complete");
  await expect(shell).toHaveAttribute("data-safehouse-upgrade", "true");
  await expect(shell).toHaveAttribute("data-player-vehicle-count", "2");
  await expect(page.getByTestId("objective")).toContainText("Delivery Run complete");
});

test("soft resets a failed Delivery Run to the safehouse", async ({ page }) => {
  await page.goto("/src/index.dev.html");
  const shell = page.locator(".game-shell");

  await page.keyboard.press("m");
  await page.keyboard.press("e");
  await page.keyboard.press("p");
  await page.keyboard.press("f");

  await expect(shell).toHaveAttribute("data-mission-stage", "failed");
  await expect(shell).toHaveAttribute("data-vehicle", "none");
  await expect(shell).toHaveAttribute("data-heat-level", "0");
});

import {writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {randomUUID} from 'node:crypto';
test.afterEach(async({page})=>{
  const counters=await page.evaluate(()=>(globalThis as any).__coverage__);
  if(counters) writeFileSync(join(process.env.KATA_COVERAGE_DIR!,'browser-'+randomUUID()+'.json'),JSON.stringify(counters));
});

test("camera drag redirects movement while hover leaves the heading unchanged", async ({page}) => {
  await page.goto("/src/index.dev.html");
  const shell=page.locator(".game-shell");
  const canvas=page.getByTestId("game-canvas");
  const position=async()=>({x:Number(await shell.getAttribute("data-player-x")),z:Number(await shell.getAttribute("data-player-z"))});
  await expect(shell).toHaveAttribute("data-rapier","ready");
  await canvas.dispatchEvent("pointermove",{buttons:0,movementX:196});

  const start=await position();
  await page.keyboard.down("ArrowDown");
  await expect.poll(async()=>(await position()).z).toBeGreaterThan(start.z+0.2);
  await page.keyboard.up("ArrowDown");
  expect((await position()).x).toBeGreaterThan(start.x+0.1);

  await canvas.dispatchEvent("pointermove",{buttons:1,movementX:196});
  let before=await position();
  await page.keyboard.down("ArrowLeft");
  await expect.poll(async()=>(await position()).x).toBeLessThan(before.x-0.2);
  await page.keyboard.up("ArrowLeft");
  expect(Math.abs((await position()).z-before.z)).toBeLessThan(0.12);
  before=await position();
  await page.keyboard.down("ArrowRight");
  await expect.poll(async()=>(await position()).x).toBeGreaterThan(before.x+0.2);
  await page.keyboard.up("ArrowRight");
});
