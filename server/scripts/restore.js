import fs from 'node:fs/promises';
import path from 'node:path';
import { EJSON, connectFromArgs, disconnect } from './db-connection.js';

// npm run restore -- backups/<folder>           — into the database in server/.env
// npm run restore -- backups/<folder> --ask     — asks for a connection string
//
// Restores only into an EMPTY database (for example a new database name in the connection
// string), so a mistake can never overwrite live data. Start the server once afterwards: it
// creates the indexes.
const BATCH = 1000;
const args = process.argv.slice(2);
const folderArg = args.find((arg) => !arg.startsWith('--'));
if (!folderArg) {
  console.error(
    'Which backup? Example: npm run restore -- backups/scanserve_prod-2026-12-12-10-00-00',
  );
  process.exit(1);
}
const folder = path.resolve(folderArg);
const files = (await fs.readdir(folder)).filter((file) => file.endsWith('.json'));

const db = await connectFromArgs(args);
for (const file of files) {
  if ((await db.collection(path.basename(file, '.json')).estimatedDocumentCount()) > 0) {
    console.error(
      `"${db.databaseName}" already has data (${file}). Restore into an empty database.`,
    );
    await disconnect();
    process.exit(1);
  }
}

for (const file of files) {
  const name = path.basename(file, '.json');
  const documents = EJSON.parse(await fs.readFile(path.join(folder, file), 'utf8'));
  for (let start = 0; start < documents.length; start += BATCH) {
    await db.collection(name).insertMany(documents.slice(start, start + BATCH), { ordered: false });
  }
  console.info(`  ${name}: ${documents.length}`);
}
await disconnect();
console.info(`Restored ${files.length} collections into "${db.databaseName}".`);
