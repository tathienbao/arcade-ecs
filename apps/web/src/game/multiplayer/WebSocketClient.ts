// WebSocket client for multiplayer

import type { ServerMessage } from "./types";

export * from "./types";

type MessageHandler = (payload: unknown) => void;

export class WebSocketClient {
  private ws: WebSocket | null = null;
  private url: string;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;
  private reconnectDelay = 1000;
  private handlers: Map<string, MessageHandler[]> = new Map();
  private connected = false;

  constructor(url: string = "ws://localhost:8080/ws") {
    this.url = url;
  }

  connect(): Promise<void> {
    return new Promise((resolve, reject) => {
      try {
        this.ws = new WebSocket(this.url);

        this.ws.onopen = () => {
          console.log("[WS] Connected to server");
          this.connected = true;
          this.reconnectAttempts = 0;
          this.emit("connected", null);
          resolve();
        };

        this.ws.onclose = (event) => {
          console.log("[WS] Disconnected:", event.code, event.reason);
          this.connected = false;
          this.emit("disconnected", { code: event.code, reason: event.reason });
          this.tryReconnect();
        };

        this.ws.onerror = (error) => {
          console.error("[WS] Error:", error);
          this.emit("error", error);
          if (!this.connected) {
            reject(error);
          }
        };

        this.ws.onmessage = (event) => {
          this.handleMessage(event.data);
        };
      } catch (error) {
        reject(error);
      }
    });
  }

  private handleMessage(data: string) {
    try {
      const message: ServerMessage = JSON.parse(data);
      console.log("[WS] Received:", message.type, message.payload);
      this.emit(message.type, message.payload);
    } catch (error) {
      console.error("[WS] Failed to parse message:", error);
    }
  }

  private tryReconnect() {
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      console.log("[WS] Max reconnect attempts reached");
      this.emit("reconnect_failed", null);
      return;
    }

    this.reconnectAttempts++;
    const delay = this.reconnectDelay * this.reconnectAttempts;
    console.log(`[WS] Reconnecting in ${delay}ms (attempt ${this.reconnectAttempts})`);

    setTimeout(() => {
      this.connect().catch(() => {
        // Will try again via onclose
      });
    }, delay);
  }

  disconnect() {
    this.maxReconnectAttempts = 0; // Prevent reconnection
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
  }

  private send(type: string, payload?: unknown) {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
      console.warn("[WS] Cannot send - not connected");
      return;
    }

    const message = JSON.stringify({ type, payload });
    console.log("[WS] Sending:", type, payload);
    this.ws.send(message);
  }

  // Client actions
  joinQueue(playerName: string) {
    this.send("join_queue", { playerName });
  }

  leaveQueue() {
    this.send("leave_queue");
  }

  shoot(vx: number, vy: number) {
    this.send("shoot", { vx, vy });
  }

  leaveMatch() {
    this.send("leave_match");
  }

  // Event handling
  on(event: string, handler: MessageHandler) {
    if (!this.handlers.has(event)) {
      this.handlers.set(event, []);
    }
    this.handlers.get(event)!.push(handler);
  }

  off(event: string, handler: MessageHandler) {
    const handlers = this.handlers.get(event);
    if (handlers) {
      const index = handlers.indexOf(handler);
      if (index !== -1) {
        handlers.splice(index, 1);
      }
    }
  }

  private emit(event: string, payload: unknown) {
    const handlers = this.handlers.get(event);
    if (handlers) {
      handlers.forEach((handler) => handler(payload));
    }
  }

  isConnected(): boolean {
    return this.connected && this.ws?.readyState === WebSocket.OPEN;
  }
}

// Singleton instance
let instance: WebSocketClient | null = null;

export function getWebSocketClient(): WebSocketClient {
  if (!instance) {
    const wsUrl = import.meta.env.VITE_WS_URL || "ws://localhost:8080/ws";
    instance = new WebSocketClient(wsUrl);
  }
  return instance;
}
