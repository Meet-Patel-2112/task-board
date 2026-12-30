import test from "node:test"
import assert from "node:assert/strict"
import { openStore, seed } from "./store.js";
import { unlinkSync } from "node:fs";

test("three tasks persist and stale updates are rejected", () => {
    const file = "test-tasks.db";

    try {
        unlinkSync(file);
    }
    catch { }

    let store = openStore(file);

    seed(store, [
        "Draft landing page",
        "Review copy",
        "Draft landing page"
    ]);

    assert.equal(store.all.all().length, 3);

    const first = store.move.run("In progress", 2, 1);
    assert.equal(first.changes, 1);

    const second = store.move.run("Done", 2, 1);
    assert.equal(second.changes, 0);

    assert.throws(() => {
        store.add.run(
            1,
            "Other title",
            "To do",
            new Date().toISOString()
        );
    });

    store.db.close();

    store = openStore(file);

    const tasks = store.all.all();

    assert.equal(tasks.length, 3);
    assert.equal(tasks[0].title, "Draft landing page");
    assert.equal(tasks[1].status, "In progress");
    assert.equal(tasks[1].version, 2);

    store.db.close();
    unlinkSync(file);
})


test("failed seed rolls back all inserted tasks", () => {
    const file = "rollback-test.db";

    try {
        unlinkSync(file);
    } catch {}

    const store = openStore(file);

    assert.throws(() => {
        seed(store, [
            "Task One",
            "Task Two",
            "Task Three"
        ], 2);
    }, /Forced seed failure/);

    const tasks = store.all.all();

    assert.equal(tasks.length, 0);

    store.db.close();
    unlinkSync(file);
});
