import { demoDatabase } from '@/lib/demoDatabase';
import { parseRegularQuery } from '@/lib/localRegularResults';
import { ZodError } from 'zod';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET(request: Request) {
  try {
    const { year } = parseRegularQuery(new URL(request.url).searchParams);
    const { rows } = await demoDatabase().query<{ region: string }>(
      `select distinct region from app_core.regular_api_results
       where academic_year = $1 and region is not null and region <> ''
       order by region`,
      [year],
    );
    return Response.json(
      { regions: rows.map((row) => row.region) },
      {
        headers: { 'Cache-Control': 'no-store' },
      },
    );
  } catch (error) {
    if (error instanceof ZodError) {
      return Response.json(
        { error: '검색 조건이 올바르지 않습니다.' },
        { status: 400 },
      );
    }
    console.error(
      '샘플 필터 조회 실패',
      error instanceof Error ? error.name : 'unknown',
    );
    return Response.json(
      { error: '검색 필터를 불러오지 못했습니다.' },
      { status: 503 },
    );
  }
}
