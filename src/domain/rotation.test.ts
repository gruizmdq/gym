import { describe, expect, it } from 'vitest'
import {
  followingDay,
  type RotationSession,
  rotationState,
  type SessionStatus,
  upNext,
} from './rotation'

const PLANS: Record<string, string[]> = {
  '5d': ['lower-a', 'upper-a', 'lower-b', 'upper-b', 'day-5'],
  '4d': ['lower-a', 'upper-a', 'lower-b', 'upper-b'],
}
const sequenceOf = (plan: string) => PLANS[plan] ?? []

// Builds sessions on consecutive days, in the order they are passed.
function sessions(plan: string, ...days: (string | [string, SessionStatus])[]): RotationSession[] {
  return days.map((d, i) => {
    const [day, status] = typeof d === 'string' ? [d, 'finished' as const] : d
    return { plan, day, status, date: `2026-12-${String(7 + i).padStart(2, '0')}`, sortOrder: i }
  })
}

const ROUND_4 = ['lower-a', 'upper-a', 'lower-b', 'upper-b']

describe('upNext', () => {
  it.each<[string, string, RotationSession[], string, boolean]>([
    ['no sessions', '5d', [], 'lower-a', false],
    ['after Lower A', '5d', sessions('5d', 'lower-a'), 'upper-a', false],
    ['after Upper B, Day 5 is up next', '5d', sessions('5d', ...ROUND_4), 'day-5', false],
    ['Day 5 skipped', '5d', sessions('5d', ...ROUND_4, ['day-5', 'skipped']), 'lower-a', false],
    [
      'a discarded one does not count',
      '5d',
      sessions('5d', ['lower-a', 'discarded']),
      'lower-a',
      false,
    ],
    [
      'with one in progress, it resumes',
      '5d',
      sessions('5d', ...ROUND_4, ['day-5', 'in-progress']),
      'day-5',
      true,
    ],
    [
      'Lower B on 5 days, then switching to 4',
      '4d',
      sessions('5d', 'lower-a', 'upper-a', 'lower-b'),
      'upper-b',
      false,
    ],
    [
      'Day 5, then switching to 4: a new round',
      '4d',
      sessions('5d', ...ROUND_4, 'day-5'),
      'lower-a',
      false,
    ],
    [
      'Upper B on 5 days, then switching to 4: nothing left in the round',
      '4d',
      sessions('5d', ...ROUND_4),
      'lower-a',
      false,
    ],
    [
      'Upper B on 4 days, then switching to 5: Day 5',
      '5d',
      sessions('4d', ...ROUND_4),
      'day-5',
      false,
    ],
    [
      'the rounds done on 4 days do not owe a Day 5',
      '5d',
      sessions('4d', ...ROUND_4, 'lower-a', 'upper-a', 'lower-b'),
      'upper-b',
      false,
    ],
  ])('%s', (_case, plan, history, day, resume) => {
    expect(upNext(plan, history, sequenceOf)).toEqual({ day, resume })
  })

  // Another day than the one up next: the ones left behind stay pending in this round.
  it.each<[string, string, string[], string]>([
    ['Upper A opens the round: Lower A is pending', '4d', [...ROUND_4, 'upper-a'], 'lower-a'],
    ['then Lower A: on to Lower B', '4d', [...ROUND_4, 'upper-a', 'lower-a'], 'lower-b'],
    [
      'the swapped round closes and the next one starts in order',
      '4d',
      [...ROUND_4, 'upper-a', 'lower-a', 'lower-b', 'upper-b'],
      'lower-a',
    ],
    [
      'a repeated day does not move the rotation back',
      '4d',
      ['lower-a', 'upper-a', 'lower-a'],
      'lower-b',
    ],
    ['jumping ahead leaves the ones in between', '4d', ['lower-a', 'upper-b'], 'upper-a'],
    [
      'the ones left behind come in the order of the plan',
      '4d',
      ['lower-a', 'upper-b', 'upper-a'],
      'lower-b',
    ],
    [
      'Lower A again with Upper B pending: still Upper B',
      '4d',
      ['lower-a', 'upper-a', 'lower-b', 'lower-a'],
      'upper-b',
    ],
    [
      'and after Upper B, a new round',
      '4d',
      ['lower-a', 'upper-a', 'lower-b', 'lower-a', 'upper-b'],
      'lower-a',
    ],
    ['Day 5 neither done nor skipped is still pending', '5d', [...ROUND_4, 'lower-a'], 'day-5'],
  ])('%s', (_case, plan, days, day) => {
    expect(upNext(plan, sessions(plan, ...days), sequenceOf).day).toBe(day)
  })

  // Order only matters where a round closes: in the wrong order, both would end in Lower A.
  it('sessions count by date, not by when they were entered', () => {
    const history: RotationSession[] = [
      ...sessions('4d', 'lower-a', 'upper-a', 'lower-b'),
      { plan: '4d', day: 'lower-a', date: '2026-12-14', sortOrder: 4, status: 'finished' },
      // Entered last, but it closed the previous round.
      { plan: '4d', day: 'upper-b', date: '2026-12-10', sortOrder: 5, status: 'finished' },
    ]
    expect(upNext('4d', history, sequenceOf).day).toBe('upper-a')
  })

  it('two sessions on the same date are tie-broken by sort order', () => {
    const history: RotationSession[] = [
      ...sessions('5d', ...ROUND_4),
      { plan: '5d', day: 'lower-a', date: '2026-12-21', sortOrder: 11, status: 'finished' },
      { plan: '5d', day: 'day-5', date: '2026-12-21', sortOrder: 10, status: 'skipped' },
    ]
    expect(upNext('5d', history, sequenceOf).day).toBe('upper-a')
  })
})

