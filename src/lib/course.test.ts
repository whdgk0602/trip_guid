import { describe, expect, test } from "vitest";
import { courseSummary, splitTitle, toCardCourse, toCategory } from "./course";
import { joinWithAnd, koreanCount } from "./korean";
import { splitStory, storyTitle } from "./story";

const spot = { id: "1", name: "서울숲", category: "공원", description: "", address: "" };

describe("course", () => {
  test("old 볼거리 category shows as 명소", () => {
    expect(toCategory("볼거리")).toBe("명소");
    expect(toCategory("카페")).toBe("카페");
  });

  test("fills from/to from spots for courses saved before the redesign", () => {
    const card = toCardCourse({ title: "t", intro: "i", spots: [spot, { ...spot, id: "2", name: "뚝섬" }] });
    expect([card.from, card.to]).toEqual(["서울숲", "뚝섬"]);
  });

  test("summary omits the area when unknown", () => {
    expect(courseSummary({ from: "성수역", spots: [spot] })).toBe("성수역, 스팟 1곳");
    expect(courseSummary({ spots: [spot] })).toBe("스팟 1곳");
  });

  test("splits the title at the first comma only", () => {
    expect(splitTitle("성수에서 서울숲까지, 퇴근길 한 바퀴")).toEqual(["성수에서 서울숲까지,", "퇴근길 한 바퀴"]);
    expect(splitTitle("쉼표 없는 제목")).toEqual(["쉼표 없는 제목"]);
  });
});

describe("korean", () => {
  test("picks 과/와 by the final consonant", () => {
    expect(joinWithAnd(["문화 공간", "명소"])).toBe("문화 공간과 명소");
    expect(joinWithAnd(["카페", "명소"])).toBe("카페와 명소");
    expect(joinWithAnd(["카페", "식당", "명소"])).toBe("카페, 식당과 명소");
    expect(joinWithAnd(["명소"])).toBe("명소");
  });

  test("counts", () => {
    expect(koreanCount(2)).toBe("두");
    expect(koreanCount(9)).toBe("9");
  });
});

describe("story", () => {
  test("splits a single paragraph around photos without losing text", () => {
    const text = "하나였다. 둘이었다. 셋이었다. 넷이었다.";
    expect(splitStory(text, 1)).toEqual(["하나였다. 둘이었다.", "셋이었다. 넷이었다."]);
    expect(splitStory(text, 9).join(" ")).toBe(text);
  });

  test("keeps existing paragraphs, and one paragraph when there are no photos", () => {
    expect(splitStory("가.\n\n나.", 3)).toEqual(["가.", "나."]);
    expect(splitStory("가. 나.", 0)).toEqual(["가. 나."]);
  });

  test("title for single-place courses", () => {
    expect(storyTitle("성수역", "서울숲")).toBe("성수역에서 서울숲까지 걸은 날");
    expect(storyTitle("망원시장", "한 바퀴")).toBe("망원시장 한 바퀴 걸은 날");
  });
});
