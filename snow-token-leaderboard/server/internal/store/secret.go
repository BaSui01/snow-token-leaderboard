package store

import (
	"crypto/sha256"
	"encoding/hex"
)

const secretDomain = "snow-token-leaderboard:v1:"

func HashSecret(secret string) string {
	sum := sha256.Sum256([]byte(secretDomain + secret))
	return hex.EncodeToString(sum[:])
}
