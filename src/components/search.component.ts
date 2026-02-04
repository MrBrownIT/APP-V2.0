
import { Component, inject, signal, computed, OnDestroy, ElementRef, viewChild, afterNextRender } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { StoreService } from '../services/store.service';
import { Question } from '../models/types';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';

@Component({
  selector: 'app-search',
  imports: [CommonModule, FormsModule],
  template: `
    <div class="min-h-screen">
      <!-- Scrollable content area -->
      <div class="px-5 pt-12 pb-40">
        <header>
          <h1 class="text-4xl font-extrabold text-gray-900 tracking-tight">Cerca</h1>
          <p class="text-gray-500 font-medium">Trova risposte tra {{ store.questionCount() }} voci</p>
        </header>
        
        @if (!selectedQuestion() && !displayQuery()) {
          <div class="flex flex-col items-center justify-center py-24 text-gray-200">
            <div class="w-24 h-24 bg-white rounded-[40px] flex items-center justify-center mb-6 shadow-sm border border-gray-50">
              <i class="fas fa-search text-3xl"></i>
            </div>
            <p class="text-sm font-bold opacity-60">Digita per cercare tra i tuoi documenti</p>
          </div>
        }
      </div>

      <!-- Fixed Search Bar Area -->
      <div class="fixed bottom-0 left-0 right-0 max-w-md mx-auto z-20 bg-transparent">
        <div class="p-5 pb-24 relative">
          
          <!-- Suggestions Popup -->
          @if (showSuggestions() && filteredQuestions().length > 0) {
            <div class="absolute bottom-full left-5 right-5 mb-2 bg-white rounded-2xl shadow-2xl border border-gray-100 z-10 overflow-hidden animate-in fade-in slide-in-from-bottom-2 max-h-60 overflow-y-auto">
              @for (q of filteredQuestions(); track q.id) {
                <button 
                  (click)="selectQuestion(q)"
                  class="w-full text-left px-5 py-4 hover:bg-blue-50/50 border-b border-gray-50 last:border-0 flex flex-col gap-1 group active:bg-blue-100 transition-colors"
                >
                  <p class="text-[15px] font-bold text-gray-800 truncate">{{ q.text }}</p>
                  @if (q.answer) {
                    <p class="text-[12px] text-gray-400 line-clamp-1 italic font-medium">
                      {{ stripMarkdown(q.answer) }}
                    </p>
                  }
                </button>
              }
            </div>
          } @else if (showSuggestions() && displayQuery().length > 1 && !isSearching()) {
            <div class="absolute bottom-full left-5 right-5 mb-2 bg-white rounded-2xl shadow-lg border border-gray-100 z-10 p-8 text-center">
              <i class="fas fa-search-minus text-gray-200 text-2xl mb-2"></i>
              <p class="text-sm font-bold text-gray-400">Nessun risultato per "{{ displayQuery() }}"</p>
            </div>
          }

          <!-- Search Input Bar -->
          <div class="relative bg-white rounded-2xl shadow-sm border border-gray-100 p-1 flex items-center transition-all focus-within:ring-4 focus-within:ring-blue-500/10">
            <i class="fas fa-search ml-4 text-gray-300"></i>
            <input 
              #searchInput
              type="text" 
              [ngModel]="displayQuery()" 
              (ngModelChange)="onQueryInput($event)"
              placeholder="Cerca nella memoria..." 
              class="w-full bg-transparent border-none focus:ring-0 py-4 px-3 text-lg outline-none placeholder:text-gray-300"
            >
            @if (displayQuery()) {
              <button (click)="clearSearch()" class="p-2 mr-2 text-gray-300 active:scale-90 transition-transform">
                <i class="fas fa-times-circle"></i>
              </button>
            }
             @if (isSearching()) {
              <div class="absolute right-12 top-1/2 -translate-y-1/2">
                <i class="fas fa-circle-notch fa-spin text-blue-500"></i>
              </div>
            }
          </div>
        </div>
      </div>

      <!-- Full Screen Result View -->
      @if (selectedQuestion()) {
        <div class="fixed inset-0 bg-white z-[100] flex flex-col animate-in fade-in zoom-in-95 duration-300 overflow-hidden">
          <div class="p-5 border-b border-gray-100 flex items-center justify-between ios-blur shrink-0">
            <button (click)="closeFullScreen()" class="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center active:scale-90 transition-all">
              <i class="fas fa-arrow-left text-gray-600"></i>
            </button>
            <span class="text-[10px] font-black uppercase tracking-widest text-gray-400">Lettura Schermo Intero</span>
            <div class="w-10"></div>
          </div>

          <div class="flex-1 overflow-y-auto p-8 space-y-8 bg-white pb-32">
            <h2 class="text-2xl font-black text-gray-900 leading-tight">
              {{ selectedQuestion()?.text }}
            </h2>
            
            <div 
              class="text-gray-800 leading-relaxed transition-all duration-300 markdown-content"
              [style.fontSize.px]="store.fontSize()"
              [innerHTML]="renderContent(selectedQuestion()?.answer || '')"
            ></div>
          </div>
          
          <div class="absolute bottom-0 left-0 right-0 p-6 ios-blur border-t border-gray-100 flex gap-4 safe-bottom">
            <button (click)="closeFullScreen()" class="flex-1 py-4 bg-black text-white rounded-2xl font-bold shadow-xl active:scale-95 transition-all">
              Chiudi Risultato
            </button>
          </div>
        </div>
      }
    </div>
  `,
  styles: [`
    .markdown-content ::ng-deep b { font-weight: 800; color: #000; }
    .markdown-content ::ng-deep i { font-style: italic; color: #444; }
    .markdown-content ::ng-deep ul { list-style-type: disc; padding-left: 1.5rem; margin: 1rem 0; }
    .markdown-content ::ng-deep li { margin-bottom: 0.6rem; color: #374151; }
    .markdown-content ::ng-deep br { margin-bottom: 0.5rem; }
  `]
})
export class SearchComponent implements OnDestroy {
  readonly store = inject(StoreService);
  private readonly sanitizer: DomSanitizer = inject(DomSanitizer);
  private searchInput = viewChild.required<ElementRef<HTMLInputElement>>('searchInput');
  
