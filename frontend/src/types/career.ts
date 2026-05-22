export type CareerPath = 'NEUTRAL' | 'SALARYMAN' | 'CAREER_WOMAN' | 'ANNUI';

export interface CareerCharacter {
  level: number;
  totalExp: number;
  expForNextLevel: number;
  expInCurrentLevel: number;
  levelProgress: number;
  careerPath: CareerPath;
  completedHighCount: number;
  completedMediumCount: number;
  completedLowCount: number;
  totalCompleted: number;
  lastCompletedAt: string | null;
}
