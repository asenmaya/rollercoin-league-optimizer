import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { makeModel } from "../src/lib/model.ts";

const win = {};
new Function("window", readFileSync("public/data.js", "utf8"))(win);
const M = makeModel(win.RC_DATA);

test("Gold II BTC a 22.201 Eh/s ≈ $16.33/mes (verificado a mano)", () => {
  const o = { mode: "mine", power: 22.201, p: 30 };
  const v = M.value("GOLD II", "BTC", o);
  assert.ok(Math.abs(v.v - 16.33) < 0.5, String(v.v));
});
test("mi liga con 5.0002 Eh/s es Gold II", () => assert.equal(M.myLeague(5.0002).name, "GOLD II"));
test("historial: cada foto tiene rewards", () => assert.ok(M.HIST.every((h) => h.rewards)));
