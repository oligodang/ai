export type Difficulty = "beginner" | "hard";

export interface Option {
  key: "A" | "B" | "C";
  text: string;
  isCorrect: boolean;
  explanation: string;
}

export interface Scenario {
  id: number;
  title: string;
  emoji: string;
  scenarioText: string;
  image: string;
  options: Option[];
  hint: string;
  ground: string; // 출제 근거 법령
}

export interface ScenarioSet {
  beginner: Scenario[];
  hard: Scenario[];
}

export interface GameState {
  difficulty: Difficulty | null;
  currentRound: number; // 0 to 4 (5 rounds)
  lives: number; // starts at 3
  hintUsed: boolean; // boolean
  isGameOver: boolean;
  isGameWon: boolean;
  score: number;
  answersHistory: {
    questionId: number;
    title: string;
    selectedOption: "A" | "B" | "C";
    isCorrect: boolean;
    difficulty: Difficulty;
    critique?: string; // Gemini feedback
  }[];
}
