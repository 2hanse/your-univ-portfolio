import type { RegularResult } from './localRegularResults';
import { regularCompetitionDisplay } from './regularCompetitionDisplay';

export const WORKSPACE_GROUPS = ['GA', 'NA', 'DA'] as const;
export const GROUP_NAMES: Record<string, string> = {
  GA: '가군',
  NA: '나군',
  DA: '다군',
  OTHER: '기타',
};
export function searchTerms(keyword: string): string[] {
  return keyword.trim().split(/\s+/).filter(Boolean);
}
export function toggleWorkspaceGroup(
  groups: string[],
  group: string,
): string[] {
  if (!group) return [];
  const next = groups.includes(group)
    ? groups.filter((value) => value !== group)
    : [...groups, group];
  return WORKSPACE_GROUPS.every((value) => next.includes(value)) ? [] : next;
}
export function addWorkspaceItem(
  items: RegularResult[],
  item: RegularResult,
): RegularResult[] {
  return items.some((value) => value.recordId === item.recordId)
    ? items
    : [...items, item];
}
export function compareWorkspaceItems(
  items: RegularResult[],
  groups: string[],
  sort: string,
): RegularResult[] {
  const order = (group: string) => {
    const index = WORKSPACE_GROUPS.indexOf(
      group as (typeof WORKSPACE_GROUPS)[number],
    );
    return index < 0 ? 3 : index;
  };
  return items
    .filter((item) => !groups.length || groups.includes(item.group))
    .sort((a, b) => {
      if (sort === 'group') return order(a.group) - order(b.group);
      if (sort === 'low' || sort === 'high') {
        // 경쟁률 칸에 보이는 숫자(접수 전 예상값, 접수 후 공표값, 과거 최종값)로 정렬한다.
        const x = regularCompetitionDisplay(a).ratio;
        const y = regularCompetitionDisplay(b).ratio;
        if (x === null && y !== null) return 1;
        if (y === null && x !== null) return -1;
        if (x !== null && y !== null) return sort === 'low' ? x - y : y - x;
      }
      return 0;
    });
}
export const displayRatio = (value: number | null) =>
  value === null ? '정보 없음' : value.toFixed(2);
export const displayNumber = (value: number | null) =>
  value === null ? '-' : value.toLocaleString('ko-KR');
