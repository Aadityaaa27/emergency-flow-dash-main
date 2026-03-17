import { test, expect } from "@playwright/test";

const baseUrl = "http://localhost:5173";

test.describe("LifeLink quick functional smoke", () => {
  test("landing page navigation buttons work", async ({ page }) => {
    await page.goto(`${baseUrl}/`);

    await expect(page.getByRole("heading", { name: "The Golden Hour, Optimized." })).toBeVisible();

    await page.getByRole("button", { name: "View Dashboard" }).click();
    await expect(page).toHaveURL(/\/dashboard$/);

    await page.goto(`${baseUrl}/`);
    await page.getByRole("button", { name: "Report Emergency" }).first().click();
    await expect(page).toHaveURL(/\/ambulance$/);
  });

  test("ambulance flow validates form and returns hospital results", async ({ page }) => {
    await page.goto(`${baseUrl}/ambulance`);

    await page.getByRole("button", { name: "Find Best Hospital" }).click();
    await expect(page.getByText("Please complete all emergency details before searching")).toBeVisible();

    await page.getByPlaceholder("e.g., Multiple fractures, unconscious").fill("Unconscious, probable internal bleeding");

    await page.getByRole("combobox").nth(0).click();
    await page.getByRole("option", { name: "O-" }).click();

    await page.getByRole("combobox").nth(1).click();
    await page.getByRole("option", { name: "Critical" }).click();

    await page.getByPlaceholder("GPS coordinates or address").fill("MG Road Junction");
    await page.getByRole("button", { name: "Find Best Hospital" }).click();

    await expect(page.getByText("City General Hospital")).toBeVisible();

    await page.getByRole("button", { name: "Navigate" }).first().click();
    await expect(page.getByText("Navigation started to City General Hospital")).toBeVisible();
  });

  test("hospital request actions update queue", async ({ page }) => {
    await page.goto(`${baseUrl}/hospital`);

    await expect(page.getByText("3 pending")).toBeVisible();
    await page.getByRole("button", { name: "Accept Patient" }).first().click();
    await expect(page.getByText("EM-2847 accepted. Team notified.")).toBeVisible();
    await expect(page.getByText("2 pending")).toBeVisible();

    await page.getByRole("button", { name: "Decline" }).first().click();
    await expect(page.getByText("rerouted")).toBeVisible();
    await expect(page.getByText("1 pending")).toBeVisible();
  });

  test("blood bank actions trigger inventory operations", async ({ page }) => {
    await page.goto(`${baseUrl}/blood-bank`);

    await page.getByRole("button", { name: "Send Emergency Blood Request" }).click();
    await expect(page.getByText("Emergency dispatch created")).toBeVisible();

    const requestUnitsButton = page.getByRole("button", { name: "Request Units" }).first();
    await requestUnitsButton.click();
    await expect(page.getByText("Additional units requested")).toBeVisible();
  });
});
