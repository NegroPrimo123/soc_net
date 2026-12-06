package main

import (
	"context"
	"encoding/json"
	"fmt"
	"log"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"social-network/internal/config"
	"social-network/internal/database"
	"social-network/internal/federation"
	"social-network/internal/models"
	"social-network/internal/repository"
)

func main() {
	cfg := config.Load()
	port := os.Getenv("FEDERATION_PORT")
	if port == "" {
		port = "50052"
	}

	db, err := database.InitDB(cfg)
	if err != nil {
		log.Fatalf("[FederationService] Fatal DB error: %v", err)
	}
	defer db.Close()

	fedRepo := repository.NewFederationRepository(db)
	fedSvc := federation.NewService("NeoNet Hub Alpha", fmt.Sprintf("http://federation-service:%s", port))

	mux := http.NewServeMux()
	mux.HandleFunc("GET /health", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		_, _ = w.Write([]byte(`{"status":"ok","service":"federation-service"}`))
	})

	mux.HandleFunc("GET /federation/nodes", func(w http.ResponseWriter, r *http.Request) {
		nodes, err := fedRepo.GetNodes()
		if err != nil {
			http.Error(w, err.Error(), http.StatusInternalServerError)
			return
		}
		if nodes == nil {
			nodes = []models.FederationNode{}
		}
		localName, localURL, localKey := fedSvc.GetNodeInfo()
		w.Header().Set("Content-Type", "application/json")
		_ = json.NewEncoder(w).Encode(map[string]interface{}{
			"local_node": map[string]string{
				"node_name":            localName,
				"node_url":             localURL,
				"public_key_ed25519": localKey,
				"protocol_version":     "GoSocial-Mesh/1.0",
			},
			"peers":       nodes,
			"total_peers": len(nodes),
		})
	})

	srv := &http.Server{
		Addr:              ":" + port,
		Handler:           mux,
		ReadHeaderTimeout: 5 * time.Second,
	}

	go func() {
		log.Printf("[FederationService] Decentralized Federation & ActivityPub Microservice listening on :%s", port)
		if err := srv.ListenAndServe(); err != nil && err != http.ErrServerClosed {
			log.Fatalf("[FederationService] Server error: %v", err)
		}
	}()

	stop := make(chan os.Signal, 1)
	signal.Notify(stop, os.Interrupt, syscall.SIGTERM)
	<-stop

	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()
	_ = srv.Shutdown(ctx)
}
