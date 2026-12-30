import { DatabaseSync } from "node:sqlite";

const database = process.env.TASKS_DB || "tasks.db";
const db = new DatabaseSync(database);

db.exec(`
    CREATE TABLE IF NOT EXISTS tasks(
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL CHECK(length(trim(title)) BETWEEN 1 AND 80),
        status TEXT NOT NULL DEFAULT 'To do' CHECK(status IN ('To do', 'In progress', 'Done')),
        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
        version INTEGER NOT NULL DEFAULT 1
    );`
);

export function createTask(title) {
    title = title.trim();

    if (title.length < 1 || title.length > 80) {
        throw new Error("Title must be between 1 and 80 characters");
    }

    const sql = db.prepare("INSERT INTO tasks (title) VALUES(?)");

    const result = sql.run(title);
    return getTask(result.lastInsertRowid);
}

export function getTasks() {
    return db.prepare("SELECT * FROM tasks ORDER BY id").all();
}

export function getTask(id) {
    return db.prepare("SELECT * FROM tasks WHERE id = ?").get(id);
}


export function updateStatus(id, status, version) {
    const allowed = ["To do", "In progress", "Done"];

    if (!allowed.includes(status)) {
        throw new Error("Invalid status");
    }

    const sql = db.prepare(`
        UPDATE tasks
        SET status = ?, version = version + 1
        WHERE id = ? AND version = ?
    `);

    const result = sql.run(status, id, version);

    if (result.changes === 0) {
        const task = getTask(id);

        if (!task) {
            return { type: "not_found" };
        }

        return {
            type: "conflict",
            task
        };
    }

    return {
        type: "success",
        task: getTask(id)
    };
}

export function deleteTask(id) {
    const sql = db.prepare("DELETE FROM tasks WHERE id = ?");

    return sql.run(id).changes;
}

export function closeDB() {
    db.close();
}