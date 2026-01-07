package net

import (
	"encoding/json"
	"log"
	"sync"

	"github.com/tathienbao/arcade-ecs-server/internal/protocol"
)

type MessageHandler func(client *Client, payload json.RawMessage)

type Hub struct {
	Clients    map[string]*Client
	Register   chan *Client
	Unregister chan *Client

	handlers map[string]MessageHandler
	mu       sync.RWMutex

	// Matchmaking callback
	OnJoinQueue  func(client *Client, name string)
	OnLeaveQueue func(client *Client)
	OnShoot      func(client *Client, vx, vy float64)
	OnLeaveMatch func(client *Client)
	OnDisconnect func(client *Client)
}

func NewHub() *Hub {
	return &Hub{
		Clients:    make(map[string]*Client),
		Register:   make(chan *Client),
		Unregister: make(chan *Client),
		handlers:   make(map[string]MessageHandler),
	}
}

func (h *Hub) Run() {
	for {
		select {
		case client := <-h.Register:
			h.mu.Lock()
			h.Clients[client.ID] = client
			h.mu.Unlock()
			log.Printf("Client %s connected. Total: %d", client.ID, len(h.Clients))

		case client := <-h.Unregister:
			h.mu.Lock()
			if _, ok := h.Clients[client.ID]; ok {
				delete(h.Clients, client.ID)
				close(client.Send)
			}
			h.mu.Unlock()
			log.Printf("Client %s disconnected. Total: %d", client.ID, len(h.Clients))

			if h.OnDisconnect != nil {
				h.OnDisconnect(client)
			}
		}
	}
}

func (h *Hub) HandleMessage(client *Client, msg *protocol.Message) {
	switch msg.Type {
	case protocol.MsgJoinQueue:
		h.handleJoinQueue(client, msg.Payload)
	case protocol.MsgLeaveQueue:
		h.handleLeaveQueue(client)
	case protocol.MsgShoot:
		h.handleShoot(client, msg.Payload)
	case protocol.MsgLeaveMatch:
		h.handleLeaveMatch(client)
	default:
		log.Printf("Unknown message type: %s", msg.Type)
	}
}

func (h *Hub) handleJoinQueue(client *Client, payload interface{}) {
	data, _ := json.Marshal(payload)
	var p protocol.JoinQueuePayload
	if err := json.Unmarshal(data, &p); err != nil {
		client.SendMessage(&protocol.Message{
			Type: protocol.MsgError,
			Payload: protocol.ErrorPayload{
				Code:    "invalid_payload",
				Message: "Invalid join queue payload",
			},
		})
		return
	}

	client.SetName(p.PlayerName)

	if h.OnJoinQueue != nil {
		h.OnJoinQueue(client, p.PlayerName)
	}
}

func (h *Hub) handleLeaveQueue(client *Client) {
	if h.OnLeaveQueue != nil {
		h.OnLeaveQueue(client)
	}
}

func (h *Hub) handleShoot(client *Client, payload interface{}) {
	data, _ := json.Marshal(payload)
	var p protocol.ShootPayload
	if err := json.Unmarshal(data, &p); err != nil {
		client.SendMessage(&protocol.Message{
			Type: protocol.MsgError,
			Payload: protocol.ErrorPayload{
				Code:    "invalid_payload",
				Message: "Invalid shoot payload",
			},
		})
		return
	}

	if h.OnShoot != nil {
		h.OnShoot(client, p.VelocityX, p.VelocityY)
	}
}

func (h *Hub) handleLeaveMatch(client *Client) {
	if h.OnLeaveMatch != nil {
		h.OnLeaveMatch(client)
	}
}

func (h *Hub) GetClient(id string) *Client {
	h.mu.RLock()
	defer h.mu.RUnlock()
	return h.Clients[id]
}

func (h *Hub) ClientCount() int {
	h.mu.RLock()
	defer h.mu.RUnlock()
	return len(h.Clients)
}
