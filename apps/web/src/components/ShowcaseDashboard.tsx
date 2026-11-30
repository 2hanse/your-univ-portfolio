'use client';

import { CircleHelp, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { RegularResult } from '@/lib/localRegularResults';
import { addWorkspaceItem } from '@/lib/workspaceState';
import { BrandLogo } from './BrandLogo';
import { ComparisonPanel } from './workspace/ComparisonPanel';
import { Cover } from './workspace/Cover';
import { ExplorationPanel } from './workspace/ExplorationPanel';
import { ui } from './workspace/ui';
import type { SearchFilters } from './workspace/useExploration';
import styles from './ShowcaseDashboard.module.css';

const initialFilters: SearchFilters = {
  year: 2027,
  keyword: '',
  region: '',
  group: '',
};

export function ShowcaseDashboard() {
  const [filters, setFilters] = useState(initialFilters);
  const [selected, setSelected] = useState<RegularResult[]>([]);
  const [mobileView, setMobileView] = useState<'explore' | 'compare'>(
    'explore',
  );
  const [coverOpen, setCoverOpen] = useState(true);
  const [coverReady, setCoverReady] = useState(false);
  const search = useRef<HTMLInputElement>(null);
  const guide = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    setCoverOpen(document.documentElement.dataset.coverVisit !== 'returning');
    setCoverReady(true);
  }, []);

  const focusSearch = () =>
    window.requestAnimationFrame(() => search.current?.focus());
  const explore = () => {
    setMobileView('explore');
    focusSearch();
  };
  const enter = () => {
    try {
      window.localStorage.setItem('your-univ-demo:cover-dismissed', '1');
    } catch {
      // The workspace also works if browser storage is disabled.
    }
    setCoverOpen(false);
    focusSearch();
  };
  const add = (row: RegularResult) =>
    setSelected((previous) => addWorkspaceItem(previous, row));
  const remove = (id: string) =>
    setSelected((previous) => previous.filter((row) => row.recordId !== id));

  return (
    <div className={ui('shell')}>
      <div inert={coverOpen}>
        <header className={ui('header')}>
          <span className={ui('logo')}>
            <BrandLogo />
          </span>
          <div className={ui('header-countdown')}>
            <span className={ui('header-countdown-label')}>
              정시 경쟁률 비교
            </span>
            <strong>공개 데모</strong>
          </div>
          <div className={ui('right')}>
            <span className={styles.mobileSampleLabel}>샘플 데이터</span>
            <button
              type="button"
              className={styles.help}
              aria-label="이용안내"
              aria-haspopup="dialog"
              onClick={() => guide.current?.showModal()}
            >
              <span>이용 안내</span>
              <CircleHelp size={20} aria-hidden="true" />
            </button>
          </div>
        </header>
        <nav className={ui('mobile-nav')} aria-label="메인 화면 전환">
          <button
            type="button"
            className={ui(mobileView === 'explore' && 'active')}
            aria-pressed={mobileView === 'explore'}
            onClick={explore}
          >
            모집단위 탐색
          </button>
          <button
            type="button"
            className={ui(mobileView === 'compare' && 'active')}
            aria-pressed={mobileView === 'compare'}
            onClick={() => setMobileView('compare')}
          >
            모아보기 {selected.length}
          </button>
        </nav>
        <main className={ui('workspace')} data-mobile={mobileView}>
          <ExplorationPanel
            filters={filters}
            setFilters={setFilters}
            selected={selected}
            inputRef={search}
            onAdd={add}
            onRemove={remove}
          />
          <ComparisonPanel
            selected={selected}
            onRemove={remove}
            onClear={() => setSelected([])}
            onExplore={explore}
          />
        </main>
      </div>
      <dialog
        ref={guide}
        aria-labelledby="guide-title"
        className={styles.guide}
      >
        <div className={styles.guideHeading}>
          <h2 id="guide-title">이용 안내</h2>
          <form method="dialog">
            <button
              type="submit"
              className={styles.closeGuide}
              aria-label="이용 안내 닫기"
            >
              <X size={20} aria-hidden="true" />
            </button>
          </form>
        </div>
        <p>
          공개 데모의 대학과 입시 수치는 기능을 시연하기 위해 만든 샘플
          데이터입니다.
        </p>
        <ol>
          <li>
            대학명이나 학과명을 검색하고 지역과 모집군으로 좁힐 수 있습니다.
          </li>
          <li>
            검색 결과에서 모집단위를 추가하면 모아보기에서 인원과 경쟁률을
            비교할 수 있습니다.
          </li>
          <li>
            모아보기에서 모집군을 고르거나 경쟁률 순으로 정렬할 수 있습니다.
          </li>
        </ol>
      </dialog>
      <Cover open={coverOpen} ready={coverReady} onEnter={enter} />
    </div>
  );
}
