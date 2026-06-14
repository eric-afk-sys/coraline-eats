// Northern hemisphere by month: 3-5 Spring, 6-8 Summer, 9-11 Autumn, 12/1/2 Winter
export function getSeason(date = new Date()) {
  const m = date.getMonth() + 1
  if (m >= 3 && m <= 5) return 'Spring'
  if (m >= 6 && m <= 8) return 'Summer'
  if (m >= 9 && m <= 11) return 'Autumn'
  return 'Winter'
}
