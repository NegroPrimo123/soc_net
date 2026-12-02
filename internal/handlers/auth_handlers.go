package handlers

import (
	"encoding/json"
	"net/http"
	"strings"
	"sync"
	"time"

	"social-network/internal/models"
)

type loginAttemptState struct {
	failures  int
	lockedOut time.Time
}

var (
	loginGuardMu    sync.Mutex
	loginGuardStore = make(map[string]*loginAttemptState)
)

func checkLoginRateLimit(key string) (bool, int) {
	loginGuardMu.Lock()
	defer loginGuardMu.Unlock()
	st, ok := loginGuardStore[key]
	if !ok {
		return true, 0
	}
	if time.Now().Before(st.lockedOut) {
		secs := int(time.Until(st.lockedOut).Seconds()) + 1
		return false, secs
	}
	return true, 0
}

func recordLoginFailure(key string) {
	loginGuardMu.Lock()
	defer loginGuardMu.Unlock()
	st, ok := loginGuardStore[key]
	if !ok {
		st = &loginAttemptState{}
		loginGuardStore[key] = st
	}
	st.failures++
	if st.failures >= 5 {
		st.lockedOut = time.Now().Add(30 * time.Second)
		st.failures = 0
	}
}

func clearLoginFailures(key string) {
	loginGuardMu.Lock()
	defer loginGuardMu.Unlock()
	delete(loginGuardStore, key)
}

func (h *Handler) Register(w http.ResponseWriter, r *http.Request) {
	var req models.RegisterRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respondJSON(w, http.StatusBadRequest, map[string]string{"error": "неверный формат запроса"})
		return
	}

	req.Username = strings.ToLower(strings.TrimSpace(req.Username))
	req.DisplayName = strings.TrimSpace(req.DisplayName)
	req.Password = strings.TrimSpace(req.Password)

	if len(req.Username) < 3 {
		respondJSON(w, http.StatusBadRequest, map[string]string{"error": "логин должен содержать не менее 3 символов"})
		return
	}
	if req.DisplayName == "" {
		req.DisplayName = req.Username
	}
	if len(req.Password) < 6 {
		respondJSON(w, http.StatusBadRequest, map[string]string{"error": "пароль должен содержать не менее 6 символов"})
		return
	}

	user, err := h.userRepo.CreateUser(req.Username, req.DisplayName, req.Password, req.AvatarURL, req.Bio)
	if err != nil {
		respondJSON(w, http.StatusConflict, map[string]string{"error": "пользователь с таким логином уже существует"})
		return
	}

	if cleanPin := strings.TrimSpace(req.SecurityPIN); cleanPin != "" {
		if len(cleanPin) < 4 || len(cleanPin) > 8 {
			respondJSON(w, http.StatusBadRequest, map[string]string{"error": "защитный PIN-код должен быть от 4 до 8 символов"})
			return
		}
		_ = h.userRepo.SetSecurityPIN(user.ID, cleanPin)
	}

	token, err := h.userRepo.CreateSession(user.ID)
	if err != nil {
		respondJSON(w, http.StatusInternalServerError, map[string]string{"error": "ошибка создания сессии"})
		return
	}

	http.SetCookie(w, &http.Cookie{
		Name:     "session_token",
		Value:    token,
		Path:     "/",
		Expires:  time.Now().Add(30 * 24 * time.Hour),
		HttpOnly: true,
		SameSite: http.SameSiteLaxMode,
	})

	respondJSON(w, http.StatusCreated, models.AuthResponse{
		User:  *user,
		Token: token,
	})
}

func (h *Handler) Login(w http.ResponseWriter, r *http.Request) {
	var req models.LoginRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respondJSON(w, http.StatusBadRequest, map[string]string{"error": "неверный формат запроса"})
		return
	}

	req.Username = strings.ToLower(strings.TrimSpace(req.Username))
	req.Password = strings.TrimSpace(req.Password)

	// Поддержка входа по имени Итаква / ithaqua
	if req.Username == "итаква" || req.Username == "ithaqua" {
		req.Username = "itakwa"
	}

	rateKey := req.Username + "|" + strings.Split(r.RemoteAddr, ":")[0]
	if allowed, waitSecs := checkLoginRateLimit(rateKey); !allowed {
		respondJSON(w, http.StatusTooManyRequests, map[string]string{
			"error": "Слишком много неудачных попыток входа. Повторите через " + string(rune('0'+waitSecs/10)) + string(rune('0'+waitSecs%10)) + " сек.",
		})
		return
	}

	user, err := h.userRepo.Authenticate(req.Username, req.Password)
	if err != nil {
		recordLoginFailure(rateKey)
		respondJSON(w, http.StatusUnauthorized, map[string]string{"error": err.Error()})
		return
	}

	hasPIN, pinOK, err := h.userRepo.VerifySecurityPIN(user.ID, req.SecurityPIN)
	if err == nil && hasPIN {
		if strings.TrimSpace(req.SecurityPIN) == "" {
			respondJSON(w, http.StatusForbidden, map[string]interface{}{
				"error":        "Введите защитный 2FA PIN-код аккаунта",
				"requires_pin": true,
			})
			return
		}
		if !pinOK {
			recordLoginFailure(rateKey)
			respondJSON(w, http.StatusUnauthorized, map[string]interface{}{
				"error":        "Неверный защитный 2FA PIN-код",
				"requires_pin": true,
			})
			return
		}
	}
	clearLoginFailures(rateKey)

	token, err := h.userRepo.CreateSession(user.ID)
	if err != nil {
		respondJSON(w, http.StatusInternalServerError, map[string]string{"error": "ошибка создания сессии"})
		return
	}

	http.SetCookie(w, &http.Cookie{
		Name:     "session_token",
		Value:    token,
		Path:     "/",
		Expires:  time.Now().Add(30 * 24 * time.Hour),
		HttpOnly: true,
		SameSite: http.SameSiteLaxMode,
	})

	respondJSON(w, http.StatusOK, models.AuthResponse{
		User:  *user,
		Token: token,
	})
}

