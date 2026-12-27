import { expect, test } from "@playwright/test";

for (const example of [
  {
    route: "en/examples?s=cascade",
    target: ".ig-group .clock",
    pause: "Pause animation",
    resume: "Resume animation",
    replay: "Replay from the start",
  },
  {
    route: "ru/logs?s=prompt",
    target: ".ig-logs .cursor",
    pause: "Приостановить анимацию",
    resume: "Продолжить анимацию",
    replay: "Показать сначала",
  },
]) {
  test(`${example.route} keeps its position on pause and restarts on replay`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.goto(`./#/${example.route}`);
    const figure = page.locator(".motion");
    const animation = page.locator(example.target);
    const time = () =>
      animation.evaluate((el) => Number(el.getAnimations()[0].currentTime));
    await figure.scrollIntoViewIfNeeded();
    await expect.poll(time).toBeGreaterThan(100);
    await figure.getByRole("button", { name: example.pause }).click();
    await expect(animation).toHaveCSS("animation-play-state", "paused");
    const paused = await time();
    expect(paused).toBeGreaterThan(100);
    await figure.getByRole("button", { name: example.resume }).click();
    await expect.poll(time).toBeGreaterThan(paused);

    const original = await animation.elementHandle();
    await figure.getByRole("button", { name: example.replay }).click();
    await expect(animation).toHaveCSS("animation-play-state", "running");
    expect(await original.evaluate((node) => node.isConnected)).toBe(false);
  });

  test(`${example.route} shows the full result with reduced motion`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(`./#/${example.route}`);
    const figure = page.locator(".motion");
    await expect(figure.getByRole("img")).toHaveAccessibleName(/.+/);
    await expect(figure.getByRole("button")).toHaveCount(0);
    const output = figure.locator(".ig-output");
    await output.scrollIntoViewIfNeeded();
    await expect(figure.locator(".count-3, .clock")).toHaveCSS("opacity", "1");
    expect(await figure.evaluate((el) => el.getAnimations({ subtree: true }).length)).toBe(0);

    // The output moves below the input on small screens. It must stay in the frame.
    const fits = await output.evaluate((el) => {
      const frame = el.closest(".motion-picture")!.getBoundingClientRect();
      const rect = el.getBoundingClientRect();
      return rect.top >= frame.top && rect.bottom <= frame.bottom &&
        rect.left >= frame.left && rect.right <= frame.right;
    });
    expect(fits).toBe(true);
  });
}
