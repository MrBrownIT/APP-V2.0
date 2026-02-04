import { Component, inject, signal, computed, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { StoreService } from '../services/store.service';
import { Question } from '../models/types';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { SearchService } from '../services/search.service';

@Component({
  selector: 'app-search',
  imports: [CommonModule, FormsModule],
  template: `
    <div class="px-5 space-y-3">
      <!-- Results List -->
      @if (searchService.showSuggestions() && filteredQuestions().length > 0) {
        <div class="space-y-3 animate-in fade-in">
          @for (q of filteredQuestions(); track q.id) {
            <button 
              (click)="selectQuestion(q)"
              class="w-full text-left p-5 bg-white rounded-2xl shadow-sm border border-gray-100 flex flex-col gap-1 group active:bg-blue-100 active:scale-[0.98] transition-all"
            >
              <p class="text-[15px] font-bold text-gray-800 truncate group-hover:text-blue-600">{{ q.text }}</p>
              @if (q.answer) {
                <p class="text-[12px] text-gray-400 line-clamp-1 italic font-medium">
                  {{ stripMarkdown(q.answer) }}
                </p>
              }
            </button>
          }
        </div>
      } @else if (searchService.showSuggestions() && searchService.displayQuery().length > 1 && !searchService.isSearching()) {
        <div class="mt-2 text-center py-16">
          <i class="fas fa-search-minus text-gray-200 text-5xl mb-4"></i>
          <p class="text-lg font-bold text-gray-400">Nessun risultato</p>
          <p class="text-sm text-gray-400">per "{{ searchService.displayQuery() }}"</p>
        </div>
      }

      <!-- Full Screen Result View -->
      @if (selectedQuestion()) {
        <div class="fixed inset-0 bg-white z-[100] flex flex-col animate-in fade-in zoom-in-95 duration-300 overflow-hidden">
          <div class="p-5 border-b border-gray-100 flex items-center justify-between ios-blur shrink-0">
            <button (click)="selectedQuestion.set(null)" class="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center active:scale-90 transition-all">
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
            <button (click)="selectedQuestion.set(null)" class="flex-1 py-4 bg-black text-white rounded-2xl font-bold shadow-xl active:scale-95 transition-all">
              Chiudi Risultato
            </button>
          </div>
        </div>
      }

      @if (!selectedQuestion() && !searchService.displayQuery()) {
        <div class="flex flex-col items-center justify-center pt-16 text-gray-200">
          <div class="w-24 h-24 bg-white rounded-[40px] flex items-center justify-center mb-6 shadow-sm border border-gray-50">
            <i class="fas fa-search text-3xl"></i>
          </div>
          <p class="text-sm font-bold opacity-60">Digita nel box di ricerca in basso</p>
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
export class SearchComponent {
  readonly store = inject(StoreService);
  private readonly sanitizer: DomSanitizer = inject(DomSanitizer);
  readonly searchService = inject(SearchService);
  
  selectedQuestion = signal<Question | null>(null);
  filteredQuestions = signal<Question[]>([]);

  constructor() {
    effect(async () => {
      const query = this.searchService.debouncedQuery();
      if (query && query.length > 1) {
        const results = await this.store.searchQuestions(query, 30);
        this.filteredQuestions.set(results);
      } else {
        this.filteredQuestions.set([]);
      }
    });
  }

  selectQuestion(q: Question) {
    this.selectedQuestion.set(q);
    this.searchService.clearSearch();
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
}
