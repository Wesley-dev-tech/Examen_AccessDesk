import { DOCUMENT } from '@angular/common';
import { DestroyRef, InjectionToken, Service, inject } from '@angular/core';
import { NavigationEnd, NavigationStart, Router } from '@angular/router';
import { SwUpdate, VersionEvent } from '@angular/service-worker';

// Hoe vaak een zichtbare app de server vraagt of er een nieuwe versie is
export const CHECK_INTERVAL_MS = 15 * 60 * 1000;

// Na het openen (of na het terugkeren naar de app) heeft de gebruiker even nog niets gedaan:
// een nieuwe versie die binnen deze tijd klaar is, wordt meteen geladen
export const QUIET_WINDOW_MS = 3000;

// sessionStorage: de versie waarvoor dit tabblad het laatst herladen heeft, zodat het nooit blijft herladen
export const RELOADED_FOR_KEY = 'accessdesk.update.reloadedFor';

// sessionStorage: wanneer dit tabblad het laatst herladen heeft na een kapotte cache van de service worker
export const UNRECOVERABLE_AT_KEY = 'accessdesk.update.unrecoverableAt';

// Een pagina laden: de echte location in de app, een spion in de tests
export interface PageLoader {
  reload(): void;            // de huidige pagina opnieuw laden
  load(url: string): void;   // een andere url van de app laden als volledige pagina (geen navigatie van de router)
}

export const PAGE_LOADER = new InjectionToken<PageLoader>('PAGE_LOADER', {
  providedIn: 'root',
  factory: () => {
    const location = inject(DOCUMENT).location;
    return { reload: () => location.reload(), load: (url) => location.assign(url) };
  },
});

// Houdt de geïnstalleerde app (beginscherm, bureaublad) op de nieuwste versie, zonder opnieuw te installeren.
//
// De service worker van Angular haalt een nieuwe versie op de achtergrond binnen, maar een pagina die al open
// staat, blijft de oude draaien. Deze service vraagt vaak naar een nieuwe versie (bij het openen, als de app
// terug op de voorgrond komt, als het toestel weer online is en elke 15 minuten zolang de app zichtbaar is) en
// stapt over op een versie die klaar is op een moment dat de gebruiker er niets van merkt:
//  - meteen, als ze klaar is binnen enkele seconden na het openen of terugkeren en er nog niets aangeraakt is;
//  - als de app naar de achtergrond gaat;
//  - bij de volgende navigatie in de app: die wordt een volledige paginalading van de nieuwe versie.
// Naar de achtergrond gaan of terugkeren herlaadt nooit als de gebruiker iets getypt heeft dat nog niet
// verstuurd is (invoer sinds de laatste navigatie): dan doet de volgende navigatie het. Er verschijnt niets op
// het scherm. Werkt zonder service worker (ng serve) gewoon niet: dan doet start() niets.
@Service()
export class AppUpdates {
  private readonly updates = inject(SwUpdate);
  private readonly document = inject(DOCUMENT);
  private readonly router = inject(Router);
  private readonly pages = inject(PAGE_LOADER);
  private readonly destroyRef = inject(DestroyRef);

  private started = false;
  private checking = false;
  private reloading = false;
  private readyVersion: string | null = null;   // hash van een binnengehaalde versie waar deze pagina nog niet op draait
  private quiet = false;                         // true kort na het openen of terugkeren, tot de gebruiker iets doet
  private quietTimer: ReturnType<typeof setTimeout> | undefined;
  private typed = false;                         // er is in een veld getypt sinds de laatste navigatie (nog niet verstuurd)

