package handlers

import (
	"encoding/json"
	"fmt"
	"net/http"
	"strconv"
	"strings"
	"sync"

	"social-network/internal/events"
	"social-network/internal/models"
)

type ProfileDataResponse struct {
	User        models.User   `json:"user"`
	Posts       []models.Post `json:"posts"`
	Gifts       []models.Gift `json:"gifts"`
	Followers   []models.User `json:"followers"`
	Following   []models.User `json:"following"`
	IsOwner     bool          `json:"is_owner"`
	IsFollowing bool          `json:"is_following"`
}

func (h *Handler) GetUsers(w http.ResponseWriter, r *http.Request) {
	currentUserID := 1
	if authUser := h.getUserFromRequest(r); authUser != nil {
		currentUserID = authUser.ID
	} else if uidStr := r.URL.Query().Get("user_id"); uidStr != "" {
		if uid, err := strconv.Atoi(uidStr); err == nil {
			currentUserID = uid
		}
	}

	search := strings.TrimSpace(r.URL.Query().Get("search"))
	var users []models.User
	var err error
	if search != "" {
		users, err = h.userRepo.Search(currentUserID, search)
	} else {
		users, err = h.userRepo.GetAll(currentUserID)
	}
	if err != nil {
		respondJSON(w, http.StatusInternalServerError, map[string]string{"error": err.Error()})
		return
	}

	respondJSON(w, http.StatusOK, users)
}

func (h *Handler) GetUserProfile(w http.ResponseWriter, r *http.Request) {
	idStr := r.PathValue("id")
	if idStr == "" {
		parts := strings.Split(strings.Trim(r.URL.Path, "/"), "/")
		if len(parts) >= 3 {
			idStr = parts[2]
		}
	}

	profileUserID, err := strconv.Atoi(idStr)
	if err != nil {
		respondJSON(w, http.StatusBadRequest, map[string]string{"error": "Неверный ID пользователя"})
		return
	}

	var currentUserID int
	currentUser := h.getUserFromRequest(r)
	if currentUser != nil {
		currentUserID = currentUser.ID
	}

	targetUser, err := h.userRepo.GetByID(profileUserID, currentUserID)
	if err != nil || targetUser == nil {
		respondJSON(w, http.StatusNotFound, map[string]string{"error": "Пользователь не найден"})
		return
	}

	// Проверка черного списка: если пользователь заблокирован, отдаем пустой профиль
	var isBlockedByTarget, isBlockedByMe bool
	if currentUserID > 0 && currentUserID != profileUserID && h.blockRepo != nil {
		isBlockedByTarget, _ = h.blockRepo.IsUserBlocked(profileUserID, currentUserID)
		isBlockedByMe, _ = h.blockRepo.IsUserBlocked(currentUserID, profileUserID)
	}

	if isBlockedByTarget || isBlockedByMe {
		censoredUser := models.User{
			ID:          targetUser.ID,
			Username:    targetUser.Username,
			DisplayName: "Пользователь ограничил доступ",
			AvatarURL:   "/static/avatars/default.svg",
			Bio:         "Профиль скрыт настройками приватности или блокировкой.",
		}
		respondJSON(w, http.StatusOK, ProfileDataResponse{
			User:        censoredUser,
			Posts:       []models.Post{},
			Gifts:       []models.Gift{},
			Followers:   []models.User{},
			Following:   []models.User{},
			IsOwner:     false,
			IsFollowing: false,
		})
		return
	}

	// Синхронизируем актуальный уровень и опыт пользователя для мгновенного корректного отображения в профиле
	if achieveData, achErr := h.achievementRepo.GetAchievements(profileUserID); achErr == nil && achieveData != nil {
		targetUser.ExperiencePoints = achieveData.TotalPointsEarned
		targetUser.AccountLevel = achieveData.UserLevel.Level
		targetUser.LevelTitle = achieveData.UserLevel.Title
	}

	var (
		posts     []models.Post
		gifts     []models.Gift
		followers []models.User
		following []models.User
		wg        sync.WaitGroup
	)

	isOwner := (currentUserID == profileUserID)

	// Параллельная загрузка данных профиля в 4 потока для минимизации TTFB
	wg.Add(4)
	go func() {
		defer wg.Done()
		p, _ := h.postRepo.GetPostsByUserID(profileUserID, currentUserID)
		if p == nil {
			p = []models.Post{}
		}
		posts = p
	}()
	go func() {
		defer wg.Done()
		// Владелец видит свои скрытые подарки, гости видят только открытые
		g, _ := h.giftRepo.GetByReceiverID(profileUserID, isOwner)
		if g == nil {
			g = []models.Gift{}
		}
		gifts = g
	}()
	go func() {
		defer wg.Done()
		f, _ := h.userRepo.GetFollowers(profileUserID, currentUserID)
		if f == nil {
			f = []models.User{}
		}
		followers = f
	}()
	go func() {
		defer wg.Done()
		fo, _ := h.userRepo.GetFollowing(profileUserID, currentUserID)
		if fo == nil {
			fo = []models.User{}
		}
		following = fo
	}()
	wg.Wait()

	resp := ProfileDataResponse{
		User:        *targetUser,
		Posts:       posts,
		Gifts:       gifts,
		Followers:   followers,
		Following:   following,
		IsOwner:     isOwner,
		IsFollowing: targetUser.IsFollowing,
	}

	respondJSON(w, http.StatusOK, resp)
}

