// 계산값·미산출은 공표 경쟁률과 구분한다. 미확인 값을 0으로 만들지 않는다.
export function ratioPresentation(
  value: number | null,
  basis?: string | null,
  missing = '정보 없음',
): string {
  if (basis === 'NOT_APPLICABLE_ZERO_QUOTA') return '미산출';
  if (value === null) return missing;
  const label = `${value.toFixed(2)} : 1`;
  return basis === 'CALCULATED_FROM_VERIFIED_COUNTS'
    ? `${label} (계산값)`
    : label;
}
