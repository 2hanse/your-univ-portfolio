import type { Pool } from 'pg';
import type { RegularQuery, RegularResult } from './localRegularResults';
import { regularKeywordFilterSql, resultFilters } from './regularSearchFilters';
import {
  effectiveApplicantsSql,
  effectiveCandidateStatusSql,
  effectiveFieldSourcesSql,
  effectiveFinalRatioVerifiedSql,
  effectivePublisherSql,
  effectiveQuotaSql,
  effectiveRatioSql,
  effectiveRightsStatusSql,
  effectiveSourceUrlSql,
  effectiveTitleSql,
  effectiveVerificationStatusSql,
  representativeLateralSql,
} from './regularSourceQuery';
import { searchTerms } from './workspaceState';

export interface RegularResultRow {
  unit_id: string;
  record_id: string;
  academic_year: number;
  university: string;
  campus: string;
  region: string | null;
  admission_group: string;
  admission_type_name: string;
  unit_name: string;
  recruitment_quota: number | null;
  planned_quota: number | null;
  planned_quota_document_id: string | null;
  selection_family: 'GENERAL' | 'SPECIAL' | 'REVIEW';
  final_applicants: number | null;
  final_ratio: string | null;
  final_ratio_verified: boolean;
  additional_admitted_count: number | null;
  final_waitlist_rank: number | null;
  additional_admitted_definition: string | null;
  waitlist_definition: string | null;
  candidate_status: 'READY_CANDIDATE' | 'PARTIAL' | 'REVIEW';
  verification_status: string;
  rights_status: string;
  publisher: string;
  title: string;
  source_url: string;
  field_sources: RegularResult['fieldSources'] | null;
}

const resultRelation = `
  from app_core.regular_api_results r
  ${representativeLateralSql}`;
const resultColumns = `
  select r.unit_id, r.record_id, r.academic_year, r.university, r.campus, r.region,
    r.admission_group, r.admission_type_name, r.unit_name,
    plan_unit.planned_quota, plan_unit.planned_quota_document_id, plan_unit.selection_family,
    ${effectiveQuotaSql} as recruitment_quota,
    ${effectiveApplicantsSql} as final_applicants,
    ${effectiveRatioSql} as final_ratio,
    ${effectiveFinalRatioVerifiedSql} as final_ratio_verified,
    r.additional_admitted_count, r.final_waitlist_rank,
    r.additional_admitted_definition, r.waitlist_definition,
    ${effectiveCandidateStatusSql} as candidate_status,
    ${effectiveVerificationStatusSql} as verification_status,
    ${effectiveRightsStatusSql} as rights_status,
    ${effectivePublisherSql} as publisher,
    ${effectiveTitleSql} as title,
    ${effectiveSourceUrlSql} as source_url,
    ${effectiveFieldSourcesSql} as field_sources
`;

type SearchPageRow =
  (RegularResultRow & { total?: string }) | { unit_id: null; total: string };

function resultOrder(alias: string, sortValue: string | null) {
  const campus = `${alias}.university, ${alias}.campus`;
  const unit = `${alias}.unit_name, ${alias}.record_id`;
  return sortValue
    ? `${sortValue} desc nulls last, ${campus}, ${unit}`
    : `${campus}, ${alias}.admission_group, ${alias}.original_admission_type_name, ${unit}`;
}

