/**
 * Text wordmark for the demo app. Deliberately NOT the official Kotova logo:
 * this is an independent prototype and must not look like an official Kotova system.
 */
export function BrandMark() {
  return (
    <div className="flex items-center gap-3">
      <div
        aria-hidden="true"
        className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-white/10 font-heading text-sm font-extrabold tracking-wide text-white ring-1 ring-white/20"
      >
        KW
      </div>
      <div className="leading-tight">
        <p className="font-heading text-sm font-extrabold tracking-[0.06em] whitespace-nowrap text-white">
          KOTOVA WORKFORCE
        </p>
        <p className="text-xs text-white/65">Smart Cleaning Operations</p>
      </div>
    </div>
  )
}
