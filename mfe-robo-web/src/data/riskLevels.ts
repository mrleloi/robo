export interface RiskLevel {
  id: number;
  name: string;
  type: string;
  title: string;
  description: string;
  lossTolerance: string;
  goalSuitability: string;
  chartData: number[];
  color: string;
}

export const RISK_LEVELS: RiskLevel[] = [
  {
    id: 0,
    name: 'Conservative',
    type: 'CONSERVATIVE',
    title: 'Preserve capital',
    description: 'by accepting lower risk',
    lossTolerance: 'Tolerate -20% or more loss in a year',
    goalSuitability: 'Suitable for short-term goals',
    chartData: [0, 2, -1, 3, 1, 4, 2, 5, 3, 4, 5, 6, 4, 7, 5, 6, 7, 8, 6, 9],
    color: '#22c55e', // green
  },
  {
    id: 1,
    name: 'Moderate',
    type: 'MODERATE',
    title: 'Balance growth and stability',
    description: 'by taking moderate risk',
    lossTolerance: 'Tolerate -30% or more loss in a year',
    goalSuitability: 'Suitable for medium-term goals',
    chartData: [0, 3, -2, 5, 0, 7, 3, 8, 4, 6, 8, 10, 7, 12, 9, 11, 13, 14, 12, 15],
    color: '#eab308', // yellow
  },
  {
    id: 2,
    name: 'Aggressive',
    type: 'AGGRESSIVE',
    title: 'Maximise returns',
    description: 'by taking greater risk',
    lossTolerance: 'Tolerate -40% or more loss in a year',
    goalSuitability: 'Suitable for long-term goals',
    chartData: [0, 5, -5, 8, -2, 12, 5, 15, 8, 10, 14, 18, 12, 20, 15, 18, 22, 24, 20, 25],
    color: '#ef4444', // red
  },
];
