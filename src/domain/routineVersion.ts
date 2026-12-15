import { z } from 'zod'
import { DaySchema, type Routine } from '../routine/schema'

// Just enough of a saved version to find a day in it: the rest isn't read.
const SavedDays = z.object({
  plans: z.array(z.object({ id: z.string(), days: z.array(z.looseObject({ key: z.string() })) })),
})

// The routine to show a past session with: the current one, with the session's day as it was in
// the version the session was done with (its sets were logged against those slots). Only the
// day, validated with today's schema of a day: a field added later elsewhere in the routine
// doesn't throw away an old version, and the catalog and the weeks stay the current ones (ids
// are stable). Without that version, or if its day doesn't validate, the current routine.
export function routineForSession(
  current: Routine,
  session: { plan: string; day: string },
  saved: unknown,
): Routine {
  const plans = SavedDays.safeParse(saved)
  const day = DaySchema.safeParse(
    plans.data?.plans.find((p) => p.id === session.plan)?.days.find((d) => d.key === session.day),
  )
  if (!day.success) return current
  return {
    ...current,
    plans: current.plans.map((p) =>
      p.id === session.plan
        ? { ...p, days: p.days.map((d) => (d.key === session.day ? day.data : d)) }
        : p,
    ),
  }
}
