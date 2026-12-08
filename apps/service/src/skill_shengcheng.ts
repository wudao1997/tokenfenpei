import fs from "node:fs";
import path from "node:path";
import { SKILL_DAOCHU_MULU, SKILL_MUBAN_MULU } from "./lujing.js";

export type SkillMubiao = "openclaw" | "hermes" | "universal";

const MUBIAO_MINGCHENG: Record<SkillMubiao, string> = {
  openclaw: "OpenClaw",
  hermes: "Hermes",
  universal: "OpenClaw 与 Hermes 通用",
};

function queren_mubiao(target: string): asserts target is SkillMubiao {
  if (!Object.hasOwn(MUBIAO_MINGCHENG, target)) throw new Error("不支持的 SKILL 目标类型");
}

function queren_daochu_lujing(target: string) {
  const root = path.resolve(SKILL_DAOCHU_MULU);
  const resolved = path.resolve(target);
  if (resolved !== root && !resolved.startsWith(`${root}${path.sep}`)) throw new Error("SKILL 导出路径越界");
  return resolved;
}

function lieshu_wenjian(directory: string, base = directory): Array<{ name: string; data: Buffer }> {
  const files: Array<{ name: string; data: Buffer }> = [];
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) files.push(...lieshu_wenjian(fullPath, base));
    else files.push({ name: path.relative(base, fullPath).replaceAll(path.sep, "/"), data: fs.readFileSync(fullPath) });
  }
  return files;
}

function fuzhi_muban_mulu(source: string, destination: string) {
  fs.mkdirSync(destination, { recursive: true });
  for (const entry of fs.readdirSync(source, { withFileTypes: true })) {
    const sourcePath = path.join(source, entry.name);
    const destinationPath = path.join(destination, entry.name);
    if (entry.isDirectory()) fuzhi_muban_mulu(sourcePath, destinationPath);
    else fs.writeFileSync(destinationPath, fs.readFileSync(sourcePath));
  }
}

let crcTable: Uint32Array | null = null;
function crc32(data: Buffer) {
  if (!crcTable) {
    crcTable = new Uint32Array(256);
    for (let n = 0; n < 256; n += 1) {
      let value = n;
      for (let bit = 0; bit < 8; bit += 1) value = (value & 1) ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
      crcTable[n] = value >>> 0;
    }
  }
  let value = 0xffffffff;
  for (const byte of data) value = crcTable[(value ^ byte) & 0xff]! ^ (value >>> 8);
  return (value ^ 0xffffffff) >>> 0;
}

// 使用 ZIP Store 格式打包，避免引入额外依赖；SKILL 文本体积小，不压缩更利于兼容。
function chuangjian_zip(files: Array<{ name: string; data: Buffer }>) {
  const localParts: Buffer[] = [];
  const centralParts: Buffer[] = [];
  let offset = 0;
  for (const file of files) {
    const name = Buffer.from(file.name, "utf8");
    const checksum = crc32(file.data);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0); local.writeUInt16LE(20, 4); local.writeUInt16LE(0x0800, 6);
    local.writeUInt16LE(0, 8); local.writeUInt32LE(checksum, 14);
    local.writeUInt32LE(file.data.length, 18); local.writeUInt32LE(file.data.length, 22); local.writeUInt16LE(name.length, 26);
    localParts.push(local, name, file.data);

    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0); central.writeUInt16LE(20, 4); central.writeUInt16LE(20, 6);
    central.writeUInt16LE(0x0800, 8); central.writeUInt16LE(0, 10); central.writeUInt32LE(checksum, 16);
    central.writeUInt32LE(file.data.length, 20); central.writeUInt32LE(file.data.length, 24); central.writeUInt16LE(name.length, 28);
    central.writeUInt32LE(offset, 42);
    centralParts.push(central, name);
    offset += local.length + name.length + file.data.length;
  }
  const centralDirectory = Buffer.concat(centralParts);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(files.length, 8); end.writeUInt16LE(files.length, 10);
  end.writeUInt32LE(centralDirectory.length, 12); end.writeUInt32LE(offset, 16);
  return Buffer.concat([...localParts, centralDirectory, end]);
}

export function shengcheng_token_guanli_skill(targetInput: string) {
  queren_mubiao(targetInput);
  if (!fs.existsSync(path.join(SKILL_MUBAN_MULU, "SKILL.md"))) throw new Error("SKILL 模板不存在，请重新构建软件");
  fs.mkdirSync(SKILL_DAOCHU_MULU, { recursive: true });
  const folderName = `token-quota-manager-${targetInput}`;
  const outputDirectory = queren_daochu_lujing(path.join(SKILL_DAOCHU_MULU, folderName));
  fs.rmSync(outputDirectory, { recursive: true, force: true });
  fuzhi_muban_mulu(SKILL_MUBAN_MULU, outputDirectory);
  const zipName = `${folderName}.zip`;
  const zipPath = queren_daochu_lujing(path.join(SKILL_DAOCHU_MULU, zipName));
  const files = lieshu_wenjian(outputDirectory).map((file) => ({ ...file, name: `token-quota-manager/${file.name}` }));
  fs.writeFileSync(zipPath, chuangjian_zip(files));
  return {
    target: targetInput,
    targetName: MUBIAO_MINGCHENG[targetInput],
    folderName,
    fileName: zipName,
    filePath: zipPath,
    bytes: fs.statSync(zipPath).size,
    generatedAt: new Date().toISOString(),
    downloadUrl: `/api/v1/skills/download/${encodeURIComponent(zipName)}`,
  };
}

export function huoqu_skill_daochu_wenjian(fileName: string) {
  if (!/^token-quota-manager-(?:openclaw|hermes|universal)\.zip$/.test(fileName)) throw new Error("SKILL 文件名不安全");
  const filePath = queren_daochu_lujing(path.join(SKILL_DAOCHU_MULU, fileName));
  if (!fs.existsSync(filePath)) throw new Error("SKILL 文件尚未生成");
  return filePath;
}

export function chaxun_skill_shengcheng_nengli() {
  return { targets: Object.entries(MUBIAO_MINGCHENG).map(([id, name]) => ({ id, name })), skillName: "token-quota-manager" };
}
