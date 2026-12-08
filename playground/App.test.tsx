import { expect, open, test } from "nsh/test";

test("presses the Rust counter", async () => {
  const app = await open("./App.tsx");
  expect(app.texts()).toContain("Pressed 0 times");
  await app.press("Pressed 0 times");
  await app.press("Pressed 1 times");
  expect(app.texts()).toContain("Pressed 2 times");
});
