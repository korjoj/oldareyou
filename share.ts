import { validateBirth } from './age.ts';

export type Entry = { name: string; birth: string };

/** 메신저로 보낼 수 있는 글로 만든다. 한 줄에 한 명씩 "이름 YYYY-MM-DD". */
export function toShareText(people: Entry[]): string {
  return [
    '[몇 살이야] 생년월일 목록',
    ...people.map((p) => `${p.name} ${p.birth}`),
    '',
    "이 메시지를 복사해서 앱의 '공유' 화면에 붙여넣으면 등록돼요.",
    '앱 설치: https://github.com/korjoj/oldareyou',
  ].join('\n');
}

/** 받은 글에서 새로 등록할 사람만 골라낸다. 이름과 생년월일이 모두 같으면 건너뛴다. */
export function parseShareText(text: string, existing: Entry[], today: Date): Entry[] {
  const key = (p: Entry) => `${p.name}\n${p.birth}`;
  const seen = new Set(existing.map(key));
  const found: Entry[] = [];
  for (const line of text.split(/\r?\n/)) {
    const m = /^\s*(.*\S)\s+(\d{4}-\d{2}-\d{2})\s*$/.exec(line);
    if (!m) continue;
    const entry = { name: m[1], birth: m[2] };
    if (validateBirth(entry.birth, today) || seen.has(key(entry))) continue;
    seen.add(key(entry));
    found.push(entry);
  }
  return found;
}
