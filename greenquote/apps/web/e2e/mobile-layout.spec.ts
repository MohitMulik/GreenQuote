import { test, expect, type Page } from "@playwright/test";

/**
 * Mobile layout guard: every page must fit a 360px-wide phone without sideways scrolling.
 * Works with or without a live backend (protected pages only need a session cookie to pass
 * middleware; if the API is unreachable the pages render their fallback states).
 */
test.use({ viewport: { width: 360, height: 780 }, isMobile: true, hasTouch: true });

async function expectNoHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(() => {
    const doc = document.documentElement;
    const offenders: string[] = [];
    if (doc.scrollWidth > window.innerWidth + 1) {
      for (const el of Array.from(document.body.querySelectorAll<HTMLElement>("*"))) {
        const rect = el.getBoundingClientRect();
        // Ignore content inside deliberate horizontal scrollers (tables, tab strips).
        let scroller: HTMLElement | null = el.parentElement;
        let insideScroller = false;
        while (scroller) {
          const style = getComputedStyle(scroller);
          if (style.overflowX === "auto" || style.overflowX === "scroll") {
            insideScroller = true;
            break;
          }
          scroller = scroller.parentElement;
        }
        if (!insideScroller && rect.right > window.innerWidth + 1 && rect.width > 0) {
          offenders.push(`${el.tagName.toLowerCase()}.${String(el.className).slice(0, 80)} (right=${Math.round(rect.right)})`);
        }
        if (offenders.length >= 5) break;
      }
    }
    return { scrollWidth: doc.scrollWidth, innerWidth: window.innerWidth, offenders };
  });
  expect(overflow.scrollWidth, `Horizontal overflow. Offenders: ${overflow.offenders.join(" | ")}`).toBeLessThanOrEqual(
    overflow.innerWidth + 1
  );
}

const publicPages = ["/", "/contractor/login", "/contractor/onboarding", "/quote/demo-token"];
const installerPages = ["/contractor/pipeline", "/contractor/quote/new", "/contractor/quote/import", "/contractor/milestones/ln_demo"];
const staffPages = ["/admin/review-queue", "/admin/analytics", "/lender/dashboard"];

test.describe("Mobile layout (360px)", () => {
  for (const path of publicPages) {
    test(`public ${path} fits the screen`, async ({ page }) => {
      await page.goto(path);
      await page.waitForLoadState("load");
      await page.waitForTimeout(1500); // let client-side data fetching settle
      await expectNoHorizontalOverflow(page);
    });
  }

  for (const path of [...installerPages, ...staffPages]) {
    test(`portal ${path} fits the screen`, async ({ page, context, baseURL }) => {
      await context.addCookies([{ name: "gq_access", value: "layout-test-session", url: baseURL ?? "http://localhost:3000" }]);
      await page.goto(path);
      await page.waitForLoadState("load");
      await page.waitForTimeout(1500); // let client-side data fetching settle
      await expectNoHorizontalOverflow(page);
    });
  }

  test("installer portal shows the bottom tab bar on phones", async ({ page, context, baseURL }) => {
    await context.addCookies([{ name: "gq_access", value: "layout-test-session", url: baseURL ?? "http://localhost:3000" }]);
    await page.goto("/contractor/pipeline");
    const tabBar = page.getByRole("navigation", { name: "Installer navigation" }).last();
    await expect(tabBar).toBeVisible();
    await expect(tabBar.getByRole("link", { name: "Pipeline" })).toHaveAttribute("aria-current", "page");
  });
});
