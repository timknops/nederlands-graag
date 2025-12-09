interface FilterBadgeProps {
  label: string;
  onClear: () => void;
}

export default function FilterBadge({ label, onClear }: FilterBadgeProps) {
  return (
    <button
      type="button"
      onClick={onClear}
      className="badge badge-primary badge-soft badge-lg hover:badge-error cursor-pointer gap-1 transition-colors"
    >
      {label}
      <svg className="size-[1em]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
      </svg>
    </button>
  );
}
