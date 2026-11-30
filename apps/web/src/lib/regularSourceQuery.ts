import { finalRatioVerificationSql } from './finalRatioVerification';

const distributors = [
  ['UWAY', 'uway|유웨이'],
  ['JINHAK', 'jinhak|진학'],
  ['ADIGA', 'adiga|어디가|한국대학교육협의회'],
] as const;

export const sourceProviderSql = (university: string) => `case
  ${distributors
    .map(([type, pattern]) => `when d.provider ~* '${pattern}' then '${type}'`)
    .join('\n  ')}
  when d.provider in ('UNIVERSITY','UNIVERSITY_OFFICIAL','OFFICIAL_UNIVERSITY')
    or d.provider = ${university}
    or left(d.provider,length(${university}) + 1) = ${university} || ' '
    or left(d.provider,length(${university}) + 1) = ${university} || '('
  then 'UNIVERSITY' else null end`;

export function sourceCandidateSql(
  unitId: string,
  university: string,
  includeUnclassifiedSelected = false,
): string {
  return `select typed.* from (
    select s.id as source_result_id, s.quota, s.applicants,
      s.published_ratio as ratio, s.finality_status, s.row_kind,
      s.quota_scope, s.count_basis, s.academic_year,
      s.final_waitlist_rank, s.additional_admitted_count,
      s.raw_payload->'local_result_basis_evidence'->>'record_id'
        as evidence_record_id,
      s.raw_payload->'local_result_basis_evidence'->>'resolution_status'
        as resolution_status,
      unit.legacy_record_id as unit_record_id,
      d.provider, d.title, d.source_url, d.published_at,
      coalesce(s.raw_payload->'historical_results'->>'verification_status',
        'PENDING') as verification_status,
      coalesce(d.legacy_payload->>'rights_status',
        'UNVERIFIED') as rights_status,
      (chosen.qnr_source_result_id = s.id) as selected,
      ${sourceProviderSql(university)} as source_type
    from app_core.source_unit_links link
    join app_core.source_results s on s.id = link.source_result_id
    join app_core.source_documents d on d.id =
      coalesce(s.legacy_source_document_id, s.document_id)
    join app_core.admission_results chosen on chosen.unit_id = link.unit_id
    join app_core.admission_units unit on unit.id = link.unit_id
    where link.unit_id = ${unitId} and link.status = 'VERIFIED'
      and link.relation_kind <> 'SHARED_CONTEXT'
      and s.admission_phase = 'REGULAR_MAIN'
      and s.row_kind in ('RESULT','LEGACY_EVIDENCE')
      and s.finality_status <> 'INTERMEDIATE'
      and (s.row_kind = 'RESULT' and s.quota_scope = 'UNIT'
        or s.row_kind = 'LEGACY_EVIDENCE' and s.quota_scope <> 'SHARED'
          and s.raw_payload->'local_result_basis_evidence'->>'record_id'
            = unit.legacy_record_id
          and s.raw_payload->'local_result_basis_evidence'->>'resolution_status'
            = 'SOURCE_VALUE_VERIFIED')
  ) typed
  where (typed.source_type is not null${includeUnclassifiedSelected ? ' or typed.selected' : ''})
    and (typed.source_type = 'ADIGA' and typed.count_basis = 'RESULT'
      or typed.source_type is distinct from 'ADIGA'
        and typed.count_basis in ('APPLICATION','RESULT'))`;
}

export const sourcePrioritySql = (column: string) => `case ${column}
  when 'UNIVERSITY' then 0 when 'UWAY' then 1 when 'JINHAK' then 2 else 3 end`;

export function sourceRowsSql(unitId: string, university: string): string {
  return `select * from (
    select distinct on (source_type) *
    from (${sourceCandidateSql(unitId, university)}) candidates
    order by source_type, (ratio is null),
      (finality_status = 'FINAL') desc, (row_kind = 'RESULT') desc,
      selected desc, published_at desc nulls last, source_result_id
  ) ranked
  order by ${sourcePrioritySql('source_type')}`;
}

export const representativeLateralSql = `left join lateral (
  select ranked.*, count(*) over () as source_count from (
    ${sourceRowsSql('r.unit_id', 'r.university')}
  ) ranked
  order by (ratio is null),
    ${sourcePrioritySql('source_type')}
  limit 1
) rep on true`;

