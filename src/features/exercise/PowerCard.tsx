import type { PowerPart } from '../../domain/prescription'
import type { PowerSlot } from '../../routine/schema'
import { clock, range } from '../../ui/format'

const restRange = (r: { min: number; max: number }) =>
  r.min === r.max ? clock(r.min * 1000) : `${clock(r.min * 1000)}–${clock(r.max * 1000)}`

// The prescription of a power block: complexes, the pair in order and both rests. No tempo,
// RIR or technique: the goal is speed.
export function PowerCard({
  slot,
  complexes,
  parts,
}: {
  slot: PowerSlot
  complexes: number
  parts: { exercise: PowerPart['exercise']; reps: PowerPart['reps'] }[]
}) {
  return (
    <section className="overflow-hidden rounded-card bg-surface" aria-label="Prescripción">
      <dl className="grid grid-cols-3 py-3">
        {[
          ['Complejos', String(complexes)],
          ['En el par', restRange(slot.pairRest)],
          ['Entre complejos', restRange(slot.rest)],
        ].map(([k, v]) => (
          <div
            key={k}
            className="flex flex-col items-center gap-0.5 border-line border-r last:border-r-0"
          >
            <dt className="font-semibold text-[12px] text-ink-3 leading-4">{k}</dt>
            <dd className="font-bold font-num text-[18px] leading-[22px]">{v}</dd>
          </div>
        ))}
      </dl>
      <ol className="flex flex-col gap-1 border-line border-t px-3.5 py-2.5 text-[14px] leading-[19px]">
        {parts.map((p, i) => (
          <li key={p.exercise.id} className="flex items-baseline gap-2">
            <span className="font-num font-semibold text-ink-3">{i + 1}</span>
            <span className="min-w-0 flex-1">
              <b className="font-semibold">{p.exercise.name}</b>
              {p.exercise.detail ? (
                <span className="text-ink-3"> · {p.exercise.detail}</span>
              ) : null}
            </span>
            <span className="font-num text-ink-2">{range(p.reps)} reps</span>
          </li>
        ))}
      </ol>
      <p className="border-line border-t bg-surface-2 px-3.5 py-2.5 text-[14px] text-ink-2 leading-[19px]">
        <b className="font-semibold text-ink">Velocidad máxima, lejos del fallo:</b> si una rep sale
        lenta, la serie termina ahí.
      </p>
      {slot.note && (
        <p className="border-line border-t px-3.5 py-2.5 text-[14px] text-ink-2 leading-[19px]">
          {slot.note}
        </p>
      )}
    </section>
  )
}
