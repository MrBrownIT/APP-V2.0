
import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { StoreService } from '../services/store.service';
import { Question } from '../models/types';

@Component({
  selector: 'app-questions',
  imports: [CommonModule, FormsModule],
  template: `
    <div class="px-5 pt-12 pb-24 space-y-6 max-w-md mx-auto min-h-screen">
      <header class="flex justify-between items-end">
        <div>
          <h1 class="text-4xl font-extrabold text-gray-900 tracking-tight">Memoria</h1>
          <p class="text-gray-500 font-medium">{{ store.questionCount() }} elementi salvati</p>
        </div>
        <div class="flex gap-2">
          <input #importInput type="file" class="hidden" accept=".json" (change)="handleFileImport($event)">
          <button (click)="importInput.click()" class="bg-white w-12 h-12 rounded-2xl flex items-center justify-center shadow-sm border border-gray-100">
            <i class="fas fa-file-import text-blue-500"></i>
          </button>
          <button (click)="openAddModal()" class="bg-blue-600 text-white w-12 h-12 rounded-2xl flex items-center justify-center shadow-lg shadow-blue-500/30">
            <i class="fas fa-plus text-xl"></i>
          </button>
        </div>
      </header>

      <div class="space-y-4">
        @for (q of store.questions(); track q.id) {
          <div (click)="openEditModal(q)" class="bg-white rounded-[24px] p-5 shadow-sm border border-gray-100 active:scale-95 transition-all">
            <div class="flex justify-between items-start gap-3">
              <p class="text-[15px] font-bold text-gray-900 leading-snug">{{ q.text }}</p>
              <i class="fas fa-edit text-gray-200 text-xs"></i>
            </div>
            @if (q.answer) {
              <p class="mt-2 text-[13px] text-gray-400 line-clamp-1 italic">{{ q.answer }}</p>
            }
          </div>
        } @empty {
          <div class="text-center py-32 opacity-30">
            <i class="fas fa-database text-6xl mb-4"></i>
            <p class="font-bold">Memoria vuota</p>
          </div>
        }
      </div>

      <!-- Manual Editor Modal -->
      @if (showEditor()) {
        <div class="fixed inset-0 bg-black/50 backdrop-blur-md z-[110] flex items-end justify-center">
          <div class="bg-white w-full max-w-md rounded-t-[40px] p-8 pb-12 space-y-6 animate-in slide-in-from-bottom duration-300 safe-bottom">
            <div class="w-12 h-1.5 bg-gray-200 rounded-full mx-auto mb-2"></div>
            
            <h3 class="text-2xl font-black">{{ editingQuestion() ? 'Modifica Voce' : 'Nuova Voce' }}</h3>
            
            <div class="space-y-5">
              <div class="space-y-2">
                <label class="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Domanda / Concetto</label>
                <textarea 
                  [(ngModel)]="tempText" 
                  class="w-full p-4 bg-gray-50 border-none rounded-2xl focus:ring-2 focus:ring-blue-500 outline-none text-[15px] font-bold" 
                  rows="3"
                  placeholder="Inserisci la domanda..."
                ></textarea>
              </div>
              <div class="space-y-2">
                <label class="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Risposta / Spiegazione</label>
                <textarea 
                  [(ngModel)]="tempAnswer" 
                  class="w-full p-4 bg-gray-50 border-none rounded-2xl focus:ring-2 focus:ring-blue-500 outline-none text-[15px]" 
                  rows="6" 
                  placeholder="Inserisci la risposta completa..."
                ></textarea>
              </div>
            </div>

            <div class="grid grid-cols-2 gap-4 pt-2">
              <button (click)="closeEditor()" class="py-4 text-gray-500 font-bold active:bg-gray-50 rounded-2xl">Chiudi</button>
              <button (click)="saveQuestion()" class="py-4 bg-blue-600 text-white rounded-2xl font-bold shadow-xl">Salva</button>
              
              @if (editingQuestion()) {
                <button (click)="deleteCurrent()" class="col-span-2 py-4 text-red-500 font-bold text-xs uppercase tracking-widest">
                  Elimina definitivamente
                </button>
              }
            </div>
          </div>
        </div>
      }
    </div>
  `
})
export class QuestionsComponent {
  store = inject(StoreService);

  showEditor = signal(false);
  editingQuestion = signal<Question | null>(null);
  tempText = '';
  tempAnswer = '';

  handleFileImport(event: any) {
    const file = event.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        this.store.importData(e.target?.result as string);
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

  closeEditor() { this.showEditor.set(false); }

  saveQuestion() {
    if (!this.tempText.trim()) return;
    const q = this.editingQuestion();
    if (q) {
      this.store.updateQuestion(q.id, {
        text: this.tempText,
        answer: this.tempAnswer || null,
        status: this.tempAnswer ? 'answered' : 'pending'
      });
    } else {
      this.store.addManualQuestion(this.tempText, this.tempAnswer || null);
    }
    this.closeEditor();
  }

  deleteCurrent() {
    const q = this.editingQuestion();
    if (q && confirm('Eliminare questa voce?')) {
      this.store.removeQuestion(q.id);
      this.closeEditor();
    }
  }
}
