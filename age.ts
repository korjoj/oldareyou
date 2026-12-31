export type Ages = { korean: number; international: number };

/** 숫자만 남겨 YYYY-MM-DD 모양으로 맞춘다. */
export function formatBirthInput(text: string): string {
  const d = text.replace(/\D/g, '').slice(0, 8);
  return [d.slice(0, 4), d.slice(4, 6), d.slice(6, 8)].filter(Boolean).join('-');
}

function parse(birth: string): [number, number, number] | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(birth);
  return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : null;
}

/** 문제가 있으면 안내 문구를, 올바르면 null을 돌려준다. */
export function validateBirth(birth: string, today: Date): string | null {
  const p = parse(birth);
  if (!p) return '생년월일 8자리를 입력해 주세요.';
  const [y, m, d] = p;
  const date = new Date(y, m - 1, d);
  if (y < 1900 || date.getMonth() !== m - 1 || date.getDate() !== d) {
    return '올바른 날짜가 아니에요.';
  }
  if (date > today) return '오늘 이후 날짜는 등록할 수 없어요.';
  return null;
}

/** 한국나이: 태어나면 1살, 해가 바뀔 때마다 +1. 만나이: 생일이 지날 때마다 +1. */
export function getAges(birth: string, today: Date): Ages {
  const p = parse(birth);
  if (!p) throw new Error(`잘못된 생년월일: ${birth}`);
  const [y, m, d] = p;
  const years = today.getFullYear() - y;
  const month = today.getMonth() + 1;
  const hadBirthday = month > m || (month === m && today.getDate() >= d);
  return { korean: years + 1, international: hadBirthday ? years : years - 1 };
}
