// ChristmasBadge.jsx — the red "CHRISTMAS" label on products ticked "Show in Christmas Page" in the admin.
// Same two shapes as BlackFridayBadge:
//  - <ChristmasBadge band />: a diagonal ribbon across the top-right corner of the product image.
//    The image container must be `relative` and the card (or container) `overflow-hidden`, which cuts
//    the ribbon's ends off at the corner. size="sm" for small images (related products).
//  - <ChristmasBadge />: a small label, e.g. above the name on the product page.
export default function ChristmasBadge({ band = false, size = "md", className = "" }) {
  if (band) {
    const ribbon =
      size === "sm"
        ? "top-[22px] -right-[37px] w-[130px] py-[2px] text-[8px] tracking-[0.08em]"
        : "top-[33px] -right-[58px] w-[200px] py-1 text-[10px] tracking-[0.1em]";
    return (
      <div
        className={`pointer-events-none absolute z-10 rotate-45 whitespace-nowrap bg-red-700 text-center font-extrabold uppercase leading-none text-white shadow-md ${ribbon} ${className}`}
      >
        Christmas
      </div>
    );
  }
  return (
    <span
      className={`inline-flex items-center rounded-md bg-red-700 text-white text-[10px] sm:text-[11px] font-extrabold uppercase tracking-wider px-2 py-1 shadow-md ${className}`}
    >
      Christmas
    </span>
  );
}
