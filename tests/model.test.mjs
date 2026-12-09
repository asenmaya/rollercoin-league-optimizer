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

test("total = mejor moneda (no la suma) y la media nunca la supera", () => {
  const o = { mode: "max", power: 0, p: 30 };
  const best = M.total("GOLD II", o);
  const mean = M.mean("GOLD II", o);
  const coins = Object.keys(win.RC_DATA.rewards["GOLD II"]);
  const each = coins.map((c) => M.calc("GOLD II", c, o)?.usd).filter((u) => u != null);
  assert.equal(best, Math.max(...each));
  assert.ok(mean <= best && mean > 0);
  assert.ok(best < each.reduce((a, b) => a + b, 0), "la suma de todas sería irreal");
});
