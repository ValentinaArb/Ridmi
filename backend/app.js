import cors from "cors";
import cookieParser from "cookie-parser";
import express from "express";
import route from "./route/index.js";

const app = express();

app.use(cors({
    origin: process.env.FRONTEND_ORIGIN || "http://localhost:5173",
    credentials: true
}));
app.use(express.json());
app.use(cookieParser());

app.get("/health", (_req, res) => {
    res.status(200).json({ status: "ok" });
});

app.use("/api", route);

app.use((_req, res) => {
    res.status(404).json({ error: "Ruta no encontrada" });
});

app.use((error, _req, res, next) => {
    if (res.headersSent) return next(error);

    const message = typeof error === "string"
        ? error
        : error.message || "Error interno del servidor";
    const status = error.code === 11000
        ? 409
        : error.name === "ValidationError" || error.name === "CastError"
            ? 400
            : error.statusCode || error.status || 500;
    if (status >= 500) console.error(error);
    res.status(status).json({ error: message });
});

export default app;