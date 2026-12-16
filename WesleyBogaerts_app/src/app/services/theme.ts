import { DOCUMENT } from '@angular/common';
import { Service, inject, signal } from '@angular/core';

export type ThemeName = 'light' | 'dark';

// De sleutel in localStorage. index.html leest dezelfde sleutel al voor de app start.
export const THEME_KEY = 'accessdesk.thema';

// Licht of donker thema, zoals op mijn portfolio.
// Het thema staat al op <html> voor de app start (het script in index.html), zodat de pagina nooit eerst in het verkeerde
// thema verschijnt. Een eerder gekozen thema wint; heb je nog niets gekozen, dan volgt de app de instelling van je toestel,
// ook als die later verandert (bv. 's avonds automatisch donker).
// Het thema staat als data-theme op <html> (onze kleuren, tokens.css) en als data-bs-theme (de kleuren van Bootstrap,
// bv. het pijltje van een keuzelijst).
@Service()
export class Theme {
  private readonly document = inject(DOCUMENT);
  private readonly html = this.document.documentElement;
  private readonly deviceDark = this.document.defaultView?.matchMedia('(prefers-color-scheme: dark)');

  // Het huidige thema
  readonly current = signal<ThemeName>(this.html.dataset['theme'] === 'dark' ? 'dark' : 'light');

  constructor() {
    // Nog niets gekozen: de instelling van het toestel volgen, ook als die verandert terwijl de app open staat
    this.deviceDark?.addEventListener('change', (event) => {
      if (this.saved() === null) {
        this.apply(event.matches ? 'dark' : 'light');
      }
    });
  }

  // De schakelaar: naar het andere thema, en die keuze onthouden voor een volgend bezoek
  toggle(): void {
    const next: ThemeName = this.current() === 'dark' ? 'light' : 'dark';
    this.apply(next);
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch {
      // Opslag geblokkeerd (bv. een privévenster): het thema geldt dan enkel nu
    }
  }

  private apply(theme: ThemeName): void {
    this.html.dataset['theme'] = theme;
    this.html.setAttribute('data-bs-theme', theme);
    this.current.set(theme);
  }

  private saved(): ThemeName | null {
    try {
      const value = localStorage.getItem(THEME_KEY);
      return value === 'light' || value === 'dark' ? value : null;
    } catch {
      return null;
    }
  }
}
