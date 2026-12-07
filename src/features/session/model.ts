import type { ExerciseSetting, Session, SetRecord } from '../../data/db'
import { powerSignature, signature } from '../../domain/lastTime'
import {
  activeExercise,
  daySlots,
  POWER_NAME,
  powerPrescription,
  prescription,
  weekOf,
} from '../../domain/prescription'
import { type Side, sides, type Unit } from '../../domain/sets'
import type { Day, Exercise, PowerSlot, Routine, Slot } from '../../routine/schema'
import { findDay, findPlan } from '../training/state'

// What the session in progress needs to know about each slot: which exercise is being done,
// how it is logged and how much is left.
export interface SessionSlot {
  kind: 'hypertrophy'
  slot: Slot
  exercise: Exercise
  options: Exercise[]
  sets: number
  reps: { min: number; max: number }
  rir: { min: number; max: number } | null
  technique: ReturnType<typeof prescription>['technique']
  unit: Unit
  step: number
  signature: string
  sides: (Side | null)[]
  saved: SetRecord[]
  setsDone: number
  skipped: boolean
}

export interface PowerPart {
  exercise: Exercise
  reps: { min: number; max: number }
  unit: Unit
  step: number
  signature: string
}

// A power block: each complex is the first exercise and then the second, like the two sides of
// a unilateral. `sets` counts complexes.
export interface PowerSessionSlot {
  kind: 'power'
  slot: PowerSlot
  parts: [PowerPart, PowerPart]
  sets: number
  saved: SetRecord[]
  setsDone: number
  skipped: boolean
}

export type AnySessionSlot = SessionSlot | PowerSessionSlot

export const slotName = (s: AnySessionSlot) => (s.kind === 'power' ? POWER_NAME : s.exercise.name)

export function exerciseById(routine: Routine, id: string): Exercise {
  const e = routine.exercises.find((x) => x.id === id)
  if (!e) throw new Error(`Exercise ${id} does not exist`)
  return e
}

export function settingFor(exercise: Exercise, settings: Map<string, ExerciseSetting>) {
  const a = settings.get(exercise.id)
  return a ?? { unit: 'kg' as const, step: exercise.increment ?? 2.5 }
}

export function sessionDay(routine: Routine, session: Session): Day {
  return findDay(findPlan(routine, session.plan), session.day)
}

export function sessionSlots(
  routine: Routine,
  session: Session,
  sets: SetRecord[],
  settings: Map<string, ExerciseSetting>,
): AnySessionSlot[] {
  const day = sessionDay(routine, session)
  const week = weekOf(routine, session.week)

  return daySlots(day, session.mesocycle).map((slot): AnySessionSlot => {
    if (slot.type === 'power') return powerSlot(routine, session, day, slot, sets, settings)
    const p = prescription(routine, slot, session.week, session.mesocycle)
    const fromRoutine = activeExercise(slot, session.mesocycle)
    const exercise = exerciseById(routine, session.chosen?.[slot.id] ?? fromRoutine)
    const options = [fromRoutine, ...(slot.alternatives ?? [])].map((id) =>
      exerciseById(routine, id),
    )
    const { unit, step } = settingFor(exercise, settings)
    const exerciseSides = sides(exercise.unilateral, slot.firstSide)
    const saved = sets.filter((s) => s.slotId === slot.id && s.exerciseId === exercise.id)
    const total = p.sets + (session.extraSets?.[slot.id] ?? 0)
    // A unilateral set counts when both sides are done.
    let setsDone = 0
    for (let i = 1; i <= Math.max(total, ...saved.map((g) => g.number)); i++) {
      const rows = saved.filter((g) => g.number === i && g.done)
      if (rows.length >= exerciseSides.length) setsDone += 1
    }

    return {
      kind: 'hypertrophy',
      slot,
      exercise,
      options,
      sets: Math.max(total, ...saved.map((g) => g.number)),
      reps: p.reps,
      // The chosen alternative decides the category (compound or isolation).
      rir: week.rir?.[exercise.category] ?? null,
      technique: p.technique,
      unit,
      step,
      signature: signature(day.key, exercise.id, slot),
      sides: exerciseSides,
      saved,
      setsDone,
      skipped: session.skipped?.includes(slot.id) ?? false,
    }
  })
}

function powerSlot(
  routine: Routine,
  session: Session,
  day: Day,
  slot: PowerSlot,
  sets: SetRecord[],
  settings: Map<string, ExerciseSetting>,
): PowerSessionSlot {
  const p = powerPrescription(routine, slot, session.week)
  const [first, second] = p.parts.map((part): PowerPart => {
    const { unit, step } = settingFor(part.exercise, settings)
    return {
      exercise: part.exercise,
      reps: part.reps,
      unit,
      step,
      signature: powerSignature(day.key, part.exercise.id, part.reps),
    }
  }) as [PowerPart, PowerPart]
  const ids = [first.exercise.id, second.exercise.id]
  const saved = sets.filter((s) => s.slotId === slot.id && ids.includes(s.exerciseId))
  const total = Math.max(p.complexes, ...saved.map((g) => g.number))
  // A complex counts when both of its exercises are done.
  let setsDone = 0
  for (let i = 1; i <= total; i++) {
    if (ids.every((id) => saved.some((g) => g.number === i && g.exerciseId === id && g.done))) {
      setsDone += 1
    }
  }
  return {
    kind: 'power',
    slot,
    parts: [first, second],
    sets: total,
    saved,
    setsDone,
    skipped: session.skipped?.includes(slot.id) ?? false,
  }
}

// The next part of a power block to do: which exercise and in which complex.
export function nextPowerPart(s: PowerSessionSlot): { part: PowerPart; number: number } | null {
  for (let number = 1; number <= s.sets; number++) {
    for (const part of s.parts) {
      const done = s.saved.some(
        (g) => g.number === number && g.exerciseId === part.exercise.id && g.done,
      )
      if (!done) return { part, number }
    }
  }
  return null
}

export const isPending = (s: AnySessionSlot) => !s.skipped && s.setsDone < s.sets

// How the slot's unit reads on screen.
export function unitLabel(s: SessionSlot): string {
  if (s.unit === 'bricks') return 'ladrillos'
  return s.exercise.load === 'per-dumbbell' ? `${s.unit} c/u` : s.unit
}

// The next exercise with sets left, starting from the one after the current one.
export function nextSlot(slots: AnySessionSlot[], currentId?: string): AnySessionSlot | null {
  const i = slots.findIndex((s) => s.slot.id === currentId)
  const order = [...slots.slice(i + 1), ...slots.slice(0, Math.max(i, 0))]
  return order.find(isPending) ?? null
}
