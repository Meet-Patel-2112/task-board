import { createTask, updateStatus, deleteTask, getTasks, closeDB } from "./db.js";

try {
    console.log("Initial tasks:");
    console.log(getTasks);

    const task = createTask("Test Persist");

    console.log("Created", task)

    updateStatus(task.id, "In progress");

    console.log("After update:");
    console.log(getTasks());

    try {
        createTask("  ");
    }
    catch (err) {
        console.log("Blank title: ", err.message);
    }

    try {
        updateStatus(task.id, "Invalid");
    }
    catch (err) {
        console.log("Invalid status: ", err.message);
    }

    deleteTask(task.id);

    console.log("After deletion: ");
    console.log(getTasks());
}

finally {
    closeDB();
}