/** 밑줄 탭 (내 코스 필터, 공유 카드 비율) */
export function FilterTabs<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: readonly (readonly [T, string])[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div role="group" aria-label={label} className="flex gap-5 border-b border-line">
      {options.map(([key, text]) => (
        <button
          key={key}
          type="button"
          aria-pressed={value === key}
          onClick={() => onChange(key)}
          className={`h-11 min-w-11 border-b-2 text-[15px] font-semibold ${
            value === key ? "border-text" : "border-transparent text-text-mute"
          }`}
        >
          {text}
        </button>
      ))}
    </div>
  );
}
