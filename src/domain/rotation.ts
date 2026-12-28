import type { IsoDate } from './dates'

export type SessionStatus = 'in-progress' | 'finished' | 'skipped' | 'discarded'

export interface RotationSession {
  // The plan it was done with: it tells which days its round had.
  plan: string
  day: string
  date: IsoDate
  // Breaks ties between sessions on the same date: when it was finished, skipped or started.
  sortOrder: number
  status: SessionStatus
}

export type RotationState = 'done' | 'skipped' | 'up-next' | 'pending'

// The days of a plan, in the order of the rotation.
type SequenceOf = (plan: string) => string[]

function oldestFirst(a: RotationSession, b: RotationSession): number {
  if (a.date !== b.date) return a.date < b.date ? -1 : 1
  return a.sortOrder - b.sortOrder
}

// Finished sessions (with or without pending exercises) and skipped Day 5s count for rotation.
const counts = (s: RotationSession) => s.status === 'finished' || s.status === 'skipped'

// The days already done or skipped in the current round. A round has every day of the plan once, in
// any order: with all of them, the next session opens another one.
function currentRound(sessions: RotationSession[], sequenceOf: SequenceOf) {
  let round = new Map<string, 'done' | 'skipped'>()
  for (const s of sessions.filter(counts).sort(oldestFirst)) {
    if (sequenceOf(s.plan).every((day) => round.has(day))) round = new Map()
    round.set(s.day, s.status === 'skipped' ? 'skipped' : 'done')
  }
  return round
}

// The first day of the plan not done in this round: training another day leaves this one pending.
export function upNext(
  plan: string,
  sessions: RotationSession[],
  sequenceOf: SequenceOf,
): { day: string; resume: boolean } {
  const inProgress = sessions.find((s) => s.status === 'in-progress')
  if (inProgress) return { day: inProgress.day, resume: true }

  const sequence = sequenceOf(plan)
  const first = sequence[0]
  if (!first) throw new Error('The plan has no days')

  const round = currentRound(sessions, sequenceOf)
  return { day: sequence.find((day) => !round.has(day)) ?? first, resume: false }
}

// What is up next once `session` is finished or skipped.
export function followingDay(
  plan: string,
  sessions: RotationSession[],
  session: Omit<RotationSession, 'status'>,
  sequenceOf: SequenceOf,
): string {
  const others = sessions.filter((s) => s.status !== 'in-progress')
  return upNext(plan, [...others, { ...session, status: 'finished' }], sequenceOf).day
}

export function rotationState(
  plan: string,
  sessions: RotationSession[],
  sequenceOf: SequenceOf,
): { day: string; state: RotationState }[] {
  const sequence = sequenceOf(plan)
  const next = upNext(plan, sessions, sequenceOf).day
  const round = currentRound(sessions, sequenceOf)
  const closed = sequence.every((day) => round.has(day))

  return sequence.map((day) => {
    if (day === next) return { day, state: 'up-next' }
    return { day, state: (!closed && round.get(day)) || 'pending' }
  })
}
