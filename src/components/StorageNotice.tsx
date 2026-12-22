import { Icon } from "./Icon";

/** NFR-6: 로그인 없이 브라우저에만 저장된다는 안내 */
export function StorageNotice() {
  return (
    <div className="flex gap-2 rounded-[14px] bg-mute px-4 py-3.5 text-label leading-[1.55] text-ink-2">
      <Icon name="info" size={18} className="mt-0.5" />
      <span>코스는 이 브라우저에만 저장돼요. 브라우저 데이터를 지우거나 기기를 바꾸면 사라질 수 있어요.</span>
    </div>
  );
}
