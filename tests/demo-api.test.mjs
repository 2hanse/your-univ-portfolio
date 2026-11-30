import assert from 'node:assert/strict';
import test from 'node:test';

const base = new URL(process.env.DEMO_TEST_URL ?? 'http://127.0.0.1:3000');
assert.match(base.hostname, /^(localhost|127\.0\.0\.1|\[::1\])$/);

function get(path) {
  return fetch(new URL(path, base), { signal: AbortSignal.timeout(10_000) });
}

async function search(query) {
  const response = await get(`/api/regular-results?${query}`);
  assert.equal(response.status, 200, await response.clone().text());
  return response.json();
}

test('운영 화면의 브랜드와 탐색·모아보기 구조를 유지한다', async () => {
  const response = await get('/');
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.match(html, /너의 대학은\./);
  assert.match(html, /모집단위 탐색/);
  assert.match(html, /경쟁률 모아보기/);
  assert.match(html, /샘플 데이터/);
});

test('첫 목록과 별도 전체 건수 조회가 다음 페이지와 일치한다', async () => {
  const first = await search(
    'browse=1&part=rows&year=2027&pageSize=50&displayScope=competition',
  );
  assert.equal(first.results.length, 50);
  assert.equal(first.total, null);
  assert.equal(first.hasMore, true);

  const { total } = await search(
    'browse=1&part=total&year=2027&displayScope=competition',
  );
  assert.equal(total, 69);

  const next = await search(
    'browse=1&part=next&year=2027&page=2&pageSize=50&displayScope=competition',
  );
  assert.equal(next.results.length, 19);
  assert.equal(next.total, null);
  assert.equal(next.hasMore, false);
  assert.equal(
    new Set([...first.results, ...next.results].map((row) => row.recordId))
      .size,
    total,
  );
});

test('가상 대학과 학과 검색 결과에 지역·모집군 필터를 적용한다', async () => {
  const filters = await get('/api/regular-results/filters?year=2027');
  assert.equal(filters.status, 200);
  assert.ok((await filters.json()).regions.includes('서울'));

  const params = new URLSearchParams({
    keyword: '가온대학교 컴퓨터공학과',
    region: '서울',
    group: 'GA',
    year: '2027',
  });
  const matching = await search(params);
  assert.equal(matching.total, 1);
  assert.equal(matching.results[0].university, '가온대학교');
  assert.equal(matching.results[0].unit, '컴퓨터공학과');
  assert.equal(typeof matching.results[0].ratio, 'number');

  params.set('group', 'DA');
  const empty = await search(params);
  assert.equal(empty.total, 0);
  assert.deepEqual(empty.results, []);
});

test('검토된 합성 별칭으로 같은 모집단위를 찾는다', async () => {
  const match = await search(
    new URLSearchParams({ keyword: '소프트웨어융합학과', year: '2027' }),
  );
  assert.equal(match.total, 1);
  assert.equal(match.results[0].unit, '컴퓨터공학과');
});

test('잘못된 페이지 조건은 400으로 응답한다', async () => {
  const response = await get('/api/regular-results?year=2027&part=next&page=1');
  assert.equal(response.status, 400);
});
