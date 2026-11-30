'use client';
import { useEffect, useRef, useState } from 'react';
import type { RegularResult } from '@/lib/localRegularResults';
const DEFAULT_REGIONS = [
  '서울',
  '부산',
  '대구',
  '인천',
  '광주',
  '대전',
  '울산',
  '세종',
  '경기',
  '강원',
  '충북',
  '충남',
  '전북',
  '전남',
  '경북',
  '경남',
  '제주',
];

export interface SearchFilters {
  year: number;
  keyword: string;
  region: string;
  group: string;
}
interface ResultPage {
  year: number;
  hasMore?: boolean;
  results: RegularResult[];
  total: number | null;
}

async function fetchResults<T>(
  params: URLSearchParams,
  signal: AbortSignal,
): Promise<T> {
  const response = await fetch(`/api/regular-results?${params}`, {
    signal,
    cache: 'no-store',
  });
  if (!response.ok) throw new Error('검색 결과 요청에 실패했습니다.');
  return response.json() as Promise<T>;
}

interface ExplorationRun {
  key: string;
  controller: AbortController;
  params: URLSearchParams;
  page: number;
  resultYear?: number;
  hasMore: boolean;
  busy: boolean;
  readTotal?: () => Promise<void>;
}

export function useExploration(filters: SearchFilters) {
  const [rows, setRows] = useState<RegularResult[]>([]);
  const [total, setTotal] = useState<number | null>(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [countError, setCountError] = useState(false);
  const active = useRef<ExplorationRun | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [moreError, setMoreError] = useState(false);
  const [version, setVersion] = useState(0);
  const [options, setOptions] = useState<{
    regions: string[];
  }>({ regions: DEFAULT_REGIONS });
  const { year, keyword, region, group } = filters;
  // Every new search invalidates pagination before its first response is requested.
  const key = `${year}\u0000${keyword}\u0000${region}\u0000${group}\u0000${version}`;
  const [loadedKey, setLoadedKey] = useState(key);
  useEffect(() => {
    const controller = new AbortController();
    fetch(`/api/regular-results/filters?year=${year}`, {
      signal: controller.signal,
      cache: 'no-store',
    })
      .then((response) => {
        if (!response.ok) return { regions: [] };
        return response.json();
      })
      .then((value) => {
        if (!controller.signal.aborted)
          setOptions({
            regions: value.regions.length ? value.regions : DEFAULT_REGIONS,
          });
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setOptions({ regions: DEFAULT_REGIONS });
      });
    return () => controller.abort();
  }, [year, version]);
  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams({
      browse: '1',
      year: String(year),
      keyword,
      region,
      page: '1',
      pageSize: '50',
      displayScope: 'competition',
      ...(group ? { group } : {}),
    });
    const run: ExplorationRun = {
      key,
      controller,
      params,
      page: 1,
      hasMore: false,
      busy: true,
    };
    active.current = run;
    setLoadedKey(key);
    setRows([]);
    setTotal(0);
    setHasMore(false);
    setLoading(true);
    setError(false);
    setCountError(false);
    setMoreError(false);

    const loadFirstPage = async () => {
      const firstParams = new URLSearchParams(params);
      if (!keyword.trim()) firstParams.set('part', 'rows');
      try {
        const value = await fetchResults<ResultPage>(
          firstParams,
          controller.signal,
        );
        if (controller.signal.aborted) return;

        run.resultYear = value.year;
        run.hasMore =
          value.hasMore ?? value.results.length < (value.total ?? 0);
        setHasMore(run.hasMore);
        setRows(value.results);
        setTotal(value.results.length ? value.total : (value.total ?? 0));

        if (value.total === null && value.results.length) {
          const totalParams = new URLSearchParams(params);
          totalParams.set('part', 'total');
          run.readTotal = async () => {
            setCountError(false);
            try {
              const { total } = await fetchResults<{ total: number }>(
                totalParams,
                controller.signal,
              );
              if (!controller.signal.aborted) setTotal(total);
            } catch {
              if (!controller.signal.aborted) setCountError(true);
            }
          };
          void run.readTotal();
        }
      } catch {
        if (!controller.signal.aborted) setError(true);
      } finally {
        run.busy = false;
        if (!controller.signal.aborted) setLoading(false);
      }
    };

    const timer = window.setTimeout(loadFirstPage, keyword.trim() ? 150 : 0);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
      active.current = null;
    };
  }, [year, keyword, region, group, key]);

  async function loadMore() {
    const run = active.current;
    if (
      !run ||
      run.key !== key ||
      run.busy ||
      !run.hasMore ||
      run.resultYear === undefined ||
      run.controller.signal.aborted
    )
      return;

    run.busy = true;
    setMoreError(false);
    setLoading(true);
    const params = new URLSearchParams(run.params);
    const page = run.page + 1;
    params.set('page', String(page));
    params.set('year', String(run.resultYear));
    params.set('part', 'next');
    const { signal } = run.controller;
    try {
      const value = await fetchResults<ResultPage>(params, signal);
      if (signal.aborted) return;
      run.page = page;
      run.hasMore = value.hasMore === true;
      setHasMore(run.hasMore);
      setRows((previous) => {
        const seen = new Set(previous.map((row) => row.recordId));
        return [
          ...previous,
          ...value.results.filter((row) => !seen.has(row.recordId)),
        ];
      });
    } catch {
      if (!signal.aborted) setMoreError(true);
    } finally {
      run.busy = false;
      if (!signal.aborted) setLoading(false);
    }
  }

  return {
    rows: loadedKey === key ? rows : [],
    total: loadedKey === key ? total : 0,
    hasMore: loadedKey === key && hasMore,
    loading: loading || loadedKey !== key,
    error: loadedKey === key && error,
    countError: loadedKey === key && countError,
    moreError: loadedKey === key && moreError,
    options,
    loadMore,
    retryCount: () => {
      if (active.current?.key === key) void active.current.readTotal?.();
    },
    retry: () => setVersion((value) => value + 1),
  };
}
