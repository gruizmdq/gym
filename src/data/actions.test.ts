import 'fake-indexeddb/auto'
import Dexie from 'dexie'
import { beforeEach, describe, expect, it } from 'vitest'
import { completeRow, configureExercise, saveRow } from './actions'
import { db, type Session, type SetRecord } from './db'

beforeEach(async () => {
  db.close()
  await Dexie.delete('gym')
  await db.open()
})

const set = (
  sessionId: string,
  exerciseId: string,
  number: number,
  fields: Partial<SetRecord> = {},
): SetRecord => ({
  id: `${sessionId}:${exerciseId}:${number}`,
  sessionId,
  slotId: 'triceps',
  exerciseId,
  signature: 'sig',
  number,
  side: null,
  weight: 175,
  unit: 'kg',
  reps: 12,
  tempoOk: true,
  speedOk: null,
  height: null,
  techniqueDone: false,
  techniqueReps: null,
  done: true,
  updatedAt: 1,
  pending: 0,
  ...fields,
})

describe('changing the unit of an exercise', () => {
  it("moves the session's sets of that exercise, done or not, keeping the number", async () => {
    await db.sets.bulkAdd([
      set('today', 'triceps-pushdown', 1),
      set('today', 'triceps-pushdown', 2, { done: false, weight: 190 }),
    ])

    await configureExercise('today', 'triceps-pushdown', 'lb', 5)

    const sets = await db.sets.orderBy('id').toArray()
    expect(sets.map((s) => [s.number, s.weight, s.unit, s.pending])).toEqual([
      [1, 175, 'lb', 1],
      [2, 190, 'lb', 1],
    ])
    expect(await db.exerciseSettings.get('triceps-pushdown')).toMatchObject({
      unit: 'lb',
      step: 5,
      pending: 1,
    })
  })

  it('leaves earlier sessions and other exercises as they were logged', async () => {
    await db.sets.bulkAdd([
      set('earlier', 'triceps-pushdown', 1),
      set('today', 'leg-press', 1, { slotId: 'leg-press' }),
    ])

    await configureExercise('today', 'triceps-pushdown', 'lb', 5)

    const sets = await db.sets.toArray()
    expect(sets.map((s) => [s.sessionId, s.exerciseId, s.unit, s.pending])).toEqual([
      ['earlier', 'triceps-pushdown', 'kg', 0],
      ['today', 'leg-press', 'kg', 0],
    ])
  })
})

describe('a skipped exercise', () => {
  const session: Session = {
    id: 'today',
    plan: '5d',
    day: 'lower-a',
    date: '2026-12-08',
    status: 'in-progress',
    mesocycle: 1,
    week: 1,
    routineVersion: 'abc',
    startedAt: 1,
    sortOrder: 1,
    skipped: ['triceps', 'crunch'],
    rest: null,
    updatedAt: 1,
    pending: 0,
  }
  const target = {
    sessionId: 'today',
    slotId: 'triceps',
    exerciseId: 'triceps-pushdown',
    signature: 'sig',
  }

  it('comes back when one of its sets is completed, and its rest starts', async () => {
    await db.sessions.add(session)

    await completeRow(target, set('today', 'triceps-pushdown', 1, { done: false }), 90)

    expect(await db.sessions.get('today')).toMatchObject({
      skipped: ['crunch'],
      rest: { slotId: 'triceps' },
      pending: 1,
    })
  })

  it('stays skipped while a set is only touched, not completed', async () => {
    await db.sessions.add(session)

    await saveRow(target, set('today', 'triceps-pushdown', 1, { done: false, weight: 180 }))

    expect((await db.sessions.get('today'))?.skipped).toEqual(['triceps', 'crunch'])
  })
})