func (h *Handler) GetUserGifts(w http.ResponseWriter, r *http.Request) {
	idStr := r.PathValue("id")
	if idStr == "" {
		parts := strings.Split(strings.Trim(r.URL.Path, "/"), "/")
		if len(parts) >= 3 {
			idStr = parts[2]
		}
	}

	userID, err := strconv.Atoi(idStr)
	if err != nil {
		respondJSON(w, http.StatusBadRequest, map[string]string{"error": "Неверный ID пользователя"})
		return
	}

	currentUser := h.getUserFromRequest(r)
	isOwner := currentUser != nil && currentUser.ID == userID

	gifts, err := h.giftRepo.GetByReceiverID(userID, isOwner)
	if err != nil {
		respondJSON(w, http.StatusInternalServerError, map[string]string{"error": err.Error()})
		return
	}

	if gifts == nil {
		gifts = []models.Gift{}
	}

	respondJSON(w, http.StatusOK, gifts)
}

func (h *Handler) UpdateProfile(w http.ResponseWriter, r *http.Request) {
	currentUser := h.getUserFromRequest(r)
	if currentUser == nil {
		respondJSON(w, http.StatusUnauthorized, map[string]string{"error": "Войдите в аккаунт"})
		return
	}

	var req models.UpdateProfileRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respondJSON(w, http.StatusBadRequest, map[string]string{"error": "Неверный формат запроса"})
		return
	}

	if strings.TrimSpace(req.DisplayName) == "" {
		req.DisplayName = currentUser.DisplayName
	}
	if strings.TrimSpace(req.AvatarURL) == "" {
		req.AvatarURL = currentUser.AvatarURL
	}

	if strings.TrimSpace(req.AccentColor) == "" {
		req.AccentColor = "#00f0ff"
	}
	if strings.TrimSpace(req.AvatarFrame) == "" {
		req.AvatarFrame = "default"
	}
	if strings.TrimSpace(req.ProfileBgEffect) == "" {
		req.ProfileBgEffect = "none"
	}

	if req.PinnedGiftID > 0 {
		giftTypes := []string{
			"cyber_katana", "neuro_visor", "quantum_heart",
			"samurai_helmet", "synthwave_cassette", "mantis_blade",
			"tactical_drone", "emp_grenade", "combat_stim",
		}
		if req.PinnedGiftID <= len(giftTypes) {
			targetType := giftTypes[req.PinnedGiftID-1]
			userGifts, _ := h.giftRepo.GetByReceiverID(currentUser.ID, true)
			hasGift := false
			for _, g := range userGifts {
				if g.GiftType == targetType {
					hasGift = true
					break
				}
			}
			if !hasGift {
				req.PinnedGiftID = 0
			}
		} else {
			req.PinnedGiftID = 0
		}
	}

	updated, err := h.userRepo.UpdateProfile(currentUser.ID, req)
	if err != nil {
		respondJSON(w, http.StatusInternalServerError, map[string]string{"error": err.Error()})
		return
	}

	respondJSON(w, http.StatusOK, updated)
}

