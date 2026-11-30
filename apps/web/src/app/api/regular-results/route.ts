import { ZodError } from 'zod';
import { demoDatabase } from '@/lib/demoDatabase';
import {
  listRegularResults,
  parseRegularQuery,
} from '@/lib/localRegularResults';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET(request: Request) {
  try {
    const params = new URL(request.url).searchParams;
    const query = parseRegularQuery(params);
    const part = params.get('part');
    if (part === 'next' && (query.page === 1 || !params.has('year'))) {
      return Response.json(
        { error: '다음 페이지 조건이 올바르지 않습니다.' },
        { status: 400 },
      );
    }

    const data = await listRegularResults(
      demoDatabase(),
      query,
      part === 'total'
        ? 'total'
        : part === 'rows' || part === 'next'
          ? 'rows'
          : 'both',
    );
    return Response.json(part === 'total' ? { total: data.total } : data, {
      headers: { 'Cache-Control': 'no-store' },
    });
  } catch (error) {
    if (error instanceof ZodError) {
      return Response.json(
        { error: '검색 조건이 올바르지 않습니다.' },
        { status: 400 },
      );
    }
    console.error(
      '샘플 입시결과 조회 실패',
      error instanceof Error ? error.name : 'unknown',
    );
    return Response.json(
      { error: '샘플 데이터를 불러오지 못했습니다.' },
      { status: 503 },
    );
  }
}
