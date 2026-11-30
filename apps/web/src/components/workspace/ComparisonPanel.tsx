'use client';

import { useState } from 'react';
import type { RegularResult } from '@/lib/localRegularResults';
import {
  compareWorkspaceItems,
  GROUP_NAMES,
  toggleWorkspaceGroup,
  WORKSPACE_GROUPS,
} from '@/lib/workspaceState';
import { ComparisonResults } from './ComparisonResults';
import { FilterSelect } from './FilterSelect';
import { ui } from './ui';

interface Props {
  selected: RegularResult[];
  onRemove: (id: string) => void;
  onClear: () => void;
  onExplore: () => void;
}

export function ComparisonPanel({
  selected,
  onRemove,
  onClear,
  onExplore,
}: Props) {
  const [groups, setGroups] = useState<string[]>([]);
  const [sort, setSort] = useState('added');
  const rows = compareWorkspaceItems(selected, groups, sort);

  return (
    <section className={ui('compare')} aria-labelledby="compare-title">
      <div className={ui('section-top', 'compare-top')}>
        <h2 id="compare-title">
          경쟁률 모아보기{' '}
          <span
            className={ui('count')}
            aria-live="polite"
            aria-label={`${selected.length}개 선택`}
          >
            {selected.length}
          </span>
        </h2>
        <div className={ui('compare-actions')}>
          <span className={ui('data-check')}>샘플 데이터</span>
          <button
            type="button"
            className={ui('quiet')}
            disabled={!selected.length}
            onClick={() => {
              setGroups([]);
              onClear();
            }}
          >
            전체 비우기
          </button>
        </div>
      </div>
      <div className={ui('toolbar')}>
        <div
          className={ui('tabs')}
          role="group"
          aria-label="선택 목록 모집군 필터"
        >
          <button
            type="button"
            className={ui('tab', !groups.length && 'active')}
            data-group=""
            aria-pressed={!groups.length}
            onClick={() => setGroups([])}
          >
            전체
          </button>
          <span className={ui('tab-divider')} aria-hidden="true" />
          {WORKSPACE_GROUPS.map((group, index) => {
            const count = selected.filter((row) => row.group === group).length;
            return (
              <button
                type="button"
                key={group}
                data-group={group}
                aria-label={`${GROUP_NAMES[group]} ${count}개`}
                aria-pressed={groups.includes(group)}
                className={ui(
                  'tab',
                  `group-${index}`,
                  groups.includes(group) && 'active',
                  !count && 'zero',
                )}
                onClick={() =>
                  setGroups((previous) => toggleWorkspaceGroup(previous, group))
                }
              >
                {GROUP_NAMES[group]?.[0] ?? group}
                <span className={ui('group-count')}>{count}</span>
              </button>
            );
          })}
        </div>
        <FilterSelect
          label="모아보기 정렬"
          align="end"
          value={sort}
          onChange={setSort}
          options={[
            { value: 'added', label: '추가한 순' },
            { value: 'group', label: '모집군 순' },
            { value: 'low', label: '경쟁률 낮은 순' },
            { value: 'high', label: '경쟁률 높은 순' },
          ]}
        />
      </div>
      <ComparisonResults rows={rows} onRemove={onRemove} />
      {!selected.length ? (
        <div className={ui('empty')}>
          <h3>어떤 대학을 고민하고 있나요?</h3>
          <p>
            탐색에서 모집단위를 추가하면 경쟁률을 비교할 수 있어요.
            <br />
            다른 대학을 검색해도 모아둔 항목은 유지됩니다.
          </p>
          <button
            type="button"
            className={ui('mobile-empty-action')}
            onClick={onExplore}
          >
            모집단위 찾아보기
          </button>
        </div>
      ) : !rows.length ? (
        <div className={ui('empty')}>
          <h3>이 모집군에는 담은 항목이 없어요</h3>
          <p>전체 필터에서 다른 모집군을 확인하세요.</p>
        </div>
      ) : null}
      <footer className="w-full text-center select-none">
        <p className="font-mono text-sm text-muted">
          <span className="sm:hidden">© 2026 너의 대학은.</span>
          <span className="hidden sm:inline">
            CRAFTED BY TWO PEAR · © 2026 너의 대학은. All rights reserved.
          </span>
        </p>
      </footer>
    </section>
  );
}
