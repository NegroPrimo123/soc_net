package main

import (
	"context"
	"encoding/json"
	"log"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"social-network/internal/config"
	"social-network/internal/crypto"
	"social-network/internal/database"
	"social-network/internal/repository"
)

func main() {
	cfg := config.Load()
	port := os.Getenv("CRYPTO_PORT")
	if port == "" {
		port = "50053"
	}

	db, err := database.InitDB(cfg)
	if err != nil {
		log.Fatalf("[CryptoService] Fatal DB error: %v", err)
	}
	defer db.Close()

	_ = repository.NewCryptoRepository(db)

	mux := http.NewServeMux()
	mux.HandleFunc("GET /health", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		_, _ = w.Write([]byte(`{"status":"ok","service":"crypto-service"}`))
	})

	mux.HandleFunc("POST /crypto/fingerprint", func(w http.ResponseWriter, r *http.Request) {
		var req struct {
			PublicKey string `json:"public_key"`
		}
		if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
			http.Error(w, "invalid json", http.StatusBadRequest)
			return
		}
		w.Header().Set("Content-Type", "application/json")
		_ = json.NewEncoder(w).Encode(map[string]string{
			"fingerprint": crypto.ComputeFingerprint(req.PublicKey),
		})
	})

	mux.HandleFunc("POST /crypto/verify", func(w http.ResponseWriter, r *http.Request) {
		var req struct {
			PublicKey string `json:"public_key"`
			Payload   string `json:"payload"`
			Signature string `json:"signature"`
		}
		if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
			http.Error(w, "invalid json", http.StatusBadRequest)
			return
		}
		ok := crypto.VerifySignature(req.PublicKey, []byte(req.Payload), req.Signature)
		w.Header().Set("Content-Type", "application/json")
		_ = json.NewEncoder(w).Encode(map[string]bool{
			"verified": ok,
		})
	})

	srv := &http.Server{
		Addr:              ":" + port,
		Handler:           mux,
		ReadHeaderTimeout: 5 * time.Second,
	}

	go func() {
		log.Printf("[CryptoService] E2EE & Ed25519 Privacy Microservice listening on :%s", port)
		if err := srv.ListenAndServe(); err != nil && err != http.ErrServerClosed {
			log.Fatalf("[CryptoService] Server error: %v", err)
		}
	}()

	stop := make(chan os.Signal, 1)
	signal.Notify(stop, os.Interrupt, syscall.SIGTERM)
	<-stop

	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()
	_ = srv.Shutdown(ctx)
}
