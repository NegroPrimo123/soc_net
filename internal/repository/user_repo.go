package repository

import (
	"crypto/rand"
	"database/sql"
	"encoding/hex"
	"fmt"
	"strings"

	"social-network/internal/models"

	"golang.org/x/crypto/bcrypt"
)

type UserRepository struct {
	db *sql.DB
}

func NewUserRepository(db *sql.DB) *UserRepository {
	return &UserRepository{db: db}
}

func (r *UserRepository) DB() *sql.DB {
	return r.db
}

func (r *UserRepository) GetAll(currentUserID int) ([]models.User, error) {
	query := `
	SELECT 
		u.id, u.username, u.display_name, u.avatar_url, COALESCE(u.banner_url, ''), u.bio,
		COALESCE(u.status_text, ''), COALESCE(u.status_emoji, ''), COALESCE(u.custom_rank, ''),
		COALESCE(u.accent_color, '#00f0ff'), COALESCE(u.avatar_frame, 'default'), COALESCE(u.profile_bg_effect, 'none'),
		COALESCE(u.skills_tags, ''), COALESCE(u.social_links, ''), COALESCE(u.pinned_gift_id, 0),
		COALESCE(u.music_url, ''), COALESCE(u.music_title, ''), COALESCE(u.music_artist, ''),
		u.created_at,
		(SELECT COUNT(*) FROM posts WHERE user_id = u.id) as posts_count,
		(SELECT COUNT(*) FROM follows WHERE following_id = u.id) as followers_count,
		(SELECT COUNT(*) FROM follows WHERE follower_id = u.id) as following_count,
		(SELECT COUNT(*) FROM gifts WHERE receiver_id = u.id) as gifts_count,
		EXISTS(SELECT 1 FROM follows WHERE follower_id = $1 AND following_id = u.id) as is_following,
		COALESCE(u.experience_points, 0) as experience_points,
		COALESCE(u.account_level, 1) as account_level,
		COALESCE(u.is_vip, FALSE) as is_vip,
		u.vip_until,
		COALESCE(u.vip_theme, 'vip-gold') as vip_theme,
		COALESCE(u.vip_badge, 'crown') as vip_badge,
		COALESCE(u.vip_nickname_gradient, 'shimmer-gold') as vip_nickname_gradient,
		COALESCE(u.vip_custom_title, '') as vip_custom_title,
		COALESCE(u.vip_post_line_color, 'gold') as vip_post_line_color
	FROM users u
	ORDER BY u.id ASC
	LIMIT 50
	`
	rows, err := r.db.Query(query, currentUserID)
	if err != nil {
		return nil, fmt.Errorf("query users: %w", err)
	}
	defer rows.Close()

	var users []models.User
	for rows.Next() {
		var u models.User
		if err := rows.Scan(
			&u.ID, &u.Username, &u.DisplayName, &u.AvatarURL, &u.BannerURL, &u.Bio,
			&u.StatusText, &u.StatusEmoji, &u.CustomRank,
			&u.AccentColor, &u.AvatarFrame, &u.ProfileBgEffect,
			&u.SkillsTags, &u.SocialLinks, &u.PinnedGiftID, &u.MusicURL, &u.MusicTitle, &u.MusicArtist,
			&u.CreatedAt,
			&u.PostsCount, &u.Followers, &u.Following, &u.GiftsCount, &u.IsFollowing,
			&u.ExperiencePoints, &u.AccountLevel,
			&u.IsVIP, &u.VIPUntil, &u.VIPTheme, &u.VIPBadge, &u.VIPNicknameGradient, &u.VIPCustomTitle, &u.VIPPostLineColor,
		); err != nil {
			return nil, fmt.Errorf("scan user: %w", err)
		}
		u.LevelTitle = models.CalculateLevel(u.ExperiencePoints).Title
		users = append(users, u)
	}
	return users, nil
}

