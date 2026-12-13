import test from "node:test";
import assert from "node:assert/strict";
import { execute } from "./engine.mjs";
test("contact pipeline", async () =>
  assert.equal(
    await execute({
      input: "b@foo.com a@foo.com b@foo.com",
      steps: [
        "Extract emails",
        "Remove duplicates",
        "Sort lines",
        "Bullet list",
      ],
    }),
    "• a@foo.com\n• b@foo.com",
  ));
test("empty extraction", () =>
  assert.rejects(
    execute({ input: "hello", steps: ["Extract emails"] }),
    /No results/,
  ));
test("summary keeps sentence order", async () =>
  assert.equal(
    await execute({
      input: "Hi. Welcome team. Welcome team meeting.",
      steps: ["Summarize"],
    }),
    "Welcome team.\nWelcome team meeting.",
  ));
