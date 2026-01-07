package protocol

// Message types
const (
	// Client -> Server
	MsgJoinQueue   = "join_queue"
	MsgLeaveQueue  = "leave_queue"
	MsgShoot       = "shoot"
	MsgLeaveMatch  = "leave_match"

	// Server -> Client
	MsgQueueStatus     = "queue_status"
	MsgMatchFound      = "match_found"
	MsgGameState       = "game_state"
	MsgTurnStart       = "turn_start"
	MsgShootResult     = "shoot_result"
	MsgMatchEnd        = "match_end"
	MsgOpponentLeft    = "opponent_left"
	MsgError           = "error"
)

// Base message envelope
type Message struct {
	Type    string      `json:"type"`
	Payload interface{} `json:"payload,omitempty"`
}

// Client messages

type JoinQueuePayload struct {
	PlayerName string `json:"playerName"`
}

type ShootPayload struct {
	VelocityX float64 `json:"vx"`
	VelocityY float64 `json:"vy"`
}

// Server messages

type QueueStatusPayload struct {
	Position    int `json:"position"`
	PlayersInQueue int `json:"playersInQueue"`
}

type MatchFoundPayload struct {
	MatchID      string `json:"matchId"`
	OpponentName string `json:"opponentName"`
	PlayerSide   string `json:"playerSide"` // "top" or "bottom"
}

type Vec2 struct {
	X float64 `json:"x"`
	Y float64 `json:"y"`
}

type OrbState struct {
	ID       int    `json:"id"`
	Position Vec2   `json:"position"`
	Velocity Vec2   `json:"velocity"`
	Owner    string `json:"owner"` // "top", "bottom", or "neutral"
	IsCore   bool   `json:"isCore"`
	Radius   float64 `json:"radius"`
}

type GameStatePayload struct {
	Orbs             []OrbState `json:"orbs"`
	Score            ScoreState `json:"score"`
	CurrentTurn      string     `json:"currentTurn"`
	Phase            string     `json:"phase"`
	TurnTimeRemaining int       `json:"turnTimeRemaining"`
}

type ScoreState struct {
	Top    int `json:"top"`
	Bottom int `json:"bottom"`
}

type TurnStartPayload struct {
	CurrentTurn       string `json:"currentTurn"`
	TurnTimeRemaining int    `json:"turnTimeRemaining"`
}

type ShootResultPayload struct {
	Success bool   `json:"success"`
	Message string `json:"message,omitempty"`
}

type MatchEndPayload struct {
	Winner     string     `json:"winner"`
	FinalScore ScoreState `json:"finalScore"`
	Reason     string     `json:"reason"` // "score", "disconnect", "timeout"
}

type ErrorPayload struct {
	Code    string `json:"code"`
	Message string `json:"message"`
}
