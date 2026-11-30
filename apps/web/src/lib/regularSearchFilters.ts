import {
  effectiveApplicantsSql,
  effectiveQuotaSql,
  effectiveRatioSql,
} from './regularSourceQuery';

export const resultFilters = `
  where r.admission_period = 'REGULAR'
    and r.admission_phase = 'REGULAR_MAIN'
    and r.academic_year = $1
    and ($2::text = '' or case when $14::boolean
      then r.university = $2 else r.university ilike '%' || $2 || '%' end)
    and ($3::text = '' or r.campus ilike '%' || $3 || '%')
    and ($4::text is null or r.admission_group = $4)
    and ($5::text = '' or r.unit_name ilike '%' || $5 || '%')
    and ($6::text = '' or case when $10::boolean
      then r.admission_type_name = $6
      else r.admission_type_name ilike '%' || $6 || '%' end)
    and ($7::text is null or r.record_id = $7)
    and ($7::text is not null or app_core.regular_is_representative(r.unit_id, r.academic_year))
    and ($9::text = '' or r.region = $9)
    and ($11::text = 'all'
      or ($11::text = 'ratio_available' and ${effectiveRatioSql} is not null)
      or ($11::text = 'complete' and ${effectiveQuotaSql} is not null
        and ${effectiveApplicantsSql} is not null
        and ${effectiveRatioSql} is not null))
    and ($12::text = 'all' or ${effectiveQuotaSql} is distinct from 0)
    and ($13::boolean = false or ${effectiveQuotaSql} is null
      or ${effectiveApplicantsSql} is null or ${effectiveRatioSql} is null)
    and (not $15::boolean or exists (
      select 1 from app_core.admission_units planned
      where planned.id = r.unit_id and planned.planned_quota_document_id is not null
    ))
`;

export const regularKeywordFilterSql = (
  university: string,
  unitName: string,
  unitId: string,
) => `
    -- All words match only university or unit; region, campus, group and type are separate filters.
    not exists (
      select 1 from unnest($8::text[]) as terms(term)
      where strpos(lower(${university}), lower(term)) = 0
        and strpos(lower(${unitName}), lower(term)) = 0
        and not exists (
          select 1 from app_core.external_aliases alias
          join app_core.data_reviews proof on proof.id = alias.review_id
          where alias.provider = 'REGULAR_SEARCH_NAME' and alias.entity_kind = 'UNIT'
            and alias.academic_year = $1 and alias.unit_id = ${unitId}
            and alias.evidence_document_id = proof.evidence_document_id
            and proof.unit_id = alias.unit_id and proof.review_kind = 'IDENTITY'
            and proof.state = 'VERIFIED'
            and strpos(lower(alias.external_value), lower(term)) > 0
        )
    )
`;
