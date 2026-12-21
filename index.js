
import express from "express";
import dotenv from "dotenv";
import connectDB from "./config/db.js";
import gameRouter from "./routes/gameRouter.js";
import userRouter from "./routes/userRouter.js";
import cors from "cors";
import { Server } from "socket.io";
import http from "http";
import path from "path";

dotenv.config();
connectDB();

const app = express();

const server = http.createServer(app);

const io = new Server(server, {
    cors: {
        origin: "http://localhost:3000",
        credentials: true,
    },
});

// Socket.IO connection
io.on("connection", (socket) => {
    console.log("User connected:", socket.id);

    socket.on("join", ({ gameId }) => {
        socket.join(gameId);
        io.to(gameId).emit("userJoined");
    });

    socket.on("postMove", (data) => {
        io.to(data.gameId).emit("receiveMove", data);
    });

    socket.on("disconnect", () => {
        console.log("User disconnected:", socket.id);
    });
});

// Middleware
app.use(express.json());
app.use(cors());

// API routes
app.use("/g", gameRouter);
app.use("/u", userRouter);

// Deployment
const __dirname1 = path.resolve();

if (process.env.NODE_ENV === "production") {
    app.use(express.static(path.join(__dirname1, "client", "build")));

    // Express 5 wildcard syntax
    app.get("/{*splat}", (req, res) => {
        res.sendFile(
            path.resolve(
                __dirname1,
                "client",
                "build",
                "index.html"
            )
        );
    });
}

// Server
const port = process.env.PORT || 5000;

server.listen(port, () => {
    console.log(`Server running on PORT ${port}`);
});
