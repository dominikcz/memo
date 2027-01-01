/**
 * The SQLite database of the app. Notes and settings are JSON made and checked by the app, so that
 * a new field needs no change here.
 */
import {
	CapacitorSQLite,
	SQLiteConnection,
	type capSQLiteSet,
	type SQLiteDBConnection
} from '@capacitor-community/sqlite';

const SCHEMA = `
CREATE TABLE IF NOT EXISTS notes (id TEXT NOT NULL PRIMARY KEY, record TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS settings (id INTEGER PRIMARY KEY CHECK (id = 1), json TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS attachments (id TEXT NOT NULL PRIMARY KEY, file TEXT NOT NULL, name TEXT NOT NULL, mime_type TEXT NOT NULL, size INTEGER NOT NULL, created_at INTEGER NOT NULL);
`;

let database: Promise<SQLiteDBConnection> | null = null;

async function open() {
	const sqlite = new SQLiteConnection(CapacitorSQLite);
	// Closes what the app left open when the page was loaded again.
	await sqlite.checkConnectionsConsistency();
	const db = await sqlite.createConnection('memo', false, 'no-encryption', 1, false);
	await db.open();
	await db.execute(SCHEMA);
	return db;
}

function opened() {
	database ??= open().catch((error: unknown) => {
		database = null;
		throw error;
	});
	return database;
}

export async function query<Row>(statement: string, values: unknown[] = []): Promise<Row[]> {
	return ((await (await opened()).query(statement, values)).values ?? []) as Row[];
}

/** Runs all of the statements or none. */
export async function change(statements: capSQLiteSet[]) {
	if (statements.length) await (await opened()).executeSet(statements, true);
}
