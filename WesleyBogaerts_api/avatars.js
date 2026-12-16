// De bestanden van de profielfoto's. Alles wat de opslag van de foto's aanraakt, staat hier op 1 plek:
// routes/auth.js bewaart, toont en controleert een foto, de routes die een gebruiker verwijderen ruimen ze op.
//
// De foto's stonden eerst in een map uploads op de schijf van de server. Online draait de API op Vercel,
// en daar blijft niets op de schijf bewaard. Daarom staan ze nu in de database zelf, in de tabel avatar_files
// (zie database.sql): de naam, het type en de bytes van het bestand.
// Verdwijnt een gebruiker, dan verdwijnt zijn foto mee (ON DELETE CASCADE).
import db from './db.js';

// De types die we aanvaarden, met de extensie die het bestand krijgt
export const AVATAR_TYPES = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' };

// Is de inhoud van het bestand echt een jpg, png of webp?
// Het type dat de browser meldt (mimetype) kan iemand zelf kiezen, de eerste bytes van een bestand niet:
// elke soort afbeelding begint met een vaste reeks bytes (de "handtekening" van het formaat).
//   jpg:  FF D8 FF
//   png:  89 50 4E 47 (89 en dan de letters PNG)
//   webp: de letters RIFF, 4 bytes voor de grootte, en dan de letters WEBP
// bytes is het bestand zoals multer het in het geheugen inlas (een Buffer).
export function hasImageContent(bytes, mimetype) {
  if (mimetype === 'image/jpeg') {
    return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  }
  if (mimetype === 'image/png') {
    return bytes[0] === 0x89 && bytes.toString('latin1', 1, 4) === 'PNG';
  }
  if (mimetype === 'image/webp') {
    return bytes.toString('latin1', 0, 4) === 'RIFF' && bytes.toString('latin1', 8, 12) === 'WEBP';
  }
  return false;
}

// Een foto bewaren voor een gebruiker
export async function saveAvatarFile(fileName, userId, bytes, mimetype) {
  await db.query(
    'INSERT INTO avatar_files (file_name, user_id, mime_type, content) VALUES (?, ?, ?, ?)',
    [fileName, userId, mimetype, bytes]
  );
}

// Een foto ophalen. Geeft { bytes, type } terug, of null als ze er niet (meer) is.
export async function readAvatarFile(fileName) {
  const [rows] = await db.query('SELECT mime_type, content FROM avatar_files WHERE file_name = ?', [fileName]);
  if (rows.length === 0) {
    return null;
  }
  return { bytes: rows[0].content, type: rows[0].mime_type };
}

// Een foto wissen. fileName is de naam uit de kolom avatar, of null als er geen foto is.
export async function deleteAvatarFile(fileName) {
  if (fileName) {
    await db.query('DELETE FROM avatar_files WHERE file_name = ?', [fileName]);
  }
}
