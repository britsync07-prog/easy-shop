import { expect, test } from "@playwright/test";

const pages = [
  { path: "/privacy", heading: "Privacy Policy", nav: "Privacy Policy" },
  { path: "/terms", heading: "Terms of Service", nav: "Terms of Service" },
  {
    path: "/data-deletion",
    heading: "Data Deletion Instructions",
    nav: "Data Deletion",
  },
] as const;

test("legal pages render with active legal navigation", async ({ page }) => {
  for (const legalPage of pages) {
    await page.goto(legalPage.path);

    await expect(
      page.getByRole("heading", { level: 1, name: legalPage.heading }),
    ).toBeVisible();
    await expect(
      page
        .getByRole("navigation", { name: "Legal navigation" })
        .getByRole("link", { name: legalPage.nav }),
    ).toHaveAttribute("aria-current", "page");
  }
});

test("data-deletion page identifies the working Meta callback path", async ({
  page,
}) => {
  await page.goto("/data-deletion");
  await expect(
    page.getByText("/api/meta/data-deletion", { exact: true }),
  ).toBeVisible();
});