  // Begin te luisteren naar nieuwe versies; doet niets zonder service worker (ng serve, oude browsers)
  start(): void {
    if (this.started || !this.updates.isEnabled) {
      return;
    }
    this.started = true;

    const versions = this.updates.versionUpdates.subscribe((event) => this.onVersion(event));
    const broken = this.updates.unrecoverable.subscribe(() => this.reloadAfterBrokenCache());
    const navigation = this.router.events.subscribe((event) => {
      if (event instanceof NavigationStart) {
        this.onNavigationStart(event.url);
      } else if (event instanceof NavigationEnd) {
        this.typed = false;
      }
    });

    const doc = this.document;
    const win = doc.defaultView;
    const onVisibility = () => (doc.visibilityState === 'visible' ? this.onVisible() : this.onHidden());
    const onPageShow = (event: PageTransitionEvent) => event.persisted && this.onVisible();
    const onOnline = () => this.check();
    const onInteraction = () => this.endQuiet();
    const onInput = () => {
      this.typed = true;
      this.endQuiet();
    };
    const listen = { capture: true, passive: true };

    doc.addEventListener('visibilitychange', onVisibility);
    doc.addEventListener('pointerdown', onInteraction, listen);
    doc.addEventListener('keydown', onInteraction, listen);
    doc.addEventListener('input', onInput, listen);
    win?.addEventListener('pageshow', onPageShow);
    win?.addEventListener('online', onOnline);
    const interval = setInterval(() => {
      if (doc.visibilityState === 'visible') {
        this.check();
      }
    }, CHECK_INTERVAL_MS);

    this.destroyRef.onDestroy(() => {
      versions.unsubscribe();
      broken.unsubscribe();
      navigation.unsubscribe();
      doc.removeEventListener('visibilitychange', onVisibility);
      doc.removeEventListener('pointerdown', onInteraction, listen);
      doc.removeEventListener('keydown', onInteraction, listen);
      doc.removeEventListener('input', onInput, listen);
      win?.removeEventListener('pageshow', onPageShow);
      win?.removeEventListener('online', onOnline);
      clearInterval(interval);
      clearTimeout(this.quietTimer);
    });

    this.startQuiet();
    this.check();
  }

  // De service worker laten zoeken naar een nieuwe versie. Offline of een server die faalt: geen probleem.
  private check(): void {
    if (this.checking || this.reloading) {
      return;
    }
    this.checking = true;
    this.updates
      .checkForUpdate()
      .catch(() => false)
      .finally(() => (this.checking = false));
  }

  private onVersion(event: VersionEvent): void {
    // VERSION_DETECTED: nog aan het binnenhalen. VERSION_INSTALLATION_FAILED: de oude versie blijft gewoon
    // werken en de volgende controle probeert het opnieuw.
    if (event.type !== 'VERSION_READY') {
      return;
    }
    const hash = event.latestVersion.hash;
    if (this.readSession(RELOADED_FOR_KEY) === hash) {
      return;   // al voor herladen: nooit in een lus
    }
    this.readyVersion = hash;
    if (this.quiet) {
      this.switchVersion();
    }
  }

  private onVisible(): void {
    this.startQuiet();
    if (this.readyVersion && !this.typed) {
      this.switchVersion();
    } else {
      this.check();
    }
  }

  private onHidden(): void {
    if (this.readyVersion && !this.typed) {
      this.switchVersion();
    }
  }

  private onNavigationStart(url: string): void {
    if (!this.readyVersion || this.reloading) {
      return;
    }
    // In plaats van deze navigatie in de app: dezelfde url als volledige paginalading van de nieuwe versie
    this.router.currentNavigation()?.abort();
    this.switchVersion(new URL(url.replace(/^\//, ''), this.document.baseURI).href);
  }

  // De klaarstaande versie activeren en de pagina (of het doel van de navigatie) ermee laden
  private switchVersion(target?: string): void {
    const hash = this.readyVersion;
    if (!hash || this.reloading) {
      return;
    }
    this.reloading = true;
    this.writeSession(RELOADED_FOR_KEY, hash);
    this.updates
      .activateUpdate()
      .catch(() => false)
      .then(() => (target ? this.pages.load(target) : this.pages.reload()));
  }

  // De bestanden van deze versie zijn weg uit de cache: enkel een nieuwe lading van de server helpt nog
  private reloadAfterBrokenCache(): void {
    const last = Number(this.readSession(UNRECOVERABLE_AT_KEY));
    if (Number.isFinite(last) && Date.now() - last < 60_000) {
      return;   // net gedaan: geen lus
    }
    this.writeSession(UNRECOVERABLE_AT_KEY, String(Date.now()));
    this.reloading = true;
    this.pages.reload();
  }

  private startQuiet(): void {
    this.quiet = true;
    clearTimeout(this.quietTimer);
    this.quietTimer = setTimeout(() => (this.quiet = false), QUIET_WINDOW_MS);
  }

  private endQuiet(): void {
    this.quiet = false;
    clearTimeout(this.quietTimer);
  }

  private readSession(key: string): string | null {
    try {
      return this.document.defaultView?.sessionStorage.getItem(key) ?? null;
    } catch {
      return null;
    }
  }

  private writeSession(key: string, value: string): void {
    try {
      this.document.defaultView?.sessionStorage.setItem(key, value);
    } catch {
      // Opslag geblokkeerd: het herladen gebeurt toch, enkel de bescherming tegen een lus ontbreekt
    }
  }
}
