// Regels voor de online demo op het portfolio van Wesley. Ze gelden enkel met DEMO_MODE=true in .env
// (zo staat het op Vercel). Lokaal staat DEMO_MODE uit en werkt alles zoals in de examenopdracht.
// Dit bestand kent geen database en geen req of res, net als rules.js.
//
// Online logt iedereen in met dezelfde testaccounts. Alle rollen en rechten blijven zoals ze zijn,
// met 2 verschillen:
// - de testaccounts uit de README houden hun e-mailadres en wachtwoord en kunnen niet verwijderd worden,
//   anders kan de volgende bezoeker niet meer inloggen
// - er gaan geen mails weg (de melding aan de NOC en het contactformulier), zo krijgt niemand spam
// Wat bezoekers wel wijzigen, zet de API elke nacht terug naar de testdata (routes/demo.js).

export const DEMO_MODE = process.env.DEMO_MODE === 'true';

// De id's van de testaccounts uit de README (zie database.sql):
// superadmin (1), noc (2), security (3), client van Veldkamp Hosting (4) en badgeowner Jan Smets (6)
const PROTECTED_ACCOUNT_IDS = [1, 2, 3, 4, 6];

export const PROTECTED_ACCOUNT_MESSAGE =
  'Dit is een testaccount van de online demo: het e-mailadres en het wachtwoord blijven ongewijzigd en het account kan niet verwijderd worden, zodat iedereen kan blijven inloggen.';

// Is dit een testaccount dat online beschermd is? Lokaal (zonder DEMO_MODE) altijd false.
export function isProtectedAccount(id) {
  return DEMO_MODE && PROTECTED_ACCOUNT_IDS.includes(Number(id));
}
