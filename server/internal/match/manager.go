package match

import (
	"log"
	"math/rand"
	"sync"
	"time"

	"github.com/tathienbao/arcade-ecs-server/internal/net"
	"github.com/tathienbao/arcade-ecs-server/internal/protocol"
)

func init() {
	rand.Seed(time.Now().UnixNano())
}

type Manager struct {
	hub     *net.Hub
	queue   []*net.Client
	matches map[string]*Match
	// Map client ID to match ID
	clientMatches map[string]string
	// Map client ID to player side
	clientSides map[string]string
	mu          sync.RWMutex
}

func NewManager(hub *net.Hub) *Manager {
	m := &Manager{
		hub:           hub,
		queue:         make([]*net.Client, 0),
		matches:       make(map[string]*Match),
		clientMatches: make(map[string]string),
		clientSides:   make(map[string]string),
	}

	// Register handlers
	hub.OnJoinQueue = m.handleJoinQueue
	hub.OnLeaveQueue = m.handleLeaveQueue
	hub.OnShoot = m.handleShoot
	hub.OnLeaveMatch = m.handleLeaveMatch
	hub.OnDisconnect = m.handleDisconnect

	return m
}

func (m *Manager) handleJoinQueue(client *net.Client, name string) {
	m.mu.Lock()
	defer m.mu.Unlock()

	// Check if already in queue
	for _, c := range m.queue {
		if c.ID == client.ID {
			return
		}
	}

	// Check if already in match
	if _, ok := m.clientMatches[client.ID]; ok {
		client.SendMessage(&protocol.Message{
			Type: protocol.MsgError,
			Payload: protocol.ErrorPayload{
				Code:    "already_in_match",
				Message: "You are already in a match",
			},
		})
		return
	}

	m.queue = append(m.queue, client)
	log.Printf("Player %s (%s) joined queue. Queue size: %d", name, client.ID, len(m.queue))

	// Notify client of queue status
	client.SendMessage(&protocol.Message{
		Type: protocol.MsgQueueStatus,
		Payload: protocol.QueueStatusPayload{
			Position:       len(m.queue),
			PlayersInQueue: len(m.queue),
		},
	})

	// Try to match players
	m.tryMatchPlayers()
}

func (m *Manager) handleLeaveQueue(client *net.Client) {
	m.mu.Lock()
	defer m.mu.Unlock()

	m.removeFromQueue(client)
}

func (m *Manager) removeFromQueue(client *net.Client) {
	for i, c := range m.queue {
		if c.ID == client.ID {
			m.queue = append(m.queue[:i], m.queue[i+1:]...)
			log.Printf("Player %s left queue. Queue size: %d", client.ID, len(m.queue))
			return
		}
	}
}

func (m *Manager) tryMatchPlayers() {
	if len(m.queue) < 2 {
		return
	}

	// Take first two players
	player1 := m.queue[0]
	player2 := m.queue[1]
	m.queue = m.queue[2:]

	// Create match
	matchID := generateMatchID()

	match := NewMatch(
		matchID,
		PlayerInfo{ID: player1.ID, Name: player1.GetName()},
		PlayerInfo{ID: player2.ID, Name: player2.GetName()},
	)

	m.matches[matchID] = match
	m.clientMatches[player1.ID] = matchID
	m.clientMatches[player2.ID] = matchID
	m.clientSides[player1.ID] = "bottom"
	m.clientSides[player2.ID] = "top"

	player1.SetMatchID(matchID)
	player2.SetMatchID(matchID)

	log.Printf("Match %s created: %s vs %s", matchID, player1.GetName(), player2.GetName())

	// Set up callbacks
	match.OnStateUpdate = func(state *protocol.GameStatePayload) {
		m.broadcastToMatch(matchID, &protocol.Message{
			Type:    protocol.MsgGameState,
			Payload: state,
		})
	}

	match.OnMatchEnd = func(winner string, finalScore Score, reason string) {
		m.broadcastToMatch(matchID, &protocol.Message{
			Type: protocol.MsgMatchEnd,
			Payload: protocol.MatchEndPayload{
				Winner: winner,
				FinalScore: protocol.ScoreState{
					Top:    finalScore.Top,
					Bottom: finalScore.Bottom,
				},
				Reason: reason,
			},
		})

		// Clean up match after a delay
		go func() {
			time.Sleep(5 * time.Second)
			m.cleanupMatch(matchID)
		}()
	}

	// Notify players
	player1.SendMessage(&protocol.Message{
		Type: protocol.MsgMatchFound,
		Payload: protocol.MatchFoundPayload{
			MatchID:      matchID,
			OpponentName: player2.GetName(),
			PlayerSide:   "bottom",
		},
	})

	player2.SendMessage(&protocol.Message{
		Type: protocol.MsgMatchFound,
		Payload: protocol.MatchFoundPayload{
			MatchID:      matchID,
			OpponentName: player1.GetName(),
			PlayerSide:   "top",
		},
	})

	// Start the match
	match.Start()
}

