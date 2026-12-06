package handlers

import (
	"net/http"
)

func RegisterRoutes(mux *http.ServeMux, h *Handler) {
	// Static assets & Local file uploads with no-cache headers
	fs := http.FileServer(http.Dir("web/static"))
	mux.Handle("GET /static/", http.StripPrefix("/static/", noCacheFileServer(fs)))

	uploadsFs := http.FileServer(http.Dir("web/uploads"))
	mux.Handle("GET /uploads/", http.StripPrefix("/uploads/", noCacheFileServer(uploadsFs)))

	// Web pages & Gateway health
	mux.HandleFunc("GET /", h.Index)
	mux.HandleFunc("GET /health", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		_, _ = w.Write([]byte(`{"status":"ok","service":"web-gateway"}`))
	})

	// Auth API
	mux.HandleFunc("POST /api/auth/register", h.Register)
	mux.HandleFunc("POST /api/auth/login", h.Login)
	mux.HandleFunc("POST /api/auth/logout", h.Logout)
	mux.HandleFunc("GET /api/auth/me", h.Me)
	mux.HandleFunc("POST /api/auth/security", h.UpdateSecuritySettings)
	mux.HandleFunc("POST /api/auth/sessions/revoke", h.RevokeOtherSessions)

	// Feed & Posts API
	mux.HandleFunc("GET /api/feed", h.GetFeed)
	mux.HandleFunc("GET /api/posts/{id}", h.GetPost)
	mux.HandleFunc("POST /api/posts", h.CreatePost)
	mux.HandleFunc("PUT /api/posts/{id}", h.UpdatePost)
	mux.HandleFunc("POST /api/posts/{id}/edit", h.UpdatePost)
	mux.HandleFunc("DELETE /api/posts/{id}", h.DeletePost)
	mux.HandleFunc("POST /api/posts/{id}/delete", h.DeletePost)
	mux.HandleFunc("POST /api/posts/{id}/like", h.ToggleLike)
	mux.HandleFunc("POST /api/posts/{id}/comments", h.CreateComment)
	mux.HandleFunc("PUT /api/comments/{id}", h.UpdateComment)
	mux.HandleFunc("POST /api/comments/{id}/edit", h.UpdateComment)
	mux.HandleFunc("DELETE /api/comments/{id}", h.DeleteComment)
	mux.HandleFunc("POST /api/comments/{id}/delete", h.DeleteComment)

	// Users & Profile API
	mux.HandleFunc("GET /api/users", h.GetUsers)
	mux.HandleFunc("GET /api/users/{id}/profile", h.GetUserProfile)
	mux.HandleFunc("GET /api/users/{id}/gifts", h.GetUserGifts)
	mux.HandleFunc("PUT /api/users/profile", h.UpdateProfile)
	mux.HandleFunc("POST /api/users/vip/purchase", h.PurchaseVIP)
	mux.HandleFunc("POST /api/vip/buy", h.PurchaseVIP)
	mux.HandleFunc("POST /api/users/follow", h.ToggleFollow)
	mux.HandleFunc("GET /api/users/{id}/music", h.GetUserMusic)
	mux.HandleFunc("POST /api/users/music", h.AddUserMusic)
	mux.HandleFunc("POST /api/users/music/reorder", h.ReorderUserMusic)
	mux.HandleFunc("DELETE /api/users/music/{id}", h.DeleteUserMusic)
	mux.HandleFunc("POST /api/users/music/{id}/delete", h.DeleteUserMusic)
	mux.HandleFunc("GET /api/users/{id}/avatars", h.GetUserAvatars)
	mux.HandleFunc("POST /api/users/avatars", h.AddUserAvatar)
	mux.HandleFunc("DELETE /api/users/avatars/{id}", h.DeleteUserAvatar)

	// Gifts API («Цветные карандаши» + сокрытие подарков)
	mux.HandleFunc("POST /api/gifts", h.SendGift)
	mux.HandleFunc("GET /api/gifts/showcase", h.GetShowcaseGifts)
	mux.HandleFunc("POST /api/gifts/{id}/toggle-hide", h.ToggleHideGift)

	// Direct Messages (Личные сообщения) API
	mux.HandleFunc("GET /api/messages/conversations", h.GetConversations)
	mux.HandleFunc("GET /api/messages/unread", h.GetUnreadMessagesCount)
	mux.HandleFunc("GET /api/messages/{userId}", h.GetMessages)
	mux.HandleFunc("POST /api/messages/{userId}/read", h.MarkDirectMessagesAsRead)
	mux.HandleFunc("GET /api/messages/{userId}/scheduled", h.GetScheduledMessages)
	mux.HandleFunc("GET /api/messages/scheduled", h.GetScheduledMessages)
	mux.HandleFunc("POST /api/messages", h.SendMessage)
	mux.HandleFunc("PUT /api/messages/{id}", h.UpdateMessage)
	mux.HandleFunc("POST /api/messages/{id}/edit", h.UpdateMessage)
	mux.HandleFunc("DELETE /api/messages/{id}", h.DeleteMessage)
	mux.HandleFunc("POST /api/messages/{id}/delete", h.DeleteMessage)
	mux.HandleFunc("POST /api/messages/{id}/destroy", h.DestroyMessage)
	mux.HandleFunc("POST /api/messages/batch-delete", h.BatchDeleteMessages)
	mux.HandleFunc("POST /api/messages/{id}/reactions", h.ToggleMessageReaction)

	// Ephemeral Stories API (Временные истории 24h)
	mux.HandleFunc("GET /api/stories", h.GetStories)
	mux.HandleFunc("POST /api/stories", h.CreateStory)
	mux.HandleFunc("GET /api/stories/{id}", h.GetStory)
	mux.HandleFunc("POST /api/stories/{id}/view", h.ViewStory)
	mux.HandleFunc("DELETE /api/stories/{id}", h.DeleteStory)
	mux.HandleFunc("POST /api/stories/{id}/delete", h.DeleteStory)

	// Blacklist / User Block API (Черный список)
	mux.HandleFunc("POST /api/blacklist", h.BlockUser)
	mux.HandleFunc("GET /api/blacklist", h.GetBlacklist)
	mux.HandleFunc("DELETE /api/blacklist/{id}", h.UnblockUser)
	mux.HandleFunc("POST /api/blacklist/{id}/delete", h.UnblockUser)
	mux.HandleFunc("POST /api/users/{id}/block", h.BlockUser)
	mux.HandleFunc("POST /api/users/{id}/unblock", h.UnblockUser)
	mux.HandleFunc("GET /api/users/blacklist", h.GetBlacklist)
	mux.HandleFunc("GET /api/users/{id}/is-blocked", h.CheckBlockStatus)
	mux.HandleFunc("GET /api/users/{id}/block-status", h.CheckBlockStatus)

	// Collections / Boards API (Коллекции / Сохранения постов)
	mux.HandleFunc("POST /api/collections", h.CreateCollection)
	mux.HandleFunc("GET /api/collections", h.GetCollections)
	mux.HandleFunc("GET /api/collections/{id}", h.GetCollection)
	mux.HandleFunc("PUT /api/collections/{id}", h.UpdateCollection)
	mux.HandleFunc("POST /api/collections/{id}/edit", h.UpdateCollection)
	mux.HandleFunc("DELETE /api/collections/{id}", h.DeleteCollection)
	mux.HandleFunc("POST /api/collections/{id}/delete", h.DeleteCollection)
	mux.HandleFunc("POST /api/collections/{id}/posts", h.AddPostToCollection)
	mux.HandleFunc("DELETE /api/collections/{id}/posts/{postId}", h.RemovePostFromCollection)
	mux.HandleFunc("POST /api/collections/{id}/posts/{postId}/delete", h.RemovePostFromCollection)
	mux.HandleFunc("GET /api/users/{id}/collections", h.GetUserCollections)
	mux.HandleFunc("GET /api/posts/{id}/collections", h.GetPostCollectionsStatus)
	mux.HandleFunc("GET /api/posts/{id}/collections-status", h.GetPostCollectionsStatus)

	// Channels API (Каналы)
	mux.HandleFunc("GET /api/channels", h.ListChannels)
	mux.HandleFunc("POST /api/channels", h.CreateChannel)
	mux.HandleFunc("GET /api/channels/{id}", h.GetChannel)
	mux.HandleFunc("PUT /api/channels/{id}", h.UpdateChannel)
	mux.HandleFunc("POST /api/channels/{id}/edit", h.UpdateChannel)
	mux.HandleFunc("DELETE /api/channels/{id}", h.DeleteChannel)
	mux.HandleFunc("POST /api/channels/{id}/delete", h.DeleteChannel)
	mux.HandleFunc("POST /api/channels/{id}/subscribe", h.SubscribeChannel)
	mux.HandleFunc("POST /api/channels/{id}/unsubscribe", h.UnsubscribeChannel)
	mux.HandleFunc("GET /api/channels/{id}/posts", h.GetChannelPosts)
	mux.HandleFunc("POST /api/channels/{id}/posts", h.CreateChannelPost)
	mux.HandleFunc("GET /api/channels/{id}/conversations", h.GetChannelConversations)
	mux.HandleFunc("GET /api/user/channel-conversations", h.GetUserChannelConversations)
	mux.HandleFunc("GET /api/channels/{id}/messages", h.GetChannelMessages)
	mux.HandleFunc("POST /api/channels/{id}/messages", h.SendChannelMessage)
	mux.HandleFunc("GET /api/channels/{id}/bans", h.GetChannelBans)
	mux.HandleFunc("POST /api/channels/{id}/ban", h.BanChannelUser)
	mux.HandleFunc("DELETE /api/channels/{id}/ban/{userId}", h.UnbanChannelUser)

	// Polls & Voting API (Опросы и голосования)
	mux.HandleFunc("POST /api/polls", h.CreatePoll)
	mux.HandleFunc("GET /api/polls/{id}", h.GetPoll)
	mux.HandleFunc("PUT /api/polls/{id}", h.UpdatePoll)
	mux.HandleFunc("POST /api/polls/{id}/edit", h.UpdatePoll)
	mux.HandleFunc("POST /api/polls/{id}/vote", h.VotePoll)
	mux.HandleFunc("POST /api/polls/vote", h.VotePoll)
	mux.HandleFunc("POST /api/polls/{id}/unvote", h.UnvotePoll)
	mux.HandleFunc("POST /api/polls/unvote", h.UnvotePoll)

	// Notifications API (Умная группировка)
	mux.HandleFunc("GET /api/notifications", h.GetNotifications)
	mux.HandleFunc("POST /api/notifications/read", h.MarkNotificationsAsRead)
	mux.HandleFunc("POST /api/notifications/read-all", h.MarkAllNotificationsAsRead)
	mux.HandleFunc("GET /api/notifications/unread", h.GetUnreadNotificationsCount)

	// Achievements & Gamification API (Достижения и уровни аккаунта)
	mux.HandleFunc("GET /api/achievements", h.GetAchievements)
	mux.HandleFunc("GET /api/users/{id}/achievements", h.GetPublicUserAchievements)

	// Personalized Content Ranking Feed API (Умная персонализированная лента)
	mux.HandleFunc("GET /api/feed/ranked", h.GetRankedFeed)
	mux.HandleFunc("GET /api/feed/ranked/explain/{id}", h.ExplainRanking)

	// Social Graph Analytics & Recommendations API (Графовые алгоритмы)
	mux.HandleFunc("GET /api/graph/topology", h.GetGraphTopology)
	mux.HandleFunc("GET /api/graph/path/{id}", h.GetShortestPath)
	mux.HandleFunc("GET /api/graph/recommendations", h.GetGraphRecommendations)

	// Cryptographic Privacy & Digital Signatures API (E2EE / Ed25519)
	mux.HandleFunc("POST /api/crypto/keys", h.RegisterCryptoKeys)
	mux.HandleFunc("GET /api/crypto/keys/{id}", h.GetUserCryptoKeys)
	mux.HandleFunc("POST /api/crypto/verify-post", h.VerifyPostSignature)

	// Decentralized Federation & Mesh Nodes API (Федерация узлов)
	mux.HandleFunc("GET /api/federation/nodes", h.GetFederationNodes)
	mux.HandleFunc("POST /api/federation/nodes", h.RegisterFederationNode)
	mux.HandleFunc("POST /api/federation/ping", h.PingFederationNode)
	mux.HandleFunc("POST /api/federation/inbox", h.FederationInbox)
	mux.HandleFunc("GET /api/federation/outbox", h.FederationOutbox)

	// W3C ActivityPub & Decentralized Identifiers (DID) Standards API
	mux.HandleFunc("GET /.well-known/webfinger", h.WebFinger)
	mux.HandleFunc("GET /api/activitypub/users/{id}", h.ActivityPubActor)
	mux.HandleFunc("POST /api/activitypub/inbox", h.ActivityPubInbox)
	mux.HandleFunc("GET /api/activitypub/outbox", h.ActivityPubOutbox)
	mux.HandleFunc("GET /api/did/users/{id}", h.ResolveUserDID)
	mux.HandleFunc("GET /api/did/{did}", h.ResolveDID)

	// File Upload API (Загрузка фотографий и файлов с диска)
	mux.HandleFunc("POST /api/upload", h.UploadFile)

	// Real-time Server-Sent Events (SSE) Hub
	mux.HandleFunc("GET /api/events", h.SSEHandler)
}

func noCacheFileServer(fs http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Cache-Control", "no-cache, no-store, must-revalidate")
		w.Header().Set("Pragma", "no-cache")
		w.Header().Set("Expires", "0")
		fs.ServeHTTP(w, r)
	})
}
