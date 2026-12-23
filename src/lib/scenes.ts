import type { SceneKey } from "./course";

/**
 * 입력 문장의 단어로 풍경을 고른다. 위에서부터 먼저 맞는 것을 쓴다.
 * 최종 디자인(2026-12-23)에서는 화면에 쓰지 않지만, 생성 API 서명에 들어가는 값이라 계속 만든다.
 */
const RULES: [RegExp, SceneKey][] = [
  [/시장|장보|심부름/, "mangwon"],
  [/밤|야근|새벽|술|을지로/, "euljiro"],
  [/퇴근|저녁|노을/, "seongsu"],
  [/출근|지하철|호선|갈아타/, "daelim"],
  [/숲|공원|산책|강변/, "yeonnam"],
];

export function pickScene(input: string): SceneKey {
  return RULES.find(([re]) => re.test(input))?.[1] ?? "jeongdong";
}
