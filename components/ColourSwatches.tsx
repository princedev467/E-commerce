import type { ColourVariant } from "@/db/schema";

/** Small round colour swatches for a product's colour variants. */
export default function ColourSwatches({
  variants,
  max = 5,
}: {
  variants: ColourVariant[];
  max?: number;
}) {
  if (!variants || variants.length === 0) return null;
  const shown = variants.slice(0, max);
  return (
    <span
      className="inline-flex items-center gap-1"
      aria-label={`Colours: ${variants.map((v) => v.name).join(", ")}`}
    >
      {shown.map((variant) => (
        <span
          key={variant.name}
          title={variant.name}
          className="h-3.5 w-3.5 rounded-full border border-slate-300"
          style={{ backgroundColor: variant.hex }}
        />
      ))}
      {variants.length > max && (
        <span className="text-[11px] font-medium text-slate-500">
          +{variants.length - max}
        </span>
      )}
    </span>
  );
}
