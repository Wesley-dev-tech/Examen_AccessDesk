import { Component, ElementRef, Injector, afterNextRender, inject } from '@angular/core';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faChevronLeft, faChevronRight } from '@fortawesome/free-solid-svg-icons';
import { InfrastructureView } from '../../services/infrastructure-view';
import { scrollToListStart } from '../../services/list-start';

// De paginering onderaan in het kader van de tabel (klasse pager uit styles.css), zoals bij Clients en Badgeowners:
// links kies je het aantal rijen per pagina, in het midden staan de knoppen met de pagina's, rechts staat welke rijen je ziet
@Component({
  selector: 'app-infrastructure-pager',
  imports: [FaIconComponent],
  template: `
    <div class="pager">
      <div class="page-size">
        <label class="form-label" for="infrastructure-page-size">Per pagina</label>
        <select #sizeSelect id="infrastructure-page-size" class="form-select" title="Kies hoeveel rijen je per pagina ziet"
                (change)="setPageSize(sizeSelect.value)">
          <option value="0" [selected]="view.chosenSize() === 0">Automatisch</option>
          @for (size of sizes; track size) {
            <option [value]="size" [selected]="view.chosenSize() === size">{{ size }}</option>
          }
        </select>
      </div>
      <ul class="pager-nav">
        <li><button type="button" class="btn btn-outline btn-page" (click)="goTo(view.currentPage() - 1)"
                    [disabled]="view.currentPage() === 1" title="Vorige pagina" aria-label="Vorige pagina">
              <fa-icon [icon]="faChevronLeft" /></button></li>
        @for (page of view.pages(); track page) {
          <li><button type="button" class="btn btn-outline btn-page" [class.current]="page === view.currentPage()"
                      [attr.aria-current]="page === view.currentPage() ? 'page' : null"
                      [title]="'Naar pagina ' + page" (click)="goTo(page)">{{ page }}</button></li>
        }
        <li><button type="button" class="btn btn-outline btn-page" (click)="goTo(view.currentPage() + 1)"
                    [disabled]="view.currentPage() === view.pageCount()" title="Volgende pagina" aria-label="Volgende pagina">
              <fa-icon [icon]="faChevronRight" /></button></li>
      </ul>
      <span class="pager-info">{{ view.from() }}-{{ view.to() }} van {{ view.filtered().length }} {{ view.current().many }}</span>
    </div>
  `
})
export class InfrastructurePager {
  view = inject(InfrastructureView);
  private host: HTMLElement = inject(ElementRef).nativeElement;
  private injector = inject(Injector);

  // De keuzes bij Per pagina; Automatisch toont zoveel rijen als er op het scherm passen
  sizes = [10, 25, 50];

  faChevronLeft = faChevronLeft;
  faChevronRight = faChevronRight;

  // Naar een andere pagina, en daarna terug naar het begin van de lijst (de paginering staat onderaan)
  goTo(page: number) {
    this.view.goTo(page);
    this.toListStart();
  }

  // Een ander aantal rijen per pagina, en daarna terug naar het begin van de lijst
  setPageSize(value: string) {
    this.view.setPageSize(value);
    this.toListStart();
  }

  // Pas na het tekenen van de nieuwe rijen schuiven: dan staat de lijst op haar nieuwe plaats
  private toListStart() {
    afterNextRender(() => scrollToListStart(this.host), { injector: this.injector });
  }
}
