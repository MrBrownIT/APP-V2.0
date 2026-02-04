import { Component, inject, signal, ViewChild, ElementRef, computed, effect, afterNextRender } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { StoreService } from '../services/store.service';
import { Question } from '../models/types';

@Component({
  selector: 'app-questions',
  imports: [CommonModule, FormsModule],
  template: `
    <div class="px-5 space-y-6 max-w-md mx-auto">
      <div class="flex justify-end items-end">
        <div class="flex gap-2">
          <input #importInput type="file" class="hidden" accept=".json" (change)="handleFileImport($event)">
          <button (click)="importInput.click()" title="Importa JSON" class="bg-white w-12 h-12 rounded-2xl flex items-center justify-center shadow-sm border border-gray-100 active:scale-95 transition-all">
            <i class="fas fa-file-import text-blue-500"></i>
          </button>
          <button (click)="openAddModal()" title="Aggiungi Domanda" class="bg-blue-600 text-white w-12 h-12 rounded-2xl flex items-center justify-center shadow-lg shadow-blue-500/30 active:scale-95 transition-all">
            <i class="fas fa-plus text-xl"></i>
          </button>
        </div>
      </div>

      <!-- Mini Search in Memory -->
      <div class="bg-white rounded-2xl border border-gray-100 p-2 flex items-center shadow-sm focus-within:ring-2 focus-within:ring-blue-100 transition-all">
        <i class="fas fa-filter ml-3 text-gray-300 text-xs"></i>
        <input 
          [ngModel]="filterQuery()"
          (ngModelChange)="filterQuery.set($event)"
          placeholder="Filtra lista locale..." 
          class="w-full bg-transparent border-none focus:ring-0 py-2 px-3 text-sm outline-none"
        >
      </div>

      <div class="space-y-4">
        @for (q of displayedQuestions(); track q.id) {
          <div (click)="openEditModal(q)" class="bg-white rounded-[24px] p-6 shadow-sm border border-gray-100 active:scale-95 transition-all cursor-pointer group">
            <div class="flex justify-between items-start gap-3">
              <p class="text-[15px] font-bold text-gray-900 leading-snug group-hover:text-blue-600 transition-colors">{{ q.text }}</p>
              <i class="fas fa-edit text-gray-200 text-xs group-hover:text-blue-300"></i>
            </div>
            @if (q.answer) {
              <p class="mt-2 text-[13px] text-gray-400 line-clamp-2 leading-relaxed italic">
                {{ stripMarkdown(q.answer) }}
              </p>
            }
          </div>
        } @empty {
          <div class="text-center py-32 opacity-20">
            <i class="fas fa-database text-6xl mb-4"></i>
            <p class="font-bold">Nessun elemento trovato</p>
          </div>
        }

        @if (hasMore() && !filterQuery()) {
          <button (click)="loadMore()" class="w-full py-5 bg-white border border-gray-100 text-gray-400 rounded-2xl text-[10px] font-black uppercase tracking-widest active:bg-gray-50 transition-all shadow-sm">
            Mostra altri 50 risultati
          </button>
        }
      </div>

      <!-- Advanced Editor Modal -->
      @if (showEditor()) {
        <div 
          class="fixed inset-0 z-[110] flex items-end md:items-center justify-center transition-all duration-300"
          [class.bg-black/60]="!isFullScreen()"
          [class.backdrop-blur-md]="!isFullScreen()"
        >
          <div 
            class="bg-white w-full transition-all duration-300 flex flex-col shadow-2xl"
            [class.h-full]="isFullScreen()"
            [class.max-w-none]="isFullScreen()"
            [class.max-w-4xl]="!isFullScreen() && isPc()"
            [class.max-w-md]="!isFullScreen() && !isPc()"
            [class.rounded-t-[40px]]="!isFullScreen() && !isPc()"
            [class.md:rounded-[40px]]="!isFullScreen()"
            [class.p-6]="!isFullScreen()"
            [class.p-0]="isFullScreen()"
          >
            <!-- Header Modal -->
            <div class="flex items-center justify-between mb-4 px-4 py-2" [class.border-b]="isFullScreen()" [class.border-gray-100]="isFullScreen()">
              <div class="flex items-center gap-3">
                <div class="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center">
                  <i class="fas fa-pen-nib text-blue-500"></i>
                </div>
                <h3 class="text-xl font-black text-gray-900">{{ editingQuestion() ? 'Modifica' : 'Nuova Voce' }}</h3>
              </div>
              <div class="flex gap-2">
                <button (click)="toggleFullScreen()" class="w-10 h-10 rounded-xl hover:bg-gray-100 flex items-center justify-center text-gray-400 transition-colors" title="Schermo Intero">
                  <i class="fas" [class.fa-expand]="!isFullScreen()" [class.fa-compress]="isFullScreen()"></i>
                </button>
                <button (click)="closeEditor()" class="w-10 h-10 rounded-xl hover:bg-red-50 hover:text-red-500 flex items-center justify-center text-gray-400 transition-colors">
                  <i class="fas fa-times"></i>
                </button>
              </div>
            </div>

            <div class="flex-1 overflow-y-auto px-4 space-y-6 pb-6" [class.max-w-5xl]="isFullScreen()" [class.mx-auto]="isFullScreen()" [class.w-full]="isFullScreen()">
              <div class="space-y-2">
                <label class="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Domanda principale</label>
                <input 
                  type="text"
                  [(ngModel)]="tempText" 
                  class="w-full p-4 bg-gray-50 border-none rounded-2xl focus:ring-2 focus:ring-blue-500 outline-none text-lg font-bold text-gray-800" 
                  placeholder="Di cosa stiamo parlando?"
                >
              </div>

              <div class="space-y-2 flex-1 flex flex-col">
                <div class="flex items-center justify-between">
                  <label class="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Risposta / Contenuto</label>
                  <div class="flex gap-1 bg-gray-100 p-1 rounded-lg">
                    <button (click)="applyFormat('bold')" class="w-8 h-8 rounded-md hover:bg-white flex items-center justify-center text-xs text-gray-600 shadow-sm transition-all">
                      <i class="fas fa-bold"></i>
                    </button>
                    <button (click)="applyFormat('italic')" class="w-8 h-8 rounded-md hover:bg-white flex items-center justify-center text-xs text-gray-600 shadow-sm transition-all">
                      <i class="fas fa-italic"></i>
                    </button>
                    <button (click)="applyFormat('list')" class="w-8 h-8 rounded-md hover:bg-white flex items-center justify-center text-xs text-gray-600 shadow-sm transition-all">
                      <i class="fas fa-list-ul"></i>
                    </button>
                    <div class="w-px h-4 bg-gray-300 mx-1 self-center"></div>
                    <button (click)="tempAnswer = ''" class="w-8 h-8 rounded-md hover:bg-red-50 hover:text-red-500 flex items-center justify-center text-xs text-gray-400 transition-all">
                      <i class="fas fa-trash-alt"></i>
                    </button>
                  </div>
                </div>
                
                <textarea 
                  #answerArea
                  [(ngModel)]="tempAnswer" 
                  class="w-full p-6 bg-gray-50 border-none rounded-3xl focus:ring-2 focus:ring-blue-500 outline-none text-lg leading-relaxed text-gray-700 min-h-[200px]" 
                  [class.flex-1]="isFullScreen()"
                  [rows]="isFullScreen() ? 15 : 8" 
                  placeholder="Scrivi qui la spiegazione dettagliata..."
                ></textarea>
              </div>
            </div>

            <div class="p-6 border-t border-gray-100 bg-white flex flex-col md:flex-row gap-4 safe-bottom" [class.max-w-5xl]="isFullScreen()" [class.mx-auto]="isFullScreen()" [class.w-full]="isFullScreen()">
              @if (editingQuestion()) {
                <button (click)="deleteCurrent()" class="order-3 md:order-1 px-6 py-4 text-red-500 font-bold text-xs uppercase tracking-widest hover:bg-red-50 rounded-2xl transition-colors">
                  Elimina Voce
                </button>
              }
              <div class="flex-1"></div>
              <button (click)="closeEditor()" class="order-2 md:order-2 px-8 py-4 text-gray-500 font-bold active:bg-gray-50 rounded-2xl">Annulla</button>
              <button (click)="saveQuestion()" class="order-1 md:order-3 px-12 py-4 bg-blue-600 text-white rounded-2xl font-bold shadow-xl shadow-blue-500/20 active:scale-95 transition-all">
                Salva Modifiche
              </button>
            </div>
          </div>
        </div>
      }
    </div>
  `
})
export class QuestionsComponent {
  store = inject(StoreService);
  @ViewChild('answerArea') answerArea?: ElementRef<HTMLTextAreaElement>;

