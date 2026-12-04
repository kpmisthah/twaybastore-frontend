// ChristmasBadge.jsx — the red "CHRISTMAS" label on products ticked "Show in Christmas Page" in the admin.
// Same two shapes as BlackFridayBadge:
//  - <ChristmasBadge band />: a painted brush-stroke sticker ("Amazing Deal / Christmas / Sale") in the bottom-right corner of the product image.
//    The image container must be `relative`. size="sm" for small images (related products).
//  - <ChristmasBadge />: a small label, e.g. above the name on the product page.
export default function ChristmasBadge({ band = false, size = "md", className = "" }) {
  if (band) {
    // Painted brush-stroke sticker in the bottom-right corner: "AMAZING DEAL / CHRISTMAS / SALE".
    // The ragged paint edge comes from an SVG turbulence filter on a plain rectangle.
    const sm = size === "sm";
    const w = sm ? 84 : 150;
    const h = sm ? 46 : 82;
    const id = sm ? "xmas-paint-sm" : "xmas-paint";
    return (
      <div
        className={`pointer-events-none absolute z-10 -rotate-3 select-none origin-bottom-right ${
          sm ? "bottom-0 right-0 scale-90" : "bottom-1 right-1 scale-[0.6] sm:scale-[0.7] lg:scale-[0.65]"
        } ${className}`}
        style={{ width: w, height: h }}
      >
        <svg className="absolute inset-0" width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden="true">
          <defs>
            <filter id={id} x="-10%" y="-10%" width="120%" height="120%">
              <feTurbulence type="fractalNoise" baseFrequency={sm ? "0.07 0.12" : "0.04 0.09"} numOctaves="3" seed="7" result="n" />
              <feDisplacementMap in="SourceGraphic" in2="n" scale={sm ? 9 : 16} xChannelSelector="R" yChannelSelector="G" />
            </filter>
          </defs>
          <rect x={w * 0.07} y={h * 0.12} width={w * 0.86} height={h * 0.7} fill="#8a0a14" filter={`url(#${id})`} />
        </svg>
        <div
          className="relative flex h-full flex-col items-center justify-center text-center font-black uppercase leading-none text-white"
          style={{ paddingBottom: sm ? 4 : 8 }}
        >
          <span className={`font-bold tracking-wide ${sm ? "text-[6px]" : "text-[10px]"}`}>
            Amazing <span className="text-yellow-300">Deal</span>
          </span>
          <span
            className={`tracking-tight ${sm ? "text-[11px]" : "text-[19px]"}`}
            style={{ textShadow: "0 1px 0 rgba(0,0,0,.35)" }}
          >
            Christmas
          </span>
        </div>
        <span
          className={`absolute rotate-[-8deg] rounded-[3px] bg-green-600 font-extrabold uppercase leading-none text-white shadow ${
            sm ? "bottom-0 right-1 px-1 py-[1px] text-[6px]" : "bottom-0 right-2 px-2 py-[3px] text-[11px]"
          }`}
        >
          Sale
        </span>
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