func (h *Handler) Logout(w http.ResponseWriter, r *http.Request) {
	if cookie, err := r.Cookie("session_token"); err == nil && cookie.Value != "" {
		_ = h.userRepo.DeleteSession(cookie.Value)
	}

	http.SetCookie(w, &http.Cookie{
		Name:     "session_token",
		Value:    "",
		Path:     "/",
		Expires:  time.Unix(0, 0),
		MaxAge:   -1,
		HttpOnly: true,
		SameSite: http.SameSiteLaxMode,
	})

	respondJSON(w, http.StatusOK, map[string]string{"status": "logged_out"})
}

func (h *Handler) Me(w http.ResponseWriter, r *http.Request) {
	user := h.getUserFromRequest(r)
	if user == nil {
		respondJSON(w, http.StatusUnauthorized, map[string]string{"error": "не авторизован"})
		return
	}
	hasPIN, _, _ := h.userRepo.VerifySecurityPIN(user.ID, "")
	respondJSON(w, http.StatusOK, map[string]interface{}{
		"user":             user,
		"has_security_pin": hasPIN,
	})
}

func (h *Handler) UpdateSecuritySettings(w http.ResponseWriter, r *http.Request) {
	user := h.getUserFromRequest(r)
	if user == nil {
		respondJSON(w, http.StatusUnauthorized, map[string]string{"error": "не авторизован"})
		return
	}
	var req struct {
		CurrentPassword string `json:"current_password"`
		NewPassword     string `json:"new_password"`
		SecurityPIN     string `json:"security_pin"`
		UpdatePIN       bool   `json:"update_pin"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respondJSON(w, http.StatusBadRequest, map[string]string{"error": "неверный формат запроса"})
		return
	}

	if strings.TrimSpace(req.NewPassword) != "" {
		if len(strings.TrimSpace(req.NewPassword)) < 6 {
			respondJSON(w, http.StatusBadRequest, map[string]string{"error": "новый пароль должен быть от 6 символов"})
			return
		}
		if err := h.userRepo.ChangePassword(user.ID, req.CurrentPassword, strings.TrimSpace(req.NewPassword)); err != nil {
			respondJSON(w, http.StatusBadRequest, map[string]string{"error": err.Error()})
			return
		}
	}

	if req.UpdatePIN {
		cleanPin := strings.TrimSpace(req.SecurityPIN)
		if cleanPin != "" && (len(cleanPin) < 4 || len(cleanPin) > 8) {
			respondJSON(w, http.StatusBadRequest, map[string]string{"error": "PIN-код должен содержать от 4 до 8 символов"})
			return
		}
		if err := h.userRepo.SetSecurityPIN(user.ID, cleanPin); err != nil {
			respondJSON(w, http.StatusInternalServerError, map[string]string{"error": "не удалось обновить PIN-код"})
			return
		}
	}

	hasPIN, _, _ := h.userRepo.VerifySecurityPIN(user.ID, "")
	respondJSON(w, http.StatusOK, map[string]interface{}{
		"status":           "ok",
		"has_security_pin": hasPIN,
	})
}

func (h *Handler) RevokeOtherSessions(w http.ResponseWriter, r *http.Request) {
	user := h.getUserFromRequest(r)
	if user == nil {
		respondJSON(w, http.StatusUnauthorized, map[string]string{"error": "не авторизован"})
		return
	}
	var token string
	if cookie, err := r.Cookie("session_token"); err == nil {
		token = cookie.Value
	}
	if err := h.userRepo.RevokeOtherSessions(user.ID, token); err != nil {
		respondJSON(w, http.StatusInternalServerError, map[string]string{"error": "ошибка сброса сессий"})
		return
	}
	respondJSON(w, http.StatusOK, map[string]string{"status": "ok"})
}
