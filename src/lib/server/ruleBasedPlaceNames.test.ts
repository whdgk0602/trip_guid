import { describe, expect, test } from "vitest";
import { joinSplitNames, plainPlaceNames, ruleBasedPlaceNames } from "./ruleBasedPlaceNames";

describe("ruleBasedPlaceNames", () => {
  test.each([
    ["출근길에 대림역에서 2호선 갈아타고 강남역에서 내려요", ["대림역", "강남역"]],
    ["퇴근하고 망원동에서 한강공원까지 걸어가요", ["망원동", "한강공원"]],
    ["점심 먹고 시청역에서 덕수궁 돌담길 따라 정동길 걸어요", ["시청역", "덕수궁", "돌담길", "정동길"]],
    ["주말에 연남동 경의선숲길 따라 홍대입구역까지 걸어요", ["연남동", "경의선숲길", "홍대입구역"]],
    ["성수동1가에서 서울숲으로 걸어가요", ["성수동1가", "서울숲"]],
    ["청계천 따라 광장시장까지, 그리고 남산타워!", ["청계천", "광장시장", "남산타워"]],
    ["양평 두물머리에서 세미원까지 걸어요", ["양평", "두물머리", "세미원"]],
    ["제주 애월에서 협재까지 드라이브해요", ["제주", "애월", "협재"]],
    ["부산 서면역에서 전포동 카페거리까지 걸어가요", ["부산", "서면역", "전포동 카페거리"]],
  ])("%s", (text, expected) => {
    expect(ruleBasedPlaceNames(text)).toEqual(expected);
  });

  test("ignores generic words like home, office, commute", () => {
    expect(ruleBasedPlaceNames("그냥 집에서 회사까지 걸어가는 길이에요")).toEqual([]);
    expect(ruleBasedPlaceNames("퇴근길에 운동하고 등산 가는 길")).toEqual([]);
  });

  test.each([
    "매일 아침 우리집에서 회사까지 버스 타고 가요",
    "아침부터 저녁까지 동네에서 놀아요",
    "학교에서 학원까지 걸어서 10분에서 15분",
    "해질 때까지 집 근처에서 걸어요",
  ])("finds no place in: %s", (text) => {
    expect(ruleBasedPlaceNames(text)).toEqual([]);
  });

  test("dedupes and caps at 5", () => {
    expect(
      ruleBasedPlaceNames("가역 나역 다역 라역 마역 바역 가역").length,
    ).toBeLessThanOrEqual(5);
    expect(ruleBasedPlaceNames("강남역에서 강남역까지 왕복")).toEqual(["강남역"]);
  });
});

describe("plainPlaceNames", () => {
  test.each([
    ["성수", ["성수"]],
    ["전주 한옥마을", ["전주", "한옥마을"]],
    ["부산 광안리 해수욕장", ["부산", "광안리 해수욕장"]],
    ["망원시장, 한강공원", ["망원시장", "한강공원"]],
    ["성수동 카페 투어", ["성수동"]],
    ["강릉 여행", ["강릉"]],
  ])("%s", (text, expected) => {
    expect(plainPlaceNames(text)).toEqual(expected);
  });

  test.each(["퇴근길에 성수역에서 내려요", "우리집 근처", "맛집 투어", "제주 애월에서 협재까지"])(
    "leaves to the sentence reader: %s",
    (text) => expect(plainPlaceNames(text)).toBeNull(),
  );
});

test("joinSplitNames keeps the fortress apart from the two cities", () => {
  expect(joinSplitNames("수원 화성 산책")).toBe("수원화성 산책");
  expect(joinSplitNames("수원 화성시")).toBe("수원 화성시");
});
