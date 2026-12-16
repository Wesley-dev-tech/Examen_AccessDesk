// Na een andere pagina in de paginering (of een ander aantal per pagina): terug naar het begin van de lijst.
// De paginering staat onderaan; zonder dit bleef je onderaan staan en zag je de nieuwe rijen niet.
//  - Desktop: de rijen schuiven in het kader, dat schuifvak gaat terug naar boven.
//  - Gsm en tablet: de pagina zelf schuift terug tot het begin van de lijst, net onder de kop die bovenaan blijft staan.
// Staat het begin van de lijst al in beeld, dan schuift er niets.
export function scrollToListStart(from: HTMLElement): void {
  const list = from.closest('.table-panel')?.querySelector<HTMLElement>('.table-scroll');
  if (!list) {
    return;
  }
  list.scrollTop = 0;

  // Wat bovenaan het zichtbare deel afdekt: de kop als die bovenaan blijft staan (gsm, tablet), anders niets
  const header = document.querySelector<HTMLElement>('app-root > header');
  const covered = header && getComputedStyle(header).position === 'sticky' ? header.getBoundingClientRect().bottom : 0;

  // Desktop: main is zelf het schuifvak, het zichtbare deel begint daar
  const main = document.querySelector<HTMLElement>('main.app-main');
  const mainScrolls = main !== null && getComputedStyle(main).overflowY === 'auto' && main.scrollHeight > main.clientHeight;
  const visibleTop = mainScrolls ? main.getBoundingClientRect().top : covered;

  if (list.getBoundingClientRect().top < visibleTop) {
    list.style.scrollMarginTop = `${(mainScrolls ? 0 : covered) + 8}px`;
    const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
    list.scrollIntoView({ block: 'start', behavior: reduceMotion ? 'auto' : 'smooth' });
  }
}
