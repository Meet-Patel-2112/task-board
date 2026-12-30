
import { DatabaseSync } from "node:sqlite";

export function openStore(file) {
    const db = new DatabaseSync(file);

    db.exec(`
        PRAGMA journal_mode = WAL;
        PRAGMA synchronous = FULL;
        PRAGMA busy_timeout = 2000;

        CREATE TABLE IF NOT EXISTS tasks (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT NOT NULL
                CHECK (length(trim(title)) > 0),
            status TEXT NOT NULL
                CHECK (status IN ('To do', 'In progress', 'Done')),
            created_at TEXT NOT NULL,
            version INTEGER NOT NULL DEFAULT 1
        ) STRICT;
    `);

    const add = db.prepare(`
        INSERT INTO tasks (id, title, status, created_at)
        VALUES (?, ?, ?, ?)
    `);

    const move = db.prepare(`
        UPDATE tasks
        SET status = ?, version = version + 1
        WHERE id = ? AND version = ?
    `);

    const all = db.prepare(`
        SELECT * FROM tasks ORDER BY id
    `);

    const get = db.prepare(`
        SELECT * FROM tasks WHERE id = ?
    `);

    return { db, add, move, all, get };
}

export function seed(store, titles, failAfter = -1) {
    store.db.exec("BEGIN IMMEDIATE");

    try {
        titles.forEach((title, i) => {
            store.add.run(
                i + 1,
                title.trim(),
                "To do",
                new Date().toISOString()
            );

            if (i + 1 === failAfter) {
                throw new Error("Forced seed failure");
            }
        });

        store.db.exec("COMMIT");
    }
    catch (err) {
        store.db.exec("ROLLBACK");
        throw err;
    }
}