  showEditor = signal(false);
  isFullScreen = signal(false);
  editingQuestion = signal<Question | null>(null);
  
  filterQuery = signal('');
  
  displayedQuestions = signal<Question[]>([]);
  currentPage = signal(1);
  private readonly PAGE_SIZE = 50;
  private filterDebounceTimer?: number;

  hasMore = computed(() => this.store.questionCount() > this.displayedQuestions().length);

  // FIX: Declared properties for two-way binding in the editor modal.
  tempText = '';
  tempAnswer = '';

  constructor() {
    afterNextRender(() => {
      this.loadQuestions();
    });

    effect(() => {
      const query = this.filterQuery();
      clearTimeout(this.filterDebounceTimer);
      this.filterDebounceTimer = window.setTimeout(() => {
        this.loadQuestions();
      }, 300);
    });
  }

  async loadQuestions(append = false) {
    if (!append) {
      this.currentPage.set(1);
    }
    const questions = await this.store.getPagedQuestions(this.currentPage(), this.PAGE_SIZE, this.filterQuery());
    if (append) {
      this.displayedQuestions.update(q => [...q, ...questions]);
    } else {
      this.displayedQuestions.set(questions);
    }
  }

  loadMore() {
    this.currentPage.update(p => p + 1);
    this.loadQuestions(true);
  }