  private debounceTimer?: number;
  
  displayQuery = signal('');
  debouncedQuery = signal('');
  isSearching = signal(false);
  showSuggestions = signal(false);
  selectedQuestion = signal<Question | null>(null);

  constructor() {
    afterNextRender(() => {
      // Per una migliore UX e per aggirare le restrizioni di iOS,
      // attendiamo il completamento dell'animazione di ingresso (500ms) prima di attivare il focus.
      setTimeout(() => {
        this.searchInput().nativeElement.focus();
      }, 550);
    });
  }

  filteredQuestions = computed(() => {
    const q = this.debouncedQuery().toLowerCase().trim();
    if (!q || q.length < 2) return [];
    
    const all = this.store.questions();
    const results: Question[] = [];
    
    for (const item of all) {
      const textMatch = typeof item.text === 'string' && item.text.toLowerCase().includes(q);
      const answerMatch = typeof item.answer === 'string' && item.answer.toLowerCase().includes(q);
      if (textMatch || answerMatch) {
        results.push(item);
        if (results.length >= 15) break; // Limite aumentato a 15
      }
    }
    return results;
  });

  onQueryInput(value: string) {
    this.displayQuery.set(value);
    clearTimeout(this.debounceTimer);

    if (value.length > 1) {
      this.isSearching.set(true);
      this.showSuggestions.set(true);
      this.debounceTimer = window.setTimeout(() => {
        this.debouncedQuery.set(value);
        this.isSearching.set(false);
      }, 300);
    } else {
      this.debouncedQuery.set('');
      this.isSearching.set(false);
      this.showSuggestions.set(false);
    }
  }

  clearSearch() {
    this.displayQuery.set('');
    this.debouncedQuery.set('');
    this.showSuggestions.set(false);
    this.isSearching.set(false);
    clearTimeout(this.debounceTimer);
  }

  selectQuestion(q: Question) {
    this.selectedQuestion.set(q);
    this.clearSearch();
  }
  
  closeFullScreen() {
    this.selectedQuestion.set(null);
    // Soluzione definitiva per l'autofocus su iOS. Attendiamo il completamento
    // dell'animazione di chiusura (300ms) prima di ridare il focus all'input.
    setTimeout(() => {
      this.searchInput().nativeElement.focus();
    }, 350);
  }

  stripMarkdown(text: string): string {
    if (typeof text !== 'string') return '';
    return text
      .replace(/\*\*/g, '')
      .replace(/\*/g, '')
      .replace(/- /g, '• ')
      .replace(/\n/g, ' ')
      .trim();
  }

  renderContent(text: string): SafeHtml {
    if (typeof text !== 'string') return '';
    let html = text
      .replace(/\*\*(.*?)\*\*/g, '<b>$1</b>')
      .replace(/\*(.*?)\*/g, '<i>$1</i>')
      .replace(/\n/g, '<br>');
    
    if (html.includes('<br>- ') || html.startsWith('- ')) {
      html = html.replace(/(?:<br>|^)-\s+(.*?)(?=<br>|$)/g, '<li>$1</li>');
      html = html.replace(/(?:<li>.*?<\/li>\s*)+/g, '<ul>$&</ul>');
    }
    return this.sanitizer.bypassSecurityTrustHtml(html);
  }

  ngOnDestroy() {
    clearTimeout(this.debounceTimer);
  }
}
