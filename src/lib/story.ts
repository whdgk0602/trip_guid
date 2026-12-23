/**
 * 여행기를 사진 사이사이에 놓을 문단으로 나눈다.
 * AI는 보통 한 문단으로 돌려주므로, 사진이 있으면 문장 단위로 (사진 수 + 1)개까지 고르게 나눈다.
 */
export function splitStory(text: string, photoCount: number): string[] {
  const paragraphs = text
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
  if (paragraphs.length !== 1 || photoCount === 0) return paragraphs;

  const sentences = paragraphs[0].split(/(?<=[.!?…]["'”’]?)\s+/);
  const groups = Math.min(photoCount + 1, sentences.length);
  return Array.from({ length: groups }, (_, i) =>
    sentences
      .slice(Math.round((i * sentences.length) / groups), Math.round(((i + 1) * sentences.length) / groups))
      .join(" "),
  );
}

/** 여행기 제목. 지명이 하나뿐인 코스는 도착지가 "한 바퀴"로 저장돼 있다 */
export function storyTitle(from: string, to: string): string {
  return to === "한 바퀴" ? `${from} 한 바퀴 걸은 날` : `${from}에서 ${to}까지 걸은 날`;
}
