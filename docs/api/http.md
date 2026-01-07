# HTTP API

REST API endpoints for the Arcade ECS server.

## Base URL

```
http://localhost:8080
```

## Endpoints

### Health Check

Check if the server is running and healthy.

**Endpoint**: `GET /api/health`

**Response**:
```json
{
  "status": "ok"
}
```

**Status Codes**:
- `200 OK`: Server is healthy

**Example**:
```bash
curl http://localhost:8080/api/health
```

## Future Endpoints

Additional endpoints may be added for:
- Player authentication
- Matchmaking
- Leaderboard
- Player profiles

## Error Responses

Error responses follow a standard format:

```json
{
  "error": "Error message",
  "code": "ERROR_CODE"
}
```

**Status Codes**:
- `400 Bad Request`: Invalid request
- `401 Unauthorized`: Authentication required
- `404 Not Found`: Resource not found
- `500 Internal Server Error`: Server error

## Next Steps

- [WebSocket API](websocket.md) - Real-time game communication
- [Game Protocol](game-protocol.md) - Game-specific protocol

