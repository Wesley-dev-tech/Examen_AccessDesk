import { Component, computed, inject } from '@angular/core';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faMoon, faSun } from '@fortawesome/free-solid-svg-icons';
import { Theme } from '../../services/theme';

// De schakelaar tussen het donkere en het lichte thema, zoals op mijn portfolio: de maan en de zon naast elkaar, een
// blokje schuift onder het actieve thema. In de huisstijl van AccessDesk: even hoog als een knop, met de kleine
// afronding van de knoppen, een marineblauw vlak met een lichte rand (zoals de knoppen in de kop) en het actieve thema
// in het lichtblauw van een gekozen keuze. In beide thema's dezelfde marineblauwe schakelaar, ook op de loginpagina.
@Component({
  selector: 'app-theme-toggle',
  imports: [FaIconComponent],
  template: `
    <button type="button" class="toggle" role="switch" [attr.aria-checked]="dark()" aria-label="Donker thema"
            [title]="dark() ? 'Naar het lichte thema' : 'Naar het donkere thema'" (click)="theme.toggle()">
      <span class="thumb" aria-hidden="true"></span>
      <fa-icon class="moon" [icon]="faMoon" aria-hidden="true" />
      <fa-icon class="sun" [icon]="faSun" aria-hidden="true" />
    </button>
  `,
  styles: [`
    :host { display: inline-flex; flex: none; }
    .toggle {
      position: relative; display: inline-grid; grid-template-columns: 1fr 1fr; align-items: center;
      width: calc(var(--button-height) * 2); height: var(--button-height); padding: 3px;
      border: 1px solid var(--brand-light); border-radius: var(--radius-md); background: var(--brand-navy);
      font-size: var(--button-font-size); cursor: pointer;
    }
    /* Het blokje onder het actieve thema: lichtblauw, met een iets kleinere afronding zodat het mooi in de rand past */
    .thumb {
      position: absolute; top: 3px; bottom: 3px; left: 3px; width: calc(50% - 3px);
      border-radius: var(--radius-sm); background: var(--brand-blue); transition: transform var(--transition);
    }
    /* Licht thema: het blokje schuift onder de zon */
    .toggle[aria-checked='false'] .thumb { transform: translateX(100%); }
    fa-icon { position: relative; display: flex; justify-content: center; color: var(--brand-light); transition: color var(--transition); }
    /* Het icoon van het actieve thema staat marineblauw op het lichtblauwe blokje */
    .toggle[aria-checked='true'] .moon,
    .toggle[aria-checked='false'] .sun { color: var(--brand-navy); }
    /* Met een muis: de rand en het andere icoon worden lichtblauw, daar ga je naartoe (zoals een knop in de kop) */
    @media (hover: hover) {
      .toggle:hover { border-color: var(--brand-blue); }
      .toggle[aria-checked='true']:hover .sun,
      .toggle[aria-checked='false']:hover .moon { color: var(--brand-blue); }
    }
    @media (prefers-reduced-motion: reduce) { .thumb, fa-icon { transition: none; } }
  `]
})
export class ThemeToggle {
  theme = inject(Theme);

  faMoon = faMoon;
  faSun = faSun;

  dark = computed(() => this.theme.current() === 'dark');
}
