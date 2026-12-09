import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import {
  addRest,
  completeRow,
  endRest,
  type LogTarget,
  resumeExercise,
  saveRow,
  skipExercise,
} from '../../data/actions'
import type { Session, SetRecord } from '../../data/db'
import { lastTime } from '../../domain/lastTime'
import { POWER_NAME } from '../../domain/prescription'
import { buildPowerRows, completesSet, currentRow, type PowerRow } from '../../domain/sets'
import { routine } from '../../routine/routine'
import { button } from '../../ui/buttons'
import { clock, formatNumber, shortDate } from '../../ui/format'
import { Sheet } from '../../ui/Sheet'
import { Stepper } from '../../ui/Stepper'
import {
  type AnySessionSlot,
  nextSlot,
  type PowerPart,
  type PowerSessionSlot,
  sessionDay,
  slotName,
} from '../session/model'
import { PowerCard } from './PowerCard'
import { CHECK, Icon, RestPanel } from './parts'

const rowKey = (r: { number: number; part: number }) => `${r.number}:${r.part}`
// "CARG", "SALT": the first word of the exercise, short, next to the complex number.
const short = (p: PowerPart) => (p.exercise.name.split(' ')[0] ?? '').slice(0, 4).toUpperCase()
const HEIGHT_STEP = 5

const unitText = (p: PowerPart) => (p.unit === 'bricks' ? 'ladrillos' : p.unit)