  isPc() { return window.innerWidth >= 768; }

  stripMarkdown(text: string): string {
    if (typeof text !== 'string') return '';
    return text.replace(/\*\*|\*|- |\n/g, ' ').replace(/ +/g, ' ').trim();
  }

  handleFileImport(event: any) {
    const file = event.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = async (e) => {
        await this.store.importData(e.target?.result as string);
        await this.loadQuestions();
        event.target.value = '';
      };
      reader.readAsText(file);
    }
  }

  openAddModal() {
    this.editingQuestion.set(null);
    this.tempText = '';
    this.tempAnswer = '';
    this.showEditor.set(true);
  }

  openEditModal(q: Question) {
    this.editingQuestion.set(q);
    this.tempText = q.text;
    this.tempAnswer = q.answer || '';
    this.showEditor.set(true);
  }

  closeEditor() { 
    this.showEditor.set(false);
    this.isFullScreen.set(false);
  }

  toggleFullScreen() { this.isFullScreen.update(v => !v); }

  applyFormat(type: 'bold' | 'italic' | 'list') {
    // Formatting logic remains the same
    if (!this.answerArea) return;
    const el = this.answerArea.nativeElement;
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const selectedText = this.tempAnswer.substring(start, end);
    let before = this.tempAnswer.substring(0, start);
    let after = this.tempAnswer.substring(end);
    let newText = '';
    let cursorOffset = 0;

    switch(type) {
      case 'bold': newText = `**${selectedText}**`; cursorOffset = selectedText ? newText.length : 2; break;
      case 'italic': newText = `*${selectedText}*`; cursorOffset = selectedText ? newText.length : 1; break;
      case 'list': 
        const lines = selectedText.split('\n');
        newText = lines.map(line => `- ${line}`).join('\n');
        if (before.length > 0 && !before.endsWith('\n')) newText = '\n' + newText;
        cursorOffset = newText.length;
        break;
    }
    this.tempAnswer = before + newText + after;
    setTimeout(() => {
      el.focus();
      const newPos = start + cursorOffset;
      el.setSelectionRange(newPos, newPos);
    }, 0);
  }

  async saveQuestion() {
    if (!this.tempText.trim()) return;
    const q = this.editingQuestion();
    if (q) {
      const updatedQuestion: Question = {
        ...q,
        text: this.tempText.trim(),
        answer: this.tempAnswer.trim() || null,
        status: this.tempAnswer.trim() ? 'answered' : 'pending',
      };
      await this.store.updateQuestion(updatedQuestion);
    } else {
      await this.store.addManualQuestion(this.tempText, this.tempAnswer || null);
    }
    this.closeEditor();
    await this.loadQuestions();
  }

  async deleteCurrent() {
    const q = this.editingQuestion();
    if (q && confirm('Eliminare definitivamente questa voce?')) {
      await this.store.removeQuestion(q.id);
      this.closeEditor();
      await this.loadQuestions();
    }
  }
}