import { expect, test } from "playwright/test";

for (const mode of ["table", "cards"]) {
  test(`DataTable ${mode}: controlled pagination, selection and slots preserve app ownership`, async ({ page }) => {
    await page.goto(`/data-table-controlled?mode=${mode}`);
    const checkbox = name => page.getByRole("checkbox", { name, exact: true });
    const rowNames = () => page.getByRole("button", { name: mode === "table" ? /^(Alpha|Beta)$/ : /Task (Alpha|Beta)/ }).allTextContents();
    await expect(page.getByRole("button", { name: "Previous page" })).toBeDisabled();
    await expect(page.getByText("Page 1 of 2")).toBeVisible();
    const initial = await rowNames();
    expect(initial).toHaveLength(2);
    expect(initial[0]).toContain("Beta");
    await page.getByRole("button", { name: "Sort by Task" }).click();
    await expect(page.getByTestId("sort-state")).toHaveText('[{"id":"name","desc":false}]');
    expect(await rowNames()).toEqual(initial);

    await page.getByRole("textbox", { name: "Search tasks" }).fill("beta");
    await expect(page.getByRole("textbox", { name: "Search tasks" })).toHaveValue("beta");
    await page.getByRole("button", { name: "Filter tasks" }).click();
    await expect(page.getByTestId("filter-state")).toHaveText("on");
    await checkbox("Select Beta").focus();
    await page.keyboard.press("Space");
    await expect(checkbox("Select Beta")).toBeChecked();
    await expect(checkbox("Select page rows")).toHaveAttribute("aria-checked", "mixed");
    await expect(page.getByTestId("row-opened")).toHaveText("none");

    await page.getByRole("button", { name: "Next page" }).click();
    await expect(page.getByText("Page 2 of 2")).toHaveAttribute("aria-live", "polite");
    await expect(page.getByRole("button", { name: "Next page" })).toBeDisabled();
    await expect(checkbox("Select Delta")).toBeDisabled();
    await expect(checkbox("Select Gamma")).not.toBeChecked();
    await expect(page.getByTestId("bulk-ids")).toHaveText("b");

    await checkbox("Select page rows").click();
    await expect(checkbox("Select Gamma")).toBeChecked();
    await expect(checkbox("Select Delta")).not.toBeChecked();
    await expect(page.getByTestId("bulk-ids")).toHaveText("b,g");
    await page.getByRole("button", { name: mode === "table" ? /^Gamma$/ : /Task Gamma/ }).click();
    await expect(page.getByTestId("row-opened")).toHaveText("g");
    await checkbox("Select page rows").click();
    await expect(page.getByTestId("bulk-ids")).toHaveText("b");
    await page.getByRole("button", { name: "Previous page" }).click();
    await expect(checkbox("Select Beta")).toBeChecked();
  });
}
test("a rejected change does not mutate the table's controlled state", async ({ page }) => {
  await page.goto("/data-table-controlled?mode=frozen");
  await page.getByRole("button", { name: "Next page" }).click();
  await expect(page.getByTestId("requested")).toHaveText("page 1");
  await expect(page.getByText("Page 1 of 2")).toBeVisible();
  const selectBeta = page.getByRole("checkbox", { name: "Select Beta", exact: true });
  await selectBeta.click();
  await expect(page.getByTestId("requested")).toHaveText("select");
  await expect(selectBeta).not.toBeChecked();
  await page.getByRole("button", { name: "Sort by Task" }).click();
  await expect(page.getByTestId("requested")).toHaveText("sort");
  await expect(page.getByTestId("sort-state")).toHaveText("[]");
});
test("legacy local sorting remains available and server-only pages are not partially sorted", async ({ page }) => {
  const rows = page.getByRole("button", { name: /^(Alpha|Beta)$/ });
  await page.goto("/data-table-controlled?mode=legacy");
  await expect(rows.first()).toHaveText("Beta");
  await page.getByRole("button", { name: "Sort by Task" }).click();
  await expect(rows.first()).toHaveText("Alpha");
  await expect(page.getByRole("checkbox")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Next page" })).toHaveCount(0);
  await page.goto("/data-table-controlled?mode=paged-only");
  await expect(page.getByRole("button", { name: "Sort by Task" })).toHaveCount(0);
  await expect(rows.first()).toHaveText("Beta");
});
