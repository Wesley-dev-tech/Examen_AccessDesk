// De verbinding met de PostgreSQL-database (Supabase). Dit is de enige plek waar die verbinding gemaakt wordt:
// elk bestand dat een query doet, importeert db en schrijft const [rows] = await db.query(sql, [waarden]).
// De verbindingsgegevens komen uit .env (DATABASE_URL) en staan dus nooit in de code of in git.
//
// De API draaide eerst op MySQL met mysql2. Dit bestand houdt dezelfde manier van werken:
// - de waarden gaan mee als ? in de SQL (PostgreSQL zelf schrijft $1, $2, ... : dat zetten we hier om)
// - db.query geeft [rows] terug, en bij INSERT, UPDATE en DELETE [result] met insertId en affectedRows, zoals mysql2
// - db.getConnection() geeft 1 vaste verbinding voor een transactie, met beginTransaction, commit, rollback en release
// Zo moeten de routes niet weten welke database eronder zit.
import pg from 'pg';

// DATE (type 1082) als tekst teruggeven (bv. '2026-12-09'), zonder omrekening naar een Date in een tijdzone.
// Dat deed dateStrings: true in mysql2. rules.js vergelijkt datums als tekst.
pg.types.setTypeParser(1082, (value) => value);

// Een pool houdt een paar verbindingen open en hergebruikt ze:
// zo moet niet elke request opnieuw verbinden met de database.
// Supabase vraagt een versleutelde verbinding (SSL). Voor een lokale PostgreSQL zet je DB_SSL=false in .env.
// max: 3 is genoeg voor 1 serverless functie op Vercel; de pooler van Supabase verdeelt ze verder.
const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DB_SSL === 'false' ? false : { rejectUnauthorized: false },
  max: 3,
});

// Zet elke ? om naar $1, $2, ... in de volgorde waarin ze staan.
// In onze SQL staat nergens een ? binnen een tekst tussen aanhalingstekens, dus dit volstaat.
function toPostgres(sql) {
  let number = 0;
  return sql.replace(/\?/g, () => '$' + ++number);
}

// Een query uitvoeren op een verbinding (de pool of 1 vaste verbinding van een transactie).
// Het antwoord heeft dezelfde vorm als bij mysql2:
// - SELECT: [rows], de gevonden rijen
// - INSERT, UPDATE en DELETE: [result], met result.affectedRows (het aantal aangepaste of verwijderde rijen)
//   en result.insertId (het id van een nieuwe rij; PostgreSQL geeft dat enkel met RETURNING id achter de INSERT)
async function run(connection, sql, params = []) {
  const result = await connection.query(toPostgres(sql), params);
  if (result.command === 'SELECT') {
    return [result.rows];
  }
  return [{ affectedRows: result.rowCount, insertId: result.rows[0]?.id }];
}

const db = {
  query: (sql, params) => run(pool, sql, params),

  // Een volledig SQL-script in 1 keer uitvoeren (database.sql), zonder ? en zonder waarden.
  // Enkel voor de nachtelijke reset van de online demo (routes/demo.js).
  runScript: (sql) => pool.query(sql),

  // 1 vaste verbinding voor een transactie. Na commit of rollback geef je ze terug met release().
  async getConnection() {
    const client = await pool.connect();
    return {
      query: (sql, params) => run(client, sql, params),
      beginTransaction: () => client.query('BEGIN'),
      commit: () => client.query('COMMIT'),
      rollback: () => client.query('ROLLBACK'),
      release: () => client.release(),
    };
  },
};

export default db;