const useRepresentative = `rep.source_count >= 2 and
  coalesce(r.field_sources->'ratio'->>'basis','') not in
    ('CALCULATED_FROM_VERIFIED_COUNTS','NOT_APPLICABLE_ZERO_QUOTA')`;

export const effectiveQuotaSql = `case when ${useRepresentative}
  then rep.quota else r.recruitment_quota end`;
export const effectiveApplicantsSql = `case when ${useRepresentative}
  then rep.applicants else r.final_applicants end`;
export const effectiveRatioSql = `case when ${useRepresentative}
  then rep.ratio else r.final_ratio end`;
export const effectivePublisherSql = `case when ${useRepresentative}
  then rep.provider else r.publisher end`;
export const effectiveTitleSql = `case when ${useRepresentative}
  then rep.title else r.title end`;
export const effectiveSourceUrlSql = `case when ${useRepresentative}
  then rep.source_url else r.source_url end`;
export const effectiveVerificationStatusSql = `case when ${useRepresentative}
  then rep.verification_status else r.verification_status end`;
export const effectiveRightsStatusSql = `case when ${useRepresentative}
  then rep.rights_status else r.rights_status end`;
export const effectiveCandidateStatusSql = `case when ${useRepresentative} then
  case when r.candidate_status = 'REVIEW' then 'REVIEW'
    when rep.quota is not null and rep.applicants is not null
      and rep.ratio is not null then 'READY_CANDIDATE'
    else 'PARTIAL' end
  else r.candidate_status end`;

export const effectiveFieldSourcesSql = `case when ${useRepresentative} then
  (coalesce(r.field_sources,'{}'::jsonb) - 'quota' - 'applicants' - 'ratio')
  || case when rep.quota is not null then jsonb_build_object('quota',
    jsonb_build_object('publisher',rep.provider,'url',rep.source_url,
      'meaning','모집인원','basis',rep.count_basis)) else '{}'::jsonb end
  || case when rep.applicants is not null then jsonb_build_object('applicants',
    jsonb_build_object('publisher',rep.provider,'url',rep.source_url,
      'meaning','지원인원','basis',rep.count_basis)) else '{}'::jsonb end
  || case when rep.ratio is not null then jsonb_build_object('ratio',
    jsonb_build_object('publisher',rep.provider,'url',rep.source_url,
      'meaning','경쟁률','basis',rep.count_basis)) else '{}'::jsonb end
  else r.field_sources end`;

export const effectiveFinalRatioVerifiedSql = `case when ${useRepresentative}
  then exists (
    select 1 from app_core.data_reviews review
    where review.unit_id = r.unit_id
      and review.source_result_id = rep.source_result_id
      and review.academic_year = r.academic_year
      and review.review_kind = 'VALUE' and review.state = 'VERIFIED'
      and review.reason_code = 'FINAL_RATIO_VERIFIED_FOR_DISPLAY'
      and review.after_state->>'selected_source_id' = rep.source_result_id::text
      and case when review.after_state->>'ratio' ~ '^[0-9]+([.][0-9]+)?$'
        then (review.after_state->>'ratio')::numeric = rep.ratio
        else false end
  ) else ${finalRatioVerificationSql} end`;

export const candidateRatioVerificationSql = (
  unitId: string,
  year: string,
) => `exists (
  select 1 from app_core.data_reviews review
  where review.unit_id = ${unitId}
    and review.source_result_id = candidate.source_result_id
    and review.academic_year = ${year}
    and review.review_kind = 'VALUE' and review.state = 'VERIFIED'
    and review.reason_code = 'FINAL_RATIO_VERIFIED_FOR_DISPLAY'
    and review.after_state->>'selected_source_id' = candidate.source_result_id::text
    and case when review.after_state->>'ratio' ~ '^[0-9]+([.][0-9]+)?$'
      then (review.after_state->>'ratio')::numeric = candidate.ratio
      else false end
)`;

export const sourceCandidateVerificationSql = candidateRatioVerificationSql(
  '$1::uuid',
  '$3::int',
);
