import { Component, afterNextRender, inject } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faRightFromBracket } from '@fortawesome/free-solid-svg-icons';
import { Logo } from './components/logo/logo';
import { Auth } from './services/auth';
import { Logout } from './services/logout';
import { Navbar } from './components/navbar/navbar';
import { ThemeToggle } from './components/theme-toggle/theme-toggle';

// De schil van de app: de kop met het logo, het menu en de gebruiker, daaronder de pagina die de router kiest
@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, FaIconComponent, Logo, Navbar, ThemeToggle],
  template: `
    <!-- Geïnstalleerde app op een iPhone of iPad: een marineblauwe strook achter de doorzichtige statusbalk, zodat de klok
         en de batterij altijd leesbaar zijn, ook boven de loginpagina en boven een venster. Overal elders is ze 0 hoog. -->
    <div class="status-strip" aria-hidden="true"></div>

    <!-- De kop staat er enkel als je ingelogd bent: de loginpagina vult zelf het hele scherm -->
    @if (auth.isLoggedIn()) {
      <header>
        <a routerLink="/" class="home" aria-label="AccessDesk, naar de startpagina"><app-logo /></a>

        <app-navbar />

        <div class="user">
          <span class="who">
            <!-- Heeft de gebruiker een profielfoto, dan staat die hier klein en rond; anders het icoon -->
            @if (auth.avatarUrl()) {
              <img class="avatar" [src]="auth.avatarUrl()" alt="" width="28" height="28" />
            } @else {
              <span class="line-icon line-icon-user" aria-hidden="true"></span>
            }
            <span class="name">{{ auth.fullName() }}</span>
            <span class="role">{{ auth.roleName() }}</span>
          </span>
          <!-- Licht of donker thema, naast Uitloggen -->
          <app-theme-toggle />
          <button type="button" class="btn btn-outline" (click)="logout()">
            <fa-icon [icon]="faRightFromBracket" /> Uitloggen
          </button>
        </div>
      </header>
    }

    <!-- class app-main: de pagina erin vult de rest van het scherm (zie styles.css) -->
    <main class="app-main" [class.full]="!auth.isLoggedIn()">
      <router-outlet />
    </main>

    <!-- De voet staat er, net als de kop, enkel als je ingelogd bent: 2 korte regels in het midden -->
    @if (auth.isLoggedIn()) {
      <footer>
        <p><strong>AccessDesk</strong> - Toegang onder controle</p>
        <p>&copy; 2026 AccessDesk - Designed by Wesley Bogaerts</p>
      </footer>
    }
  `,
  styles: [`
    /* De kop: marineblauw met lichte tekst. Logo links, het menu ernaast, de gebruiker rechts. */
    header {
      display: flex; align-items: center; gap: var(--space-6);
      height: calc(var(--header-height) + var(--safe-top) + var(--header-drop));
      padding: calc(var(--safe-top) + var(--header-drop)) max(var(--space-6), var(--safe-right)) 0 max(var(--space-6), var(--safe-left));
      background: var(--brand-navy); color: var(--brand-light);
      position: relative; z-index: 1; border-bottom: 1px solid var(--brand-blue);
    }
    /* De strook achter de statusbalk (zie de template): boven alles, ook boven een venster (z-index 30) */
    .status-strip {
      position: fixed; inset: 0 0 auto; z-index: 40; height: var(--safe-top);
      background: var(--brand-navy); pointer-events: none;
    }
    .home, .home app-logo { display: flex; }
    .home { color: var(--brand-light); text-decoration: none; }
    .user { display: flex; align-items: center; gap: var(--space-4); margin-left: auto; }
    /* Wie er ingelogd is: icoon, naam in het vet en de rol in lichtblauw achter een dunne lijn,
       even hoog als de knop ernaast en verticaal in het midden */
    .who {
      display: inline-flex; align-items: center; gap: var(--space-2);
      height: var(--button-height); font-size: var(--button-font-size); white-space: nowrap;
    }
    .who .line-icon { width: 1.25rem; height: 1.25rem; color: var(--brand-blue); }
    .who .avatar { width: 1.75rem; height: 1.75rem; border-radius: 50%; object-fit: cover; }
    .who .name { font-weight: 600; }
    .who .role { padding-left: var(--space-2); border-left: 1px solid var(--brand-blue); color: var(--brand-blue); }
    /* Uitloggen: dezelfde marineblauwe knop, met een lichte rand zodat hij zichtbaar is op de marineblauwe kop */
    .user .btn-outline {
      --bs-btn-border-color: var(--brand-light);
    }

    /* De voet: 2 regels in het midden, marineblauw met lichte tekst zoals de kop. Hij heeft een vaste hoogte (--footer-height). */
    footer {
      display: flex; flex-direction: column; align-items: center; justify-content: center; gap: var(--space-2);
      height: calc(var(--footer-height) + var(--safe-bottom));
      padding: 0 max(var(--space-4), var(--safe-right)) var(--safe-bottom) max(var(--space-4), var(--safe-left));
      background: var(--brand-navy); color: var(--brand-light);
      font-size: var(--text-sm); text-align: center; white-space: nowrap;
    }
    footer p { margin: 0; }
    /* De inhoud vult de ruimte tussen de kop en de voet; is een pagina langer, dan schuift ze daartussen */
    main {
      position: relative; z-index: 1; overflow: auto;
      height: calc(100dvh - var(--header-height) - var(--footer-height) - var(--safe-top) - var(--header-drop) - var(--safe-bottom));
      padding: var(--space-4) max(clamp(1.5rem, 4vw, 5rem), var(--safe-right)) var(--space-4) max(clamp(1.5rem, 4vw, 5rem), var(--safe-left));
    }
    main.full { height: 100dvh; padding: 0; }

    /* Tablet: logo en uitloggen op de eerste rij, de links op een eigen rij eronder.
       De pagina mag hier langer zijn dan het scherm, dus geen vaste hoogte. */
    @media (max-width: 1099.98px) {
      /* De kop blijft bovenaan staan als de pagina schuift (sticky), boven de pagina en onder een venster (z-index 30) */
      header { position: sticky; top: 0; z-index: 20; flex-wrap: wrap; height: auto; gap: 0 var(--space-3);
               padding: calc(var(--space-3) + var(--safe-top) + var(--header-drop)) max(var(--space-4), var(--safe-right)) 0 max(var(--space-4), var(--safe-left)); }
      app-navbar { order: 3; width: 100%; }
      .who { display: none; }
      main { z-index: auto; height: auto; min-height: calc(100dvh - 7rem - var(--footer-height));
             padding: var(--space-4) max(var(--space-4), var(--safe-right)) var(--space-4) max(var(--space-4), var(--safe-left)); }
      main.full { min-height: 100dvh; }
    }

    /* Gsm: de kop is 1 regel met het logo links en de knop Menu rechts (zie navbar.ts); de naam, de rol en
       Uitloggen staan in het uitklapmenu. Het uitklapmenu ligt met de kop boven de pagina en onder een venster. */
    @media (max-width: 767.98px) {
      header { padding-bottom: var(--space-3); }
      app-navbar { order: 0; width: auto; margin-left: auto; }
      .user { display: none; }
    }
  `]
})
export class App {
  auth = inject(Auth);
  private session = inject(Logout);

  faRightFromBracket = faRightFromBracket;

  // Werk je met het toetsenbord (Tab of de pijltjes), dan krijgt <html> de klasse keyboard; tik of klik je, dan gaat ze weg.
  // Op een touchscherm toont styles.css de focusring enkel met die klasse. Zo blijft er op een gsm geen rand staan
  // rond een knop, een filter of een veld waarop je net tikte, maar ziet wie met een toetsenbord werkt altijd waar hij is.
  // Gewone letters tellen niet mee: die tik je op een gsm ook, met het schermtoetsenbord.
  constructor() {
    afterNextRender(() => {
      const html = document.documentElement;
      const navigationKeys = ['Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];
      document.addEventListener('keydown', (event) => {
        if (navigationKeys.includes(event.key)) {
          html.classList.add('keyboard');
        }
      }, true);
      document.addEventListener('pointerdown', () => html.classList.remove('keyboard'), true);
    });
  }

  // De knop Uitloggen in de kop
  async logout() {
    await this.session.run();
  }
}
