// regular_api_results의 별칭 r을 사용하는 읽기 쿼리에서 공유한다.
// 선택 원본·연도·현재 표시값이 일치하는 명시적인 값 검증만 채택한다.
export const finalRatioVerificationSql = `exists (
  select 1
  from app_core.admission_results selection
  join app_core.data_reviews ratio_review
    on ratio_review.unit_id = selection.unit_id
    and ratio_review.source_result_id = selection.qnr_source_result_id
  where selection.unit_id = r.unit_id
    and ratio_review.academic_year = r.academic_year
    and ratio_review.review_kind = 'VALUE'
    and ratio_review.state = 'VERIFIED'
    and ratio_review.reason_code = 'FINAL_RATIO_VERIFIED_FOR_DISPLAY'
    and ratio_review.after_state->>'selected_source_id' = selection.qnr_source_result_id::text
    and case
      when ratio_review.after_state->>'ratio' ~ '^[0-9]+([.][0-9]+)?$'
      then (ratio_review.after_state->>'ratio')::numeric = r.final_ratio
      else false
    end
)`;
