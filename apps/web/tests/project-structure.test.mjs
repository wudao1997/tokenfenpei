import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import test from "node:test";

test("管理页已经替换初始化占位内容", async () => {
  const [page, app, overview, platformCredential, applicationAccess, packageJson] = await Promise.all([
    readFile(new URL("../index.html", import.meta.url), "utf8"),
    readFile(new URL("../src/App.vue", import.meta.url), "utf8"),
    readFile(new URL("../src/components/ZonglanYibiaopan.vue", import.meta.url), "utf8"),
    readFile(new URL("../src/components/PingtaiMiyao.vue", import.meta.url), "utf8"),
    readFile(new URL("../src/components/YingyongJieru.vue", import.meta.url), "utf8"),
    readFile(new URL("../package.json", import.meta.url), "utf8"),
  ]);
  assert.match(page, /模型额度管家/);
  assert.match(overview, /免费额度耗尽/);
  assert.match(platformCredential, /Windows DPAPI 加密保存/);
  assert.match(applicationAccess, /应用调用密钥（仅显示一次）/);
  assert.doesNotMatch(app, /codex-preview|SkeletonPreview/);
  assert.match(packageJson, /"vue"/);
  await assert.rejects(access(new URL("../app/_sites-preview/SkeletonPreview.tsx", import.meta.url)));
});
