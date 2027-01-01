
import { useEffect, useState, useRef } from "react";

const STATES = ["To do", "In progress", "Done"];

function App() {
  const [tasks, setTasks] = useState([]);
  const [title, setTitle] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const requestCounter = useRef(0);

  // Fetch tasks when the page loads
  useEffect(() => {
    fetchTasks();
  }, []);

  async function fetchTasks(delay = 0) {
    const requestId = ++requestCounter.current;

    setLoading(true);
    setError("");

    try {
      if (delay > 0) {
        await new Promise((resolve) => setTimeout(resolve, delay));
      }

      const response = await fetch("/api/tasks");

      if (!response.ok) {
        throw new Error("Failed to fetch tasks");
      }

      const data = await response.json();
      if (requestId === requestCounter.current) {
        setTasks(data);
      }
    } catch (err) {
      if (requestId === requestCounter.current) {
        setError(err.message);
      }
    } finally {
      if (requestId === requestCounter.current) {
        setLoading(false);
      }
    }
  }

  // Create a task
  async function addTask(e) {
    e.preventDefault();

    if (!title.trim()) {
      setError("Title cannot be blank");
      return;
    }

    try {
      const response = await fetch("/api/tasks", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          title: title.trim()
        })
      });

      const task = await response.json();

      if (!response.ok) {
        throw new Error(task.error);
      }

      setTasks((prev) => [...prev, task]);
      setTitle("");
      setError("");
    } catch (err) {
      setError(err.message);
    }
  }

  // Update status by task ID
  async function changeStatus(id, status) {
    const currentTask = tasks.find((task) => task.id === id);

    if (!currentTask) return;

    try {
      const response = await fetch(`/api/tasks/${id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          status,
          version: currentTask.version
        })
      });

      const result = await response.json();

      if (response.status === 409) {
        setError("Task changed elsewhere. Refreshing data.");
        await fetchTasks();
        return;
      }

      if (!response.ok) {
        throw new Error(result.error || "Update failed");
      }

      setTasks((prev) =>
        prev.map((task) => task.id === id ? result : task));

      setError("")
    }
    catch (err) {
      setError(err.message);
    }
  }

  // Delete a task
  async function removeTask(id) {
    try {
      const response = await fetch(`/api/tasks/${id}`, {
        method: "DELETE"
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error);
      }

      setTasks((prev) =>
        prev.filter((task) => task.id !== id)
      );

      setError("");
    } catch (err) {
      setError(err.message);
    }
  }

  function reverseTasks() {
    setTasks((prev) => [...prev].reverse());
  }

  if (loading) {
    return <h2>Loading tasks...</h2>;
  }

  return (
    <div style={{ maxWidth: "700px", margin: "40px auto" }}>
      <h1>Task Board</h1>

      <form onSubmit={addTask}>
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Enter task title"
        />

        <button type="submit">Add Task</button>
      </form>

      {error && (
        <div>
          <p style={{ color: "red" }}>{error}</p>
          <button onClick={fetchTasks}>Retry</button>
        </div>
      )}

      <button onClick={reverseTasks}>
        Reverse List
      </button>

      {!error && tasks.length === 0 && (
        <p>No tasks found. Add your first task!</p>
      )}

      {tasks.map((task) => (
        <div key={task.id}
          style={{
            border: "1px solid gray",
            padding: "15px",
            margin: "10px 0"
          }}>
          <h3>{task.title}</h3>
          <p>ID: {task.id}</p>
          <p>Version: {task.version}</p>

          <select
            value={task.status}
            onChange={(e) => changeStatus(task.id, e.target.value)}>
            {STATES.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>

          <button onClick={() => removeTask(task.id)}>Delete</button>
        </div>
      ))}
    </div>
  );
}

export default App;
