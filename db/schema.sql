begin;

create schema app_core;

create table app_core.universities (
  id integer primary key,
  official_name text not null unique
);

create table app_core.campuses (
  id integer primary key,
  university_id integer not null references app_core.universities (id),
  campus_name text not null,
  region text not null
);

create table app_core.source_documents (
  id uuid primary key,
  provider text not null,
  title text not null,
  source_url text not null,
  published_at timestamptz not null,
  legacy_payload jsonb not null default '{}'::jsonb
);

create table app_core.admission_units (
  id uuid primary key,
  campus_id integer not null references app_core.campuses (id),
  academic_year integer not null,
  admission_phase text not null default 'REGULAR_MAIN',
  admission_group text not null check (admission_group in ('GA', 'NA', 'DA', 'OTHER')),
  track_name text not null,
  unit_name text not null,
  legacy_record_id text not null unique,
  planned_quota integer check (planned_quota >= 0),
  planned_quota_document_id uuid references app_core.source_documents (id),
  selection_family text not null default 'GENERAL',
  capacity_type text not null default 'GENERAL',
  is_representative boolean not null default true,
  unique (campus_id, academic_year, admission_group, track_name, unit_name)
);

create table app_core.source_results (
  id uuid primary key,
  document_id uuid not null references app_core.source_documents (id),
  legacy_source_document_id uuid references app_core.source_documents (id),
  academic_year integer not null,
  admission_phase text not null default 'REGULAR_MAIN',
  quota integer check (quota >= 0),
  applicants integer check (applicants >= 0),
  published_ratio numeric(10, 2) check (published_ratio >= 0),
  final_waitlist_rank integer,
  additional_admitted_count integer,
  finality_status text not null default 'FINAL',
  row_kind text not null default 'RESULT',
  quota_scope text not null default 'UNIT',
  count_basis text not null default 'RESULT',
  raw_payload jsonb not null default '{}'::jsonb
);

create table app_core.admission_results (
  unit_id uuid primary key references app_core.admission_units (id),
  qnr_source_result_id uuid not null references app_core.source_results (id)
);

create table app_core.source_unit_links (
  unit_id uuid not null references app_core.admission_units (id),
  source_result_id uuid not null references app_core.source_results (id),
  status text not null default 'VERIFIED',
  relation_kind text not null default 'MATCH',
  primary key (unit_id, source_result_id)
);

create table app_core.data_reviews (
  id uuid primary key,
  unit_id uuid not null references app_core.admission_units (id),
  source_result_id uuid references app_core.source_results (id),
  evidence_document_id uuid references app_core.source_documents (id),
  academic_year integer not null,
  review_kind text not null,
  state text not null,
  reason_code text not null,
  after_state jsonb not null default '{}'::jsonb
);

create table app_core.external_aliases (
  unit_id uuid not null references app_core.admission_units (id),
  academic_year integer not null,
  provider text not null,
  entity_kind text not null,
  external_value text not null,
  evidence_document_id uuid not null references app_core.source_documents (id),
  review_id uuid not null references app_core.data_reviews (id),
  primary key (unit_id, provider, external_value)
);

create table app_core.historical_comparability (
  current_unit_id uuid not null references app_core.admission_units (id),
  previous_unit_id uuid not null references app_core.admission_units (id),
  review_id uuid not null references app_core.data_reviews (id),
  is_comparable boolean not null,
  reason text not null,
  primary key (current_unit_id, previous_unit_id)
);

create function app_core.regular_is_representative(unit_id uuid, academic_year integer)
returns boolean
language sql stable
as $$
  select exists (
    select 1 from app_core.admission_units unit
    where unit.id = $1 and unit.academic_year = $2 and unit.is_representative
  );
$$;

-- 공개 시연에서 재사용하는 정시 조회 SQL에 필요한 결과 열만 제공한다.
create view app_core.regular_api_results as
select
  unit.id as unit_id,
  unit.legacy_record_id as record_id,
  unit.academic_year,
  university.official_name as university,
  campus.campus_name as campus,
  campus.region,
  'REGULAR'::text as admission_period,
  unit.admission_phase,
  unit.admission_group,
  unit.track_name as admission_type_name,
  unit.track_name as original_admission_type_name,
  unit.unit_name,
  result.quota as recruitment_quota,
  result.applicants as final_applicants,
  result.published_ratio as final_ratio,
  result.additional_admitted_count,
  result.final_waitlist_rank,
  case when result.additional_admitted_count is not null then '합성 충원 인원' end
    as additional_admitted_definition,
  case when result.final_waitlist_rank is not null then '합성 최종 예비 순위' end
    as waitlist_definition,
  case when result.quota is not null and result.applicants is not null
    and result.published_ratio is not null then 'READY_CANDIDATE'
    else 'PARTIAL' end as candidate_status,
  coalesce(result.raw_payload->'historical_results'->>'verification_status', 'PENDING')
    as verification_status,
  coalesce(document.legacy_payload->>'rights_status', 'UNVERIFIED') as rights_status,
  document.provider as publisher,
  document.title,
  document.source_url,
  jsonb_strip_nulls(jsonb_build_object(
    'quota', case when result.quota is not null then jsonb_build_object(
      'publisher', document.provider, 'url', document.source_url,
      'meaning', '합성 모집인원', 'basis', result.count_basis
    ) end,
    'applicants', case when result.applicants is not null then jsonb_build_object(
      'publisher', document.provider, 'url', document.source_url,
      'meaning', '합성 지원인원', 'basis', result.count_basis
    ) end,
    'ratio', case when result.published_ratio is not null then jsonb_build_object(
      'publisher', document.provider, 'url', document.source_url,
      'meaning', '합성 경쟁률', 'basis', result.count_basis
    ) end
  )) as field_sources
from app_core.admission_units unit
join app_core.campuses campus on campus.id = unit.campus_id
join app_core.universities university on university.id = campus.university_id
join app_core.admission_results selection on selection.unit_id = unit.id
join app_core.source_results result on result.id = selection.qnr_source_result_id
join app_core.source_documents document on document.id = result.document_id;

commit;
