import { expect, test } from "@playwright/test";

test("guides and tables work without RegExp lookbehind", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.addInitScript(() => {
    window.RegExp = new Proxy(RegExp, {
      construct(target, args) {
        const pattern = String(args[0]);
        if (pattern.includes("(?<=") || pattern.includes("(?<!")) {
          throw new SyntaxError("Lookbehind is unavailable");
        }
        return Reflect.construct(target, args) as RegExp;
      },
    });
  });

  await page.goto("./#/ru/runbooks?s=kubepodcrashlooping");
  const heading = page.locator("#kubepodcrashlooping h2");
  await expect(heading).toHaveText("KubePodCrashLooping");
  await expect(heading.locator("wbr")).toHaveCount(3);
  await page.goto("./#/en/sanitizer?s=sanitizer-example");
  await expect(page.locator("#sanitizer-example table").first()).toBeAttached();
  expect(errors).toEqual([]);
});

for (const lang of ["en", "ru"]) {
  test(`${lang}: release values, custom sessions and Secret instructions`, async ({ page }) => {
    await page.goto(`./#/${lang}/configuration?s=generator`);
    const generator = page.locator("#generator");
    const yaml = generator.locator("pre");
    const auth = generator.getByRole("combobox");
    const column = lang === "en" ? "Helm chart default" : "По умолчанию в Helm-чарте";
    await expect(page.locator(".env-table").getByText(column)).toHaveCount(3);
    await expect(yaml).toContainText("ghcr.io/sersert/incidentgpt-ui");
    await expect(yaml).toContainText('tag: "0.2.0"');
    await expect(yaml).toContainText("authMode: basic");
    await expect(auth).toBeDisabled();

    await generator.locator("summary").click();
    await expect(generator.locator("details")).toContainText("htpasswd");
    const version = generator.locator('input[value="0.2.0"]');
    await version.fill("build-123");
    await auth.selectOption("session");
    await expect(yaml).toContainText("authMode: session");
    await expect(generator.locator("details")).not.toContainText("htpasswd");
    await generator.locator('input[value="build-123"]').fill("0.2.0");
    await expect(auth).toBeDisabled();
    await expect(yaml).toContainText("existingSecret: incidentgpt-ui-auth");
    await generator.locator("details a").click();
    await expect(page).toHaveURL(new RegExp(`#/${lang}/installation\\?s=secrets$`));
    await expect(page.locator("#secrets")).toContainText("existingSecret");
    await expect(page.locator("#images a").first()).toHaveAttribute(
      "href", `#/${lang}/configuration?s=generator`,
    );
    await expect(page.locator("#images a").last()).toHaveAttribute(
      "href", `#/${lang}/installation?s=secrets`,
    );
  });
}
