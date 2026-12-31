import { openDB, type DBSchema, type IDBPDatabase } from 'idb';

export interface MemoDB extends DBSchema {
	// Records are `unknown` because whatever sits in the database still has to be validated.
	notes: { key: string; value: unknown };
	attachments: { key: string; value: unknown };
}

// Not just “memo”: other projects at the same origin (e.g. localhost:5173) may have such a database.
export const DB_NAME = 'dominikcz/memo';

let database: Promise<IDBPDatabase<MemoDB>> | null = null;

function openMemoDB(): Promise<IDBPDatabase<MemoDB>> {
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

/** How a request fails on a connection that is gone; WebKit reports a lost one as unknown. */
const CONNECTION_LOST = ['InvalidStateError', 'UnknownError'];

/**
 * Runs `work` on the database. The browser may drop the connection, as phones do to an app in
 * the background, so then `work` runs once more on a new one; it has to be a single transaction,
 * of which nothing was stored the first time.
 */
export async function withDatabase<T>(work: (db: IDBPDatabase<MemoDB>) => Promise<T>): Promise<T> {
	const opened = openMemoDB();
	const db = await opened;
	try {
		return await work(db);
	} catch (error) {
		if (!(error instanceof Error) || !CONNECTION_LOST.includes(error.name)) throw error;
		console.warn('Opening the database again', error);
		if (database === opened) database = null;
		db.close();
		return work(await openMemoDB());
	}
}
