import { cn } from '@/lib/utils'

export interface LegendItem {
  label: string
  /** Tailwind classes for the swatch, matching the marker style in map.css. */
  swatch: string
  count?: number
  /** When set, the item is a toggle that shows/hides its layer. */
  visible?: boolean
  onToggle?: () => void
}

/** Legend below a map. Identity is given by text + shape, never by colour alone. */
export function MapLegend({ items }: { items: LegendItem[] }) {
  return (
    <ul aria-label="Map legend" className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-xs">
      {items.map((item) => {
        const content = (
          <>
            <span aria-hidden="true" className={cn('inline-block shrink-0', item.swatch)} />
            {item.label}
            {item.count !== undefined && <span className="text-muted-foreground tabular-nums">({item.count})</span>}
          </>
        )
        return (
          <li key={item.label}>
            {item.onToggle ? (
              <button
                type="button"
                aria-pressed={item.visible}
                onClick={item.onToggle}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-md border px-2 py-1 transition-opacity',
                  !item.visible && 'opacity-45',
                )}
              >
                {content}
              </button>
            ) : (
              <span className="inline-flex items-center gap-1.5">{content}</span>
            )}
          </li>
        )
      })}
    </ul>
  )
}
