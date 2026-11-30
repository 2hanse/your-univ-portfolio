import type { Pool } from 'pg';
import { z } from 'zod';
import { loadRegularResultPage } from './regularSearchPage';

export const DEMO_YEAR = 2027;

const querySchema = z.object({
  year: z.coerce.number().int().min(2026).max(DEMO_YEAR).default(DEMO_YEAR),
  university: z.string().trim().max(100).default(''),
  universityExact: z
    .enum(['true', 'false'])
    .default('false')
    .transform((value) => value === 'true'),
  keyword: z.string().trim().max(100).default(''),
  campus: z.string().trim().max(100).default(''),
  region: z.string().trim().max(100).default(''),
  group: z.enum(['GA', 'NA', 'DA', 'OTHER']).optional(),
  unit: z.string().trim().max(100).default(''),
  admissionType: z.string().trim().max(100).default(''),
  admissionTypeExact: z
    .enum(['true', 'false'])
    .default('false')
    .transform((value) => value === 'true'),
  dataQuality: z.enum(['all', 'ratio_available', 'complete']).default('all'),
  displayScope: z.enum(['all', 'competition']).default('all'),
  missingOnly: z
    .enum(['true', 'false'])
    .default('false')
    .transform((value) => value === 'true'),
  sort: z
    .enum(['university', 'ratio_desc', 'quota_desc'])
    .default('university'),
  page: z.coerce.number().int().min(1).max(10_000).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(20),
  recordId: z
    .string()
    .regex(/^[a-f0-9]{24,64}$/)
    .optional(),
});

export type RegularQuery = z.infer<typeof querySchema>;

export function parseRegularQuery(params: URLSearchParams) {
  return querySchema.parse(Object.fromEntries(params));
}

type CompetitionNumbers = {
  quota: number | null;
  applicants: number | null;
  ratio: number;
  publishedAt: string;
};

export interface RegularResult {
  recordId: string;
  year: number;
  university: string;
  campus: string;
  region: string | null;
  group: string;
  admissionType: string;
  unit: string;
  plannedQuota: number | null;
  quota: number | null;
  applicants: number | null;
  ratio: number | null;
  finalRatioVerified: boolean;
  completionCount: number | null;
  finalReserveRank: number | null;
  completionDefinition: string | null;
  reserveDefinition: string | null;
  candidateStatus: 'READY_CANDIDATE' | 'PARTIAL' | 'REVIEW';
  dataQuality: 'COMPLETE' | 'INCOMPLETE';
  missingFields: Array<'quota' | 'applicants' | 'ratio'>;
  verificationStatus: string;
  rightsStatus: string;
  source: { publisher: string; title: string; url: string };
  fieldSources: Record<
    string,
    {
      publisher: string;
      url: string;
      meaning: string | null;
      basis: string | null;
    }
  >;
  seasonCompetition?: {
    phase: 'PRE_OPEN' | 'OPEN' | 'CLOSED' | 'FINAL' | 'UNKNOWN';
    official: CompetitionNumbers | null;
    reference?: CompetitionNumbers;
    forecast: number | null;
    reason: string;
  };
}

export async function listRegularResults(
  db: Pick<Pool, 'query'>,
  query: RegularQuery,
  part: 'both' | 'rows' | 'total' = 'both',
) {
  const { total, rows, hasMore } = await loadRegularResultPage(
    db,
    query,
    false,
    part,
  );
  const results = rows.map((row): RegularResult => {
    const missingFields: RegularResult['missingFields'] = [];
    if (row.recruitment_quota === null) missingFields.push('quota');
    if (row.final_applicants === null) missingFields.push('applicants');
    if (row.final_ratio === null) missingFields.push('ratio');
    return {
      recordId: row.record_id,
      year: row.academic_year,
      university: row.university,
      campus: row.campus,
      region: row.region,
      group: row.admission_group,
      admissionType: row.admission_type_name,
      unit: row.unit_name,
      plannedQuota: row.planned_quota,
      quota: row.recruitment_quota,
      applicants: row.final_applicants,
      ratio: row.final_ratio === null ? null : Number(row.final_ratio),
      finalRatioVerified: row.final_ratio_verified === true,
      completionCount: row.additional_admitted_count,
      finalReserveRank: row.final_waitlist_rank,
      completionDefinition: row.additional_admitted_definition,
      reserveDefinition: row.waitlist_definition,
      candidateStatus: row.candidate_status,
      dataQuality: missingFields.length ? 'INCOMPLETE' : 'COMPLETE',
      missingFields,
      verificationStatus: row.verification_status,
      rightsStatus: row.rights_status,
      source: {
        publisher: row.publisher,
        title: row.title,
        url: row.source_url,
      },
      fieldSources: row.field_sources ?? {},
    };
  });
  return {
    year: query.year,
    page: query.page,
    pageSize: query.pageSize,
    total,
    hasMore,
    results,
  };
}
