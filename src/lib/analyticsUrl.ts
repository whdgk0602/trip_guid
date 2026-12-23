/**
 * 방문 측정에 보내는 주소. 물음표 뒤(`/generate?text=…`)에는 이용자가 적은 생활 동선이 들어 있어
 * 모두 지우고, 코스 id도 가려 화면 종류만 남긴다.
 */
export function analyticsUrl(url: string): string {
  const { origin, pathname } = new URL(url);
  return origin + pathname.replace(/^\/(my|course)\/[^/]+/, "/$1/[id]");
}
