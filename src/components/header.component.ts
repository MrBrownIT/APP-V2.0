import { Component, input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-header',
  imports: [CommonModule],
  template: `
    <header class="fixed top-0 left-0 right-0 z-50 ios-blur max-w-md mx-auto">
      <div class="px-5 pt-12 pb-4">
        <h1 class="text-4xl font-extrabold text-gray-900 tracking-tight">{{ title() }}</h1>
        @if (subtitle()) {
          <p class="text-gray-500 font-medium">{{ subtitle() }}</p>
        }
      </div>
    </header>
  `
})
export class HeaderComponent {
  title = input.required<string>();
  subtitle = input<string>('');
}
