import { calculateBudget } from '@/domain/savings'
import { useWorkspace } from '@/state/WorkspaceProvider'

export function useBudget() {
  const { profile, month, today, entries } = useWorkspace()
  const plan = profile.plans[month]
  return { plan, budget: calculateBudget(month, today, entries, plan) }
}
