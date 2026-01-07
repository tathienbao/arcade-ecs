package engine

// Phase constants
const (
	PhaseAim     = "AIM"
	PhaseResolve = "RESOLVE"
	PhaseEnd     = "MATCH_END"
)

// Game constants
const (
	TurnTimeMs    = 15000 // 15 seconds
	WinScore      = 5
	TickRate      = 60
	MaxVelocity   = 2.4   // Max velocity in units/second
	Friction      = 0.98  // Friction coefficient per frame
	StopThreshold = 0.005 // Stop if speed below this
	ArenaWidth    = 1.0
	ArenaHeight   = 1.0
	GoalWidth     = 0.3   // Goal opening width (centered)
)

// Orb represents a game orb/ball
type Orb struct {
	ID     int     `json:"id"`
	X      float64 `json:"x"`
	Y      float64 `json:"y"`
	VX     float64 `json:"vx"`
	VY     float64 `json:"vy"`
	Owner  string  `json:"owner"` // "top", "bottom", "neutral"
	IsCore bool    `json:"isCore"`
	Radius float64 `json:"radius"`
}

// Score tracks both players' scores
type Score struct {
	Top    int `json:"top"`
	Bottom int `json:"bottom"`
}

// GameState represents the complete game state
type GameState struct {
	Orbs              []Orb   `json:"orbs"`
	Score             Score   `json:"score"`
	CurrentTurn       string  `json:"currentTurn"`
	Phase             string  `json:"phase"`
	TurnTimeRemaining int     `json:"turnTimeRemaining"`
	Winner            string  `json:"winner,omitempty"`
	LastEvent         string  `json:"lastEvent,omitempty"`
}

// GameEvent represents something that happened in the game
type GameEvent struct {
	Type    string `json:"type"`
	Message string `json:"message"`
}
