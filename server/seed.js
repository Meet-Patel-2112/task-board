import { createTask, updateStatus, getTasks, deleteTask, closeDB } from "./db.js";

try {
    const task1 = createTask("Learn React");
    const task2 = createTask("Setup Express");
    const task3 = createTask("Design DB");

    updateStatus(task2.id, "In progress");

    console.log("Sample tasks created");
    console.log(getTasks());
}
finally {
    closeDB();
}