import { Component, ElementRef, Injector, afterNextRender, inject } from '@angular/core';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faChevronLeft, faChevronRight } from '@fortawesome/free-solid-svg-icons';
import { BadgeownerFilter } from '../../services/badgeowner-filter';
import { scrollToListStart } from '../../services/list-start';

// De paginering onderaan in het kader van de lijst (klasse pager uit styles.css): links het aantal rijen per pagina,
// in het midden de knoppen met de pagina's, rechts welke rijen je ziet.
@Component({
  selector: 'app-badgeowner-pager',
  imports: [FaIconComponent],
  template: `
    <div class="pager">
      <div class="page-size">
        <label class="form-label" for="badgeowner-page-size">Per pagina</label>
        <select #sizeSelect id="badgeowner-page-size" class="form-select" title="Kies hoeveel rijen je per pagina ziet"
                (change)="setPageSize(sizeSelect.value)">
          <option value="0" [selected]="filter.chosenSize() === 0">Automatisch</option>
          @for (size of sizes; track size) {
            <option [value]="size" [selected]="filter.chosenSize() === size">{{ size }}</option>
          }
        </select>
      </div>
      <ul class="pager-nav">
        <li><button type="button" class="btn btn-outline btn-page" (click)="goTo(filter.currentPage() - 1)"
                    [disabled]="filter.currentPage() === 1" aria-label="Vorige pagina"
                    [title]="filter.currentPage() === 1 ? 'Je bent al op de eerste pagina' : 'Vorige pagina'">
              <fa-icon [icon]="faChevronLeft" /></button></li>
        @for (page of filter.pages(); track page) {
          <li><button type="button" class="btn btn-outline btn-page" [class.current]="page === filter.currentPage()"
                      [attr.aria-current]="page === filter.currentPage() ? 'page' : null"
                      [title]="'Naar pagina ' + page" (click)="goTo(page)">{{ page }}</button></li>
        }
        <li><button type="button" class="btn btn-outline btn-page" (click)="goTo(filter.currentPage() + 1)"
                    [disabled]="filter.currentPage() === filter.pageCount()" aria-label="Volgende pagina"
                    [title]="filter.currentPage() === filter.pageCount() ? 'Je bent al op de laatste pagina' : 'Volgende pagina'">
              <fa-icon [icon]="faChevronRight" /></button></li>
      </ul>
      <span class="pager-info">{{ filter.from() }}-{{ filter.to() }} van {{ filter.filtered().length }} {{ filter.filtered().length === 1 ? 'badgeowner' : 'badgeowners' }}</span>
    </div>
  `
})
export class BadgeownerPager {
  filter = inject(BadgeownerFilter);
  private host: HTMLElement = inject(ElementRef).nativeElement;
  private injector = inject(Injector);

  // De keuzes bij Per pagina; Automatisch toont zoveel rijen als er op het scherm passen
  sizes = [10, 25, 50];

  faChevronLeft = faChevronLeft;
  faChevronRight = faChevronRight;

  // Naar een andere pagina, en daarna terug naar het begin van de lijst (de paginering staat onderaan)
  goTo(page: number) {
    this.filter.goTo(page);
    this.toListStart();
  }

  // Een ander aantal rijen per pagina, en daarna terug naar het begin van de lijst
  setPageSize(value: string) {
    this.filter.setPageSize(value);
    this.toListStart();
  }

  // Pas na het tekenen van de nieuwe rijen schuiven: dan staat de lijst op haar nieuwe plaats
  private toListStart() {
    afterNextRender(() => scrollToListStart(this.host), { injector: this.injector });
  }
}
