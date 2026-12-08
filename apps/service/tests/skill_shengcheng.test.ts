import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import assert from "node:assert/strict";
import { shengcheng_token_guanli_skill } from "../src/skill_shengcheng.js";

test("生成通用 SKILL 文件夹和标准 ZIP 包", () => {
  const result = shengcheng_token_guanli_skill("universal");
  assert.equal(result.target, "universal");
  assert.equal(fs.existsSync(result.filePath), true);
  assert.equal(fs.readFileSync(result.filePath).readUInt32LE(0), 0x04034b50);
  const skillFile = path.join(path.dirname(result.filePath), result.folderName, "SKILL.md");
  const skillText = fs.readFileSync(skillFile, "utf8");
  assert.match(skillText, /^---\nname: token-quota-manager/m);
  assert.match(skillText, /token-auto/);
  assert.doesNotMatch(skillText, /Cookie[^\n]*[=:][^\n]+/i);
  assert.equal(fs.existsSync(path.join(path.dirname(result.filePath), result.folderName, "references", "routing-rules.md")), true);
  assert.equal(fs.existsSync(path.join(path.dirname(result.filePath), result.folderName, "references", "platforms.md")), true);
});