func (m *Manager) handleShoot(client *net.Client, vx, vy float64) {
	m.mu.RLock()
	matchID, ok := m.clientMatches[client.ID]
	side := m.clientSides[client.ID]
	m.mu.RUnlock()

	if !ok {
		client.SendMessage(&protocol.Message{
			Type: protocol.MsgError,
			Payload: protocol.ErrorPayload{
				Code:    "not_in_match",
				Message: "You are not in a match",
			},
		})
		return
	}

	m.mu.RLock()
	match, ok := m.matches[matchID]
	m.mu.RUnlock()

	if !ok {
		return
	}

	success := match.Shoot(side, vx, vy)
	client.SendMessage(&protocol.Message{
		Type: protocol.MsgShootResult,
		Payload: protocol.ShootResultPayload{
			Success: success,
			Message: func() string {
				if success {
					return "Shot executed"
				}
				return "Not your turn or invalid state"
			}(),
		},
	})
}

func (m *Manager) handleLeaveMatch(client *net.Client) {
	m.mu.Lock()
	matchID, ok := m.clientMatches[client.ID]
	m.mu.Unlock()

	if !ok {
		return
	}

	m.mu.RLock()
	match, ok := m.matches[matchID]
	m.mu.RUnlock()

	if ok {
		match.PlayerLeft(client.ID)
	}
}

func (m *Manager) handleDisconnect(client *net.Client) {
	m.mu.Lock()
	m.removeFromQueue(client)

	matchID, ok := m.clientMatches[client.ID]
	m.mu.Unlock()

	if !ok {
		return
	}

	m.mu.RLock()
	match, ok := m.matches[matchID]
	m.mu.RUnlock()

	if ok {
		match.PlayerLeft(client.ID)

		// Notify opponent
		m.mu.RLock()
		for clientID, mID := range m.clientMatches {
			if mID == matchID && clientID != client.ID {
				if opponent := m.hub.GetClient(clientID); opponent != nil {
					opponent.SendMessage(&protocol.Message{
						Type: protocol.MsgOpponentLeft,
					})
				}
			}
		}
		m.mu.RUnlock()
	}
}

func (m *Manager) broadcastToMatch(matchID string, msg *protocol.Message) {
	m.mu.RLock()
	defer m.mu.RUnlock()

	for clientID, mID := range m.clientMatches {
		if mID == matchID {
			if client := m.hub.GetClient(clientID); client != nil {
				client.SendMessage(msg)
			}
		}
	}
}

func (m *Manager) cleanupMatch(matchID string) {
	m.mu.Lock()
	defer m.mu.Unlock()

	if match, ok := m.matches[matchID]; ok {
		match.Stop()
		delete(m.matches, matchID)
	}

	// Clean up client mappings
	for clientID, mID := range m.clientMatches {
		if mID == matchID {
			delete(m.clientMatches, clientID)
			delete(m.clientSides, clientID)
			if client := m.hub.GetClient(clientID); client != nil {
				client.SetMatchID("")
			}
		}
	}

	log.Printf("Match %s cleaned up", matchID)
}

func (m *Manager) GetStats() (int, int) {
	m.mu.RLock()
	defer m.mu.RUnlock()
	return len(m.queue), len(m.matches)
}
