import { Injectable, signal, computed, effect, inject } from '@angular/core';
import { Question } from '../models/types';
import { IndexedDbService } from './indexed-db.service';

interface InMemoryState {
  questionFiles: string[];
  settings: {
    fontSize: number;
  };
  counts: {
    total: number;
    pending: number;
    answered: number;
  };
}

@Injectable({ providedIn: 'root' })
export class StoreService {
  private readonly SETTINGS_KEY = 'docubrain_settings_v3';
  private readonly MIGRATION_KEY = 'docubrain_migrated_to_idb_v1';

  private dbService = inject(IndexedDbService);

  private state = signal<InMemoryState>({
    questionFiles: [],
    settings: {
      fontSize: 18
    },
    counts: { total: 0, pending: 0, answered: 0 }
  });

  constructor() {
    this.loadSettings();

    effect(() => {
      try {
        const { settings, questionFiles } = this.state();
        localStorage.setItem(this.SETTINGS_KEY, JSON.stringify({ settings, questionFiles }));
      } catch (e) {
        console.error('LocalStorage Pieno! Impossibile salvare le impostazioni.', e);
      }
    });

    this.initialize();
  }
  
  private async initialize() {
    await this.migrateFromLocalStorage();
    await this.updateCounts();
  }

  private async migrateFromLocalStorage() {
    if (localStorage.getItem(this.MIGRATION_KEY)) {
      return;
    }

    const oldStateKey = 'docubrain_clean_state_v3';
    const savedState = localStorage.getItem(oldStateKey);
    if (savedState) {
      try {
        const parsed = JSON.parse(savedState);
        if (parsed.questions && parsed.questions.length > 0) {
          await this.dbService.bulkAdd(parsed.questions);
          localStorage.setItem(this.MIGRATION_KEY, 'true');
        }
      } catch (e) {
        console.error('Error migrating data:', e);
      }
    }
     // Always mark as migrated to avoid retrying on error
    localStorage.setItem(this.MIGRATION_KEY, 'true');
  }

  private loadSettings() {
    const savedSettings = localStorage.getItem(this.SETTINGS_KEY);
    if (savedSettings) {
      try {
        const { settings, questionFiles } = JSON.parse(savedSettings);
        this.state.update(s => ({ ...s, settings: settings || s.settings, questionFiles: questionFiles || [] }));
      } catch (e) {
        console.error('Errore ripristino impostazioni:', e);
      }
    }
  }

  // Selectors
  fontSize = computed(() => this.state().settings.fontSize);
  questionCount = computed(() => this.state().counts.total);
  pendingQuestionsCount = computed(() => this.state().counts.pending);
  answeredQuestionsCount = computed(() => this.state().counts.answered);

  private async updateCounts() {
    const total = await this.dbService.getCount();
    const pending = await this.dbService.getCountByStatus('pending');
    const answered = await this.dbService.getCountByStatus('answered');
    this.state.update(s => ({ ...s, counts: { total, pending, answered } }));
  }

  setFontSize(size: number) {
    this.state.update(s => ({ ...s, settings: { ...s.settings, fontSize: size } }));
  }

  async addQuestions(filename: string, newQuestions: Question[]) {
    await this.dbService.bulkAdd(newQuestions);
    this.state.update(s => ({ ...s, questionFiles: [...new Set([...s.questionFiles, filename])] }));
    await this.updateCounts();
  }

  async addManualQuestion(text: string, answer: string | null = null) {
    const newQ: Question = {
      id: crypto.randomUUID(),
      text,
      answer,
      status: answer ? 'answered' : 'pending',
      lastUpdated: Date.now()
    };
    await this.dbService.bulkAdd([newQ]);
    await this.updateCounts();
  }

  async updateQuestion(question: Question) {
    await this.dbService.update({ ...question, lastUpdated: Date.now() });
    await this.updateCounts();
  }
  
  async removeQuestion(id: string) {
    await this.dbService.delete(id);
    await this.updateCounts();
  }

  async clearQuestions() { 
    await this.dbService.clear();
    this.state.update(s => ({ ...s, questionFiles: [] })); 
    await this.updateCounts();
  }
  
  async getPagedQuestions(page: number, limit: number, filter: string = ''): Promise<Question[]> {
      return this.dbService.getPaged(page, limit, filter);
  }

  async searchQuestions(query: string, limit: number = 10): Promise<Question[]> {
      return this.dbService.search(query, limit);
  }

  async exportQuestionsOnly() {
    // Fetches all questions. This can be memory intensive for huge DBs, but it's a user action.
    const allQuestions = await this.dbService.getPaged(1, 1_000_000); 
    const data = JSON.stringify({ questions: allQuestions }, null, 2);
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'docubrain-questions.json';
    a.click();
    URL.revokeObjectURL(url);
  }

  async importData(data: string | any) {
    try {
      const parsed = typeof data === 'string' ? JSON.parse(data) : data;
      if (parsed.questions && Array.isArray(parsed.questions)) {
         const seenIds = new Set<string>();
         const sanitizedQuestions = parsed.questions.map((q: any) => {
           let id = q.id;
           // Generate a new ID if missing or if it's a duplicate within this import batch
           if (!id || seenIds.has(id)) {
             id = crypto.randomUUID();
           }
           seenIds.add(id);

           let answerStr = null;
           if (Array.isArray(q.answer) && q.answer.length > 0) {
             answerStr = q.answer.join('\n');
           } else if (typeof q.answer === 'string' && q.answer.trim() !== '') {
             answerStr = q.answer;
           } else if (typeof q.correctAnswer === 'string' && q.correctAnswer.trim() !== '') {
             answerStr = q.correctAnswer;
           }

           return {
             ...q,
             id,
             text: q.text || '',
             answer: answerStr,
             status: answerStr ? 'answered' : 'pending',
             lastUpdated: q.lastUpdated || Date.now()
           };
         });
         await this.dbService.bulkAdd(sanitizedQuestions);
         await this.updateCounts();
      }
    } catch (e) { 
      console.error('Import fallito', e); 
    }
  }
}
