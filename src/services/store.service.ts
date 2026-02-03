
import { Injectable, signal, computed, effect } from '@angular/core';
import { Question, AppState } from '../models/types';

@Injectable({ providedIn: 'root' })
export class StoreService {
  private readonly STORAGE_KEY = 'docubrain_clean_state_v3';

  private state = signal<AppState>({
    questionFiles: [],
    questions: [],
    settings: {
      fontSize: 18
    }
  });

  constructor() {
    const savedState = localStorage.getItem(this.STORAGE_KEY);
    if (savedState) {
      try {
        const parsed = JSON.parse(savedState);
        this.state.set({ ...parsed });
      } catch (e) {
        console.error('Errore ripristino sessione:', e);
      }
    }

    effect(() => {
      try {
        localStorage.setItem(this.STORAGE_KEY, JSON.stringify(this.state()));
      } catch (e) {
        console.error('LocalStorage Pieno! Impossibile salvare altri dati.', e);
        alert('Attenzione: La memoria del browser è quasi piena. Alcuni dati potrebbero non essere salvati correttamente.');
      }
    });
  }

  // Selectors
  questions = computed(() => this.state().questions);
  questionCount = computed(() => this.state().questions.length);
  fontSize = computed(() => this.state().settings.fontSize);
  pendingQuestionsCount = computed(() => this.state().questions.filter(q => q.status === 'pending').length);
  answeredQuestionsCount = computed(() => this.state().questions.filter(q => q.status === 'answered').length);

  setFontSize(size: number) {
    this.state.update(s => ({ ...s, settings: { ...s.settings, fontSize: size } }));
  }

  addQuestions(filename: string, newQuestions: Question[]) {
    this.state.update(s => ({
      ...s,
      questionFiles: [...s.questionFiles, filename],
      questions: [...s.questions, ...newQuestions]
    }));
  }

  addManualQuestion(text: string, answer: string | null = null) {
    const newQ: Question = {
      id: crypto.randomUUID(),
      text,
      answer,
      status: answer ? 'answered' : 'pending',
      lastUpdated: Date.now()
    };
    this.state.update(s => ({
      ...s,
      questions: [newQ, ...s.questions]
    }));
  }

  updateQuestion(id: string, updates: Partial<Question>) {
    this.state.update(s => ({
      ...s,
      questions: s.questions.map(q => q.id === id ? { ...q, ...updates, lastUpdated: Date.now() } : q)
    }));
  }

  removeQuestion(id: string) {
    this.state.update(s => ({ ...s, questions: s.questions.filter(q => q.id !== id) }));
  }

  clearQuestions() { 
    this.state.update(s => ({ ...s, questionFiles: [], questions: [] })); 
  }

  exportQuestionsOnly() {
    const questions = this.state().questions;
    const data = JSON.stringify({ questions }, null, 2);
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'docubrain-questions.json';
    a.click();
    URL.revokeObjectURL(url);
  }

  importData(data: string | any) {
    try {
      const parsed = typeof data === 'string' ? JSON.parse(data) : data;
      if (parsed.questions) {
         // Evita duplicati durante l'import basandosi sul testo della domanda
         const currentTexts = new Set(this.state().questions.map(q => q.text));
         const newQuestions = parsed.questions.filter((q: any) => !currentTexts.has(q.text));
         
         this.state.update(s => ({ ...s, questions: [...s.questions, ...newQuestions] }));
      }
    } catch (e) { 
      console.error('Import fallito', e); 
    }
  }
}
