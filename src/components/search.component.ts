
import { Component, inject, signal, computed, OnDestroy, ElementRef, viewChild, afterNextRender } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { CdkVirtualScrollViewport, CdkVirtualForOf } from '@angular/cdk/scrolling';
import { StoreService } from '../services/store.service';
import { Question } from '../models/types';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';

@Component({
  selector: 'app-search',
  imports: [CommonModule, FormsModule, CdkVirtualScrollViewport, CdkVirtualForOf],
  template: `
    <div class="min-h-screen">
      <!-- Scrollable content area -->
      <div class="px-5 pt-12 pb-48">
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

      <!-- Full Screen Suggestions Panel -->
      @if (showSuggestions()) {
        <div class="fixed inset-0 bg-white z-10 flex flex-col animate-in fade-in">
          
          <!-- Suggestions Header -->
          <header class="p-5 pt-12 flex items-center justify-between border-b border-gray-100 shrink-0 relative z-10 bg-white">
            <div class="flex items-center gap-3">
              <i class="fas fa-search text-gray-400"></i>
              <h2 class="font-bold text-gray-800">Risultati Ricerca</h2>
            </div>
            <button (click)="clearSearch()" title="Chiudi Ricerca" class="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center active:scale-90 transition-all">
              <i class="fas fa-times text-gray-600"></i>
            </button>
          </header>

          <!-- Suggestions List (Scrollable) -->
          <div class="flex-1 min-h-0">
            @if (isSearching()) {
              <div class="p-16 text-center text-gray-300">
                <i class="fas fa-circle-notch fa-spin text-3xl"></i>
              </div>
            } @else if (filteredQuestions().length > 0) {
              <cdk-virtual-scroll-viewport itemSize="80" class="h-full pb-48">
                <button 
                  *cdkVirtualFor="let q of filteredQuestions(); trackBy: trackById"
                  (click)="selectQuestion(q)"
                  class="w-full text-left px-5 py-4 hover:bg-blue-50/50 border-b border-gray-50 last:border-0 flex flex-col gap-1 group active:bg-blue-100 transition-colors"
                >
                  <p class="text-[15px] font-bold text-gray-800">{{ q.text }}</p>
                  @if (q.answer) {
                    <p class="text-[12px] text-gray-400 line-clamp-2 italic font-medium">
                      {{ stripMarkdown(q.answer) }}
                    </p>
                  }
                </button>
              </cdk-virtual-scroll-viewport>
            } @else if (displayQuery().length > 1) {
              <div class="p-16 text-center text-gray-400">
                <i class="fas fa-search-minus text-gray-200 text-4xl mb-4"></i>
                <p class="font-bold">Nessun risultato trovato per</p>
                <p class="font-mono text-gray-600 bg-gray-100 rounded-md p-2 inline-block mt-2 text-sm">{{ displayQuery() }}</p>
              </div>
            }
          </div>

        </div>
      }

      <!-- Fixed Search Bar Area -->
      <div class="fixed bottom-0 left-0 right-0 max-w-md mx-auto z-20 bg-transparent">
        <div class="p-5 pb-24 relative">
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
          </div>
        </div>
      </div>

      <!-- Full Screen Result View -->
      <div 
        class="fixed inset-0 bg-white z-[100] flex flex-col overflow-hidden transition-all duration-300"
        [class.opacity-100]="!!selectedQuestion()"
        [class.scale-100]="!!selectedQuestion()"
        [class.opacity-0]="!selectedQuestion()"
        [class.scale-95]="!selectedQuestion()"
        [class.pointer-events-auto]="!!selectedQuestion()"
        [class.pointer-events-none]="!selectedQuestion()"
      >
        @if (selectedQuestion(); as q) {
          <div class="p-5 border-b border-gray-100 flex items-center justify-between ios-blur shrink-0">
            <button (click)="closeFullScreen()" class="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center active:scale-90 transition-all">
              <i class="fas fa-arrow-left text-gray-600"></i>
            </button>
            <span class="text-[10px] font-black uppercase tracking-widest text-gray-400">Lettura Schermo Intero</span>
            <div class="w-10"></div>
          </div>

          <div class="flex-1 overflow-y-auto p-8 space-y-8 bg-white pb-32">
            <h2 class="text-2xl font-black text-gray-900 leading-tight">
              {{ q.text }}
            </h2>
            
            <div 
              class="text-gray-800 leading-relaxed transition-all duration-300 markdown-content"
              [style.fontSize.px]="store.fontSize()"
              [innerHTML]="renderContent(q.answer || '')"
            ></div>
          </div>
          
          <div class="absolute bottom-0 left-0 right-0 p-6 ios-blur border-t border-gray-100 flex gap-4 safe-bottom">
            <button (click)="closeFullScreen()" class="flex-1 py-4 bg-black text-white rounded-2xl font-bold shadow-xl active:scale-95 transition-all">
              Chiudi Risultato
            </button>
          </div>
        }
      </div>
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
    // Per garantire l'autofocus su iOS, chiamiamo .focus() in modo sincrono
    // all'interno del gestore di eventi click, prima di nascondere la vista.
    // Questo mantiene il "contesto di interazione utente" richiesto da iOS.
    this.searchInput().nativeElement.focus();
    this.selectedQuestion.set(null);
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
  
  trackById(index: number, item: Question): string {
    return item.id;
  }

  ngOnDestroy() {
    clearTimeout(this.debounceTimer);
  }
}
