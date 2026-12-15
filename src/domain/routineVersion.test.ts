import { describe, expect, it } from 'vitest'
import { RoutineSchema } from '../routine/schema'
import { routineForSession } from './routineVersion'

const slot = (id: string, exercise: string) => ({
  id,
  exercise,
  sets: 3,
  reps: { min: 10, max: 15 },
  rest: 60,
  tempo: '2-0-1-0',
})
const press = slot('leg-press', 'leg-press')
const triceps = slot('triceps', 'triceps-pushdown')
const curl = slot('curl', 'curl')
const crunch = slot('crunch', 'cable-crunch')

const exercises = [
  { id: 'leg-press', name: 'Prensa', equipment: 'machine', category: 'compound' },
  { id: 'triceps-pushdown', name: 'Tríceps', equipment: 'cable', category: 'isolation' },
  { id: 'curl', name: 'Curl', equipment: 'machine', category: 'isolation' },
  { id: 'cable-crunch', name: 'Crunch', equipment: 'cable', category: 'isolation' },
]
const weeks = [
  {
    week: 1,
    rir: { compound: { min: 2, max: 3 }, isolation: { min: 2, max: 3 } },
    techniquesFromMesocycle: null,
  },
]

// Today the crunch is in Upper A, in both plans.
const days = (lowerA: object[], upperA: object[]) => [
  { key: 'lower-a', name: 'Lower A', focus: 'Cuádriceps', slots: lowerA },
  { key: 'upper-a', name: 'Upper A', focus: 'Espalda', slots: upperA },
]
const week = ['lower-a', 'upper-a', null, null, null, null, null]
const current = RoutineSchema.parse({
  name: 'Prueba',
  exercises,
  plans: [
    { id: '5d', name: '5 días', weekdays: week, days: days([press, triceps], [curl, crunch]) },
    { id: '4d', name: '4 días', weekdays: week, days: days([press, triceps], [curl, crunch]) },
  ],
  mesocycle: { weeks },
})

// A version saved before: the crunch at the end of Lower A, and no `weekdays`, which the
// schema asks for today.
const saved = {
  name: 'Prueba',
  exercises,
  plans: [
    { id: '5d', name: '5 días', days: days([press, triceps, crunch], [curl]) },
    { id: '4d', name: '4 días', days: days([press, triceps, crunch], [curl]) },
  ],
  mesocycle: { weeks },
}

const slotIds = (routine: typeof current, plan: string, day: string) =>
  routine.plans
    .find((p) => p.id === plan)
    ?.days.find((d) => d.key === day)
    ?.slots.map((s) => s.id)

describe('routineForSession', () => {
  it("takes the session's day from its version, even one saved before a field required today", () => {
    const routine = routineForSession(current, { plan: '5d', day: 'lower-a' }, saved)
    expect(slotIds(routine, '5d', 'lower-a')).toEqual(['leg-press', 'triceps', 'crunch'])
  })

  it('leaves the rest as it is today: the other days, the same day in the other plan, the catalog', () => {
    const routine = routineForSession(current, { plan: '5d', day: 'lower-a' }, saved)
    expect(slotIds(routine, '5d', 'upper-a')).toEqual(['curl', 'crunch'])
    expect(slotIds(routine, '4d', 'lower-a')).toEqual(['leg-press', 'triceps'])
    expect(routine.exercises).toBe(current.exercises)
    expect(routine.mesocycle).toBe(current.mesocycle)
  })

  it.each([
    ['the version is not on the phone', null],
    ['the version has no such plan', { ...saved, plans: [saved.plans[1]] }],
    [
      'the day no longer fits the schema',
      { ...saved, plans: [{ id: '5d', days: days([{ ...press, superset: true }], [curl]) }] },
    ],
  ])('uses the current routine when %s', (_, content) => {
    expect(routineForSession(current, { plan: '5d', day: 'lower-a' }, content)).toBe(current)
  })
})
