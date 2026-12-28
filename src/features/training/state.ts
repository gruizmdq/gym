import type { Session } from '../../data/db'
import type { IsoDate } from '../../domain/dates'
import { currentMesocycle, type MesocycleRecord } from '../../domain/mesocycle'
import {
  activeExercise,
  dayNotices,
  daySlots,
  type PowerPrescription,
  type Prescription,
  powerPrescription,
  prescription,
  weekSummary,
} from '../../domain/prescription'
import { followingDay, rotationState, upNext } from '../../domain/rotation'
import type { Day, Plan, PowerSlot, Routine, Slot } from '../../routine/schema'

// Joins the domain with what is stored to build what Today, the session and Settings show.

export function abbreviation(day: Day): string {
  return day.name
    .split(' ')
    .map((p) => p[0] ?? '')
    .join('')
    .toUpperCase()
}

export function findPlan(routine: Routine, id: string): Plan {
  const plan = routine.plans.find((p) => p.id === id) ?? routine.plans[0]
  if (!plan) throw new Error('The routine has no plans')
  return plan
}

export function findDay(plan: Plan, key: string): Day {
  const day = plan.days.find((d) => d.key === key) ?? plan.days[0]
  if (!day) throw new Error(`Plan ${plan.id} has no days`)
  return day
}

export const sequenceOf = (routine: Routine) => (plan: string) =>
  findPlan(routine, plan).days.map((d) => d.key)

export type DayItem =
  | ({ kind: 'hypertrophy'; slot: Slot } & Prescription)
  | ({ kind: 'power'; slot: PowerSlot } & PowerPrescription)

export function dayExercises(
  routine: Routine,
  day: Day,
  week: number,
  mesocycle: number,
): DayItem[] {
  return daySlots(day, mesocycle).map((slot) =>
    slot.type === 'power'
      ? { kind: 'power', slot, ...powerPrescription(routine, slot, week) }
      : { kind: 'hypertrophy', slot, ...prescription(routine, slot, week, mesocycle) },
  )
}

// A power block's complexes count as its sets.
export const itemSets = (e: DayItem) => (e.kind === 'power' ? e.complexes : e.sets)

// Which exercise is the main one that rotates by mesocycle, if the plan has one.
function rotatingMain(routine: Routine, plan: Plan, mesocycle: number) {
  for (const day of plan.days) {
    const slot = day.slots.find(
      (s): s is Slot => s.type === 'hypertrophy' && !!s.rotationByMesocycle,
    )
    if (!slot) continue
    const id = activeExercise(slot, mesocycle)
    const exercise = routine.exercises.find((e) => e.id === id)
    if (exercise) return { day, exercise }
  }
  return null
}

export function buildTraining(
  routine: Routine,
  records: MesocycleRecord[],
  sessions: Session[],
  date: IsoDate,
) {
  const meso = currentMesocycle(records, date, routine.mesocycle.weeks.length)
  if (!meso) return null

  const plan = findPlan(routine, meso.plan)
  const daysOf = sequenceOf(routine)
  const upcoming = upNext(plan.id, sessions, daysOf)
  const inProgress = sessions.find((s) => s.status === 'in-progress')

  // A session in progress keeps the plan, week and mesocycle it started with.
  const dayPlan = inProgress ? findPlan(routine, inProgress.plan) : plan
  const day = findDay(dayPlan, upcoming.day)
  const week = inProgress?.week ?? meso.week
  const mesocycle = inProgress?.mesocycle ?? meso.number
  const exercises = dayExercises(routine, day, week, mesocycle)

  // A backfilled session has no real duration.
  const last = sessions
    .filter((s) => s.day === day.key && s.status === 'finished' && s.finishedAt && !s.backfilled)
    .sort((a, b) => b.sortOrder - a.sortOrder)[0]

  return {
    meso,
    plan,
    day,
    resume: upcoming.resume,
    sessionInProgress: inProgress,
    week: weekSummary(routine, week, mesocycle),
    exercises,
    totalSets: exercises.reduce((total, e) => total + itemSets(e), 0),
    notices: dayNotices(day, week),
    rotation: rotationState(plan.id, sessions, daysOf).map((r) => ({
      ...r,
      day: findDay(plan, r.day),
    })),
    // What follows once today's is done or skipped.
    next: findDay(
      dayPlan,
      followingDay(
        dayPlan.id,
        sessions,
        inProgress ?? { plan: dayPlan.id, day: day.key, date, sortOrder: Number.POSITIVE_INFINITY },
        daysOf,
      ),
    ),
    lastDuration: last?.finishedAt ? last.finishedAt - last.startedAt : null,
    // The plan can change when a mesocycle starts, until its first session.
    canChangePlan: !sessions.some((s) => s.mesocycle === meso.number && s.status !== 'discarded'),
    main: rotatingMain(routine, plan, meso.number),
  }
}

export type Training = NonNullable<ReturnType<typeof buildTraining>>