func (h *Handler) ToggleFollow(w http.ResponseWriter, r *http.Request) {
	var req models.ToggleFollowRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respondJSON(w, http.StatusBadRequest, map[string]string{"error": "неверный payload"})
		return
	}

	followerID := req.FollowerID
	var authUser *models.User
	if authUser = h.getUserFromRequest(r); authUser != nil {
		followerID = authUser.ID
	}
	if followerID <= 0 {
		followerID = 1
	}

	isFollowing, err := h.userRepo.ToggleFollow(followerID, req.FollowingID)
	if err != nil {
		respondJSON(w, http.StatusBadRequest, map[string]string{"error": err.Error()})
		return
	}

	// Отправка уведомления при подписке
	if h.notifRepo != nil && isFollowing && req.FollowingID != followerID {
		actorName := "Пользователь"
		if authUser != nil {
			actorName = authUser.DisplayName
		}
		_, _ = h.notifRepo.CreateNotification(req.FollowingID, followerID, "follow", followerID, "")
		if h.hub != nil {
			h.hub.Broadcast(events.EventNotification, map[string]interface{}{
				"user_id":     req.FollowingID,
				"action_type": "follow",
				"actor":       authUser,
				"title":       fmt.Sprintf("%s подписался(-лась) на вас", actorName),
			})
		}
	}

	respondJSON(w, http.StatusOK, map[string]interface{}{
		"is_following": isFollowing,
	})
}

func (h *Handler) GetUserMusic(w http.ResponseWriter, r *http.Request) {
	idStr := r.PathValue("id")
	if idStr == "" {
		parts := strings.Split(strings.Trim(r.URL.Path, "/"), "/")
		if len(parts) >= 3 {
			idStr = parts[2]
		}
	}

	userID, err := strconv.Atoi(idStr)
	if err != nil || userID <= 0 {
		respondJSON(w, http.StatusBadRequest, map[string]string{"error": "Неверный ID пользователя"})
		return
	}

	tracks, err := h.userRepo.GetUserMusic(userID)
	if err != nil {
		respondJSON(w, http.StatusInternalServerError, map[string]string{"error": err.Error()})
		return
	}

	respondJSON(w, http.StatusOK, tracks)
}

func (h *Handler) AddUserMusic(w http.ResponseWriter, r *http.Request) {
	currentUser := h.getUserFromRequest(r)
	if currentUser == nil {
		respondJSON(w, http.StatusUnauthorized, map[string]string{"error": "Требуется авторизация"})
		return
	}

	var req models.AddUserMusicRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respondJSON(w, http.StatusBadRequest, map[string]string{"error": "Неверный формат запроса"})
		return
	}

	req.URL = strings.TrimSpace(req.URL)
	req.Title = strings.TrimSpace(req.Title)
	req.Artist = strings.TrimSpace(req.Artist)

	if req.URL == "" {
		respondJSON(w, http.StatusBadRequest, map[string]string{"error": "URL аудиофайла обязателен"})
		return
	}
	if req.Title == "" {
		req.Title = "Аудиозапись"
	}

	track, err := h.userRepo.AddUserMusic(currentUser.ID, req.URL, req.Title, req.Artist)
	if err != nil {
		respondJSON(w, http.StatusInternalServerError, map[string]string{"error": err.Error()})
		return
	}

	tracks, _ := h.userRepo.GetUserMusic(currentUser.ID)
	respondJSON(w, http.StatusCreated, map[string]interface{}{
		"ok":       true,
		"track":    track,
		"playlist": tracks,
	})
}

func (h *Handler) DeleteUserMusic(w http.ResponseWriter, r *http.Request) {
	currentUser := h.getUserFromRequest(r)
	if currentUser == nil {
		respondJSON(w, http.StatusUnauthorized, map[string]string{"error": "Требуется авторизация"})
		return
	}

	idStr := r.PathValue("id")
	if idStr == "" {
		parts := strings.Split(strings.Trim(r.URL.Path, "/"), "/")
		if len(parts) >= 4 {
			idStr = parts[3]
		}
	}

	musicID, err := strconv.Atoi(idStr)
	if err != nil || musicID <= 0 {
		respondJSON(w, http.StatusBadRequest, map[string]string{"error": "Неверный ID трека"})
		return
	}

	if err := h.userRepo.DeleteUserMusic(musicID, currentUser.ID); err != nil {
		respondJSON(w, http.StatusInternalServerError, map[string]string{"error": err.Error()})
		return
	}

	tracks, _ := h.userRepo.GetUserMusic(currentUser.ID)
	respondJSON(w, http.StatusOK, map[string]interface{}{
		"ok":       true,
		"playlist": tracks,
	})
}

func (h *Handler) ReorderUserMusic(w http.ResponseWriter, r *http.Request) {
	authUser := h.getUserFromRequest(r)
	if authUser == nil {
		respondJSON(w, http.StatusUnauthorized, map[string]string{"error": "не авторизован"})
		return
	}

	var req models.ReorderUserMusicRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respondJSON(w, http.StatusBadRequest, map[string]string{"error": "неверный payload"})
		return
	}

	tracks, err := h.userRepo.ReorderUserMusic(authUser.ID, req.TrackIDs)
	if err != nil {
		respondJSON(w, http.StatusInternalServerError, map[string]string{"error": err.Error()})
		return
	}

	respondJSON(w, http.StatusOK, map[string]any{
		"status":   "ok",
		"playlist": tracks,
	})
}