// A power block in the session: each complex is the first exercise and then the second. Rows
// work like the sides of a unilateral; the check is speed, not tempo. Completing the first
// exercise starts the short rest of the pair; completing the complex, the one between complexes.
export function PowerPage({
  session,
  sessions,
  slots,
  current,
  history,
  now,
  keyboard,
}: {
  session: Session
  sessions: Session[]
  slots: AnySessionSlot[]
  current: PowerSessionSlot
  history: SetRecord[]
  now: number
  keyboard: number
}) {
  const navigate = useNavigate()
  const [selection, setSelection] = useState<string | null>(null)
  const [draft, setDraft] = useState<PowerRow | null>(null)
  const [adjusting, setAdjusting] = useState(false)
  const [options, setOptions] = useState(false)

  const partOf = (r: { part: number }) => current.parts[r.part === 1 ? 1 : 0]
  const refs = current.parts.map((p) =>
    lastTime(sessions, history, {
      exerciseId: p.exercise.id,
      day: session.day,
      signature: p.signature,
      currentSession: session.id,
      ...(session.backfilled ? { before: session.date } : {}),
    }),
  )
  const rows = buildPowerRows(
    current.sets,
    current.parts.map((p) => ({
      exerciseId: p.exercise.id,
      repsMin: p.reps.min,
      unit: p.unit,
      step: p.step,
    })),
    refs.map((r) => r.primary?.sets ?? null),
    current.saved,
  )
  const pending = currentRow(rows)
  const selected = (selection ? rows.find((r) => rowKey(r) === selection) : null) ?? pending
  // Edited locally and saved in the background, as in the exercise screen.
  const inPanel =
    draft && selected && rowKey(draft) === rowKey(selected) && draft.unit === selected.unit
      ? draft
      : selected
  const previousOf = (r: PowerRow) => {
    const sets = refs[r.part]?.primary?.sets
    return sets?.find((s) => s.number === r.number) ?? sets?.at(-1)
  }
  const reference = refs.find((r) => r.primary)?.primary ?? null

  const targetOf = (r: PowerRow): LogTarget => ({
    sessionId: session.id,
    slotId: current.slot.id,
    exerciseId: r.exerciseId,
    signature: partOf(r).signature,
  })
  const next = nextSlot(slots, current.slot.id)
  const rest = session.rest ?? null
  const resting = rest !== null && now < rest.endsAt
  const overtime = rest !== null && !resting ? now - rest.endsAt : null
  const mode = resting && !selection && !adjusting ? 'rest' : selected ? 'set' : 'done'
  const position = slots.findIndex((s) => s.slot.id === current.slot.id) + 1
  const missingWeight = (r: PowerRow) => partOf(r).exercise.load !== 'none' && r.weight === null

  const complete = async (row: PowerRow) => {
    if (row.done) {
      await saveRow(targetOf(row), row)
    } else {
      const after = rows.map((r) => (rowKey(r) === rowKey(row) ? { ...r, done: true } : r))
      // The timer ends at the minimum of each range. Logging a past session has no rest.
      const closes = completesSet(after, row.number)
      const seconds = session.backfilled
        ? null
        : closes
          ? current.slot.rest.min
          : current.slot.pairRest.min
      await completeRow(targetOf(row), row, seconds)
    }
    setSelection(null)
    setDraft(null)
    setAdjusting(false)
  }

  const tapCheck = (row: PowerRow) => {
    if (row.done) void saveRow(targetOf(row), { ...row, done: false })
    else void complete(row)
  }

  const speedDone = rows.filter((r) => r.done)

  return (
    <div className="mx-auto flex min-h-dvh max-w-app flex-col gap-2.5 px-4 pt-[env(safe-area-inset-top)]">
      <nav className="-mx-2.5 flex h-11 items-center justify-between">
        <Link
          to="/session"
          className="flex h-11 items-center gap-0.5 pr-2.5 pl-1 text-accent text-body"
        >
          <Icon d="m15 18-6-6 6-6" />
          {sessionDay(routine, session).name}
        </Link>
        <span className="font-num font-semibold text-ink-2 text-sub">
          {position} de {slots.length}
        </span>
        <button
          type="button"
          onClick={() => setOptions(true)}
          aria-label="Opciones del bloque"
          className="flex size-11 items-center justify-center rounded-full text-accent"
        >
          <Icon d="M5 12h.01M12 12h.01M19 12h.01" />
        </button>
      </nav>

      <header className="flex flex-col gap-0.5">
        <h1 className="font-bold text-title tracking-[-.015em]">{POWER_NAME}</h1>
        <p className="text-ink-2 text-sub">
          {current.parts.map((p) => p.exercise.name).join(' → ')}
        </p>
      </header>

      <PowerCard slot={current.slot} complexes={current.sets} parts={current.parts} />

      <section
        className="flex items-center gap-2 rounded-card bg-surface px-3.5 py-2.5"
        aria-label="La vez anterior"
      >
        {reference ? (
          <>
            <span className="size-2 shrink-0 rounded-full bg-accent" aria-hidden="true" />
            <span className="min-w-0 flex-1 text-foot text-ink-2">
              <b className="font-semibold text-ink">{shortDate(reference.session.date)}</b> · la vez
              anterior
            </span>
            <span className="flex h-[22px] items-center rounded-full bg-accent-soft px-2 font-semibold text-[12px] text-accent-ink">
              Prellenado
            </span>
          </>
        ) : (
          <p className="text-foot text-ink-3">
            Primera vez con este bloque: anotá el peso con el que arranques.
          </p>
        )}
      </section>

      <section className="rounded-card bg-surface px-1.5 pt-0.5 pb-1.5" aria-label="Complejos">
        <div
          className="grid h-[30px] grid-cols-[minmax(0,1fr)_36px_44px] items-center pl-1.5"
          aria-hidden="true"
        >
          <div className="grid grid-cols-[62px_minmax(0,1fr)_62px_50px] items-center gap-x-1">
            <span className="font-semibold text-[12px] text-ink-3">Complejo</span>
            <span className="font-semibold text-[12px] text-ink-3">Anterior</span>
            <span className="text-center font-semibold text-[12px] text-ink-3">Carga</span>
            <span className="text-center font-semibold text-[12px] text-ink-3">Reps</span>
          </div>
          <span className="text-center font-semibold text-[12px] text-ink-3">Vel.</span>
          <span />
        </div>
        {rows.map((r) => {
          const part = partOf(r)
          const isCurrent = mode === 'set' && selected && rowKey(selected) === rowKey(r)
          const prev = previousOf(r)
          const name = part.exercise.name.toLowerCase()
          return (
            <div
              key={rowKey(r)}
              className={`grid h-[52px] grid-cols-[minmax(0,1fr)_36px_44px] items-center rounded-[14px] pl-1.5 ${
                isCurrent ? 'bg-accent-soft shadow-[inset_0_0_0_2px_var(--color-accent)]' : ''
              } ${r.part === 0 && r.number > 1 ? 'mt-1' : ''}`}
            >
              <button
                type="button"
                onClick={() => setSelection(rowKey(r))}
                aria-label={`Editar complejo ${r.number}, ${name}`}
                className="grid h-[52px] grid-cols-[62px_minmax(0,1fr)_62px_50px] items-center gap-x-1 text-left"
              >
                <span className="inline-flex items-center gap-1">
                  <span
                    className={`inline-flex size-7 items-center justify-center rounded-full font-bold font-num text-[14px] ${isCurrent ? 'bg-accent text-white' : r.done ? 'bg-ink text-white' : 'bg-fill text-ink-2'}`}
                  >
                    {r.number}
                  </span>
                  <span
                    className={`font-bold text-[11px] ${isCurrent ? 'text-accent-ink' : 'text-ink-3'}`}
                  >
                    {short(part)}
                  </span>
                </span>
                <span className="truncate font-num text-ink-3 text-sub">
                  {prev ? measure(prev, part) : '—'}
                </span>
                <span
                  className={`text-center font-bold font-num text-[20px] ${r.done || isCurrent ? 'text-ink' : 'text-ink-3/60'}`}
                >
                  {part.exercise.height
                    ? r.height === null
                      ? '—'
                      : formatNumber(r.height)
                    : r.weight === null
                      ? '—'
                      : formatNumber(r.weight)}
                  {part.exercise.height && r.height !== null && (
                    <span className="ml-0.5 font-semibold text-[11px]">cm</span>
                  )}
                </span>
                <span
                  className={`text-center font-bold font-num text-[20px] ${r.done || isCurrent ? 'text-ink' : 'text-ink-3/60'}`}
                >
                  {r.reps}
                </span>
              </button>
              <span
                className="flex justify-center"
                role="img"
                aria-label={
                  r.done
                    ? r.speedOk
                      ? 'Salió rápido'
                      : 'Alguna rep salió lenta'
                    : 'Velocidad sin marcar'
                }
              >
                <span
                  className={`inline-flex size-[22px] items-center justify-center rounded-[7px] ${!r.done ? 'shadow-[inset_0_0_0_1.5px_var(--color-line-strong)] text-transparent' : r.speedOk ? 'bg-accent-soft text-accent-ink' : 'bg-warn-soft text-warn'}`}
                >
                  <Icon size={14} d={r.done && !r.speedOk ? 'M6 12h12' : CHECK} />
                </span>
              </span>
              <button
                type="button"
                onClick={() => tapCheck(r)}
                aria-label={`${r.done ? 'Desmarcar' : 'Completar'} complejo ${r.number}, ${name}`}
                className="flex size-11 items-center justify-center"
                disabled={!r.done && missingWeight(r)}
              >
                <span
                  className={`inline-flex size-[30px] items-center justify-center rounded-full ${r.done ? 'bg-accent text-white' : 'text-transparent shadow-[inset_0_0_0_2px_var(--color-line-strong)]'}`}
                >
                  <Icon size={18} d={CHECK} />
                </span>
              </button>
            </div>
          )
        })}
      </section>

      <div className="h-[340px] shrink-0" aria-hidden="true" />

      <section
        aria-label="Complejo actual"
        className="fixed inset-x-0 z-20 mx-auto flex max-w-app flex-col gap-3 rounded-t-[26px] bg-surface px-4 pt-3.5 shadow-panel"
        style={{
          bottom: keyboard,
          paddingBottom: keyboard ? 12 : 'calc(env(safe-area-inset-bottom) + 12px)',
        }}
      >
        {mode === 'rest' && rest && (
          <RestPanel
            remaining={rest.endsAt - now}
            total={rest.total}
            next={
              pending
                ? `Sigue: ${partOf(pending).exercise.name.toLowerCase()} · complejo ${pending.number}`
                : next
                  ? `Sigue: ${slotName(next)}`
                  : 'Terminaste todos los ejercicios'
            }
            onAdjust={pending ? () => setAdjusting(true) : null}
            onAdd={(ms) => void addRest(session.id, ms)}
            onSkip={() => void endRest(session.id)}
          />
        )}

        {mode === 'set' && inPanel && (
          <PowerPanel
            row={inPanel}
            part={partOf(inPanel)}
            complexes={current.sets}
            previous={previousOf(inPanel)}
            overtime={overtime}
            onChange={(r) => {
              setDraft(r)
              void saveRow(targetOf(r), r)
            }}
            onComplete={(r) => void complete(r)}
          />
        )}

        {mode === 'done' && (
          <>
            <div className="flex items-center gap-3">
              <span className="flex size-10 items-center justify-center rounded-full bg-ink text-white">
                <Icon d={CHECK} />
              </span>
              <div className="flex flex-col">
                <span className="font-semibold text-body">{POWER_NAME}</span>
                <span className="text-foot text-ink-3">
                  Hiciste {current.setsDone} complejos · rápido en{' '}
                  {speedDone.filter((r) => r.speedOk).length} de {speedDone.length}
                </span>
              </div>
            </div>
            {next ? (
              <Link to={`/session/exercise/${next.slot.id}`} className={button.primary}>
                Siguiente: {slotName(next)}
              </Link>
            ) : (
              <Link to="/session" className={button.primary}>
                Volver a la sesión
              </Link>
            )}
          </>
        )}
      </section>

      <Sheet
        open={options}
        onClose={() => setOptions(false)}
        title={POWER_NAME}
        description="Opciones de este bloque"
      >
        <div className="overflow-hidden rounded-2xl bg-surface-2">
          {current.skipped ? (
            <button
              type="button"
              onClick={() => {
                void resumeExercise(session.id, current.slot.id)
                setOptions(false)
              }}
              className="flex min-h-[52px] w-full items-center gap-3 px-4 text-left"
            >
              <span className="flex-1">Retomar este bloque</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                void skipExercise(session.id, current.slot.id)
                setOptions(false)
                navigate(next ? `/session/exercise/${next.slot.id}` : '/session')
              }}
              className="flex min-h-[52px] w-full items-center gap-3 px-4 text-left"
            >
              <span className="flex-1">Saltear este bloque hoy</span>
            </button>
          )}
        </div>
        <button type="button" className={button.neutral} onClick={() => setOptions(false)}>
          Listo
        </button>
      </Sheet>
    </div>
  )
}

