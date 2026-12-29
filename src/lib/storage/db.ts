import { openDB, type DBSchema, type IDBPDatabase } from 'idb';

export interface MemoDB extends DBSchema {
	// Records are `unknown` because whatever sits in the database still has to be validated.
	notes: { key: string; value: unknown };
	attachments: { key: string; value: unknown };
}

// Not just “memo”: other projects at the same origin (e.g. localhost:5173) may have such a database.
export const DB_NAME = 'dominikcz/memo';

let database: Promise<IDBPDatabase<MemoDB>> | null = null;

export function openMemoDB(): Promise<IDBPDatabase<MemoDB>> {
	database ??= openDB<MemoDB>(DB_NAME, 1, {
		upgrade(db) {
			db.createObjectStore('notes', { keyPath: 'id' });
			db.createObjectStore('attachments', { keyPath: 'id' });
		}
	}).catch((error: unknown) => {
		database = null;
		throw error;
	});
	return database;
}
