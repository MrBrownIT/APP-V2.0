import { Component, signal, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { NavComponent } from './components/nav.component';
import { SearchComponent } from './components/search.component';
import { QuestionsComponent } from './components/questions.component';
import { SettingsComponent } from './components/settings.component';
import { HeaderComponent } from './components/header.component';
import { SearchFooterComponent } from './components/search-footer.component';
import { StoreService } from './services/store.service';


@Component({
  selector: 'app-root',
  imports: [CommonModule, NavComponent, SearchComponent, QuestionsComponent, SettingsComponent, HeaderComponent, SearchFooterComponent],
  template: `
    <div class="min-h-screen max-w-md mx-auto relative bg-[#f2f2f7]">
      <app-header [title]="activeViewTitle()" [subtitle]="activeViewSubtitle()" />

      <main class="pt-[9rem] pb-44">
        @switch (activeView()) {
          @case ('search') {
            <app-search class="animate-in fade-in duration-300 block" />
          }
          @case ('questions') {
            <app-questions class="animate-in fade-in duration-300 block" />
          }
          @case ('settings') {
            <app-settings class="animate-in fade-in duration-300 block" />
          }
        }
      </main>
      
      <footer class="fixed bottom-0 left-0 right-0 z-50 max-w-md mx-auto ios-blur border-t border-gray-200">
          @if (activeView() === 'search') {
          <app-search-footer />
          }
          <app-nav (navChange)="activeView.set($event)" />
      </footer>
    </div>
  `
})
export class AppComponent {
  store = inject(StoreService);
  activeView = signal<'search' | 'questions' | 'settings'>('search');

  activeViewTitle = computed(() => {
    switch(this.activeView()) {
      case 'search': return 'Cerca';
      case 'questions': return 'Memoria';
      case 'settings': return 'Setup';
    }
  });

  activeViewSubtitle = computed(() => {
    switch(this.activeView()) {
      case 'search': return `Trova risposte tra ${this.store.questionCount()} voci`;
      case 'questions': return `${this.store.questionCount()} elementi salvati`;
      case 'settings': return 'Configurazione e Sincronizzazione';
      default: return '';
    }
  });
}