describe('followingDay', () => {
  it('with Upper A in progress before Lower A, Lower A follows', () => {
    const history = sessions('4d', ...ROUND_4, ['upper-a', 'in-progress'])
    const current = history.at(-1) as RotationSession
    expect(followingDay('4d', history, current, sequenceOf)).toBe('lower-a')
  })

  it('skipping Day 5 closes the round', () => {
    const history = sessions('5d', ...ROUND_4)
    const day5 = { plan: '5d', day: 'day-5', date: '2026-12-13', sortOrder: 9 }
    expect(followingDay('5d', history, day5, sequenceOf)).toBe('lower-a')
  })
})

describe('rotationState', () => {
  const states = (plan: string, history: RotationSession[]) =>
    rotationState(plan, history, sequenceOf).map((d) => d.state)

  it('before Day 5, the earlier days of this round are done', () => {
    expect(states('5d', sessions('5d', ...ROUND_4))).toEqual([
      'done',
      'done',
      'done',
      'done',
      'up-next',
    ])
  })

  it('when the round closes, everything goes back to pending', () => {
    expect(states('5d', sessions('5d', ...ROUND_4, ['day-5', 'skipped']))).toEqual([
      'up-next',
      'pending',
      'pending',
      'pending',
      'pending',
    ])
  })

  it('the previous round does not count as done', () => {
    const history = sessions('5d', ...ROUND_4, 'day-5', 'lower-a', 'upper-a')
    expect(states('5d', history)).toEqual(['done', 'done', 'up-next', 'pending', 'pending'])
  })

  it('a day done ahead shows as done, after the one that is up next', () => {
    expect(states('4d', sessions('4d', ...ROUND_4, 'upper-a'))).toEqual([
      'up-next',
      'done',
      'pending',
      'pending',
    ])
  })

  it('a skipped day shows as skipped while its round is open', () => {
    const history = sessions('5d', 'lower-a', ['day-5', 'skipped'])
    expect(states('5d', history)).toEqual(['done', 'up-next', 'pending', 'pending', 'skipped'])
  })

  it('the day in progress is the one up next, even if it is a repeat', () => {
    const history = sessions('4d', 'lower-a', 'upper-a', ['lower-a', 'in-progress'])
    expect(states('4d', history)).toEqual(['up-next', 'done', 'pending', 'pending'])
  })
})
