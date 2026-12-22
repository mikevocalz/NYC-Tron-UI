import {expect,test} from "playwright/test";

// fixtures/control-density.tsx: Button, IconButton and a German-labelled
// PrecisionScrubber, all asking for a 48 pt target inside a 280 pt column.
test.beforeEach(async({page})=>{await page.goto("/control-density");});

test("every control keeps a 48 pt target in a narrow column",async({page})=>{
  for(const control of [
    page.getByRole("button",{name:"Save document"}),
    page.getByRole("button",{name:"Save",exact:true}),
    page.getByRole("button",{name:"Deckkraft verringern"}),
    page.getByRole("button",{name:"Deckkraft erhöhen"}),
    page.getByRole("slider",{name:"Deckkraft der ausgewählten Ebene"}),
  ]){
    await expect(control).toBeVisible();
    const box=await control.boundingBox();
    expect(box.width).toBeGreaterThanOrEqual(48);
    expect(box.height).toBeGreaterThanOrEqual(48);
  }
});

test("the long German label wraps inside the column instead of overflowing it",async({page})=>{
  const label=page.getByText("Deckkraft der ausgewählten Ebene",{exact:true});
  const slider=page.getByRole("slider",{name:"Deckkraft der ausgewählten Ebene"});
  const labelBox=await label.boundingBox(),sliderBox=await slider.boundingBox();
  expect(labelBox.x).toBeGreaterThanOrEqual(16);
  expect(labelBox.x+labelBox.width).toBeLessThanOrEqual(16+280);
  expect(sliderBox.x+sliderBox.width).toBeLessThanOrEqual(16+280);
});

test("the dense controls still commit once per press",async({page})=>{
  const result=page.getByTestId("density-result");
  await expect(result).toHaveText("37% · 0 commits");
  await page.getByRole("button",{name:"Deckkraft erhöhen"}).click();
  await expect(result).toHaveText("38% · 1 commits");
  await page.getByRole("button",{name:"Save",exact:true}).click();
  await expect(result).toHaveText("38% · 2 commits");
});
