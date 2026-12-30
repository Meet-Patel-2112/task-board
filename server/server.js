import express from "express";
import { createTask, getTasks, getTask, updateStatus, deleteTask } from "./db.js";

const app = express()

app.use(express.json())

app.get("/health", (req, res) => {
    res.json({
        status: "OK",
        message: "Server is running"
    });
});


//GET all tasks
app.get("/api/tasks", (req, res) => {
    try {
        const tasks = getTasks();
        res.status(200).json(tasks);
    }
    catch (err) {
        res.status(500).json({
            error: "Failed to fetch all tasks"
        });
    }
});

app.get("/api/tasks/:id", (req, res) => {
    try {
        const id = Number(req.params.id);

        if (!Number.isInteger(id) || id < 1) {
            return res.status(400).json({
                error: "Invalid task ID"
            });
        }

        const task = getTask(id);

        if (!task) {
            return res.status(404).json({
                error: "Task not found"
            });
        }

        return res.status(200).json(task);
    }
    catch (err) {
        console.error(err);

        return res.status(500).json({
            error: "Failed to fetch task"
        });
    }
});

//POST create task
app.post("/api/tasks", (req, res) => {
    try {
        const title = req.body?.title;

        const trimmedTitle = title.trim();

        if (trimmedTitle.length < 1 || trimmedTitle.length > 80) {
            return res.status(400).json({
                error: "Title must be from 1 to 80 characters."
            });
        }

        const task = createTask(trimmedTitle);
        res.status(201).json(task);
    }
    catch (err) {
        res.status(500).json({
            error: "Failed to create task"
        });
    }
});

//PATCH update status
app.patch("/api/tasks/:id", (req, res) => {
    try {
        const id = Number(req.params.id);
        const { status, version } = req.body || {};

        if (!Number.isInteger(id) || id < 1) {
            return res.status(400).json({
                error: "Invalid task ID"
            });
        }

        if (!Number.isInteger(version) || version < 1) {
            return res.status(400).json({
                error: "Valid version is required"
            });
        }

        const allowable = ["To do", "In progress", "Done"];

        if (!allowable.includes(status)) {
            return res.status(400).json({
                error: "Invalid status"
            });
        }

        const result = updateStatus(id, status, version);
        if (result.type === "not_found") {
            return res.status(404).json({
                error: "Task not found"
            });
        }

        if (result.type === "conflict") {
            return res.status(409).json({
                error: "Task was modified by another request",
                task: result.task
            });
        }

        return res.status(200).json(result.task);
    }
    catch (err) {

        console.error(err);
        return res.status(500).json({
            error: "Failed to update task"
        });
    }
});

//DELETE task
app.delete("/api/tasks/:id", (req, res) => {
    try {
        const id = Number(req.params.id);

        if (id < 1) {
            res.status(400).json({
                error: "Invalid task id"
            });
        }

        const changes = deleteTask(id);

        if (changes === 0) {
            return res.status(404).json({
                error: "Task not found"
            });
        }

        res.status(200).json({
            message: "Task deleted successfully"
        });
    }
    catch (err) {
        res.status(500).json({
            error: "Failed to delete task"
        });
    }
});

const port = process.env.PORT || 5000;

app.listen(port, () => {
    console.log(`Server running on port ${port}`);
});