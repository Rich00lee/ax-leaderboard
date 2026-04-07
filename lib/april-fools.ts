// 만우절 이스터에그 — 4/1 KST에만 활성화, 하루 지나면 자동 비활성
export function isAprilFools(): boolean {
  const now = new Date();
  const kstOffset = 9 * 60 * 60 * 1000;
  const kstNow = new Date(now.getTime() + kstOffset);
  return kstNow.getUTCMonth() === 3 && kstNow.getUTCDate() === 1;
}
