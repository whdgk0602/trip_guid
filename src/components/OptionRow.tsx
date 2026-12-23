/** 한 줄 라디오 선택지 (저장 공개 범위, 결제수단) */
export function OptionRow({
  name,
  value,
  title,
  description,
  checked,
  onSelect,
}: {
  name: string;
  value: string;
  title: string;
  description: string;
  checked: boolean;
  onSelect: () => void;
}) {
  return (
    <label className="flex min-h-16 items-center gap-3 border-b border-line py-2">
      <span className="flex-1">
        <span className="block text-body leading-[1.6] font-semibold">{title}</span>
        <span className="block text-meta text-text-mute">{description}</span>
      </span>
      <input
        type="radio"
        name={name}
        value={value}
        checked={checked}
        onChange={onSelect}
        className="m-0 size-5 shrink-0 accent-primary"
      />
    </label>
  );
}