func (r *UserRepository) Search(currentUserID int, search string) ([]models.User, error) {
	query := `
	SELECT 
		u.id, u.username, u.display_name, u.avatar_url, COALESCE(u.banner_url, ''), u.bio,
		COALESCE(u.status_text, ''), COALESCE(u.status_emoji, ''), COALESCE(u.custom_rank, ''),
		COALESCE(u.accent_color, '#00f0ff'), COALESCE(u.avatar_frame, 'default'), COALESCE(u.profile_bg_effect, 'none'),
		COALESCE(u.skills_tags, ''), COALESCE(u.social_links, ''), COALESCE(u.pinned_gift_id, 0),
		COALESCE(u.music_url, ''), COALESCE(u.music_title, ''), COALESCE(u.music_artist, ''),
		u.created_at,
		(SELECT COUNT(*) FROM posts WHERE user_id = u.id) as posts_count,
		(SELECT COUNT(*) FROM follows WHERE following_id = u.id) as followers_count,
		(SELECT COUNT(*) FROM follows WHERE follower_id = u.id) as following_count,
		(SELECT COUNT(*) FROM gifts WHERE receiver_id = u.id) as gifts_count,
		EXISTS(SELECT 1 FROM follows WHERE follower_id = $1 AND following_id = u.id) as is_following,
		COALESCE(u.experience_points, 0) as experience_points,
		COALESCE(u.account_level, 1) as account_level,
		COALESCE(u.is_vip, FALSE) as is_vip,
		u.vip_until,
		COALESCE(u.vip_theme, 'vip-gold') as vip_theme,
		COALESCE(u.vip_badge, 'crown') as vip_badge,
		COALESCE(u.vip_nickname_gradient, 'shimmer-gold') as vip_nickname_gradient,
		COALESCE(u.vip_custom_title, '') as vip_custom_title,
		COALESCE(u.vip_post_line_color, 'gold') as vip_post_line_color
	FROM users u
	WHERE LOWER(u.username) LIKE LOWER($2) OR LOWER(u.display_name) LIKE LOWER($2)
	ORDER BY u.id ASC
	LIMIT 20
	`
	rows, err := r.db.Query(query, currentUserID, "%"+search+"%")
	if err != nil {
		return nil, fmt.Errorf("search users: %w", err)
	}
	defer rows.Close()

	var users []models.User
	for rows.Next() {
		var u models.User
		if err := rows.Scan(
			&u.ID, &u.Username, &u.DisplayName, &u.AvatarURL, &u.BannerURL, &u.Bio,
			&u.StatusText, &u.StatusEmoji, &u.CustomRank,
			&u.AccentColor, &u.AvatarFrame, &u.ProfileBgEffect,
			&u.SkillsTags, &u.SocialLinks, &u.PinnedGiftID, &u.MusicURL, &u.MusicTitle, &u.MusicArtist,
			&u.CreatedAt,
			&u.PostsCount, &u.Followers, &u.Following, &u.GiftsCount, &u.IsFollowing,
			&u.ExperiencePoints, &u.AccountLevel,
			&u.IsVIP, &u.VIPUntil, &u.VIPTheme, &u.VIPBadge, &u.VIPNicknameGradient, &u.VIPCustomTitle, &u.VIPPostLineColor,
		); err != nil {
			return nil, fmt.Errorf("scan user: %w", err)
		}
		u.LevelTitle = models.CalculateLevel(u.ExperiencePoints).Title
		users = append(users, u)
	}
	return users, nil
}

func (r *UserRepository) GetByID(id int, currentUserID int) (*models.User, error) {
	query := `
	SELECT 
		u.id, u.username, u.display_name, u.avatar_url, COALESCE(u.banner_url, ''), u.bio,
		COALESCE(u.status_text, ''), COALESCE(u.status_emoji, ''), COALESCE(u.custom_rank, ''),
		COALESCE(u.accent_color, '#00f0ff'), COALESCE(u.avatar_frame, 'default'), COALESCE(u.profile_bg_effect, 'none'),
		COALESCE(u.skills_tags, ''), COALESCE(u.social_links, ''), COALESCE(u.pinned_gift_id, 0),
		COALESCE(u.music_url, ''), COALESCE(u.music_title, ''), COALESCE(u.music_artist, ''),
		u.created_at,
		(SELECT COUNT(*) FROM posts WHERE user_id = u.id) as posts_count,
		(SELECT COUNT(*) FROM follows WHERE following_id = u.id) as followers_count,
		(SELECT COUNT(*) FROM follows WHERE follower_id = u.id) as following_count,
		(SELECT COUNT(*) FROM gifts WHERE receiver_id = u.id) as gifts_count,
		EXISTS(SELECT 1 FROM follows WHERE follower_id = $1 AND following_id = u.id) as is_following,
		COALESCE(u.experience_points, 0) as experience_points,
		COALESCE(u.account_level, 1) as account_level,
		COALESCE(u.is_vip, FALSE) as is_vip,
		u.vip_until,
		COALESCE(u.vip_theme, 'vip-gold') as vip_theme,
		COALESCE(u.vip_badge, 'crown') as vip_badge,
		COALESCE(u.vip_nickname_gradient, 'shimmer-gold') as vip_nickname_gradient,
		COALESCE(u.vip_custom_title, '') as vip_custom_title,
		COALESCE(u.vip_post_line_color, 'gold') as vip_post_line_color
	FROM users u
	WHERE u.id = $2
	`
	var u models.User
	err := r.db.QueryRow(query, currentUserID, id).Scan(
		&u.ID, &u.Username, &u.DisplayName, &u.AvatarURL, &u.BannerURL, &u.Bio,
		&u.StatusText, &u.StatusEmoji, &u.CustomRank,
		&u.AccentColor, &u.AvatarFrame, &u.ProfileBgEffect,
		&u.SkillsTags, &u.SocialLinks, &u.PinnedGiftID, &u.MusicURL, &u.MusicTitle, &u.MusicArtist,
		&u.CreatedAt,
		&u.PostsCount, &u.Followers, &u.Following, &u.GiftsCount, &u.IsFollowing,
		&u.ExperiencePoints, &u.AccountLevel,
		&u.IsVIP, &u.VIPUntil, &u.VIPTheme, &u.VIPBadge, &u.VIPNicknameGradient, &u.VIPCustomTitle, &u.VIPPostLineColor,
	)
	if err == sql.ErrNoRows {
		return nil, nil
	}
	if err != nil {
		return nil, fmt.Errorf("get user by id: %w", err)
	}
	u.LevelTitle = models.CalculateLevel(u.ExperiencePoints).Title
	return &u, nil
}

