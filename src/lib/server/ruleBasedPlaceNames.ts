import { toRegion } from "./regions";

/**
 * LLM 없이 쓰는 비상용 지명 추출기.
 * OpenRouter 무료 한도가 다 찼거나 키가 없을 때 쓴다 — 정확도는 LLM보다 낮지만
 * "OO역/OO동/OO공원" 형태와 "애월에서 협재까지"처럼 출발·도착이 드러나는 서술은 대부분 잡는다.
 * 모호한 이름("한강공원")은 지오코딩 단계의 근접 보정이 일부 보완한다.
 */

const MAX_PLACES = 5;

/** 지명으로 끝나는 접미사 — 앞에 최소 1글자가 있어야 함 ("길", "공원" 단독은 제외) */
const PLACE_PATTERN =
  /^.+(역|동|동\d+가|공원|숲|길|거리|시장|궁|천|산|광장|타워|해변|해수욕장|호수|대교|마을|골목)$/;

/** 접미사는 맞지만 장소가 아닌 흔한 단어 */
const STOP_WORDS = new Set([
  "출근길", "퇴근길", "산책길", "등굣길", "하굣길", "귀갓길", "가는길", "오는길",
  "운동", "이동", "활동", "행동", "자동", "등산", "하산", "출산", "생산",
  "지역", "구역", "역", "길거리",
]);

/** 뒤에 붙는 조사·어미 — 긴 것부터 */
const PARTICLES = [
  "에서부터", "으로부터", "이에요", "에서", "까지", "부터", "으로", "이랑", "하고",
  "에게", "한테", "처럼", "예요", "에요", "이요",
  "로", "을", "를", "이", "가", "은", "는", "에", "의", "와", "과", "도", "만", "랑",
];

/** 이 조사가 붙으면 "두물머리", "애월"처럼 접미사가 없는 이름도 장소로 본다 */
const ROUTE_PARTICLE = /(에서부터|으로부터|에서|까지|부터)$/;

/** 출발·도착 조사가 붙어도 지도에서 한 곳으로 정할 수 없는 말 */
const NOT_A_SPOT =
  /^(처음|끝|여기|거기|저기|어디|근처|주변|동네|시내|도심|아침|점심|저녁|새벽|오전|오후|오늘|내일|어제|지금|이제|평일|주말|출근|퇴근|출발|도착|입구|출구|정류장|버스|지하철|전철|택시|자전거|자동차|친구|가족|혼자)$|(집|댁|회사|직장|사무실|학교|학원|유치원|어린이집|기숙사|숙소|병원|마트|편의점|카페|식당|헬스장|독서실|아파트|주차장|요일|시간|무렵|녘)$/;

/** 혼자서는 어디인지 모르는 이름 — 바로 앞 지명을 붙인다 ("전포동 카페거리") */
const NEEDS_AREA = new Set(["카페거리", "먹자골목", "벚꽃길", "산책로", "둘레길", "근린공원", "전통시장", "중앙시장"]);

function isPlace(token: string): boolean {
  return PLACE_PATTERN.test(token) && !STOP_WORDS.has(token) && !/^\d/.test(token);
}

function toPlaceName(token: string): string | null {
  if (isPlace(token) || NEEDS_AREA.has(token) || toRegion(token)) return token;
  for (const particle of PARTICLES) {
    if (token.length > particle.length && token.endsWith(particle)) {
      const stem = token.slice(0, -particle.length);
      if (isPlace(stem) || NEEDS_AREA.has(stem)) return stem;
    }
  }
  const stem = token.replace(ROUTE_PARTICLE, "");
  const named = stem !== token && stem.length >= 2 && !/^\d/.test(stem);
  return named && !STOP_WORDS.has(stem) && !NOT_A_SPOT.test(stem) ? stem : null;
}

/** 띄어 쓴 "수원 화성"이 수원시와 화성시 두 곳으로 읽히지 않게 붙인다 */
export function joinSplitNames(text: string): string {
  return text.replace(/수원\s+화성(?!시|\s*행궁)/g, "수원화성");
}

/** 지명 뒤에 붙여도 뜻이 같은 말 ("전주 여행", "성수동 카페") */
const TRIP_WORDS = /^(여행|당일치기|산책|나들이|데이트|드라이브|맛집|카페|투어|코스|구경|근처|주변)$/;
const SENTENCE_ENDING = /(에서|까지|부터|에|고|요|다|가는|걷는|지나는|들러|들렀다가)$/;

/**
 * "전주 한옥마을", "망원시장, 한강공원"처럼 이름만 적었으면 그대로 지명으로 쓴다 — AI를 부를 필요가 없다.
 * 문장이거나 장소로 보기 어려우면 null.
 */
export function plainPlaceNames(text: string): string[] | null {
  const names: string[] = [];
  for (const part of text.split(/[,→~·/]+/)) {
    const words = part.trim().split(/\s+/).filter((w) => w && !TRIP_WORDS.test(w));
    if (words.length === 0) continue;
    if (words.length > 3) return null;
    if (words.some((w) => /^\d/.test(w) || NOT_A_SPOT.test(w) || STOP_WORDS.has(w))) return null;
    if (words.some((w) => SENTENCE_ENDING.test(w) && !isPlace(w) && !toRegion(w))) return null;
    // 도시 이름은 따로 두어 위치를 찾는 힌트로 쓰고, 나머지는 한 이름으로 본다 ("광안리 해수욕장")
    const region = words.length > 1 && toRegion(words[0]) ? [words.shift()!] : [];
    names.push(...region, words.join(" "));
  }
  return names.length > 0 ? [...new Set(names)].slice(0, MAX_PLACES) : null;
}

export function ruleBasedPlaceNames(text: string): string[] {
  const plain = plainPlaceNames(text);
  if (plain) return plain;

  const names: string[] = [];
  let before: string | null = null;
  for (const token of text.split(/[\s,.!?~·→()[\]"'“”‘’-]+/).filter(Boolean)) {
    const name = toPlaceName(token);
    // 앞 낱말이 조사 없는 지명일 때만 붙인다. 앞 지명은 붙인 이름이 대신한다
    if (name && NEEDS_AREA.has(name) && before && names.at(-1) === before) names[names.length - 1] = `${before} ${name}`;
    else if (name) names.push(name);
    before = name === token ? name : null;
  }
  return [...new Set(names)].slice(0, MAX_PLACES);
}
