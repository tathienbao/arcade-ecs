//go:build js && wasm

package main

import (
	"encoding/json"
	"syscall/js"
	"time"

	"github.com/tathienbao/arcade-ecs-server/pkg/engine"
)

var game *engine.Game

func main() {
	// Register functions to be called from JavaScript
	js.Global().Set("wasmNewGame", js.FuncOf(newGame))
	js.Global().Set("wasmNewGameVsAI", js.FuncOf(newGameVsAI))
	js.Global().Set("wasmTick", js.FuncOf(tick))
	js.Global().Set("wasmShoot", js.FuncOf(shoot))
	js.Global().Set("wasmGetState", js.FuncOf(getState))
	js.Global().Set("wasmReset", js.FuncOf(reset))
	js.Global().Set("wasmSetAIDifficulty", js.FuncOf(setAIDifficulty))
	js.Global().Set("wasmIsAITurn", js.FuncOf(isAITurn))
	js.Global().Set("wasmAIShoot", js.FuncOf(aiShoot))

	// Keep the Go program running
	select {}
}

// newGame creates a new game (multiplayer/no AI)
func newGame(this js.Value, args []js.Value) interface{} {
	game = engine.NewGame()
	game.TurnStartMs = time.Now().UnixMilli()
	return nil
}

// newGameVsAI creates a new game with AI opponent
func newGameVsAI(this js.Value, args []js.Value) interface{} {
	difficulty := "medium"
	if len(args) > 0 {
		difficulty = args[0].String()
	}
	game = engine.NewGameVsAI(difficulty)
	game.TurnStartMs = time.Now().UnixMilli()
	return nil
}

// tick advances game by one frame
// Returns JSON string of event if something happened, empty string otherwise
func tick(this js.Value, args []js.Value) interface{} {
	if game == nil {
		return ""
	}

	dt := 1.0 / 60.0 // Default 60fps
	if len(args) > 0 {
		dt = args[0].Float()
	}

	nowMs := time.Now().UnixMilli()
	event := game.Tick(dt, nowMs)

	if event != nil {
		data, _ := json.Marshal(event)
		return string(data)
	}
	return ""
}

// shoot executes a player shot
// Args: playerSide (string), vx (float), vy (float)
func shoot(this js.Value, args []js.Value) interface{} {
	if game == nil || len(args) < 3 {
		return false
	}

	playerSide := args[0].String()
	vx := args[1].Float()
	vy := args[2].Float()

	return game.Shoot(playerSide, vx, vy)
}

// getState returns current game state as JSON string
func getState(this js.Value, args []js.Value) interface{} {
	if game == nil {
		return "{}"
	}

	nowMs := time.Now().UnixMilli()
	state := game.GetState(nowMs)
	data, _ := json.Marshal(state)
	return string(data)
}

// reset resets the game
func reset(this js.Value, args []js.Value) interface{} {
	if game == nil {
		return nil
	}
	game.Reset()
	game.TurnStartMs = time.Now().UnixMilli()
	return nil
}

// setAIDifficulty changes AI difficulty
func setAIDifficulty(this js.Value, args []js.Value) interface{} {
	if game == nil || len(args) < 1 {
		return nil
	}
	difficulty := args[0].String()
	game.SetAIDifficulty(difficulty)
	return nil
}

// isAITurn returns true if it's AI's turn
func isAITurn(this js.Value, args []js.Value) interface{} {
	if game == nil {
		return false
	}
	return game.IsAITurn()
}

// aiShoot calculates and executes AI shot
// Returns JSON: {vx, vy, executed}
func aiShoot(this js.Value, args []js.Value) interface{} {
	if game == nil {
		return `{"vx":0,"vy":0,"executed":false}`
	}

	vx, vy, shouldShoot := game.AIShoot()
	if shouldShoot {
		game.Shoot(game.AISide, vx, vy)
	}

	result := map[string]interface{}{
		"vx":       vx,
		"vy":       vy,
		"executed": shouldShoot,
	}
	data, _ := json.Marshal(result)
	return string(data)
}
