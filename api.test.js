
import test from "node:test";
import assert from "node:assert/strict";

const BASE = "http://localhost:5000";

async function request(path, options = {}) {
    const response = await fetch(BASE + path, {
        ...options,
        headers: {
            "Content-Type": "application/json",
            ...options.headers
        }
    });

    return {
        status: response.status,
        body: await response.json()
    };
}

test("Task API regression suite", async () => {
    //List tasks
    const list1 = await request("/api/tasks");
    assert.equal(list1.status, 200);
    assert.ok(Array.isArray(list1.body));

    //Create task A
    const a = await request("/api/tasks", {
        method: "POST",
        body: JSON.stringify({ title: "Regression duplicate" })
    });
    assert.equal(a.status, 201);

    //Create task B with same title
    const b = await request("/api/tasks", {
        method: "POST",
        body: JSON.stringify({ title: "Regression duplicate" })
    });
    assert.equal(b.status, 201);
    assert.notEqual(a.body.id, b.body.id);

    //Detail A
    const detailA = await request(`/api/tasks/${a.body.id}`);
    assert.equal(detailA.status, 200);
    assert.equal(detailA.body.id, a.body.id);

    //Detail B
    const detailB = await request(`/api/tasks/${b.body.id}`);
    assert.equal(detailB.status, 200);
    assert.equal(detailB.body.id, b.body.id);

    //Update A
    const updateA = await request(`/api/tasks/${a.body.id}`, {
        method: "PATCH",
        body: JSON.stringify({
            status: "Done",
            version: detailA.body.version
        })
    });
    assert.equal(updateA.status, 200);
    assert.equal(updateA.body.status, "Done");

    //Verify stale update is rejected
    const stale = await request(`/api/tasks/${a.body.id}`, {
        method: "PATCH",
        body: JSON.stringify({
            status: "In progress",
            version: detailA.body.version
        })
    });
    assert.equal(stale.status, 409);

    //Invalid status
    const invalid = await request(`/api/tasks/${b.body.id}`, {
        method: "PATCH",
        body: JSON.stringify({
            status: "Later",
            version: detailB.body.version
        })
    });
    assert.equal(invalid.status, 400);

    //Unknown task
    const missing = await request("/api/tasks/999999", {
        method: "PATCH",
        body: JSON.stringify({
            status: "Done",
            version: 1
        })
    });
    assert.equal(missing.status, 404);

    //Blank title
    const blank = await request("/api/tasks", {
        method: "POST",
        body: JSON.stringify({ title: "   " })
    });
    assert.equal(blank.status, 400);

    //Verify A from final list
    const list2 = await request("/api/tasks");
    assert.equal(list2.status, 200);

    const savedA = list2.body.find(
        (task) => task.id === a.body.id
    );

    assert.equal(savedA.status, "Done");
    assert.equal(savedA.version, updateA.body.version);

    //Verify B remained unchanged
    const savedB = list2.body.find(
        (task) => task.id === b.body.id
    );

    assert.equal(savedB.status, "To do");
    assert.equal(savedB.version, detailB.body.version);
});
