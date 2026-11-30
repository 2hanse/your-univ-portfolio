'use client';
import type { RefObject } from 'react';
import { Plus, Search, X } from 'lucide-react';
import type { RegularResult } from '@/lib/localRegularResults';
import { GROUP_NAMES } from '@/lib/workspaceState';
import { useExploration, type SearchFilters } from './useExploration';
import { ui } from './ui';
import { FilterSelect } from './FilterSelect';
import { LoadingDots } from './LoadingDots';
interface Props {
  filters: SearchFilters;
  setFilters: (value: SearchFilters) => void;
  selected: RegularResult[];
  onAdd: (row: RegularResult) => void;
  onRemove: (id: string) => void;
  inputRef: RefObject<HTMLInputElement | null>;
}
export function ExplorationPanel({
  filters,
  setFilters,
  selected,
  onAdd,
  onRemove,
  inputRef,
}: Props) {
  const {
    rows,
    total,
    hasMore,
    loading,
    error,
    countError,
    moreError,
    options,
    loadMore,
    retryCount,
    retry,
  } = useExploration(filters);
  const hasSearchConditions = Boolean(
    filters.keyword.trim() || filters.region || filters.group,
  );
  const set = (key: Exclude<keyof SearchFilters, 'year'>, value: string) =>
    setFilters({ ...filters, [key]: value });
  return (
    <section className={ui('explore')} aria-label="모집단위 탐색">
      <div className={ui('explore-controls')}>
        <div className={ui('search')}>
          <span>
            <Search size={16} aria-hidden="true" />
          </span>
          <input
            ref={inputRef}
            aria-label="대학 또는 학과 검색"
            placeholder="대학명 또는 학과명을 입력해주세요."
            maxLength={100}
            autoComplete="off"
            value={filters.keyword}
            onChange={(event) => set('keyword', event.target.value)}
          />
          {filters.keyword && (
            <button
              type="button"
              className={ui('search-clear')}
              aria-label="검색어 지우기"
              onClick={() => {
                set('keyword', '');
                inputRef.current?.focus();
              }}
            >
              <X size={16} aria-hidden="true" />
            </button>
          )}
        </div>
        <div className={ui('filters')}>
          <FilterSelect
            label="지역"
            value={filters.region}
            onChange={(value) => set('region', value)}
            options={[
              { value: '', label: '지역 전체' },
              ...options.regions.map((value) => ({ value, label: value })),
            ]}
          />
          <FilterSelect
            label="모집군"
            value={filters.group}
            onChange={(value) => set('group', value)}
            options={[
              { value: '', label: '모집군 전체' },
              ...['GA', 'NA', 'DA', 'OTHER'].map((value) => ({
                value,
                label: GROUP_NAMES[value] ?? '기타',
              })),
            ]}
          />
        </div>
        <div className={ui('result-head')}>
          <span aria-live="polite">
            {loading
              ? '검색 중'
              : total === null
                ? countError
                  ? '전체 건수를 확인하지 못했습니다'
                  : '전체 건수 확인 중'
                : `${filters.year}학년도 · ${total.toLocaleString('ko-KR')}개`}
          </span>
          <button
            type="button"
            className={ui('quiet')}
            onClick={() =>
              setFilters({
                ...filters,
                keyword: '',
                region: '',
                group: '',
              })
            }
          >
            조건 초기화
          </button>
        </div>
      </div>
      <div className={ui('search-results')} aria-busy={loading}>
        {error ? (
          <div className={ui('state')} role="alert">
            데이터를 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.
            <button type="button" className={ui('retry')} onClick={retry}>
              다시 시도
            </button>
          </div>
        ) : (
          <>
            {!rows.length && !loading && (
              <p className={ui('state')}>
                {hasSearchConditions
                  ? '검색 결과가 없습니다. 검색어 또는 조건을 바꿔보세요.'
                  : '현재 제공할 입시결과가 없습니다.'}
              </p>
            )}
            <div role="list" aria-label="모집단위 검색 결과">
              {rows.map((row) => {
                const added = selected.some(
                  (item) => item.recordId === row.recordId,
                );
                return (
                  <article
                    className={ui('result', added && 'is-added')}
                    key={row.recordId}
                    role="listitem"
                  >
                    <p className={ui('school-line')}>
                      <span>{row.university}</span>
                      <span className={ui('search-location')}>
                        {' '}
                        · {row.campus} · {row.region || '지역 정보 없음'}
                      </span>
                    </p>
                    <h3 className={ui('dept')}>{row.unit}</h3>
                    <p className={ui('search-admission')}>
                      {GROUP_NAMES[row.group] ?? '기타'}{' '}
                      <span aria-hidden="true"> | </span> {row.admissionType}
                      {row.year !== filters.year && ` · ${row.year}학년도 샘플`}
                    </p>
                    <button
                      type="button"
                      aria-label={`${row.university} ${row.campus} ${row.unit} ${row.admissionType} ${added ? '선택 취소' : '추가'}`}
                      className={ui('add', added && 'added-action')}
                      aria-pressed={added}
                      onClick={() =>
                        added ? onRemove(row.recordId) : onAdd(row)
                      }
                    >
                      {added ? (
                        <>
                          선택 취소
                          <X size={12} aria-hidden="true" />
                        </>
                      ) : (
                        <>
                          <Plus size={12} aria-hidden="true" />
                          추가
                        </>
                      )}
                    </button>
                  </article>
                );
              })}
            </div>
            {loading && (
              <p className={ui('state')}>
                모집단위를 불러오는 중입니다
                <LoadingDots />
              </p>
            )}
            {countError && (
              <button
                type="button"
                className={ui('retry')}
                onClick={retryCount}
              >
                전체 건수 다시 확인
              </button>
            )}
            {!loading && hasMore && (
              <button
                type="button"
                className={ui('load-more')}
                onClick={loadMore}
              >
                {moreError
                  ? '다음 페이지 다시 시도'
                  : total !== null && rows.length < total
                    ? `더 보기 (${rows.length}/${total})`
                    : '더 보기'}
              </button>
            )}
          </>
        )}
      </div>
      <p className={ui('hint')}>
        검색 조건을 바꿔도 모아둔 항목은 유지되며, 같은 전형은 중복 추가되지
        않습니다.
      </p>
    </section>
  );
}
