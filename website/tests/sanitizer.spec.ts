import { expect, test } from "@playwright/test";

for (const lang of ["en", "ru"]) {
  test(`${lang}: compare sanitizer destinations without submitting data`, async ({ page }) => {
    const writes: string[] = [];
    page.on("request", (r) => {
      if (r.method() !== "GET") writes.push(r.url());
    });
    await page.goto(`./#/${lang}/architecture?s=sanitization`);
    await page.locator("#sanitization a").click();
    await expect(page).toHaveURL(new RegExp(`#/${lang}/sanitizer$`));
    const demo = page.locator(".mask-example");
    const result = demo.locator(".mask-panels dl").last();
    const destination = demo.getByRole("combobox");
    await expect(destination).toHaveValue("llm");
    await expect(result).toContainText("o*****@example.org");
    await expect(result).toContainText("192.0.x.x");
    await destination.selectOption("ai-worker");
    await expect(result).toContainText("oncall@example.org");
    await expect(result).toContainText("192.0.2.42");
    await demo.getByRole("button", { name: "full", exact: true }).click();
    await expect(result).toContainText("[REDACTED_IP]");
    await destination.selectOption("telegram");
    await expect(result).toContainText("[REDACTED_IP]");
    for (const policy of ["webhook", "logs", "debug"]) {
      await destination.selectOption(policy);
      await expect(result).toContainText("[REDACTED_IP]");
      await demo.getByRole("button", { name: "none", exact: true }).click();
      await expect(result).toContainText("192.0.x.x");
      await expect(result).toContainText("[REDACTED_SECRET]");
      await demo.getByRole("button", { name: "full", exact: true }).click();
    }
    await demo.locator("summary").click();
    await expect(demo.getByRole("table")).toBeVisible();
    await expect(page.locator('#local a[href$="/check-sanitizer.py"]')).toBeVisible();
    expect(writes).toEqual([]);
  });
}
