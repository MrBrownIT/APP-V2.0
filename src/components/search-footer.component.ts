import { Component, inject, OnDestroy, ViewChild, ElementRef, AfterViewInit, input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { SearchService } from '../services/search.service';

@Component({
  selector: 'app-search-footer',
  imports: [CommonModule, FormsModule],
  template: `
    <div class="p-4">
      <div class="relative bg-white rounded-2xl shadow-sm border border-gray-100 p-1 flex items-center transition-all focus-within:ring-4 focus-within:ring-blue-500/10">
        <i class="fas fa-search ml-4 text-gray-300"></i>
        <input 
          #searchInput
          type="text" 
          [ngModel]="searchService.displayQuery()" 
          (ngModelChange)="searchService.onQueryInput($event)"
          placeholder="Cerca nella memoria..." 
          class="w-full bg-transparent border-none focus:ring-0 py-4 px-3 text-lg outline-none placeholder:text-gray-300"
          autocomplete="off"
        >
        @if (searchService.displayQuery()) {
          <button (click)="clearSearchAndScrollTop()" class="p-2 mr-2 text-gray-300 active:scale-90 transition-transform">
            <i class="fas fa-times-circle"></i>
          </button>
        }
        @if (searchService.isSearching()) {
          <div class="absolute right-4 top-1/2 -translate-y-1/2" [class.pr-8]="searchService.displayQuery()">
            <i class="fas fa-circle-notch fa-spin text-blue-500"></i>
          </div>
        }
      </div>
    </div>
  `
})
export class SearchFooterComponent implements OnDestroy, AfterViewInit {
  searchService = inject(SearchService);
  @ViewChild('searchInput') searchInput!: ElementRef<HTMLInputElement>;
  isTop = input(false);

  ngAfterViewInit() {
    if (this.isTop()) {
      // A small delay ensures the element is visible and transitions are complete
      // before trying to focus, which is crucial on mobile devices to prevent
      // race conditions with the virtual keyboard.
      setTimeout(() => this.searchInput.nativeElement.focus(), 100);
    }
  }

  clearSearchAndScrollTop(): void {
    this.searchService.clearSearch();
    // Quando la ricerca viene cancellata, l'elenco dei risultati scompare,
    // riducendo l'altezza della pagina. Dobbiamo scorrere verso l'alto per evitare che la
    // finestra si trovi in una posizione non valida, rendendo l'input non rispondente.
    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  ngOnDestroy() {
    this.searchService.destroy(); // Pulisce il timer alla distruzione del componente
  }
}
