import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { macApps } from "./apps.ts";

test("the apps page lists the three Mac apps with downloadable releases", () => {
  assert.deepEqual(
    macApps.map((app) => app.name),
    ["Mac一键优化", "文件管家", "分寸"],
  );
  assert.deepEqual(
    macApps.map((app) => app.version),
    ["2.32.0", "0.7.2", "0.5.0"],
  );
  for (const app of macApps) {
    assert.ok(app.features.length >= 4, app.id);
    assert.match(app.download.href, /^https:\/\/github\.com\/yostyang\/.+\/releases\/download\//);
    assert.equal(new Set(app.features.map((feature) => feature.title)).size, app.features.length);
    const iconPath = path.join(process.cwd(), "public", app.icon.src);
    assert.equal(fs.existsSync(iconPath), true, app.icon.src);
    if (app.shot) {
      for (const src of [app.shot.light, app.shot.dark]) {
        assert.equal(fs.existsSync(path.join(process.cwd(), "public", src)), true, src);
      }
    }
  }
  assert.equal(macApps[1]?.shot, undefined);
  assert.equal(macApps[2]?.englishName, "Pane");
});
