import { MatchState, ShotCommand } from "./protocol";

type StateListener = (state: MatchState) => void;

export class GameSocket {
  private ws: WebSocket | null = null;
  private stateListeners = new Set<StateListener>();

  connect(url: string): void {
    this.ws = new WebSocket(url);
    this.ws.onmessage = (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.type === "state") {
        for (const l of this.stateListeners) l(msg.payload as MatchState);
      }
    };
  }

  close(): void {
    this.ws?.close();
    this.ws = null;
  }

  onState(listener: StateListener): () => void {
    this.stateListeners.add(listener);
    return () => this.stateListeners.delete(listener);
  }

  joinQuickMatch(): void {
    this.send({ type: "join_quick" });
  }

  sendShot(shot: ShotCommand): void {
    this.send({ type: "shot", payload: shot });
  }

  sendEmote(emote: string): void {
    this.send({ type: "emote", payload: emote });
  }

  surrender(): void {
    this.send({ type: "surrender" });
  }

  private send(msg: unknown): void {
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(msg));
    }
  }
}
