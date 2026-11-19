/** Date → yyyy-MM-dd（瀏覽器當地時間） */
export function toDateString(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** 瀏覽器當地時間的今天 yyyy-MM-dd */
export function todayString(): string {
  return toDateString(new Date());
}
