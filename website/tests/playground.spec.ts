import { expect, test } from "@playwright/test";

for (const lang of ["en", "ru"]) {
  test(`${lang}: the JSON preview works offline and keeps input out of storage`, async ({ page, context }) => {
    await page.goto(`./#/${lang}/sanitizer?s=playground`);
    const lab = page.locator("#playground");
    const input = lab.getByRole("textbox");
    const llm = lab.locator('[data-output="llm"] pre');
    const telegram = lab.locator('[data-output="telegram"] pre');
    await expect(input).toHaveAccessibleName(lang === "ru" ? "Входной JSON" : "Input JSON");
    await expect(telegram).toContainText("- owner = o*****@example.org");
    await expect(llm).toContainText("Timeout from 192.0.x.x");
    await expect(telegram).not.toContainText("Timeout from");

    // Include worker requests and GETs with query strings, even while offline.
    const requests: string[] = [];
    context.on("request", (request) => requests.push(request.url()));
    await context.setOffline(true);
    const sentinel = "browser-only-demo-value";
    await input.fill(JSON.stringify({
      status: "resolved",
      labels: { alertname: "DbRecovered", namespace: "shop" },
      annotations: { password: sentinel, owner: "night@example.org", summary: "OK" },
      recent_logs: ["Connected to 203.0.113.21"],
    }));
    await expect(telegram).toContainText("✅ [RESOLVED] DbRecovered");
    await expect(telegram).toContainText("- password = [REDACTED_SECRET]");
    await expect(llm).toContainText("password: [REDACTED_SECRET]");
    await expect(llm).toContainText("Connected to 203.0.x.x");
    await expect(telegram).not.toContainText("Connected to");
    for (const card of [llm, telegram]) {
      await expect(card).toContainText("n*****@example.org");
      await expect(card).not.toContainText(sentinel);
    }

    await input.fill(JSON.stringify([{
      kind: "Secret", data: { a: sentinel }, comment: "<img src='test'>", ip: "2001:db8::1",
    }]));
    for (const card of [llm, telegram]) {
      await expect(card).toContainText("[REDACTED_SECRET_DATA]");
      expect(JSON.parse(await card.innerText())).toEqual([{
        kind: "Secret", data: "[REDACTED_SECRET_DATA]", comment: "<img src='test'>", ip: "2001:db8:x:x",
      }]);
    }
    expect(requests).toEqual([]);
    expect(await page.evaluate(() =>
      location.href + JSON.stringify([localStorage, sessionStorage, history.state]) + document.cookie,
    )).not.toContain(sentinel);
    await context.setOffline(false);
    await page.reload();
    await expect(input).toHaveValue(/SlowDB/);
    await expect(input).not.toHaveValue(new RegExp(sentinel));
  });
}

test("errors clear previous results and the example can be restored", async ({ page }) => {
  await page.goto("./#/en/sanitizer?s=playground");
  const lab = page.locator("#playground");
  const input = lab.getByRole("textbox");
  const status = lab.getByRole("status");
  await expect(lab.locator("pre")).toHaveCount(2);
  await input.fill('{\n  "token": invalid-sample}');
  await expect(status).toHaveText("Check the JSON syntax. Line 2.");
  await expect(input).toHaveAttribute("aria-invalid", "true");
  await expect(lab.locator("pre")).toHaveCount(0);
  await input.fill("[".repeat(21) + "0" + "]".repeat(21));
  await expect(status).toContainText("20 nesting levels");
  await input.fill(JSON.stringify("я".repeat(32768)));
  await expect(status).toContainText("64 KiB");
  await lab.getByRole("button", { name: "Clear" }).click();
  await expect(input).toHaveValue("");
  await expect(lab.locator("pre")).toHaveCount(0);
  await lab.getByRole("button", { name: "Example" }).click();
  await expect(lab.locator("pre")).toHaveCount(2);
});
