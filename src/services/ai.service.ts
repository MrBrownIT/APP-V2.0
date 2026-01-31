
import { Injectable } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class AiService {
  // Servizio AI disabilitato su richiesta dell'utente.
  async analyzeSingleQuestion(id: string) { return; }
  async analyzeQuestions() { return; }
}
