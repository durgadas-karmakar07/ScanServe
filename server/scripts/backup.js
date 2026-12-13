import fs from 'node:fs/promises';
import path from 'node:path';
import { EJSON, connectFromArgs, disconnect } from './db-connection.js';

// npm run backup            — saves the database in server/.env
// npm run backup -- --ask   — asks for a connection string (use this for production)
//
// Every collection is written to server/backups/<database>-<date and time>/<collection>.json in
// MongoDB Extended JSON, so ids and dates come back exactly with npm run restore. The backups
// folder holds customer data: it is never committed (.gitignore); keep a copy somewhere safe.
const db = await connectFromArgs(process.argv.slice(2));
const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
const folder = path.resolve('backups', `${db.databaseName}-${stamp}`);
await fs.mkdir(folder, { recursive: true });

let total = 0;
const collections = await db.listCollections({}, { nameOnly: true }).toArray();
for (const { name } of collections) {
  if (name.startsWith('system.')) continue;
  const documents = await db.collection(name).find().toArray();
  await fs.writeFile(path.join(folder, `${name}.json`), EJSON.stringify(documents));
  total += documents.length;
  console.info(`  ${name}: ${documents.length}`);
}
await disconnect();
console.info(`Saved ${total} documents from "${db.databaseName}" to ${folder}`);
