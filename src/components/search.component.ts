
import { Component, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { StoreService } from '../services/store.service';
import { Question } from '../models/types';

@Component({
  selector: 'app-search',
  imports: [CommonModule, FormsModule],
  template: `
    <div class="px-5 pt-12 pb-24 space-y-6 max-w-md mx-auto min-h-screen">
      <header>
        <h1 class="text-4xl font-extrabold text-gray-900 tracking-tight">Cerca</h1>
        <p class="text-gray-500 font-medium">Consulta le tue risposte salvate</p>
      </header>
      
      <div class="relative">
        <div class="relative bg-white rounded-2xl shadow-sm border border-gray-100 p-1 flex items-center transition-all focus-within:ring-4 focus-within:ring-blue-500/10">
          <i class="fas fa-search ml-4 text-gray-300"></i>
          <input 
            type="text" 
            [(ngModel)]="query" 
            (input)="showSuggestions.set(true)"
            placeholder="Cerca nella memoria..." 
            class="w-full bg-transparent border-none focus:ring-0 py-4 px-3 text-lg outline-none placeholder:text-gray-300"
          >
          @if (query()) {
            <button (click)="query.set(''); showSuggestions.set(false)" class="p-2 mr-2 text-gray-300">
              <i class="fas fa-times-circle"></i>
            </button>
          }
        </div>

        @if (showSuggestions() && filteredQuestions().length > 0) {
          <div class="absolute w-full mt-2 bg-white rounded-2xl shadow-2xl border border-gray-100 z-10 overflow-hidden animate-in fade-in slide-in-from-top-2">
            @for (q of filteredQuestions(); track q.id) {
              <button 
                (click)="selectQuestion(q)"
                class="w-full text-left px-4 py-4 hover:bg-blue-50/50 border-b border-gray-50 last:border-0 flex items-center justify-between group active:bg-blue-100"
              >
                <div class="flex-1 truncate pr-4">
                  <p class="text-[15px] font-semibold text-gray-800 truncate">{{ q.text }}</p>
                </div>
                <i class="fas fa-chevron-right text-[10px] text-gray-300"></i>
              </button>
            }
          </div>
        }
      </div>

      <!-- Full Screen Result View -->
      @if (selectedQuestion()) {
        <div class="fixed inset-0 bg-white z-[100] flex flex-col animate-in fade-in zoom-in-95 duration-300 overflow-hidden">
          <!-- Header Overlay -->
          <div class="p-5 border-b border-gray-100 flex items-center justify-between ios-blur shrink-0">
            <button (click)="selectedQuestion.set(null)" class="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center active:scale-90 transition-all">
              <i class="fas fa-arrow-left text-gray-600"></i>
            </button>
            <span class="text-[10px] font-black uppercase tracking-widest text-gray-400">Lettura Schermo Intero</span>
            <div class="w-10"></div>
          </div>

          <!-- Content Area -->
          <div class="flex-1 overflow-y-auto p-8 space-y-8 bg-white pb-24">
            <h2 class="text-2xl font-black text-gray-900 leading-tight">
              {{ selectedQuestion()?.text }}
            </h2>
            
            <div 
              class="text-gray-800 leading-relaxed whitespace-pre-wrap transition-all duration-300"
              [style.fontSize.px]="store.fontSize()"
            >
              @if (selectedQuestion()?.answer) {
                {{ selectedQuestion()?.answer }}
              } @else {
                <div class="bg-gray-50 p-6 rounded-3xl text-center">
                  <p class="text-sm font-bold text-gray-400 italic">Nessuna risposta memorizzata per questa domanda.</p>
                </div>
              }
            </div>
          </div>
          
          <!-- Bottom Controls Overlay -->
          <div class="absolute bottom-0 left-0 right-0 p-6 ios-blur border-t border-gray-100 flex gap-4 safe-bottom">
            <button (click)="selectedQuestion.set(null)" class="flex-1 py-4 bg-black text-white rounded-2xl font-bold shadow-xl active:scale-95 transition-all">
              Torna alla ricerca
            </button>
          </div>
        </div>
      }

      @if (!selectedQuestion() && !query()) {
        <div class="flex flex-col items-center justify-center py-24 text-gray-300">
          <div class="w-24 h-24 bg-white rounded-[40px] flex items-center justify-center mb-6 shadow-sm">
            <i class="fas fa-search text-3xl text-gray-100"></i>
          </div>
          <p class="text-sm font-semibold">Cerca tra {{ store.questionCount() }} elementi</p>
        </div>
      }
    </div>
  `
})
export class SearchComponent {
  store = inject(StoreService);
  query = signal('');
  showSuggestions = signal(false);
  selectedQuestion = signal<Question | null>(null);

  filteredQuestions = computed(() => {
    const q = this.query().toLowerCase();
    if (!q || q.length < 2) return [];
    return this.store.questions().filter(item => 
      item.text.toLowerCase().includes(q) || (item.answer?.toLowerCase().includes(q))
    ).slice(0, 8);
  });

  selectQuestion(q: Question) {
    this.selectedQuestion.set(q);
    this.query.set('');
    this.showSuggestions.set(false);
  }
}
