import express from "express";
import { tasksRouter } from "./routes/tasks.ts";

const app = express();
const PORT = 3001;

app.use(express.json());
app.use("/api/tasks", tasksRouter);

app.listen(PORT);
