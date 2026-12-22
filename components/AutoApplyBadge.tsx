/** Marks applications submitted through Auto Apply (not Gmail sync). */
export function AutoApplyBadge({ className = "" }: { className?: string }) {
  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-full bg-scale-purple/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-scale-purple ring-1 ring-scale-purple/20 ${className}`.trim()}
    >
      Auto Apply
    </span>
  );
}