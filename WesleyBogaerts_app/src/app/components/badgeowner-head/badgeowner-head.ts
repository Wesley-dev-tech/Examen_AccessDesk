import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faBuilding, faXmark } from '@fortawesome/free-solid-svg-icons';
import { BadgeownerStore } from '../../services/badgeowner-store';
import { statusIcon } from '../../services/badge-format';

// Venster Bekijken, de kop op 1 regel: links de naam van de badgeowner, rechts zijn company en zijn status als
// 2 labels (enkel info: een dunne rand, geen vlak) en de knop Sluiten, met overal dezelfde ruimte ertussen.
// Op een gsm staat de naam alleen op de eerste regel en staan de 2 labels en Sluiten samen op de tweede regel.
// Kan de badgeowner niet geladen worden, dan staat er enkel "Badgeowner" en de knop Sluiten.
@Component({
  selector: 'app-badgeowner-head',
  imports: [FaIconComponent],
  template: `
    <header class="dialog-head">
      @if (store.detail(); as detail) {
        <h2 id="dialog-title">{{ detail.firstName }} {{ detail.lastName }}</h2>
        <span class="info">
          <span class="tag company" [title]="detail.companyName"><fa-icon [icon]="faBuilding" /> <span class="tag-text">{{ detail.companyName }}</span></span>
          <span class="tag" [class.blocked]="detail.status === 'Geblokkeerd'"><fa-icon [icon]="statusIcon(detail.status)" /> <span class="tag-text">{{ detail.status }}</span></span>
        </span>
      } @else {
        <h2 id="dialog-title">Badgeowner</h2>
      }
      <button type="button" class="btn btn-outline" (click)="close()"><fa-icon [icon]="faXmark" /> Sluiten</button>
    </header>
  `,
  styles: [`
    /* De 2 labels naast elkaar, met overal dezelfde ruimte: tussen de labels en tussen het laatste label en de knop Sluiten */
    .info { display: flex; align-items: center; gap: var(--space-3); min-width: 0; }
    /* Een label is even hoog als de knop Sluiten, zodat ze netjes op 1 lijn staan. Het is enkel info: een dunne lichte rand
       en geen vlak, en het is niet aanklikbaar. */
    .tag {
      display: inline-flex; align-items: center; gap: var(--space-2); height: var(--button-height); min-width: 0;
      padding: 0 var(--space-3); font-size: var(--button-font-size);
      border: 1px solid var(--brand-blue); border-radius: var(--radius-md);
    }
    .tag fa-icon { flex: none; }
    /* Past een lange companynaam niet, dan wordt enkel die naam afgekapt met ... (de volledige naam staat in de title) */
    .tag-text { min-width: 0; overflow: hidden; text-overflow: ellipsis; }
    .tag.company { flex: 0 1 auto; }
    .tag:not(.company) { flex: none; }
    /* Geblokkeerd in het koraal van het accent: dat blijft leesbaar op de marineblauwe kop */
    .tag.blocked { color: var(--color-accent); border-color: var(--color-accent); }
    /* Gsm: de naam alleen op de eerste regel, in het midden. Eronder de company, de status en de knop Sluiten op 1 regel,
       ook in het midden, met overal dezelfde ruimte ertussen. */
    /* Een raster: de naam over de volle breedte, eronder de labels (die mogen krimpen) en de knop (die nooit krimpt),
       samen in het midden. De lege kolommen links en rechts zijn even breed en houden de rij in het midden. */
    @media (max-width: 767.98px) {
      .dialog-head {
        display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, max-content) auto minmax(0, 1fr);
        align-items: center; row-gap: var(--space-2); column-gap: 0;
      }
      .dialog-head h2 { grid-column: 1 / -1; text-align: center; }
      .info { grid-column: 2; margin-left: 0; }
      /* De ruimte tussen de labels en Sluiten is een marge op de knop (geen kolomruimte), anders kregen de lege
         kolommen ook ruimte en was er minder plaats voor de labels */
      .dialog-head .btn { grid-column: 3; margin-left: var(--space-3); }
    }
    /* Smalle gsm (tot 440 px): de labels zonder icoon en met iets minder ruimte binnen en tussen, zodat een companynaam
       voluit past naast de status en de knop Sluiten. De tekst zegt al wat het label toont. */
    @media (max-width: 439.98px) {
      .tag { padding: 0 var(--space-2); }
      .tag fa-icon { display: none; }
      /* Overal 8 px tussen de labels en de knop: dezelfde ruimte, en ze raken elkaar nooit */
      .dialog-head .btn { margin-left: var(--space-2); }
      .info { gap: var(--space-2); }
    }
    /* Zeer smalle gsm (onder 380 px): ook de knop Sluiten enkel met zijn woord, zoals elke knop op zo'n scherm */
    @media (max-width: 379.98px) {
      .dialog-head .btn { padding-inline: var(--space-2); }
      .dialog-head .btn fa-icon { display: none; }
    }
  `]
})
export class BadgeownerHead {
  store = inject(BadgeownerStore);
  private router = inject(Router);

  faBuilding = faBuilding;
  faXmark = faXmark;
  statusIcon = statusIcon;   // de gedeelde functie uit badge-format.ts, zodat de template ze kan gebruiken

  // Het venster sluiten: terug naar de lijst erachter
  close() {
    this.router.navigate(['/badgeowners']);
  }
}
