import type { RegularResult } from './localRegularResults';
import { ratioPresentation } from './ratioPresentation';

type CompetitionRow = Pick<
  RegularResult,
  | 'year'
  | 'quota'
  | 'applicants'
  | 'ratio'
  | 'fieldSources'
  | 'seasonCompetition'
  | 'plannedQuota'
>;

export function regularCompetitionRatio(row: CompetitionRow): number | null {
  return row.seasonCompetition
    ? (row.seasonCompetition.official?.ratio ??
        row.seasonCompetition.reference?.ratio ??
        null)
    : row.ratio;
}

export function regularCompetitionDisplay(row: CompetitionRow) {
  const season = row.seasonCompetition;
  const publication = season?.official ?? season?.reference;
  const numbers = season ? publication : row;
  const ratio = regularCompetitionRatio(row);
  const title =
    season?.phase === 'FINAL'
      ? '최종 경쟁률'
      : publication
        ? season?.reason === 'STALE_OBSERVATION' || season?.phase === 'UNKNOWN'
          ? '최근 공표 경쟁률'
          : '현재 경쟁률'
        : `${row.year}학년도 경쟁률`;
  // 접수 전에는 공표값이 없으므로 서버가 산출한 3개년 평균 예상값을 표시한다.
  const preOpen = season?.phase === 'PRE_OPEN' && !publication;
  const forecast = preOpen ? season.forecast : null;
  // 접수 전 모집인원은 대학 모집요강의 계획 모집인원을 쓴다. 지원인원은 아직 없다.
  const plannedQuota = preOpen ? (row.plannedQuota ?? null) : null;
  if (forecast !== null && Number.isFinite(forecast))
    return {
      title: '예상 경쟁률',
      ratio: forecast,
      text: `약 ${forecast.toFixed(2)} : 1`,
      isForecast: true,
      quota: plannedQuota,
      applicants: null,
      publishedAt: null,
    };
  return {
    title: season?.reference ? `유웨이 ${title}` : title,
    ratio,
    isForecast: false,
    // 모아보기 표는 숫자만 깔끔하게 보여준다. 계산값 구분은 상세 과거 결과 표에서 한다.
    text: ratioPresentation(
      ratio,
      !season && row.fieldSources?.ratio?.basis === 'NOT_APPLICABLE_ZERO_QUOTA'
        ? 'NOT_APPLICABLE_ZERO_QUOTA'
        : undefined,
    ),
    quota: preOpen ? plannedQuota : (numbers?.quota ?? null),
    applicants: numbers?.applicants ?? null,
    publishedAt: publication?.publishedAt ?? null,
  };
}
