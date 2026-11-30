begin;

-- 대학, 모집단위, 숫자와 출처는 독립적으로 만든 포트폴리오용 합성 자료다.
insert into app_core.universities (id, official_name) values
  (1, '가온대학교'), (2, '나래대학교'), (3, '다온대학교');

insert into app_core.campuses (id, university_id, campus_name, region) values
  (1, 1, '가온캠퍼스', '서울'), (2, 2, '나래캠퍼스', '경기'), (3, 3, '다온캠퍼스', '대전');

insert into app_core.source_documents (id, provider, title, source_url, published_at, legacy_payload)
select md5(format('demo-document:%s:%s', university.id, season.year))::uuid,
  university.official_name || ' 시연 자료',
  format('%s학년도 %s 정시 합성 자료', season.year, university.official_name),
  format('https://example.invalid/jeongsi-demo/%s/%s', university.id, season.year),
  make_timestamptz(season.year, 1, 12, 12, 0, 0, 'Asia/Seoul'),
  '{"rights_status":"SYNTHETIC_FIXTURE"}'::jsonb
from app_core.universities university
cross join (values (2026), (2027)) season(year);

with unit_names as (
  select name, position::integer
  from unnest(array[
    '컴퓨터공학과', '데이터과학과', '경영학과', '국어국문학과',
    '경제학과', '응용수학과', '기계공학과', '환경공학과',
    '행정학과', '영어영문학과', '미디어학과', '통계학과',
    '산업공학과', '생명과학과', '교육학과', '물리학과',
    '지리학과', '사회학과', '화학과', '철학과',
    '심리학과', '건축학과', '식품과학과', '역사학과'
  ]) with ordinality names(name, position)
), signed_units as (
  select campus.id as campus_id, season.year, names.name, names.position,
    md5(format('demo-unit:%s:%s:%s', campus.id, season.year, names.position)) as record_id
  from app_core.campuses campus
  cross join (values (2026, 3), (2027, 24)) season(year, unit_count)
  join unit_names names on names.position <= season.unit_count
)
insert into app_core.admission_units (
  id, campus_id, academic_year, admission_group, track_name, unit_name,
  legacy_record_id, planned_quota, planned_quota_document_id
)
select record_id::uuid, campus_id, year,
  (array['GA', 'NA', 'DA'])[((position - 1) % 3) + 1],
  '일반전형', name, record_id,
  case when year = 2027 and position = 8 then 0
    when year = 2027 then 17 + position + campus_id end,
  case when year = 2027
    then md5(format('demo-document:%s:%s', campus_id, year))::uuid end
from signed_units;

with counts as (
  select unit.*,
    coalesce(unit.planned_quota, 22 + unit.campus_id) as quota
  from app_core.admission_units unit
), applications as (
  select counts.*,
    case when unit_name = '행정학과' then null
      when quota = 0 then 0
      else quota * (4 + campus_id + case when admission_group = 'GA' then 1 else 0 end) + 2
    end as applicants
  from counts
)
insert into app_core.source_results (
  id, document_id, academic_year, quota, applicants, published_ratio,
  final_waitlist_rank, additional_admitted_count, raw_payload
)
select md5('demo-result:' || id::text)::uuid,
  md5(format('demo-document:%s:%s', campus_id, academic_year))::uuid,
  academic_year, quota, applicants, round(applicants::numeric / nullif(quota, 0), 2),
  case when academic_year = 2026 then 4 + campus_id end,
  case when academic_year = 2026 then 3 + campus_id end,
  case when applicants is not null and quota > 0
    then '{"historical_results":{"verification_status":"VERIFIED"}}'::jsonb
    else '{}'::jsonb end
from applications;

insert into app_core.admission_results (unit_id, qnr_source_result_id)
select id, md5('demo-result:' || id::text)::uuid
from app_core.admission_units;

insert into app_core.source_unit_links (unit_id, source_result_id)
select unit_id, qnr_source_result_id from app_core.admission_results;

insert into app_core.data_reviews (
  id, unit_id, source_result_id, evidence_document_id, academic_year,
  review_kind, state, reason_code, after_state
)
select md5('demo-ratio-review:' || unit.id::text)::uuid, unit.id, result.id,
  result.document_id, unit.academic_year, 'VALUE', 'VERIFIED',
  'FINAL_RATIO_VERIFIED_FOR_DISPLAY',
  jsonb_build_object('selected_source_id', result.id::text, 'ratio', result.published_ratio)
from app_core.admission_units unit
join app_core.admission_results selection on selection.unit_id = unit.id
join app_core.source_results result on result.id = selection.qnr_source_result_id
where result.published_ratio is not null;

insert into app_core.data_reviews (
  id, unit_id, evidence_document_id, academic_year, review_kind, state, reason_code
)
select md5('demo-alias-review:' || unit.id::text)::uuid, unit.id,
  unit.planned_quota_document_id, unit.academic_year, 'IDENTITY', 'VERIFIED', 'DEMO_NAME_ALIAS'
from app_core.admission_units unit
where unit.campus_id = 1 and unit.academic_year = 2027 and unit.unit_name = '컴퓨터공학과';

insert into app_core.external_aliases (
  unit_id, academic_year, provider, entity_kind, external_value, evidence_document_id, review_id
)
select unit_id, academic_year, 'REGULAR_SEARCH_NAME', 'UNIT', '소프트웨어융합학과',
  evidence_document_id, id
from app_core.data_reviews
where reason_code = 'DEMO_NAME_ALIAS';

insert into app_core.data_reviews (
  id, unit_id, evidence_document_id, academic_year, review_kind, state, reason_code
)
select md5('demo-history-review:' || unit.id::text)::uuid, unit.id,
  unit.planned_quota_document_id, unit.academic_year,
  'IDENTITY', 'VERIFIED', 'DEMO_HISTORICAL_COMPARISON'
from app_core.admission_units unit
where unit.academic_year = 2027 and exists (
  select 1 from app_core.admission_units previous
  where previous.campus_id = unit.campus_id and previous.academic_year = 2026
    and previous.unit_name = unit.unit_name
);

insert into app_core.historical_comparability (
  current_unit_id, previous_unit_id, review_id, is_comparable, reason
)
select current_unit.id, previous.id, review.id, true, '동일 모집단위의 직전 연도 합성 실적'
from app_core.data_reviews review
join app_core.admission_units current_unit on current_unit.id = review.unit_id
join app_core.admission_units previous on previous.campus_id = current_unit.campus_id
  and previous.academic_year = 2026 and previous.unit_name = current_unit.unit_name
where review.reason_code = 'DEMO_HISTORICAL_COMPARISON';

commit;
