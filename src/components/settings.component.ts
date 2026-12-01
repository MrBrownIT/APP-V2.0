import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { StoreService } from '../services/store.service';
import { PdfService } from '../services/pdf.service';

@Component({
  selector: 'app-settings',
  imports: [CommonModule, FormsModule],
  template: `
    <div class="px-5 space-y-8 max-w-md mx-auto">
      <!-- Stato Memoria -->
      <section class="bg-white rounded-[32px] p-7 shadow-sm border border-gray-100 space-y-5">
        <h3 class="font-bold text-gray-800 flex items-center gap-2">
          <i class="fas fa-chart-pie text-green-500"></i>
          Stato Memoria
        </h3>
        <div class="flex gap-4">
          <div class="flex-1 bg-orange-50 p-4 rounded-2xl text-center">
            <p class="text-3xl font-black text-orange-500">{{ store.pendingQuestionsCount() }}</p>
            <p class="text-[10px] font-bold text-orange-400 uppercase tracking-wider mt-1">Senza Risposta</p>
          </div>
          <div class="flex-1 bg-green-50 p-4 rounded-2xl text-center">
            <p class="text-3xl font-black text-green-600">{{ store.answeredQuestionsCount() }}</p>
            <p class="text-[10px] font-bold text-green-500 uppercase tracking-wider mt-1">Con Risposta</p>
          </div>
        </div>
      </section>

      <!-- Regolazione Font -->
      <section class="bg-white rounded-[32px] p-7 shadow-sm border border-gray-100 space-y-6">
        <div class="flex items-center justify-between">
          <h3 class="font-bold text-gray-800 flex items-center gap-2">
            <i class="fas fa-font text-blue-500"></i>
            Dimensione Testo
          </h3>
          <span class="bg-blue-50 text-blue-600 px-3 py-1 rounded-full text-xs font-black">{{ store.fontSize() }}px</span>
        </div>
        
        <input 
          type="range" 
          min="14" 
          max="40" 
          [ngModel]="store.fontSize()" 
          (ngModelChange)="store.setFontSize($event)"
          class="w-full h-2 bg-gray-100 rounded-lg appearance-none cursor-pointer accent-blue-600"
        >
        
        <div class="p-4 bg-gray-50 rounded-2xl border border-gray-100 overflow-hidden">
          <p [style.fontSize.px]="store.fontSize()" class="text-gray-800 leading-tight truncate">
            Esempio di testo leggibile
          </p>
        </div>
      </section>

      <!-- Cloud Sync Status Overlay -->
      @if (isRemoteSyncing()) {
        <div class="bg-indigo-600 rounded-[32px] p-7 shadow-2xl text-white space-y-4 animate-in slide-in-from-top duration-500">
          <div class="flex justify-between items-center">
            <div class="flex items-center gap-3">
              <i class="fas fa-cloud-download-alt fa-bounce"></i>
              <span class="text-[10px] font-black uppercase tracking-widest">Sincronizzazione Cloud...</span>
            </div>
          </div>
          <div class="w-full bg-white/20 h-2 rounded-full overflow-hidden">
            <div class="h-full bg-white animate-pulse" style="width: 100%"></div>
          </div>
        </div>
      }

      <!-- Sincronizzazione Altervista -->
      <section class="bg-white rounded-[32px] p-7 border border-gray-100 shadow-sm space-y-4">
        <h3 class="font-bold text-gray-800 flex items-center gap-2 text-lg">
          <i class="fas fa-sync-alt text-indigo-500"></i>
          Aggiorna Memoria
        </h3>
        <p class="text-xs text-gray-400 font-medium leading-relaxed">
          Importa il set di domande e risposte aggiornato direttamente dal server centrale (Altervista).
        </p>
        <button 
          (click)="importFromRemote()" 
          [disabled]="isRemoteSyncing()" 
          class="w-full py-4 bg-indigo-50 text-indigo-600 rounded-2xl text-xs font-black uppercase tracking-widest active:scale-95 transition-all flex items-center justify-center gap-2"
        >
          @if (isRemoteSyncing()) {
            <i class="fas fa-circle-notch fa-spin"></i>
            Connessione...
          } @else {
            <i class="fas fa-cloud-download-alt"></i>
            Importa da Altervista
          }
        </button>
      </section>

      <!-- Importazione PDF Quesiti -->
      <section class="space-y-4">
        <h3 class="font-bold text-gray-800 text-lg flex items-center gap-2">
          <i class="fas fa-file-pdf text-red-500"></i>
          Importa PDF
        </h3>
        <label class="group flex items-center justify-center bg-white border-2 border-dashed border-gray-100 rounded-[32px] p-10 hover:border-red-400 cursor-pointer transition-all">
          <input type="file" class="hidden" accept=".pdf" (change)="uploadQuestions($event)">
          <div class="text-center">
            <p class="text-sm font-bold text-gray-700">Carica Domande da PDF</p>
            <p class="text-[10px] text-gray-400 mt-1 uppercase font-black">Solo estrazione testo</p>
          </div>
        </label>
      </section>

      <!-- Link a Gemini -->
      <section class="space-y-4">
        <h3 class="font-bold text-gray-800 text-lg flex items-center gap-2">
          <i class="fas fa-star text-purple-500"></i>
          Assistente AI
        </h3>
        <a 
          href="https://gemini.google.com/" 
          target="_blank" 
          rel="noopener noreferrer"
          class="group flex items-center justify-between bg-white rounded-[32px] p-7 shadow-sm border border-gray-100 hover:border-purple-200 hover:ring-2 hover:ring-purple-50 transition-all cursor-pointer"
        >
          <div class="flex flex-col">
            <span class="font-bold text-gray-800">Apri l'app Gemini</span>
            <span class="text-xs text-gray-400 font-medium">Usa l'AI per risposte rapide.</span>
          </div>
          <i class="fas fa-arrow-up-right-from-square text-gray-300 group-hover:text-purple-500 transition-colors"></i>
        </a>
      </section>

      <!-- Utilities -->
      <section class="pt-4 border-t border-gray-100 space-y-4">
        <button (click)="store.exportQuestionsOnly()" class="w-full bg-white p-4 rounded-2xl border border-gray-100 flex items-center justify-center gap-3 active:bg-gray-50">
          <i class="fas fa-download text-gray-400"></i>
          <span class="text-[10px] font-black uppercase tracking-widest">Esporta Backup (.JSON)</span>
        </button>
        
        <button (click)="resetApp()" class="w-full py-4 text-red-500 text-[10px] font-black uppercase tracking-widest bg-red-50 rounded-2xl">
          Svuota Memoria Locale
        </button>
      </section>
    </div>
  `
})
export class SettingsComponent {
  store = inject(StoreService);
  pdfService = inject(PdfService);
  isRemoteSyncing = signal(false);

