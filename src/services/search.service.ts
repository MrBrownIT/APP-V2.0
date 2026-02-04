import { Injectable, signal } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class SearchService {
  private debounceTimer?: number;
  
  displayQuery = signal('');
  debouncedQuery = signal('');
  isSearching = signal(false);
  showSuggestions = signal(false);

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

  destroy() {
    clearTimeout(this.debounceTimer);
  }
}
