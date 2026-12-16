import { ApplicationConfig, inject, isDevMode, provideAppInitializer, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideServiceWorker } from '@angular/service-worker';
import { routes } from './app.routes';
import { AppUpdates } from './services/app-updates';

// De instellingen waarmee de app start: onverwachte fouten melden, de router met onze routes gebruiken
// en de service worker van de PWA (enkel in een productiebuild, ng serve blijft gewoon)
export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    // PWA: te installeren, start snel en ook zonder netwerk. De API gaat nooit door de cache van de service worker
    // (ngsw-config.json): wat je ziet, komt altijd rechtstreeks van de server en hoort bij wie er ingelogd is.
    provideServiceWorker('ngsw-worker.js', {
      enabled: !isDevMode(),
      registrationStrategy: 'registerWhenStable:30000',
      // De browser vraagt ngsw-worker.js altijd aan de server, nooit aan zijn eigen cache
      updateViaCache: 'none',
    }),
    // Geïnstalleerde app: nieuwe versies zelf binnenhalen en erop overstappen (services/app-updates.ts)
    provideAppInitializer(() => inject(AppUpdates).start()),
  ]
};
