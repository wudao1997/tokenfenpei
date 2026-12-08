export interface ZonglanEduBiliJilu {
  remainingPercent: number | null;
}

// 总览只对平台明确给出剩余比例的模型计算平均使用率；速率型限免和未知额度不伪造为 0%。
export function jisuan_zonglan_edu_shiyonglv(records: ZonglanEduBiliJilu[]) {
  const measured = records
    .map((item) => item.remainingPercent)
    .filter((value): value is number => typeof value === "number" && Number.isFinite(value))
    .map((value) => Math.min(100, Math.max(0, value)));
  if (!measured.length) return { usagePercent: null, remainingPercent: null, measuredModels: 0 };
  const remainingPercent = measured.reduce((sum, value) => sum + value, 0) / measured.length;
  return {
    usagePercent: Math.round((100 - remainingPercent) * 10) / 10,
    remainingPercent: Math.round(remainingPercent * 10) / 10,
    measuredModels: measured.length,
  };
}