  async uploadQuestions(event: any) {
    const files = event.target.files;
    if (files) {
      for (const file of files) {
        const pdf = await this.pdfService.getPdfDocument(file);
        let fullText = '';
        for (let i = 1; i <= pdf.numPages; i++) {
          fullText += await this.pdfService.extractPageText(pdf, i);
        }
        const questions = this.pdfService.parseQuestionsFromText(fullText).map(text => ({
          id: crypto.randomUUID(), text, answer: null, status: 'pending' as const, lastUpdated: Date.now()
        }));
        this.store.addQuestions(file.name, questions);
      }
    }
  }

  async importFromRemote() {
    this.isRemoteSyncing.set(true);
    const targetUrl = `http://cristianmarrone.altervista.org/backup-completo.json`;

    // Utilizziamo allorigins con l'endpoint /raw per bypassare i controlli referer e 403
    const proxyUrl = `https://api.allorigins.win/raw?url=${encodeURIComponent(targetUrl)}`;

    // Riprova una volta dopo 3 secondi in caso di errore di rete o timeout del proxy (es. 522)
    const fetchWithRetry = async (url: string, retriesLeft = 1): Promise<Response> => {
      try {
        const res = await fetch(url);
        if (!res.ok && retriesLeft > 0) {
          await new Promise(resolve => setTimeout(resolve, 3000));
          return fetchWithRetry(url, retriesLeft - 1);
        }
        return res;
      } catch (err) {
        if (retriesLeft > 0) {
          await new Promise(resolve => setTimeout(resolve, 3000));
          return fetchWithRetry(url, retriesLeft - 1);
        }
        throw err;
      }
    };

    try {
      const response = await fetchWithRetry(proxyUrl);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = await response.json();

      if (data) {
        this.store.importData(data);
        alert('Memoria aggiornata correttamente!');
      }
    } catch (e: any) {
      console.error('Errore sync:', e);
      alert(
        `Sincronizzazione non riuscita (${e?.message ?? 'errore sconosciuto'}).\n\n` +
        `Riprova tra qualche minuto. Se il problema persiste, verifica che il file sia raggiungibile su Altervista.`
      );
    } finally {
      this.isRemoteSyncing.set(false);
    }
  }

  resetApp() {
    if (confirm('Eliminare tutte le domande?')) {
      this.store.clearQuestions();
      window.location.reload();
    }
  }
}
