import { StarIcon } from "./icons";

/** Five SVG stars with partial fill for fractional ratings. */
export default function Stars({ rating }: { rating: number }) {
  const clamped = Math.max(0, Math.min(5, rating));
  return (
    <span
      className="relative inline-flex shrink-0"
      role="img"
      aria-label={`Rated ${rating} out of 5`}
    >
      <span className="flex text-slate-300">
        {Array.from({ length: 5 }, (_, i) => (
          <StarIcon key={i} filled className="h-3.5 w-3.5" />
        ))}
      </span>
      <span
        className="absolute inset-y-0 left-0 flex overflow-hidden text-amber-500"
        style={{ width: `${(clamped / 5) * 100}%` }}
        aria-hidden
      >
        {Array.from({ length: 5 }, (_, i) => (
          <StarIcon key={i} filled className="h-3.5 w-3.5 shrink-0" />
        ))}
      </span>
    </span>
  );
}
