import assert from 'node:assert/strict';
import test from 'node:test';
import { addWorkspaceItem, compareWorkspaceItems } from './workspaceState.ts';

const makeResult = (recordId, ratio, group = 'GA') => ({
  recordId,
  ratio,
  group,
  year: 2027,
  quota: 10,
  applicants: 40,
  fieldSources: {},
});

test('이미 비교에 담은 모집단위를 중복 추가하지 않는다', () => {
  const first = makeResult('sample-a', 4);
  assert.deepEqual(addWorkspaceItem([first], { ...first }), [first]);
});

test('비교표를 표시 경쟁률로 정렬하고 결측값은 뒤에 둔다', () => {
  const items = [
    makeResult('missing', null),
    makeResult('high', 7),
    makeResult('low', 3),
  ];
  assert.deepEqual(
    compareWorkspaceItems(items, [], 'low').map((row) => row.recordId),
    ['low', 'high', 'missing'],
  );
  assert.deepEqual(
    compareWorkspaceItems(items, [], 'high').map((row) => row.recordId),
    ['high', 'low', 'missing'],
  );
});