func (r *UserRepository) UpdateProfile(userID int, req models.UpdateProfileRequest) (*models.User, error) {
	if req.AccentColor == "" {
		req.AccentColor = "#00f0ff"
	}
	if req.AvatarFrame == "" {
		req.AvatarFrame = "default"
	}
	if req.ProfileBgEffect == "" {
		req.ProfileBgEffect = "none"
	}
	if req.VIPTheme == "" {
		req.VIPTheme = "none"
	}
	if req.VIPBadge == "" {
		req.VIPBadge = "none"
	}
	if req.VIPNicknameGradient == "" {
		req.VIPNicknameGradient = "none"
	}

	if req.VIPPostLineColor == "" {
		req.VIPPostLineColor = "gold"
	}

	query := `
	UPDATE users
	SET display_name = $1, bio = $2, avatar_url = $3, banner_url = $4,
	    status_text = $5, status_emoji = $6, custom_rank = $7,
	    accent_color = $8, avatar_frame = $9, profile_bg_effect = $10,
	    skills_tags = $11, social_links = $12, pinned_gift_id = $13,
	    music_url = $14, music_title = $15, music_artist = $16,
	    vip_theme = CASE WHEN is_vip THEN $17 ELSE vip_theme END,
	    vip_badge = CASE WHEN is_vip THEN $18 ELSE vip_badge END,
	    vip_nickname_gradient = CASE WHEN is_vip THEN $19 ELSE vip_nickname_gradient END,
	    vip_custom_title = CASE WHEN is_vip THEN $20 ELSE vip_custom_title END,
	    vip_post_line_color = CASE WHEN is_vip THEN $21 ELSE vip_post_line_color END
	WHERE id = $22
	`
	_, err := r.db.Exec(query,
		req.DisplayName, req.Bio, req.AvatarURL, req.BannerURL,
		req.StatusText, req.StatusEmoji, req.CustomRank,
		req.AccentColor, req.AvatarFrame, req.ProfileBgEffect,
		req.SkillsTags, req.SocialLinks, req.PinnedGiftID,
		req.MusicURL, req.MusicTitle, req.MusicArtist,
		req.VIPTheme, req.VIPBadge, req.VIPNicknameGradient, req.VIPCustomTitle, req.VIPPostLineColor,
		userID,
	)
	if err != nil {
		return nil, fmt.Errorf("update profile: %w", err)
	}
	if strings.TrimSpace(req.AvatarURL) != "" {
		_ = r.RecordAvatarIfChanged(userID, strings.TrimSpace(req.AvatarURL))
	}
	return r.GetByID(userID, userID)
}

func (r *UserRepository) BuyVIP(userID int, amount float64, days int) (*models.User, error) {
	if days <= 0 {
		days = 30
	}
	if amount <= 0 {
		amount = 500.00
	}

	tx, err := r.db.Begin()
	if err != nil {
		return nil, err
	}
	defer tx.Rollback()

	_, err = tx.Exec(`
		INSERT INTO vip_purchases (user_id, amount, currency, duration_days)
		VALUES ($1, $2, 'RUB', $3)
	`, userID, amount, days)
	if err != nil {
		return nil, fmt.Errorf("record vip purchase: %w", err)
	}

	_, err = tx.Exec(`
		UPDATE users
		SET is_vip = TRUE,
		    vip_until = CASE 
		        WHEN vip_until IS NOT NULL AND vip_until > NOW() THEN vip_until + ($1 || ' days')::INTERVAL
		        ELSE NOW() + ($1 || ' days')::INTERVAL
		    END
		WHERE id = $2
	`, days, userID)
	if err != nil {
		return nil, fmt.Errorf("update user vip status: %w", err)
	}

	if err := tx.Commit(); err != nil {
		return nil, err
	}

	return r.GetByID(userID, userID)
}

