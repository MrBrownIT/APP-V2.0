
import { Injectable } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class PdfService {
  
  async getPdfDocument(file: File): Promise<any> {
    const arrayBuffer = await file.arrayBuffer();
    // @ts-ignore
    return await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
  }

  async extractPageText(pdf: any, pageNum: number): Promise<string> {
    const page = await pdf.getPage(pageNum);
    const textContent = await page.getTextContent();
    return textContent.items.map((item: any) => item.str).join(' ') + '\n';
  }

  parseQuestionsFromText(text: string): string[] {
    // Regex semplice per identificare blocchi numerati
    const questionRegex = /(?:\r?\n|^)\s*(\d+)[\.\)]\s+/g;
    const questions: string[] = [];
    let match;
    let lastIndex = 0;
    while ((match = questionRegex.exec(text)) !== null) {
      if (lastIndex !== 0) {
        const segment = text.substring(lastIndex, match.index).trim();
        if (segment) questions.push(segment.replace(/\s+/g, ' '));
      }
      lastIndex = questionRegex.lastIndex;
    }
    const finalSegment = text.substring(lastIndex).trim();
    if (finalSegment) questions.push(finalSegment.replace(/\s+/g, ' '));
    
    if (questions.length === 0) {
      return text.split('\n').map(line => line.trim()).filter(line => line.length > 20);
    }
    return questions.filter(q => q.length > 5);
  }
}
