import { button } from '../../ui/buttons'
import { clock } from '../../ui/format'

// Pieces shared by the exercise screen and the power block screen.

export function Icon({ d, size = 24 }: { d: string; size?: number }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={d} />
    </svg>
  )
}
export const CHECK = 'M20 6 9 17l-5-5'

// The panel while resting: the countdown, ±15 s and what follows.
export function RestPanel({
  remaining,
  total,
  next,
  onAdjust,
  onAdd,
  onSkip,
}: {
  remaining: number
  total: number
  next: string
  onAdjust: (() => void) | null
  onAdd: (ms: number) => void
  onSkip: () => void
}) {
  // Rounded up: the timer doesn't show 0:00 while almost a second is still left.
  const seconds = Math.ceil(remaining / 1000)
  return (
    <>
      <div className="flex items-center justify-between">
        <span className="font-semibold text-body">Descanso</span>
        <span className="font-num text-foot text-ink-3">de {clock(total)}</span>
      </div>
      <div className="flex items-center justify-between gap-2">
        <span
          role="timer"
          className="font-bold font-num text-[64px] text-accent leading-[68px] tracking-[-.02em]"
        >
          {clock(seconds * 1000)}
        </span>
        <div className="flex gap-2">
          <button
            type="button"
            className="h-11 rounded-[14px] bg-fill px-4 font-semibold text-body"
            onClick={() => onAdd(-15_000)}
          >
            −15 s
          </button>
          <button
            type="button"
            className="h-11 rounded-[14px] bg-fill px-4 font-semibold text-body"
            onClick={() => onAdd(15_000)}
          >
            +15 s
          </button>
        </div>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-fill" aria-hidden="true">
        <i
          className="block h-full rounded-full bg-accent"
          style={{ width: `${Math.min(100, (100 * remaining) / total)}%` }}
        />
      </div>
      <div className="flex items-center justify-between gap-2">
        <span className="min-w-0 truncate font-num text-ink-2 text-sub">{next}</span>
        {onAdjust && (
          <button
            type="button"
            className="h-9 shrink-0 px-1 font-semibold text-accent text-sub"
            onClick={onAdjust}
          >
            Ajustar
          </button>
        )}
      </div>
      <button type="button" className={button.secondary} onClick={onSkip}>
        <Icon size={18} d="m6 4 10 8-10 8ZM19 5v14" />
        Saltar descanso
      </button>
    </>
  )
}
