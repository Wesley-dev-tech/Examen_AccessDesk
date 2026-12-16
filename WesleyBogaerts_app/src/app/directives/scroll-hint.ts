import { Directive, ElementRef, OnDestroy, afterNextRender, inject, signal } from '@angular/core';

// Een aanwijzing dat de inhoud van een venster verder loopt, zoals in Bloei: zolang er nog iets onder de rand staat,
// vervaagt de onderkant en staat er een pijltje naar beneden in het midden (de stijl staat in styles.css, .scroll-hint.has-more).
// Onderaan, of als alles past, is de aanwijzing weg. Tik of klik je op het pijltje, dan schuift de inhoud bijna een heel vak
// verder, zodat de laatste regel die je zag bovenaan blijft staan. Gewoon scrollen (vinger, muis, toetsenbord) werkt zoals altijd.
// Gebruik: <div class="dialog-body" appScrollHint>
@Directive({
  selector: '[appScrollHint]',
  host: {
    class: 'scroll-hint',
    '[class.has-more]': 'hasMore()',
    '[class.on-arrow]': 'onArrow()',
  },
})
export class ScrollHint implements OnDestroy {
  private el: HTMLElement = inject(ElementRef).nativeElement;

  hasMore = signal(false);    // true: er staat nog inhoud onder de rand
  onArrow = signal(false);    // true: de muis staat op het pijltje (de aanwijzer wordt dan een handje)

  // Kijk opnieuw als het vak van grootte verandert of als er inhoud bijkomt of verdwijnt (bv. een serverruimte toekennen)
  private resizeObserver = new ResizeObserver(() => this.check());
  private mutationObserver = new MutationObserver(() => this.check());

  // De luisteraars staan in de capture-fase: een tik op het pijltje gaat zo nooit naar een veld of knop eronder
  private onScroll = () => this.check();
  private onClick = (event: MouseEvent) => this.scrollOn(event);
  private onPointerDown = (event: PointerEvent) => {
    if (this.isOnArrow(event)) {
      event.stopPropagation();
    }
  };
  private onMouseMove = (event: MouseEvent) => this.onArrow.set(this.isOnArrow(event));
  private onMouseLeave = () => this.onArrow.set(false);

  constructor() {
    afterNextRender(() => {
      this.el.addEventListener('scroll', this.onScroll, { passive: true });
      this.el.addEventListener('click', this.onClick, true);
      this.el.addEventListener('pointerdown', this.onPointerDown, true);
      this.el.addEventListener('mousemove', this.onMouseMove);
      this.el.addEventListener('mouseleave', this.onMouseLeave);
      this.resizeObserver.observe(this.el);
      this.mutationObserver.observe(this.el, { childList: true, subtree: true });
      this.check();
    });
  }

  // Staat er nog meer dan 4 pixels inhoud onder de rand?
  private check(): void {
    const el = this.el;
    this.hasMore.set(el.scrollHeight - el.scrollTop - el.clientHeight > 4);
    // Geen pijltje meer, dan ook geen handje meer
    if (!this.hasMore()) {
      this.onArrow.set(false);
    }
  }

  // Ligt de tik of de muis op het pijltje: onderaan in het vak, hoogstens 28 pixels links of rechts van het midden?
  private isOnArrow(event: MouseEvent): boolean {
    if (!this.hasMore()) {
      return false;
    }
    const rect = this.el.getBoundingClientRect();
    const height = Math.min(40, rect.height / 2);
    const middle = rect.left + this.el.clientLeft + this.el.clientWidth / 2;
    return event.clientY >= rect.bottom - height && event.clientY <= rect.bottom
      && Math.abs(event.clientX - middle) <= 28;
  }

  // Een tik op het pijltje: bijna een heel vak verder schuiven (rustig, tenzij je minder beweging gevraagd hebt)
  private scrollOn(event: MouseEvent): void {
    if (!this.isOnArrow(event)) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.el.scrollBy({
      top: Math.max(20, Math.round(this.el.clientHeight * 0.75)),
      behavior: reduceMotion ? 'auto' : 'smooth',
    });
  }

  ngOnDestroy(): void {
    this.el.removeEventListener('scroll', this.onScroll);
    this.el.removeEventListener('click', this.onClick, true);
    this.el.removeEventListener('pointerdown', this.onPointerDown, true);
    this.el.removeEventListener('mousemove', this.onMouseMove);
    this.el.removeEventListener('mouseleave', this.onMouseLeave);
    this.resizeObserver.disconnect();
    this.mutationObserver.disconnect();
  }
}
