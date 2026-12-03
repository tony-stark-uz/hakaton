// PROTOTYPE — bosh sahifa variantlari uchun umumiy yordamchilar. Tanlov qilingach o'chiriladi.
import { ComputedMetrics, NavView, SimulationState } from '../../../types/simulation';

export interface DashboardVariantProps {
  state: SimulationState;
  metrics: ComputedMetrics;
  onStartInvestigation: (step?: number) => void;
  onNavigate: (view: NavView) => void;
  onActivateCase: (caseId: string, navigateToInvestigation?: boolean) => void;
}

export function stepDone(state: SimulationState, id: number): boolean {
  return [
    state.step1Completed,
    state.step2Completed,
    state.step3Completed,
    state.step4Completed,
    state.step5Completed,
    state.step6Completed,
  ][id - 1];
}

export function countDone(state: SimulationState): number {
  return [1, 2, 3, 4, 5, 6].filter((i) => stepDone(state, i)).length;
}

export function primaryLabel(state: SimulationState): string {
  return countDone(state) === 0 ? 'Tergovni boshlash' : `${state.currentStep}-bosqichdan davom ettirish`;
}
