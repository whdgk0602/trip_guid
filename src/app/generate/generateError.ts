export type GenerateErrorCode =
  | "INVALID_INPUT"
  | "PLACE_NOT_FOUND"
  | "GEOCODE_FAILED"
  | "NO_NEARBY_SPOTS"
  | "UPSTREAM_ERROR";

const INPUT_ERRORS = [
  "INVALID_INPUT",
  "PLACE_NOT_FOUND",
  "GEOCODE_FAILED",
  "NO_NEARBY_SPOTS",
];

/** API 에러 응답 본문 → 에러 코드. 모르는 형태는 재시도 가능한 서버 오류로 본다. */
export function toGenerateErrorCode(body: unknown): GenerateErrorCode {
  const code = (body as { error?: unknown } | null)?.error;
  return typeof code === "string" && INPUT_ERRORS.includes(code)
    ? (code as GenerateErrorCode)
    : "UPSTREAM_ERROR";
}

export type GenerateErrorView = {
  title: string;
  description: string;
  /** 같은 문장으로 다시 시도하면 나아질 수 있는가 (외부 API 장애) — "다시 시도"를 앞에 둔다 */
  retryFirst: boolean;
};

export function getGenerateErrorView(code: GenerateErrorCode): GenerateErrorView {
  return ERROR_VIEW[code];
}

const ERROR_VIEW: Record<GenerateErrorCode, GenerateErrorView> = {
  PLACE_NOT_FOUND: {
    title: "어디인지 찾지 못했어요",
    description: "동네나 역 이름 하나면 충분해요. “성수동”이나 “전주 한옥마을”처럼 적어 주세요.",
    retryFirst: false,
  },
  GEOCODE_FAILED: {
    title: "어디인지 찾지 못했어요",
    description: "지명의 철자나 표기를 확인해 주세요. “성수역에서 서울숲까지”처럼 적으면 찾기 쉬워요.",
    retryFirst: false,
  },
  INVALID_INPUT: {
    title: "조금 다르게 적어 주세요",
    description: "동네 이름은 두 글자부터, 이야기는 300자까지 적을 수 있어요.",
    retryFirst: false,
  },
  NO_NEARBY_SPOTS: {
    title: "이 길 주변에는 담을 만한 곳이 없었어요",
    description: "가까운 역이나 큰길 이름을 넣으면 나올 수 있어요.",
    retryFirst: false,
  },
  UPSTREAM_ERROR: {
    title: "코스를 만들지 못했어요",
    description: "잠시 문제가 생겼어요. 문장은 그대로 두었으니 다시 시도해 주세요.",
    retryFirst: true,
  },
};
