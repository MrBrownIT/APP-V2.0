
export interface Question {
  id: string;
  text: string;
  answer: string | null;
  status: 'pending' | 'answered' | 'not_found' | 'error';
  lastUpdated: number;
}

export interface AppState {
  questionFiles: string[];
  questions: Question[];
  settings: {
    fontSize: number;
  };
}
