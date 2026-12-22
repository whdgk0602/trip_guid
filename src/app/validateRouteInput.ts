/** 앞뒤 공백을 뺀 길이로 10~300자 (카운터는 입력 그대로 센다) */
export function isValidRouteInput(text: string): boolean {
  const length = text.trim().length;
  return length >= 10 && length <= 300;
}
