// 北半球按月份：3-5 春，6-8 夏，9-11 秋，12/1/2 冬
export function getSeason(date = new Date()) {
  const m = date.getMonth() + 1
  if (m >= 3 && m <= 5) return 'Spring'
  if (m >= 6 && m <= 8) return 'Summer'
  if (m >= 9 && m <= 11) return 'Autumn'
  return 'Winter'
}
