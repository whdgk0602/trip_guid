import type { SceneKey } from './course';

export const SCENES: Record<SceneKey, { sky: string; dark?: boolean }> = {
  seongsu: { sky: '#F7B79B' },
  mangwon: { sky: '#FFC845' },
  daelim: { sky: '#CBE5E6' },
  yeonnam: { sky: '#CFE6CF' },
  euljiro: { sky: '#24405A', dark: true },
  jeongdong: { sky: '#F6DDB0' },
};

/** 입력 문장의 단어로 풍경을 골라요. 규칙은 제안이라 자유롭게 바꿔도 돼요. 위에서부터 먼저 맞는 것을 써요. */
const RULES: [RegExp, SceneKey][] = [
  [/시장|장보|심부름/, 'mangwon'],
  [/밤|야근|새벽|술|을지로/, 'euljiro'],
  [/퇴근|저녁|노을/, 'seongsu'],
  [/출근|지하철|호선|갈아타/, 'daelim'],
  [/숲|공원|산책|강변/, 'yeonnam'],
];

export function pickScene(input: string): SceneKey {
  return RULES.find(([re]) => re.test(input))?.[1] ?? 'jeongdong';
}
