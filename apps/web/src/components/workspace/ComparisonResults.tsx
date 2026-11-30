import { X } from 'lucide-react';
import type { RegularResult } from '@/lib/localRegularResults';
import { regularCompetitionDisplay } from '@/lib/regularCompetitionDisplay';
import { displayNumber, GROUP_NAMES } from '@/lib/workspaceState';
import { ui } from './ui';
import styles from './ComparisonResults.module.css';

const chipColors: Record<string, string> = {
  GA: 'bg-brand-50 text-brand-700 border-brand-200 font-semibold',
  NA: 'bg-past-50 text-past-700 border-past-200 font-semibold',
  DA: 'bg-urgent-50 text-urgent-700 border-urgent-200 font-semibold',
};

export function ComparisonResults({
  rows,
  onRemove,
}: {
  rows: RegularResult[];
  onRemove: (id: string) => void;
}) {
  return (
    <div
      className={ui('comparison-scroll')}
      role="region"
      aria-label="비교표 스크롤 영역"
      tabIndex={0}
    >
      <div
        className={ui('comparison-grid')}
        role="table"
        aria-label="선택한 모집단위 비교표"
        aria-colcount={7}
        aria-rowcount={rows.length + 1}
      >
        <div className={ui('table-head')} role="row" aria-rowindex={1}>
          <span role="columnheader" aria-colindex={1}>
            대학
          </span>
          <span role="columnheader" aria-colindex={2}>
            학과
          </span>
          <span
            className={ui('group-cell')}
            role="columnheader"
            aria-colindex={3}
          >
            군
          </span>
          <span
            className={ui('admission-column')}
            role="columnheader"
            aria-colindex={4}
          >
            전형
          </span>
          <span className={ui('number')} role="columnheader" aria-colindex={5}>
            모집/지원 인원
          </span>
          <span className={ui('number')} role="columnheader" aria-colindex={6}>
            경쟁률
          </span>
          <span role="columnheader" aria-colindex={7}>
            <span className={styles.visuallyHidden}>선택 해제</span>
          </span>
        </div>
        {rows.map((row, index) => {
          const competition = regularCompetitionDisplay(row);
          const group = GROUP_NAMES[row.group] ?? '기타';
          const chip =
            chipColors[row.group] ??
            'bg-sub text-body border-default font-medium';
          return (
            <div
              className={ui('row-wrap')}
              key={row.recordId}
              role="row"
              aria-rowindex={index + 2}
            >
              <div className={ui('row')} role="presentation">
                <span
                  role="cell"
                  aria-colindex={1}
                  className={ui('university-cell')}
                  title={`${row.university} · ${row.campus}`}
                >
                  <span className={ui('school-name')}>{row.university}</span>
                  <span className={ui('unit-meta')}>{row.campus}</span>
                </span>
                <span
                  role="cell"
                  aria-colindex={2}
                  className={ui('department-cell')}
                >
                  {row.unit}
                </span>
                <span
                  role="cell"
                  aria-colindex={3}
                  className={ui('group-cell')}
                >
                  <span
                    className={`inline-flex items-center whitespace-nowrap rounded-full border px-2 py-1 text-xs leading-4 ${chip}`}
                  >
                    {group}
                  </span>
                </span>
                <span
                  role="cell"
                  aria-colindex={4}
                  className={ui('type-label')}
                >
                  {row.admissionType}
                </span>
                <span role="cell" aria-colindex={5} className={ui('number')}>
                  <span className={ui('desktop-people')}>
                    {displayNumber(competition.quota)} /{' '}
                    {displayNumber(competition.applicants)}명
                  </span>
                  <span className={ui('mobile-people')}>
                    모집 {displayNumber(competition.quota)}명 · 지원{' '}
                    {displayNumber(competition.applicants)}명
                  </span>
                </span>
                <span
                  role="cell"
                  aria-colindex={6}
                  className={ui(
                    'number',
                    'rate',
                    competition.ratio === null && 'missing-rate',
                  )}
                  aria-label={`${competition.title} ${competition.text}`}
                >
                  <strong>{competition.text}</strong>
                </span>
                <span aria-hidden="true" className={ui('mobile-card-meta')}>
                  {group} · {row.admissionType}
                </span>
                <span aria-hidden="true" />
              </div>
              <span role="cell" aria-colindex={7} className={styles.removeCell}>
                <button
                  type="button"
                  className={ui('remove')}
                  aria-label={`${row.university} ${row.unit} ${row.admissionType} 선택 해제`}
                  onClick={() => onRemove(row.recordId)}
                >
                  <X size={16} aria-hidden="true" />
                </button>
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
