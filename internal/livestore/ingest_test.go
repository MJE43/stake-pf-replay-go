package livestore

import (
	"context"
	"path/filepath"
	"testing"
	"time"
)

func TestBetIngestAlsoRecordsRound(t *testing.T) {
	ctx := context.Background()
	store, err := New(filepath.Join(t.TempDir(), "live.db"))
	if err != nil {
		t.Fatal(err)
	}
	defer store.Close()

	id, err := store.FindOrCreateStream(ctx, "seed-hash", "client-seed")
	if err != nil {
		t.Fatal(err)
	}
	first, err := store.IngestRound(ctx, id, 2, 17.34)
	if err != nil || first.ID <= 0 || first.Nonce != 2 {
		t.Fatalf("round ingest returned %+v, %v", first, err)
	}
	bet := LiveBet{AntebotBetID: "bet-3", DateTime: time.Now(), Nonce: 3, Difficulty: "expert", RoundResult: 400.02}
	saved, err := store.IngestBet(ctx, id, bet)
	if err != nil || !saved.Accepted || saved.Bet.ID <= 0 || saved.Round.ID <= 0 {
		t.Fatalf("bet ingest returned %+v, %v", saved, err)
	}
	duplicate, err := store.IngestBet(ctx, id, bet)
	if err != nil || duplicate.Accepted || duplicate.Reason != "duplicate" {
		t.Fatalf("duplicate bet returned %+v, %v", duplicate, err)
	}
	if _, err = store.IngestRound(ctx, id, 1, 1.63); err != nil {
		t.Fatal(err)
	}
	rounds, err := store.TailRounds(ctx, id, 0, 10)
	if err != nil || len(rounds) != 3 || rounds[2].ID != saved.Round.ID || rounds[2].RoundResult != bet.RoundResult {
		t.Fatalf("persisted rounds = %+v, %v", rounds, err)
	}
	stream, err := store.GetStream(ctx, id)
	if err != nil || stream.LastObservedNonce != 3 || stream.TotalBets != 1 {
		t.Fatalf("stream after late round = %+v, %v", stream, err)
	}
}