async function searchRegularResultPage(
  db: Pick<Pool, 'query'>,
  values: unknown[],
  sortValue: string | null,
  includeTotal: boolean,
) {
  const selectPage = includeTotal
    ? `select tally.total, detail.*
       from (select count(*)::text as total from candidates) tally
       -- Preserve the total even when the requested page has no rows.
       left join page on true`
    : 'select detail.* from page';
  const { rows } = await db.query<SearchPageRow>(
    `
    with matching_units as materialized (
      -- The results view exposes these base names and is keyed by unit ID.
      select unit.id
      from app_core.admission_units unit
      join app_core.campuses campus on campus.id = unit.campus_id
      join app_core.universities school on school.id = campus.university_id
      where unit.academic_year = $1 and unit.admission_phase = 'REGULAR_MAIN'
        and ($4::text is null or unit.admission_group = $4)
        and (not $15::boolean or unit.planned_quota_document_id is not null)
        and ${regularKeywordFilterSql('school.official_name', 'unit.unit_name', 'unit.id')}
    ), candidates as ${includeTotal ? 'materialized ' : ''}(
      select candidate.*
      from matching_units
      cross join lateral (
        select r.unit_id, r.record_id, r.university, r.campus, r.admission_group,
          r.original_admission_type_name, r.unit_name
          ${sortValue ? `, ${sortValue} as sort_value` : ''}
        ${resultRelation}
        ${resultFilters}
          and r.unit_id = matching_units.id
        -- Keep the expensive view joins bounded by a matched unit ID.
        offset 0
      ) candidate
    ), page as materialized (
      select * from candidates
      order by ${resultOrder('candidates', sortValue ? 'candidates.sort_value' : null)}
      limit $16 offset $17
    )
    ${selectPage}
    left join lateral (
      ${resultColumns}
      ${resultRelation}
      join app_core.admission_units plan_unit on plan_unit.id = r.unit_id
      where r.unit_id = page.unit_id
      -- Keep display field lookups bounded by the selected page.
      offset 0
    ) detail on true
    order by ${resultOrder('page', sortValue ? 'page.sort_value' : null)}
    `,
    values,
  );
  return {
    total: includeTotal ? Number(rows[0]?.total ?? 0) : null,
    rows: rows.filter((row) => row.unit_id !== null),
  };
}

function resultWindow(
  query: RegularQuery,
  total: number | null,
  rows: RegularResultRow[],
) {
  return {
    total,
    rows: rows.slice(0, query.pageSize),
    hasMore:
      total === null
        ? rows.length > query.pageSize
        : total > query.page * query.pageSize,
  };
}

export async function loadRegularResultPage(
  db: Pick<Pool, 'query'>,
  query: RegularQuery,
  officialPlanOnly: boolean,
  part: 'both' | 'rows' | 'total' = 'both',
) {
  const sortValue = {
    university: null,
    ratio_desc: effectiveRatioSql,
    quota_desc: effectiveQuotaSql,
  }[query.sort];
  const terms = searchTerms(query.keyword);
  const values = [
    query.year,
    query.university,
    query.campus,
    query.group ?? null,
    query.unit,
    query.admissionType,
    query.recordId ?? null,
    terms,
    query.region,
    query.admissionTypeExact,
    query.dataQuality,
    query.displayScope,
    query.missingOnly,
    query.universityExact,
    officialPlanOnly,
  ];
  const pageValues = [
    ...values,
    query.pageSize + (part === 'rows' ? 1 : 0),
    (query.page - 1) * query.pageSize,
  ];
  const exactUniversity = query.universityExact && query.university !== '';
  const singleCharacter = terms.length === 1 && terms[0]?.length === 1;
  // Exact universities already narrow the lookup. Broad one-character searches
  // can let the existing page query stop early without building all candidates.
  if (
    part !== 'total' &&
    terms.length &&
    !query.recordId &&
    !exactUniversity &&
    !singleCharacter
  ) {
    const { rows, total } = await searchRegularResultPage(
      db,
      pageValues,
      sortValue,
      part === 'both',
    );
    return resultWindow(query, total, rows);
  }

  const filters = `${resultFilters}
    and ${regularKeywordFilterSql('r.university', 'r.unit_name', 'r.unit_id')}`;
  const readTotal = async () => {
    const { rows } = await db.query<{ total: string }>(
      `select count(*)::text as total ${resultRelation} ${filters}`,
      values,
    );
    return Number(rows[0]?.total ?? 0);
  };
  const readRows = async () => {
    const { rows } = await db.query<RegularResultRow>(
      `
      ${resultColumns}
      ${resultRelation}
      join app_core.admission_units plan_unit on plan_unit.id = r.unit_id
      ${filters}
      order by ${resultOrder('r', sortValue)}
      limit $16 offset $17
      `,
      pageValues,
    );
    return rows;
  };
  if (part === 'rows') return resultWindow(query, null, await readRows());
  if (part === 'total')
    return { total: await readTotal(), rows: [], hasMore: false };
  const [total, rows] = await Promise.all([readTotal(), readRows()]);
  return resultWindow(query, total, rows);
}
