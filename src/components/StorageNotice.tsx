/** NFR-6: 로그인 없이 브라우저에만 저장된다는 안내 */
export function StorageNotice() {
  return (
    <p className="text-caption text-text-mute">
      코스는 이 브라우저에만 저장돼요. 브라우저 데이터를 지우거나 기기를 바꾸면 사라질 수 있어요.
    </p>
  );
}
