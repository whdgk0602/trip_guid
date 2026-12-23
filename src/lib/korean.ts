const COUNT = ["", "한", "두", "세", "네", "다섯"];

/** 2 → "두" (뒤에 "곳"을 붙여 쓴다). 범위 밖이면 숫자 그대로 */
export function koreanCount(n: number): string {
  return COUNT[n] || String(n);
}

function hasFinalConsonant(word: string): boolean {
  const code = word.charCodeAt(word.length - 1) - 0xac00;
  return code >= 0 && code <= 11171 && code % 28 !== 0;
}

/** ["문화 공간", "명소"] → "문화 공간과 명소" */
export function joinWithAnd(words: string[]): string {
  if (words.length < 2) return words[0] ?? "";
  const head = words.slice(0, -1);
  return `${head.join(", ")}${hasFinalConsonant(head[head.length - 1]) ? "과" : "와"} ${words[words.length - 1]}`;
}
