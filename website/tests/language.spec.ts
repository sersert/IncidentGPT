import { expect, test, type Page } from "@playwright/test";

async function expectHome(page: Page, language: "en" | "ru") {
  await expect(page.locator("html")).toHaveAttribute("lang", language);
  await expect(page).toHaveTitle(
    language === "ru"
      ? "Документация IncidentGPT"
      : "IncidentGPT documentation",
  );
  await expect(
    page.getByRole("link", {
      name: language === "ru" ? "Запустить локально" : "Try it locally",
      exact: true,
    }),
  ).toHaveAttribute("href", `#/${language}/quickstart`);
}

for (const [locale, language] of [
  ["ru", "ru"],
  ["ru-KZ", "ru"],
  ["en-US", "en"],
  ["fr-FR", "en"],
  ["rup", "en"],
] as const) {
  test.describe(`browser locale ${locale}`, () => {
    test.use({ locale });

    test("detects the language without saving it as a preference", async ({
      page,
    }) => {
      await page.goto("./");
      await expectHome(page, language);
      expect(
        await page.evaluate(() =>
          localStorage.getItem("incidentgpt-docs-language"),
        ),
      ).toBeNull();
    });
  });
}

test.describe("language preferences", () => {
  test.use({ locale: "ru-RU" });

  test("a shared link and a cached visit do not change the default", async ({
    page,
  }) => {
    await page.addInitScript(() =>
      localStorage.setItem("incidentgpt-language", "en"),
    );
    await page.goto("./#/en/installation?s=images");
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.locator("#images")).toBeInViewport();
    await page.evaluate(() => {
      location.hash = "";
    });
    await expectHome(page, "ru");
    await page.reload();
    await expectHome(page, "ru");
  });

  test("the switcher keeps the section and saves the choice across visits", async ({
    page,
    isMobile,
  }) => {
    await page.goto("./#/installation?s=images");
    await expect(page.locator("html")).toHaveAttribute("lang", "ru");
    if (isMobile)
      await page.getByRole("button", { name: "Открыть меню" }).click();
    const controls = isMobile
      ? page.getByRole("dialog")
      : page.locator(".header-tools");
    const english = controls.getByRole("button", { name: "EN", exact: true });
    await english.click();
    await expect(english).toHaveAttribute("aria-pressed", "true");
    await expect(page).toHaveURL(/#\/en\/installation\?s=images$/);
    if (isMobile) await page.keyboard.press("Escape");
    await expect(page.locator("#images")).toBeInViewport();

    await page.goto("./#/ru/quickstart");
    await expect(page.locator("html")).toHaveAttribute("lang", "ru");
    await page.goto("./");
    await expectHome(page, "en");
    await page.reload();
    await expectHome(page, "en");
  });

  test("uses the browser language when storage is blocked", async ({
    page,
  }) => {
    await page.addInitScript(() => {
      Object.defineProperty(window, "localStorage", {
        get() {
          throw new DOMException("Storage disabled", "SecurityError");
        },
      });
    });
    await page.goto("./");
    await expectHome(page, "ru");
    await page.goto("./#/en");
    await expectHome(page, "en");
  });
});