// "40 × 3" for the loaded exercise, "3 · 60 cm" for the jumps.
function measure(s: { weight: number | null; reps: number; height: number | null }, p: PowerPart) {
  if (p.exercise.height)
    return s.height === null ? `${s.reps}` : `${s.reps} · ${formatNumber(s.height)} cm`
  return s.weight === null ? `${s.reps}` : `${formatNumber(s.weight)} × ${s.reps}`
}

function PowerPanel({
  row,
  part,
  complexes,
  previous,
  overtime,
  onChange,
  onComplete,
}: {
  row: PowerRow
  part: PowerPart
  complexes: number
  previous: { weight: number | null; reps: number; height: number | null } | undefined
  overtime: number | null
  onChange: (r: PowerRow) => void
  onComplete: (r: PowerRow) => void
}) {
  const loaded = part.exercise.load !== 'none'
  const missingWeight = loaded && row.weight === null
  const name = part.exercise.name.toLowerCase()

  return (
    <>
      {overtime !== null && (
        <div
          role="status"
          className="-mx-4 -mt-3.5 flex items-center justify-between rounded-t-[26px] bg-accent px-4 py-3 font-semibold text-sub text-white"
        >
          <span>Terminó el descanso</span>
          <span className="font-num">hace {clock(overtime)}</span>
        </div>
      )}
      <div className="flex items-center justify-between gap-2">
        <span className="min-w-0 truncate font-semibold text-body">
          Complejo {row.number} de {complexes} · {part.exercise.name}
        </span>
        {previous && (
          <span className="shrink-0 font-num text-foot text-ink-3">
            Anterior {measure(previous, part)}
          </span>
        )}
      </div>
      <div className="flex gap-2.5">
        {loaded && (
          <Stepper
            value={row.weight}
            onChange={(weight) => onChange({ ...row, weight })}
            step={part.step}
            unit={`${unitText(part)} · ±${formatNumber(part.step)}`}
            label="Peso"
          />
        )}
        {part.exercise.height && (
          <Stepper
            value={row.height}
            onChange={(height) => onChange({ ...row, height })}
            step={HEIGHT_STEP}
            unit={`cm · ±${HEIGHT_STEP}`}
            label="Altura del cajón"
          />
        )}
        <Stepper
          value={row.reps}
          onChange={(reps) => onChange({ ...row, reps: reps ?? row.reps })}
          step={1}
          unit="reps"
          label="Repeticiones"
          decimals={false}
        />
      </div>
      <div className="flex gap-2.5">
        <button
          type="button"
          aria-pressed={row.speedOk === true}
          onClick={() => onChange({ ...row, speedOk: !row.speedOk })}
          className={`flex h-14 w-[146px] shrink-0 items-center justify-center gap-2 rounded-2xl font-semibold text-sub ${
            row.speedOk
              ? 'bg-accent-soft text-accent-ink shadow-[inset_0_0_0_1.5px_var(--color-accent)]'
              : 'text-ink-2 shadow-[inset_0_0_0_1.5px_var(--color-line-strong)]'
          }`}
        >
          <span
            className={`inline-flex size-5 items-center justify-center rounded-md ${row.speedOk ? 'bg-accent text-white' : 'text-transparent shadow-[inset_0_0_0_2px_currentColor]'}`}
          >
            <Icon size={14} d={CHECK} />
          </span>
          Velocidad ok
        </button>
        <button
          type="button"
          disabled={missingWeight}
          onClick={() => onComplete(row)}
          className={`${button.primary} w-auto flex-1`}
        >
          {!missingWeight && <Icon size={18} d={CHECK} />}
          {missingWeight
            ? 'Escribí el peso'
            : row.done
              ? 'Guardar cambios'
              : `Completar ${name.split(' ')[0]}`}
        </button>
      </div>
    </>
  )
}