func (r *UserRepository) GetFollowers(userID, currentUserID int) ([]models.User, error) {
	query := `
	SELECT 
		u.id, u.username, u.display_name, u.avatar_url, COALESCE(u.banner_url, ''), u.bio,
		COALESCE(u.status_text, ''), COALESCE(u.status_emoji, ''), COALESCE(u.custom_rank, ''),
		COALESCE(u.accent_color, '#00f0ff'), COALESCE(u.avatar_frame, 'default'), COALESCE(u.profile_bg_effect, 'none'),
		COALESCE(u.skills_tags, ''), COALESCE(u.social_links, ''), COALESCE(u.pinned_gift_id, 0),
		COALESCE(u.music_url, ''), COALESCE(u.music_title, ''), COALESCE(u.music_artist, ''),
		u.created_at,
		(SELECT COUNT(*) FROM posts WHERE user_id = u.id) as posts_count,
		(SELECT COUNT(*) FROM follows WHERE following_id = u.id) as followers_count,
		(SELECT COUNT(*) FROM follows WHERE follower_id = u.id) as following_count,
		(SELECT COUNT(*) FROM gifts WHERE receiver_id = u.id) as gifts_count,
		EXISTS(SELECT 1 FROM follows WHERE follower_id = $1 AND following_id = u.id) as is_following,
		COALESCE(u.experience_points, 0) as experience_points,
		COALESCE(u.account_level, 1) as account_level,
		COALESCE(u.is_vip, FALSE) as is_vip,
		u.vip_until,
		COALESCE(u.vip_theme, 'vip-gold') as vip_theme,
		COALESCE(u.vip_badge, 'crown') as vip_badge,
		COALESCE(u.vip_nickname_gradient, 'shimmer-gold') as vip_nickname_gradient,
		COALESCE(u.vip_custom_title, '') as vip_custom_title,
		COALESCE(u.vip_post_line_color, 'gold') as vip_post_line_color
	FROM follows f
	JOIN users u ON u.id = f.follower_id
	WHERE f.following_id = $2
	ORDER BY f.created_at DESC
	`
	rows, err := r.db.Query(query, currentUserID, userID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var users []models.User
	for rows.Next() {
		var u models.User
		if err := rows.Scan(
			&u.ID, &u.Username, &u.DisplayName, &u.AvatarURL, &u.BannerURL, &u.Bio,
			&u.StatusText, &u.StatusEmoji, &u.CustomRank,
			&u.AccentColor, &u.AvatarFrame, &u.ProfileBgEffect,
			&u.SkillsTags, &u.SocialLinks, &u.PinnedGiftID, &u.MusicURL, &u.MusicTitle, &u.MusicArtist,
			&u.CreatedAt,
			&u.PostsCount, &u.Followers, &u.Following, &u.GiftsCount, &u.IsFollowing,
			&u.ExperiencePoints, &u.AccountLevel,
			&u.IsVIP, &u.VIPUntil, &u.VIPTheme, &u.VIPBadge, &u.VIPNicknameGradient, &u.VIPCustomTitle, &u.VIPPostLineColor,
		); err != nil {
			return nil, err
		}
		u.LevelTitle = models.CalculateLevel(u.ExperiencePoints).Title
		users = append(users, u)
	}
	return users, nil
}

func (r *UserRepository) GetFollowing(userID, currentUserID int) ([]models.User, error) {
	query := `
	SELECT 
		u.id, u.username, u.display_name, u.avatar_url, COALESCE(u.banner_url, ''), u.bio,
		COALESCE(u.status_text, ''), COALESCE(u.status_emoji, ''), COALESCE(u.custom_rank, ''),
		COALESCE(u.accent_color, '#00f0ff'), COALESCE(u.avatar_frame, 'default'), COALESCE(u.profile_bg_effect, 'none'),
		COALESCE(u.skills_tags, ''), COALESCE(u.social_links, ''), COALESCE(u.pinned_gift_id, 0),
		COALESCE(u.music_url, ''), COALESCE(u.music_title, ''), COALESCE(u.music_artist, ''),
		u.created_at,
		(SELECT COUNT(*) FROM posts WHERE user_id = u.id) as posts_count,
		(SELECT COUNT(*) FROM follows WHERE following_id = u.id) as followers_count,
		(SELECT COUNT(*) FROM follows WHERE follower_id = u.id) as following_count,
		(SELECT COUNT(*) FROM gifts WHERE receiver_id = u.id) as gifts_count,
		EXISTS(SELECT 1 FROM follows WHERE follower_id = $1 AND following_id = u.id) as is_following,
		COALESCE(u.experience_points, 0) as experience_points,
		COALESCE(u.account_level, 1) as account_level,
		COALESCE(u.is_vip, FALSE) as is_vip,
		u.vip_until,
		COALESCE(u.vip_theme, 'vip-gold') as vip_theme,
		COALESCE(u.vip_badge, 'crown') as vip_badge,
		COALESCE(u.vip_nickname_gradient, 'shimmer-gold') as vip_nickname_gradient,
		COALESCE(u.vip_custom_title, '') as vip_custom_title,
		COALESCE(u.vip_post_line_color, 'gold') as vip_post_line_color
	FROM follows f
	JOIN users u ON u.id = f.following_id
	WHERE f.follower_id = $2
	ORDER BY f.created_at DESC
	`
	rows, err := r.db.Query(query, currentUserID, userID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var users []models.User
	for rows.Next() {
		var u models.User
		if err := rows.Scan(
			&u.ID, &u.Username, &u.DisplayName, &u.AvatarURL, &u.BannerURL, &u.Bio,
			&u.StatusText, &u.StatusEmoji, &u.CustomRank,
			&u.AccentColor, &u.AvatarFrame, &u.ProfileBgEffect,
			&u.SkillsTags, &u.SocialLinks, &u.PinnedGiftID, &u.MusicURL, &u.MusicTitle, &u.MusicArtist,
			&u.CreatedAt,
			&u.PostsCount, &u.Followers, &u.Following, &u.GiftsCount, &u.IsFollowing,
			&u.ExperiencePoints, &u.AccountLevel,
			&u.IsVIP, &u.VIPUntil, &u.VIPTheme, &u.VIPBadge, &u.VIPNicknameGradient, &u.VIPCustomTitle, &u.VIPPostLineColor,
		); err != nil {
			return nil, err
		}
		u.LevelTitle = models.CalculateLevel(u.ExperiencePoints).Title
		users = append(users, u)
	}
	return users, nil
}

func (r *UserRepository) ToggleFollow(followerID, followingID int) (bool, error) {
	if followerID == followingID {
		return false, fmt.Errorf("users cannot follow themselves")
	}

	var exists bool
	err := r.db.QueryRow(
		"SELECT EXISTS(SELECT 1 FROM follows WHERE follower_id = $1 AND following_id = $2)",
		followerID, followingID,
	).Scan(&exists)
	if err != nil {
		return false, err
	}

	if exists {
		_, err := r.db.Exec("DELETE FROM follows WHERE follower_id = $1 AND following_id = $2", followerID, followingID)
		return false, err
	} else {
		_, err := r.db.Exec("INSERT INTO follows (follower_id, following_id) VALUES ($1, $2)", followerID, followingID)
		return true, err
	}
}

func (r *UserRepository) CreateUser(username, displayName, password, avatarURL, bio string) (*models.User, error) {
	hash, err := bcrypt.GenerateFromPassword([]byte(password), bcrypt.DefaultCost)
	if err != nil {
		return nil, fmt.Errorf("hash password: %w", err)
	}

	if avatarURL == "" {
		switch strings.ToLower(username) {
		case "oleg":
			avatarURL = "/static/avatars/oleg.svg"
		case "alex":
			avatarURL = "/static/avatars/alex.svg"
		case "sophia":
			avatarURL = "/static/avatars/sophia.svg"
		default:
			avatarURL = "/static/avatars/default.svg"
		}
	}

	query := `
	INSERT INTO users (username, display_name, password_hash, avatar_url, bio)
	VALUES ($1, $2, $3, $4, $5)
	RETURNING id, username, display_name, avatar_url, bio, created_at
	`
	var u models.User
	err = r.db.QueryRow(query, username, displayName, string(hash), avatarURL, bio).Scan(
		&u.ID, &u.Username, &u.DisplayName, &u.AvatarURL, &u.Bio, &u.CreatedAt,
	)
	if err != nil {
		return nil, fmt.Errorf("create user: %w", err)
	}
	return &u, nil
}

func (r *UserRepository) Authenticate(username, password string) (*models.User, error) {
	query := `
	SELECT id, username, display_name, password_hash, avatar_url, bio, created_at
	FROM users
	WHERE LOWER(username) = LOWER($1) OR (LOWER($1) IN ('итаква', 'ithaqua', 'itakwa') AND LOWER(username) = 'itakwa')
	`
	var u models.User
	var passwordHash string
	err := r.db.QueryRow(query, username).Scan(
		&u.ID, &u.Username, &u.DisplayName, &passwordHash, &u.AvatarURL, &u.Bio, &u.CreatedAt,
	)
	if err == sql.ErrNoRows {
		return nil, fmt.Errorf("пользователь с таким логином не найден")
	}
	if err != nil {
		return nil, err
	}

	if err := bcrypt.CompareHashAndPassword([]byte(passwordHash), []byte(password)); err != nil {
		return nil, fmt.Errorf("неверный пароль")
	}

	return &u, nil
}

func (r *UserRepository) GetByUsername(username string) (*models.User, error) {
	query := `
	SELECT id, username, display_name, avatar_url, bio, created_at
	FROM users
	WHERE LOWER(username) = LOWER($1)
	`
	var u models.User
	err := r.db.QueryRow(query, username).Scan(
		&u.ID, &u.Username, &u.DisplayName, &u.AvatarURL, &u.Bio, &u.CreatedAt,
	)
	if err != nil {
		return nil, err
	}
	return &u, nil
}

func (r *UserRepository) CreateSession(userID int) (string, error) {
	b := make([]byte, 32)
	if _, err := rand.Read(b); err != nil {
		return "", err
	}
	token := hex.EncodeToString(b)

	query := `INSERT INTO sessions (token, user_id, expires_at) VALUES ($1, $2, NOW() + INTERVAL '30 days')`
	_, err := r.db.Exec(query, token, userID)
	if err != nil {
		return "", fmt.Errorf("create session: %w", err)
	}
	return token, nil
}

func (r *UserRepository) GetUserBySession(token string) (*models.User, error) {
	if token == "" {
		return nil, nil
	}

	query := `
	SELECT 
		u.id, u.username, u.display_name, u.avatar_url, COALESCE(u.banner_url, ''), u.bio,
		COALESCE(u.status_text, ''), COALESCE(u.status_emoji, ''), COALESCE(u.custom_rank, ''),
		COALESCE(u.accent_color, '#00f0ff'), COALESCE(u.avatar_frame, 'default'), COALESCE(u.profile_bg_effect, 'none'),
		COALESCE(u.skills_tags, ''), COALESCE(u.social_links, ''), COALESCE(u.pinned_gift_id, 0),
		COALESCE(u.music_url, ''), COALESCE(u.music_title, ''), COALESCE(u.music_artist, ''),
		u.created_at,
		(SELECT COUNT(*) FROM posts WHERE user_id = u.id) as posts_count,
		(SELECT COUNT(*) FROM follows WHERE following_id = u.id) as followers_count,
		(SELECT COUNT(*) FROM follows WHERE follower_id = u.id) as following_count,
		(SELECT COUNT(*) FROM gifts WHERE receiver_id = u.id) as gifts_count,
		COALESCE(u.experience_points, 0) as experience_points,
		COALESCE(u.account_level, 1) as account_level,
		COALESCE(u.is_vip, FALSE) as is_vip,
		u.vip_until,
		COALESCE(u.vip_theme, 'vip-gold') as vip_theme,
		COALESCE(u.vip_badge, 'crown') as vip_badge,
		COALESCE(u.vip_nickname_gradient, 'shimmer-gold') as vip_nickname_gradient,
		COALESCE(u.vip_custom_title, '') as vip_custom_title,
		COALESCE(u.vip_post_line_color, 'gold') as vip_post_line_color
	FROM sessions s
	JOIN users u ON u.id = s.user_id
	WHERE s.token = $1 AND s.expires_at > NOW()
	`
	var u models.User
	err := r.db.QueryRow(query, token).Scan(
		&u.ID, &u.Username, &u.DisplayName, &u.AvatarURL, &u.BannerURL, &u.Bio,
		&u.StatusText, &u.StatusEmoji, &u.CustomRank,
		&u.AccentColor, &u.AvatarFrame, &u.ProfileBgEffect,
		&u.SkillsTags, &u.SocialLinks, &u.PinnedGiftID, &u.MusicURL, &u.MusicTitle, &u.MusicArtist,
		&u.CreatedAt,
		&u.PostsCount, &u.Followers, &u.Following, &u.GiftsCount,
		&u.ExperiencePoints, &u.AccountLevel,
		&u.IsVIP, &u.VIPUntil, &u.VIPTheme, &u.VIPBadge, &u.VIPNicknameGradient, &u.VIPCustomTitle, &u.VIPPostLineColor,
	)
	if err == sql.ErrNoRows {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}
	u.LevelTitle = models.CalculateLevel(u.ExperiencePoints).Title
	return &u, nil
}

func (r *UserRepository) DeleteSession(token string) error {
	_, err := r.db.Exec("DELETE FROM sessions WHERE token = $1", token)
	return err
}

func (r *UserRepository) GetUserMusic(userID int) ([]models.UserMusic, error) {
	query := `
	SELECT id, user_id, url, title, COALESCE(artist, ''), COALESCE(position, 0), created_at
	FROM user_music
	WHERE user_id = $1
	ORDER BY position ASC, id DESC
	`
	rows, err := r.db.Query(query, userID)
	if err != nil {
		return nil, fmt.Errorf("get user music: %w", err)
	}
	defer rows.Close()

	var tracks []models.UserMusic
	for rows.Next() {
		var m models.UserMusic
		if err := rows.Scan(&m.ID, &m.UserID, &m.URL, &m.Title, &m.Artist, &m.Position, &m.CreatedAt); err != nil {
			return nil, err
		}
		tracks = append(tracks, m)
	}
	if tracks == nil {
		tracks = []models.UserMusic{}
	}
	return tracks, nil
}

func (r *UserRepository) AddUserMusic(userID int, url, title, artist string) (*models.UserMusic, error) {
	// Сдвигаем текущие позиции существующих треков
	_, _ = r.db.Exec("UPDATE user_music SET position = position + 1 WHERE user_id = $1", userID)

	query := `
	INSERT INTO user_music (user_id, url, title, artist, position)
	VALUES ($1, $2, $3, $4, 0)
	RETURNING id, user_id, url, title, artist, position, created_at
	`
	var m models.UserMusic
	err := r.db.QueryRow(query, userID, url, title, artist).Scan(
		&m.ID, &m.UserID, &m.URL, &m.Title, &m.Artist, &m.Position, &m.CreatedAt,
	)
	if err != nil {
		return nil, fmt.Errorf("add user music: %w", err)
	}

	// Новый трек на позиции 0 становится лицевым
	_, _ = r.db.Exec(`
	UPDATE users SET music_url = $1, music_title = $2, music_artist = $3
	WHERE id = $4
	`, url, title, artist, userID)

	return &m, nil
}

func (r *UserRepository) ReorderUserMusic(userID int, trackIDs []int) ([]models.UserMusic, error) {
	if len(trackIDs) == 0 {
		return r.GetUserMusic(userID)
	}

	tx, err := r.db.Begin()
	if err != nil {
		return nil, err
	}
	defer tx.Rollback()

	for pos, id := range trackIDs {
		_, err := tx.Exec("UPDATE user_music SET position = $1 WHERE id = $2 AND user_id = $3", pos, id, userID)
		if err != nil {
			return nil, err
		}
	}

	// Первый трек (trackIDs[0]) теперь лицевой трек профиля
	var frontURL, frontTitle, frontArtist string
	err = tx.QueryRow(`
		SELECT url, title, COALESCE(artist, '')
		FROM user_music
		WHERE id = $1 AND user_id = $2
	`, trackIDs[0], userID).Scan(&frontURL, &frontTitle, &frontArtist)
	if err == nil {
		_, _ = tx.Exec(`
			UPDATE users SET music_url = $1, music_title = $2, music_artist = $3 WHERE id = $4
		`, frontURL, frontTitle, frontArtist, userID)
	}

	if err := tx.Commit(); err != nil {
		return nil, err
	}

	return r.GetUserMusic(userID)
}

func (r *UserRepository) DeleteUserMusic(musicID, userID int) error {
	_, err := r.db.Exec("DELETE FROM user_music WHERE id = $1 AND user_id = $2", musicID, userID)
	if err != nil {
		return fmt.Errorf("delete user music: %w", err)
	}

	// Обновляем лицевой трек на верхний оставшийся (position ASC, id DESC)
	var latest models.UserMusic
	err = r.db.QueryRow(`
	SELECT url, title, COALESCE(artist, '')
	FROM user_music
	WHERE user_id = $1
	ORDER BY position ASC, id DESC
	LIMIT 1
	`, userID).Scan(&latest.URL, &latest.Title, &latest.Artist)

	if err == sql.ErrNoRows {
		// Больше нет треков
		_, _ = r.db.Exec("UPDATE users SET music_url = '', music_title = '', music_artist = '' WHERE id = $1", userID)
	} else if err == nil {
		_, _ = r.db.Exec("UPDATE users SET music_url = $1, music_title = $2, music_artist = $3 WHERE id = $4",
			latest.URL, latest.Title, latest.Artist, userID)
	}

	return nil
}

// SetSecurityPIN sets or clears a bcrypt-hashed 2FA security PIN for the user.
func (r *UserRepository) SetSecurityPIN(userID int, pin string) error {
	clean := strings.TrimSpace(pin)
	if clean == "" {
		_, err := r.db.Exec("UPDATE users SET security_pin = '' WHERE id = $1", userID)
		return err
	}
	hash, err := bcrypt.GenerateFromPassword([]byte(clean), bcrypt.DefaultCost)
	if err != nil {
		return err
	}
	_, err = r.db.Exec("UPDATE users SET security_pin = $1 WHERE id = $2", string(hash), userID)
	return err
}

// VerifySecurityPIN checks whether a user has a 2FA PIN enabled and validates the candidate PIN.
func (r *UserRepository) VerifySecurityPIN(userID int, pin string) (bool, bool, error) {
	var stored string
	err := r.db.QueryRow("SELECT COALESCE(security_pin, '') FROM users WHERE id = $1", userID).Scan(&stored)
	if err != nil {
		return false, false, err
	}
	if stored == "" {
		return false, true, nil
	}
	if strings.TrimSpace(pin) == "" {
		return true, false, nil
	}
	err = bcrypt.CompareHashAndPassword([]byte(stored), []byte(strings.TrimSpace(pin)))
	return true, err == nil, nil
}

// ChangePassword verifies currentPassword and updates password_hash to newPassword.
func (r *UserRepository) ChangePassword(userID int, currentPassword, newPassword string) error {
	var hash string
	err := r.db.QueryRow("SELECT password_hash FROM users WHERE id = $1", userID).Scan(&hash)
	if err != nil {
		return fmt.Errorf("пользователь не найден")
	}
	if err := bcrypt.CompareHashAndPassword([]byte(hash), []byte(currentPassword)); err != nil {
		return fmt.Errorf("неверный текущий пароль")
	}
	newHash, err := bcrypt.GenerateFromPassword([]byte(newPassword), bcrypt.DefaultCost)
	if err != nil {
		return err
	}
	_, err = r.db.Exec("UPDATE users SET password_hash = $1 WHERE id = $2", string(newHash), userID)
	return err
}

// RevokeOtherSessions deletes all sessions for userID except the currentToken.
func (r *UserRepository) RevokeOtherSessions(userID int, currentToken string) error {
	_, err := r.db.Exec("DELETE FROM sessions WHERE user_id = $1 AND token != $2", userID, currentToken)
	return err
}

// RecordAvatarIfChanged inserts avatarURL into user_avatars if it differs from the latest entry.
func (r *UserRepository) RecordAvatarIfChanged(userID int, avatarURL string) error {
	clean := strings.TrimSpace(avatarURL)
	if clean == "" {
		return nil
	}
	var latest string
	err := r.db.QueryRow("SELECT avatar_url FROM user_avatars WHERE user_id = $1 ORDER BY created_at DESC, id DESC LIMIT 1", userID).Scan(&latest)
	if err == nil && latest == clean {
		return nil
	}
	_, err = r.db.Exec("INSERT INTO user_avatars (user_id, avatar_url) VALUES ($1, $2)", userID, clean)
	return err
}

// AddUserAvatar pushes a new avatar to #1 (previous #1 becomes #2) and updates users.avatar_url.
func (r *UserRepository) AddUserAvatar(userID int, avatarURL string) ([]models.UserAvatar, error) {
	clean := strings.TrimSpace(avatarURL)
	if clean == "" {
		return nil, fmt.Errorf("пустой URL аватарки")
	}
	if _, err := r.db.Exec("INSERT INTO user_avatars (user_id, avatar_url) VALUES ($1, $2)", userID, clean); err != nil {
		return nil, err
	}
	if _, err := r.db.Exec("UPDATE users SET avatar_url = $1 WHERE id = $2", clean, userID); err != nil {
		return nil, err
	}
	return r.GetUserAvatars(userID)
}

// GetUserAvatars returns all avatars for userID ordered newest-first (#1 = current, #2 = previous, ...).
func (r *UserRepository) GetUserAvatars(userID int) ([]models.UserAvatar, error) {
	rows, err := r.db.Query(`
		SELECT id, user_id, avatar_url, created_at
		FROM user_avatars
		WHERE user_id = $1
		ORDER BY created_at DESC, id DESC
	`, userID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var list []models.UserAvatar
	for rows.Next() {
		var a models.UserAvatar
		if err := rows.Scan(&a.ID, &a.UserID, &a.AvatarURL, &a.CreatedAt); err != nil {
			return nil, err
		}
		list = append(list, a)
	}
	if list == nil {
		list = []models.UserAvatar{}
	}
	return list, nil
}

// DeleteUserAvatar removes an avatar from history and promotes the next latest avatar (or default).
func (r *UserRepository) DeleteUserAvatar(avatarID, userID int) (string, []models.UserAvatar, error) {
	res, err := r.db.Exec("DELETE FROM user_avatars WHERE id = $1 AND user_id = $2", avatarID, userID)
	if err != nil {
		return "", nil, err
	}
	affected, _ := res.RowsAffected()
	if affected == 0 {
		return "", nil, fmt.Errorf("аватарка не найдена")
	}

	var nextURL string
	err = r.db.QueryRow("SELECT avatar_url FROM user_avatars WHERE user_id = $1 ORDER BY created_at DESC, id DESC LIMIT 1", userID).Scan(&nextURL)
	if err == sql.ErrNoRows || strings.TrimSpace(nextURL) == "" {
		nextURL = "/static/avatars/default.svg"
	}
	_, _ = r.db.Exec("UPDATE users SET avatar_url = $1 WHERE id = $2", nextURL, userID)

	list, err := r.GetUserAvatars(userID)
	return nextURL, list, err
}