func (h *Handler) PurchaseVIP(w http.ResponseWriter, r *http.Request) {
	currentUser := h.getUserFromRequest(r)
	if currentUser == nil {
		respondJSON(w, http.StatusUnauthorized, map[string]string{"error": "Войдите в аккаунт для оформления VIP-статуса"})
		return
	}

	var req models.VIPPurchaseRequest
	_ = json.NewDecoder(r.Body).Decode(&req)
	days := req.Days
	if days <= 0 {
		days = 30
	}

	updated, err := h.userRepo.BuyVIP(currentUser.ID, 500.00, days)
	if err != nil {
		respondJSON(w, http.StatusInternalServerError, map[string]string{"error": err.Error()})
		return
	}

	if h.hub != nil {
		h.hub.Broadcast(events.EventNotification, map[string]interface{}{
			"user_id":     currentUser.ID,
			"action_type": "vip_activated",
			"title":       "👑 VIP-статус успешно активирован за 500 ₽!",
			"snippet":     "Вам открыт доступ ко всем эксклюзивным темам, анимированным рамкам и эффектам профиля.",
		})
	}

	respondJSON(w, http.StatusOK, models.VIPPurchaseResponse{
		Success: true,
		Message: "Поздравляем! VIP-статус успешно активирован на 30 дней за 500 ₽! Вам открыты все эксклюзивные темы, рамки и эффекты профиля 👑",
		User:    updated,
	})
}


// GetUserAvatars returns a user's avatar gallery ordered newest-first.
func (h *Handler) GetUserAvatars(w http.ResponseWriter, r *http.Request) {
	idStr := r.PathValue("id")
	userID, err := strconv.Atoi(idStr)
	if err != nil || userID <= 0 {
		respondJSON(w, http.StatusBadRequest, map[string]string{"error": "неверный ID пользователя"})
		return
	}
	avatars, err := h.userRepo.GetUserAvatars(userID)
	if err != nil {
		respondJSON(w, http.StatusInternalServerError, map[string]string{"error": err.Error()})
		return
	}
	if len(avatars) == 0 {
		if u, err := h.userRepo.GetByID(userID, userID); err == nil && u != nil && strings.TrimSpace(u.AvatarURL) != "" {
			avatars = []models.UserAvatar{{ID: 0, UserID: userID, AvatarURL: u.AvatarURL}}
		}
	}
	respondJSON(w, http.StatusOK, avatars)
}

// AddUserAvatar sets a new #1 avatar while shifting the previous #1 to #2.
func (h *Handler) AddUserAvatar(w http.ResponseWriter, r *http.Request) {
	currentUser := h.getUserFromRequest(r)
	if currentUser == nil {
		respondJSON(w, http.StatusUnauthorized, map[string]string{"error": "войдите в аккаунт"})
		return
	}
	var req struct {
		AvatarURL string `json:"avatar_url"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respondJSON(w, http.StatusBadRequest, map[string]string{"error": "неверный формат запроса"})
		return
	}
	avatars, err := h.userRepo.AddUserAvatar(currentUser.ID, req.AvatarURL)
	if err != nil {
		respondJSON(w, http.StatusBadRequest, map[string]string{"error": err.Error()})
		return
	}
	respondJSON(w, http.StatusOK, map[string]interface{}{
		"avatar_url": strings.TrimSpace(req.AvatarURL),
		"avatars":    avatars,
	})
}

// DeleteUserAvatar deletes an avatar from the user's history and promotes the next one.
func (h *Handler) DeleteUserAvatar(w http.ResponseWriter, r *http.Request) {
	currentUser := h.getUserFromRequest(r)
	if currentUser == nil {
		respondJSON(w, http.StatusUnauthorized, map[string]string{"error": "войдите в аккаунт"})
		return
	}
	avatarID, err := strconv.Atoi(r.PathValue("id"))
	if err != nil || avatarID <= 0 {
		respondJSON(w, http.StatusBadRequest, map[string]string{"error": "неверный ID аватарки"})
		return
	}
	nextURL, avatars, err := h.userRepo.DeleteUserAvatar(avatarID, currentUser.ID)
	if err != nil {
		respondJSON(w, http.StatusBadRequest, map[string]string{"error": err.Error()})
		return
	}
	respondJSON(w, http.StatusOK, map[string]interface{}{
		"active_avatar_url": nextURL,
		"avatars":           avatars,
	})
}
