import assert from 'node:assert/strict';
import test from 'node:test';
import { parseShareText, toShareText } from './share.ts';

const now = new Date(2026, 4, 21, 12);
const people = [
  { name: '엄마', birth: '1960-01-02' },
  { name: '김 철수 2', birth: '2000-02-29' },
];

test('내보낸 글을 그대로 가져온다', () => {
  assert.deepEqual(parseShareText(toShareText(people), [], now), people);
  assert.deepEqual(parseShareText(toShareText(people).replace(/\n/g, '\r\n'), [], now), people);
});
test('이미 있는 사람과 글 안의 중복은 건너뛴다', () => {
  const text = toShareText([...people, people[1]]);
  assert.deepEqual(parseShareText(text, [people[0]], now), [people[1]]);
});
test('잘못된 날짜와 관계없는 글은 무시한다', () => {
  assert.deepEqual(parseShareText('안녕\n철수 2001-02-29\n영희 2030-01-01\n1990-01-01', [], now), []);
});
