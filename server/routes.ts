import type { Express } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer, WebSocket } from "ws";
import { randomBytes } from "crypto";

const OPENAI_API_KEY = process.env.OPENAI_API_KEY;
const OPENAI_REALTIME_URL = "wss://api.openai.com/v1/realtime?model=gpt-4o-realtime-preview-2024-12-17";

const sessionTokens = new Map<string, { expires: number }>();
const TOKEN_EXPIRY_MS = 60000;

function generateSessionToken(): string {
  const token = randomBytes(32).toString("hex");
  sessionTokens.set(token, { expires: Date.now() + TOKEN_EXPIRY_MS });
  return token;
}

function validateSessionToken(token: string): boolean {
  const session = sessionTokens.get(token);
  if (!session) return false;
  if (Date.now() > session.expires) {
    sessionTokens.delete(token);
    return false;
  }
  sessionTokens.delete(token);
  return true;
}

setInterval(() => {
  const now = Date.now();
  sessionTokens.forEach((session, token) => {
    if (now > session.expires) {
      sessionTokens.delete(token);
    }
  });
}, 30000);

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  
  app.get("/api/realtime/token", async (req, res) => {
    if (!OPENAI_API_KEY) {
      return res.status(500).json({ error: "OpenAI API key not configured" });
    }
    
    const token = generateSessionToken();
    
    res.json({
      token,
      url: `ws://${req.headers.host}/api/realtime/ws?token=${token}`,
    });
  });

  const wss = new WebSocketServer({ noServer: true });

  httpServer.on("upgrade", (request, socket, head) => {
    const url = new URL(request.url || "", `http://${request.headers.host}`);
    const pathname = url.pathname;
    
    if (pathname === "/api/realtime/ws") {
      const token = url.searchParams.get("token");
      
      if (!token || !validateSessionToken(token)) {
        socket.write("HTTP/1.1 401 Unauthorized\r\n\r\n");
        socket.destroy();
        return;
      }
      
      wss.handleUpgrade(request, socket, head, (ws) => {
        wss.emit("connection", ws, request);
      });
    }
  });

  wss.on("connection", (clientWs) => {
    console.log("Client connected to realtime proxy");
    
    if (!OPENAI_API_KEY) {
      clientWs.send(JSON.stringify({
        type: "error",
        error: { message: "OpenAI API key not configured" },
      }));
      clientWs.close();
      return;
    }

    let openaiWs: WebSocket | null = null;
    let isClosing = false;

    const cleanup = () => {
      isClosing = true;
      if (openaiWs && openaiWs.readyState !== WebSocket.CLOSED) {
        openaiWs.close();
      }
      if (clientWs.readyState !== WebSocket.CLOSED) {
        clientWs.close();
      }
    };

    const connectToOpenAI = () => {
      openaiWs = new WebSocket(OPENAI_REALTIME_URL, {
        headers: {
          "Authorization": `Bearer ${OPENAI_API_KEY}`,
          "OpenAI-Beta": "realtime=v1",
        },
      });

      openaiWs.on("open", () => {
        console.log("Connected to OpenAI Realtime API");
      });

      openaiWs.on("message", (data, isBinary) => {
        if (clientWs.readyState === WebSocket.OPEN && !isClosing) {
          if (isBinary) {
            clientWs.send(data as Buffer);
          } else {
            clientWs.send(data.toString());
          }
        }
      });

      openaiWs.on("error", (error) => {
        console.error("OpenAI WebSocket error:", error.message);
        if (clientWs.readyState === WebSocket.OPEN && !isClosing) {
          clientWs.send(JSON.stringify({
            type: "error",
            error: { 
              message: "Connection to OpenAI failed",
              code: "OPENAI_CONNECTION_ERROR"
            },
          }));
        }
        cleanup();
      });

      openaiWs.on("close", (code, reason) => {
        console.log("OpenAI connection closed:", code, reason.toString());
        if (!isClosing) {
          cleanup();
        }
      });
    };

    connectToOpenAI();

    clientWs.on("message", (data, isBinary) => {
      if (openaiWs && openaiWs.readyState === WebSocket.OPEN && !isClosing) {
        if (isBinary) {
          openaiWs.send(data as Buffer);
        } else {
          openaiWs.send(data.toString());
        }
      }
    });

    clientWs.on("close", () => {
      console.log("Client disconnected");
      cleanup();
    });

    clientWs.on("error", (error) => {
      console.error("Client WebSocket error:", error.message);
      cleanup();
    });
  });

  return httpServer;
}
