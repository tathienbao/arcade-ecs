package main

import (
	"fmt"
	"log"
	"net/http"

	"github.com/gorilla/websocket"
	"github.com/tathienbao/arcade-ecs-server/internal/match"
	"github.com/tathienbao/arcade-ecs-server/internal/net"
)

var upgrader = websocket.Upgrader{
	ReadBufferSize:  1024,
	WriteBufferSize: 1024,
	CheckOrigin: func(r *http.Request) bool {
		return true // Allow all origins in dev
	},
}

var clientCounter = 0

func main() {
	hub := net.NewHub()
	go hub.Run()

	manager := match.NewManager(hub)

	// WebSocket endpoint
	http.HandleFunc("/ws", func(w http.ResponseWriter, r *http.Request) {
		conn, err := upgrader.Upgrade(w, r, nil)
		if err != nil {
			log.Printf("WebSocket upgrade error: %v", err)
			return
		}

		clientCounter++
		clientID := fmt.Sprintf("client_%d", clientCounter)

		client := net.NewClient(clientID, conn, hub)
		hub.Register <- client

		go client.WritePump()
		go client.ReadPump()
	})

	// Health check
	http.HandleFunc("/api/health", func(w http.ResponseWriter, r *http.Request) {
		queueSize, matchCount := manager.GetStats()
		w.Header().Set("Content-Type", "application/json")
		w.Header().Set("Access-Control-Allow-Origin", "*")
		fmt.Fprintf(w, `{"status":"ok","clients":%d,"queue":%d,"matches":%d}`,
			hub.ClientCount(), queueSize, matchCount)
	})

	// CORS preflight
	http.HandleFunc("/", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Access-Control-Allow-Origin", "*")
		w.Header().Set("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
		w.Header().Set("Access-Control-Allow-Headers", "Content-Type")
		if r.Method == "OPTIONS" {
			w.WriteHeader(http.StatusOK)
			return
		}
	})

	fmt.Println("🎮 Arcade ECS Server starting on :8080")
	fmt.Println("   WebSocket: ws://localhost:8080/ws")
	fmt.Println("   Health:    http://localhost:8080/api/health")
	log.Fatal(http.ListenAndServe(":8080", nil))
}
