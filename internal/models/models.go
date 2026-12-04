package models

import (
	"strings"
	"time"
)

type User struct {
	ID int `json:"id"`

	Username string `json:"username"`

	DisplayName string `json:"display_name"`

	AvatarURL string `json:"avatar_url"`

	BannerURL string `json:"banner_url,omitempty"`

	Bio string `json:"bio"`

	StatusText string `json:"status_text"`

	StatusEmoji string `json:"status_emoji"`

	CustomRank string `json:"custom_rank"`

	AccentColor string `json:"accent_color"`

	AvatarFrame string `json:"avatar_frame"`

	ProfileBgEffect string `json:"profile_bg_effect"`

	SkillsTags string `json:"skills_tags"`

	SocialLinks string `json:"social_links"`

	PinnedGiftID int    `json:"pinned_gift_id"`
	MusicURL     string `json:"music_url,omitempty"`
	MusicTitle   string `json:"music_title,omitempty"`
	MusicArtist  string `json:"music_artist,omitempty"`

	CreatedAt time.Time `json:"created_at"`

	PostsCount int `json:"posts_count"`

	Followers int `json:"followers_count"`

	Following int `json:"following_count"`

	GiftsCount int `json:"gifts_count"`

	IsFollowing bool `json:"is_following,omitempty"`

	ExperiencePoints int    `json:"experience_points"`
	AccountLevel     int    `json:"account_level"`
	LevelTitle       string `json:"level_title,omitempty"`

	IsVIP               bool       `json:"is_vip"`
	VIPUntil            *time.Time `json:"vip_until,omitempty"`
	VIPTheme            string     `json:"vip_theme"`
	VIPBadge            string     `json:"vip_badge"`
	VIPNicknameGradient string     `json:"vip_nickname_gradient"`
	VIPCustomTitle      string     `json:"vip_custom_title"`
	VIPPostLineColor    string     `json:"vip_post_line_color"`
}

type Gift struct {
	ID int `json:"id"`

	SenderID *int `json:"sender_id,omitempty"`

	ReceiverID int `json:"receiver_id"`

	GiftType string `json:"gift_type"`

	Message string `json:"message"`

	IsAnonymous bool `json:"is_anonymous"`

	IsHidden bool `json:"is_hidden"`

	CreatedAt time.Time `json:"created_at"`

	Sender *User `json:"sender,omitempty"`
}

type SendGiftRequest struct {
	SenderID int `json:"sender_id"`

	ReceiverID int `json:"receiver_id"`

	GiftType string `json:"gift_type"`

	Message string `json:"message"`

	IsAnonymous bool `json:"is_anonymous"`
}

type MessageReaction struct {
	Emoji       string   `json:"emoji"`
	Count       int      `json:"count"`
	UserReacted bool     `json:"user_reacted"`
	Users       []string `json:"users,omitempty"`
}

type ToggleReactionRequest struct {
	Emoji string `json:"emoji"`
}

type Message struct {
	ID                 int               `json:"id"`
	SenderID           int               `json:"sender_id"`
	ReceiverID         int               `json:"receiver_id"`
	Content            string            `json:"content"`
	IsRead             bool              `json:"is_read"`
	IsEdited           bool              `json:"is_edited"`
	DeletedForSender   bool              `json:"deleted_for_sender,omitempty"`
	DeletedForReceiver bool              `json:"deleted_for_receiver,omitempty"`
	CreatedAt          time.Time         `json:"created_at"`
	UpdatedAt          time.Time         `json:"updated_at,omitempty"`
	Sender             *User             `json:"sender,omitempty"`
	Receiver           *User             `json:"receiver,omitempty"`
	AudioURL           string            `json:"audio_url,omitempty"`
	AudioTitle         string            `json:"audio_title,omitempty"`
	AudioArtist        string            `json:"audio_artist,omitempty"`
	ChannelID          *int              `json:"channel_id,omitempty"`
	IsFromChannel      bool              `json:"is_from_channel"`
	Channel            *Channel          `json:"channel,omitempty"`
	PollID             *int              `json:"poll_id,omitempty"`
	Poll               *Poll             `json:"poll,omitempty"`
	Reactions          []MessageReaction `json:"reactions,omitempty"`

	// Сквозное шифрование (E2EE)
	IsEncrypted    bool   `json:"is_encrypted"`
	Ciphertext     string `json:"ciphertext,omitempty"`
	Nonce          string `json:"nonce,omitempty"`
	SenderPubKey   string `json:"sender_pubkey,omitempty"`
	ReceiverPubKey string `json:"receiver_pubkey,omitempty"`
	KeyFingerprint string `json:"key_fingerprint,omitempty"`

	// Временные, скрытые и отложенные сообщения
	ScheduledAt         *time.Time `json:"scheduled_at,omitempty"`
	IsHidden            bool       `json:"is_hidden"`
	HiddenHint          string     `json:"hidden_hint,omitempty"`
	SelfDestructSeconds int        `json:"self_destruct_seconds,omitempty"`
	ReadAt              *time.Time `json:"read_at,omitempty"`
	IsDestroyed         bool       `json:"is_destroyed"`
}

type UpdateMessageRequest struct {
	Content     string  `json:"content"`
	AudioURL    *string `json:"audio_url,omitempty"`
	AudioTitle  *string `json:"audio_title,omitempty"`
	AudioArtist *string `json:"audio_artist,omitempty"`
}

type DeleteMessageRequest struct {
	ForEveryone bool `json:"for_everyone"`
}

type BatchDeleteMessagesRequest struct {
	MessageIDs []int `json:"message_ids"`

	ForEveryone bool `json:"for_everyone"`
}

type Conversation struct {
	User User `json:"user"`

	LastMessage *Message `json:"last_message,omitempty"`

	UnreadCount int `json:"unread_count"`
}

type SendMessageRequest struct {
	ReceiverID    int    `json:"receiver_id"`
	Content       string `json:"content"`
	AudioURL      string `json:"audio_url,omitempty"`
	AudioTitle    string `json:"audio_title,omitempty"`
	AudioArtist   string `json:"audio_artist,omitempty"`
	ChannelID     *int   `json:"channel_id,omitempty"`
	IsFromChannel bool   `json:"is_from_channel,omitempty"`
	PollID        *int   `json:"poll_id,omitempty"`

	// Сквозное шифрование (E2EE)
	IsEncrypted    bool   `json:"is_encrypted,omitempty"`
	Ciphertext     string `json:"ciphertext,omitempty"`
	Nonce          string `json:"nonce,omitempty"`
	SenderPubKey   string `json:"sender_pubkey,omitempty"`
	ReceiverPubKey string `json:"receiver_pubkey,omitempty"`
	KeyFingerprint string `json:"key_fingerprint,omitempty"`

	// Временные, скрытые и отложенные сообщения
	ScheduledAt         *time.Time `json:"scheduled_at,omitempty"`
	IsHidden            bool       `json:"is_hidden,omitempty"`
	HiddenHint          string     `json:"hidden_hint,omitempty"`
	SelfDestructSeconds int        `json:"self_destruct_seconds,omitempty"`
}

type UpdateProfileRequest struct {
	DisplayName string `json:"display_name"`

	Bio string `json:"bio"`

	AvatarURL string `json:"avatar_url"`

	BannerURL string `json:"banner_url"`

	StatusText string `json:"status_text"`

	StatusEmoji string `json:"status_emoji"`

	CustomRank string `json:"custom_rank"`

	AccentColor string `json:"accent_color"`

	AvatarFrame string `json:"avatar_frame"`

	ProfileBgEffect string `json:"profile_bg_effect"`

	SkillsTags string `json:"skills_tags"`

	SocialLinks string `json:"social_links"`

	PinnedGiftID int    `json:"pinned_gift_id"`
	MusicURL     string `json:"music_url"`
	MusicTitle   string `json:"music_title"`
	MusicArtist  string `json:"music_artist"`

	VIPTheme            string `json:"vip_theme"`
	VIPBadge            string `json:"vip_badge"`
	VIPNicknameGradient string `json:"vip_nickname_gradient"`
	VIPCustomTitle      string `json:"vip_custom_title"`
	VIPPostLineColor    string `json:"vip_post_line_color"`
}

type VIPPurchaseRequest struct {
	Days int `json:"days"`
}

type VIPPurchaseResponse struct {
	Success bool  `json:"success"`
	Message string `json:"message"`
	User    *User  `json:"user,omitempty"`
}

type Comment struct {
	ID int `json:"id"`

	PostID int `json:"post_id"`

	UserID int `json:"user_id"`

	Content string `json:"content"`

	ParentID         *int   `json:"parent_id,omitempty"`
	ReplyToUserID    *int   `json:"reply_to_user_id,omitempty"`
	ParentContent    string `json:"parent_content,omitempty"`
	ParentAuthorName string `json:"parent_author_name,omitempty"`

	IsEdited bool `json:"is_edited"`

	CreatedAt time.Time `json:"created_at"`

	UpdatedAt time.Time `json:"updated_at,omitempty"`

	User User `json:"user"`
}

type UpdateCommentRequest struct {
	Content string `json:"content"`
}

type Post struct {
	ID int `json:"id"`

	UserID int `json:"user_id"`

	Content string `json:"content"`

	ImageURL    string `json:"image_url"`
	MusicURL    string `json:"music_url,omitempty"`
	MusicTitle  string `json:"music_title,omitempty"`
	MusicArtist string `json:"music_artist,omitempty"`

	ChannelID   *int      `json:"channel_id,omitempty"`
	Channel     *Channel  `json:"channel,omitempty"`
	PollID      *int      `json:"poll_id,omitempty"`
	Poll        *Poll     `json:"poll,omitempty"`
	HidePreview bool      `json:"hide_preview"`

	IsEdited bool `json:"is_edited"`

	CreatedAt time.Time `json:"created_at"`

	UpdatedAt time.Time `json:"updated_at"`

	User User `json:"user"`

	LikesCount int `json:"likes_count"`

	CommentsCount int `json:"comments_count"`

	IsLiked bool `json:"is_liked"`

	IsSaved bool `json:"is_saved"`

	// Криптографическая защита и цифровая подпись Ed25519
	Signature    string `json:"signature,omitempty"`
	AuthorPubKey string `json:"author_pubkey,omitempty"`
	IsVerified   bool   `json:"is_verified"`

	// Персонализированное ранжирование
	RankingScore   float64         `json:"ranking_score,omitempty"`
	RankingFactors *RankingFactors `json:"ranking_factors,omitempty"`

	Comments []Comment `json:"comments,omitempty"`
}

// ImageList splits pipe-separated ImageURL values into individual image URLs for multi-photo posts.
func (p Post) ImageList() []string {
	raw := strings.TrimSpace(p.ImageURL)
	if raw == "" {
		return nil
	}
	parts := strings.Split(raw, "|")
	out := make([]string, 0, len(parts))
	for _, part := range parts {
		u := strings.TrimSpace(part)
		if u != "" {
			out = append(out, u)
		}
	}
	return out
}

type CreatePostRequest struct {
	UserID int `json:"user_id"`

	Content string `json:"content"`

	ImageURL    string `json:"image_url"`
	MusicURL    string `json:"music_url,omitempty"`
	MusicTitle  string `json:"music_title,omitempty"`
	MusicArtist string `json:"music_artist,omitempty"`
	ChannelID   *int   `json:"channel_id,omitempty"`
	PollID      *int   `json:"poll_id,omitempty"`
	HidePreview bool   `json:"hide_preview"`

	// Криптографическая подпись Ed25519
	Signature    string `json:"signature,omitempty"`
	AuthorPubKey string `json:"author_pubkey,omitempty"`
}

type UpdatePostRequest struct {
	UserID      int     `json:"user_id"`
	Content     string  `json:"content"`
	ImageURL    *string `json:"image_url,omitempty"`
	MusicURL    *string `json:"music_url,omitempty"`
	MusicTitle  *string `json:"music_title,omitempty"`
	MusicArtist *string `json:"music_artist,omitempty"`
	PollID      *int    `json:"poll_id,omitempty"`
	HidePreview *bool   `json:"hide_preview,omitempty"`
}

type CreateCommentRequest struct {
	UserID int `json:"user_id"`

	Content       string `json:"content"`
	ParentID      *int   `json:"parent_id,omitempty"`
	ReplyToUserID *int   `json:"reply_to_user_id,omitempty"`
}

type ToggleLikeRequest struct {
	UserID int `json:"user_id"`
}

type ToggleFollowRequest struct {
	FollowerID int `json:"follower_id"`

	FollowingID int `json:"following_id"`
}

type RegisterRequest struct {
	Username string `json:"username"`

	DisplayName string `json:"display_name"`

	Password string `json:"password"`

	SecurityPIN string `json:"security_pin,omitempty"`

	Bio string `json:"bio"`

	AvatarURL string `json:"avatar_url"`
}

type LoginRequest struct {
	Username string `json:"username"`

	Password string `json:"password"`

	SecurityPIN string `json:"security_pin,omitempty"`
}

type AuthResponse struct {
	User User `json:"user"`

	Token string `json:"token"`
}

// Notification represents a single notification record

type Notification struct {
	ID int `json:"id"`

	UserID int `json:"user_id"`

	ActorID int `json:"actor_id"`

	ActionType string `json:"action_type"` // 'like', 'comment', 'follow', 'message', 'gift'

	TargetID int `json:"target_id"`

	Content string `json:"content"`

	IsRead bool `json:"is_read"`

	CreatedAt time.Time `json:"created_at"`

	Actor *User `json:"actor,omitempty"`
}

// GroupedNotification aggregates multiple notifications to eliminate noise

type GroupedNotification struct {
	GroupKey string `json:"group_key"`

	ActionType string `json:"action_type"`

	TargetID int `json:"target_id"`

	Title string `json:"title"`

	Snippet string `json:"snippet"`

	TotalCount int `json:"total_count"`

	Actors []User `json:"actors"`

	IsRead bool `json:"is_read"`

	LatestAt time.Time `json:"latest_at"`

	IDs []int `json:"ids"`
}

type MarkNotificationsReadRequest struct {
	IDs []int `json:"ids"`
}

type UserMusic struct {
	ID        int       `json:"id"`
	UserID    int       `json:"user_id"`
	URL       string    `json:"url"`
	Title     string    `json:"title"`
	Artist    string    `json:"artist"`
	Position  int       `json:"position"`
	CreatedAt time.Time `json:"created_at"`
}

type ReorderUserMusicRequest struct {
	TrackIDs []int `json:"track_ids"`
}

type AddUserMusicRequest struct {
	URL    string `json:"url"`
	Title  string `json:"title"`
	Artist string `json:"artist"`
}


// ==========================================
// CHANNELS (КАНАЛЫ)
// ==========================================
type Channel struct {
	ID               int       `json:"id"`
	CreatorID        int       `json:"creator_id"`
	Name             string    `json:"name"`
	Handle           string    `json:"handle"`
	Description      string    `json:"description"`
	AvatarURL        string    `json:"avatar_url"`
	BannerURL        string    `json:"banner_url"`
	AccentColor      string    `json:"accent_color"`
	Theme            string    `json:"theme"`
	BadgeIcon        string    `json:"badge_icon"`
	SubscribersCount int       `json:"subscribers_count"`
	CreatedAt        time.Time `json:"created_at"`
	IsCreator        bool      `json:"is_creator,omitempty"`
	IsSubscribed     bool      `json:"is_subscribed,omitempty"`
	Role             string    `json:"role,omitempty"`
	Creator          *User     `json:"creator,omitempty"`
}

type ChannelMember struct {
	ID        int       `json:"id"`
	ChannelID int       `json:"channel_id"`
	UserID    int       `json:"user_id"`
	Role      string    `json:"role"`
	CreatedAt time.Time `json:"created_at"`
	User      *User     `json:"user,omitempty"`
}

type CreateChannelRequest struct {
	Name        string `json:"name"`
	Handle      string `json:"handle"`
	Description string `json:"description"`
	AvatarURL   string `json:"avatar_url,omitempty"`
	BannerURL   string `json:"banner_url,omitempty"`
}

type UpdateChannelRequest struct {
	Name        string `json:"name"`
	Description string `json:"description"`
	AvatarURL   string `json:"avatar_url,omitempty"`
	BannerURL   string `json:"banner_url,omitempty"`
	AccentColor string `json:"accent_color,omitempty"`
	Theme       string `json:"theme,omitempty"`
	BadgeIcon   string `json:"badge_icon,omitempty"`
}

type ChannelConversation struct {
	Channel     Channel  `json:"channel"`
	Subscriber  User     `json:"subscriber"`
	User        *User    `json:"user,omitempty"`
	UserID      int      `json:"user_id"`
	LastMessage *Message `json:"last_message,omitempty"`
	LastText    string   `json:"last_text,omitempty"`
	UnreadCount int      `json:"unread_count"`
	IsCreator   bool     `json:"is_creator"`
}

// ==========================================
// POLLS & VOTING (ОПРОСЫ И ГОЛОСОВАНИЯ)
// ==========================================
type PollOption struct {
	ID         int     `json:"id"`
	PollID     int     `json:"poll_id"`
	Text       string  `json:"text"`
	VotesCount int     `json:"votes_count"`
	Percentage float64 `json:"percentage"`
	IsVoted    bool    `json:"is_voted"`
}

type Poll struct {
	ID                 int          `json:"id"`
	CreatorID          int          `json:"creator_id"`
	Question           string       `json:"question"`
	IsMultiple         bool         `json:"is_multiple"`
	IsAnonymous        bool         `json:"is_anonymous"`
	TotalVotes         int          `json:"total_votes"`
	Options            []PollOption `json:"options"`
	UserVotedOptionIDs []int        `json:"user_voted_option_ids,omitempty"`
	HasVoted           bool         `json:"has_voted"`
	CreatedAt          time.Time    `json:"created_at"`
	Creator            *User        `json:"creator,omitempty"`
}

type CreatePollRequest struct {
	Question    string   `json:"question"`
	Options     []string `json:"options"`
	IsMultiple  bool     `json:"is_multiple"`
	IsAnonymous bool     `json:"is_anonymous"`
}

type UpdatePollRequest struct {
	Question string   `json:"question"`
	Options  []string `json:"options"`
}

type VotePollRequest struct {
	PollID   int `json:"poll_id"`
	OptionID int `json:"option_id"`
}

// ==========================================
// ACHIEVEMENTS & GAMIFICATION MODELS
// ==========================================

type Achievement struct {
	ID          string     `json:"id"`
	Title       string     `json:"title"`
	Description string     `json:"description"`
	Category    string     `json:"category"`
	Rarity      string     `json:"rarity"` // common, rare, legendary
	Icon        string     `json:"icon"`
	Points      int        `json:"points"`
	TargetCount int        `json:"target_count"`
	SortOrder   int        `json:"sort_order"`
	Progress    int        `json:"progress"`
	IsUnlocked  bool       `json:"is_unlocked"`
	UnlockedAt  *time.Time `json:"unlocked_at,omitempty"`
}

type UserAchievementsResponse struct {
	User                *User         `json:"user,omitempty"`
	UserLevel           LevelInfo     `json:"user_level"`
	TotalAchievements   int           `json:"total_achievements"`
	UnlockedCount       int           `json:"unlocked_count"`
	TotalPointsEarned   int           `json:"total_points_earned"`
	TotalPointsPossible int           `json:"total_points_possible"`
	Achievements        []Achievement `json:"achievements"`
	NewUnlocked         []Achievement `json:"new_unlocked,omitempty"`
}

type LevelInfo struct {
	Level        int    `json:"level"`
	Title        string `json:"title"`
	CurrentXP    int    `json:"current_xp"`
	NextLevelXP  int    `json:"next_level_xp"`
	PrevLevelXP  int    `json:"prev_level_xp"`
	ProgressPerc int    `json:"progress_perc"`
	TotalXP      int    `json:"total_xp"`
}

var LevelTiers = []struct {
	Level int
	XP    int
	Title string
}{
	{1, 0, "Новичок"},
	{2, 80, "Стрит-кид"},
	{3, 220, "Фиксер"},
	{4, 450, "Соло"},
	{5, 800, "Техник"},
	{6, 1300, "Нетраннер"},
	{7, 1950, "Кибер-самурай"},
	{8, 2800, "Хром-мастер"},
	{9, 3900, "Арасака Оверлорд"},
	{10, 5200, "Легенда Найт-Сити"},
}

func CalculateLevel(totalXP int) LevelInfo {
	if totalXP < 0 {
		totalXP = 0
	}

	currTierIdx := 0
	for i := len(LevelTiers) - 1; i >= 0; i-- {
		if totalXP >= LevelTiers[i].XP {
			currTierIdx = i
			break
		}
	}

	currTier := LevelTiers[currTierIdx]
	var nextTierXP int
	if currTierIdx < len(LevelTiers)-1 {
		nextTierXP = LevelTiers[currTierIdx+1].XP
	} else {
		nextTierXP = currTier.XP + 1000
	}

	prevTierXP := currTier.XP
	xpInCurrentLevel := totalXP - prevTierXP
	xpNeededForNext := nextTierXP - prevTierXP
	perc := 0
	if xpNeededForNext > 0 {
		perc = (xpInCurrentLevel * 100) / xpNeededForNext
		if perc > 100 {
			perc = 100
		}
	} else {
		perc = 100
	}

	return LevelInfo{
		Level:        currTier.Level,
		Title:        currTier.Title,
		CurrentXP:    xpInCurrentLevel,
		NextLevelXP:  xpNeededForNext,
		PrevLevelXP:  prevTierXP,
		ProgressPerc: perc,
		TotalXP:      totalXP,
	}
}

// RankingFactors содержит объяснение факторов персонального ранжирования поста (Explain Ranking).
type RankingFactors struct {
	FinalScore            float64 `json:"final_score"`
	GraphAffinity         float64 `json:"graph_affinity"`
	FreshnessScore        float64 `json:"freshness_score"`
	EngagementScore       float64 `json:"engagement_score"`
	TopicMatchScore       float64 `json:"topic_match_score"`
	DiversityPenalty      float64 `json:"diversity_penalty"`
	AffinityExplanation   string  `json:"affinity_explanation"`
	FreshnessExplanation  string  `json:"freshness_explanation"`
	EngagementExplanation string  `json:"engagement_explanation"`
	TopicExplanation      string  `json:"topic_explanation"`
}

// UserCryptoKeys криптографические публичные ключи и отпечаток безопасности пользователя.
type UserCryptoKeys struct {
	UserID            int       `json:"user_id"`
	PublicKeyEd25519  string    `json:"public_key_ed25519"`
	PublicKeyX25519   string    `json:"public_key_x25519"`
	KeyFingerprint    string    `json:"key_fingerprint"`
	CreatedAt         time.Time `json:"created_at"`
	UpdatedAt         time.Time `json:"updated_at"`
}

// RegisterKeysRequest запрос регистрации/обновления криптографических ключей клиента.
type RegisterKeysRequest struct {
	PublicKeyEd25519 string `json:"public_key_ed25519"`
	PublicKeyX25519  string `json:"public_key_x25519"`
	KeyFingerprint   string `json:"key_fingerprint"`
}

// VerifyPostSignatureRequest запрос проверки цифровой подписи поста.
type VerifyPostSignatureRequest struct {
	PostID       int    `json:"post_id"`
	Content      string `json:"content"`
	AuthorPubKey string `json:"author_pubkey"`
	Signature    string `json:"signature"`
}

// VerifySignatureResponse ответ проверки цифровой подписи.
type VerifySignatureResponse struct {
	IsValid           bool   `json:"is_valid"`
	SignerFingerprint string `json:"signer_fingerprint"`
	Algorithm         string `json:"algorithm"`
}

// FederationNode децентрализованный узел сети.
type FederationNode struct {
	ID               int       `json:"id"`
	NodeName         string    `json:"node_name"`
	NodeURL          string    `json:"node_url"`
	PublicKeyEd25519 string    `json:"public_key_ed25519"`
	Status           string    `json:"status"` // 'online', 'degraded', 'offline'
	PingMs           int       `json:"ping_ms"`
	SyncedPostsCount int       `json:"synced_posts_count"`
	LastSyncAt       time.Time `json:"last_sync_at"`
	CreatedAt        time.Time `json:"created_at"`
}

// FederationEvent федеративное событие, передаваемое между узлами сети.
type FederationEvent struct {
	EventID    string                 `json:"event_id"`
	EventType  string                 `json:"event_type"` // 'post.created', 'node.ping'
	OriginNode string                 `json:"origin_node"`
	ActorDID   string                 `json:"actor_did"`
	Payload    map[string]interface{} `json:"payload"`
	Timestamp  time.Time              `json:"timestamp"`
	Signature  string                 `json:"signature"`
}

// DegreesOfSeparationResponse ответ расчета социальной дистанции (Шесть рукопожатий).
type DegreesOfSeparationResponse struct {
	SourceUserID    int      `json:"source_user_id"`
	TargetUserID    int      `json:"target_user_id"`
	Degree          int      `json:"degree"`
	PathUsernames   []string `json:"path_usernames"`
	PathNames       []string `json:"path_names"`
	PathDescription string   `json:"path_description"`
}


// =========================================================
// ВРЕМЕННЫЕ ИСТОРИИ (STORIES, 24H)
// =========================================================
type StoryViewer struct {
	User     User      `json:"user"`
	ViewedAt time.Time `json:"viewed_at"`
}

type Story struct {
	ID              int           `json:"id"`
	UserID          int           `json:"user_id"`
	MediaURL        string        `json:"media_url"`
	Caption         string        `json:"caption"`
	BgGradient      string        `json:"bg_gradient"`
	FontFamily      string        `json:"font_family"`
	TextAlign       string        `json:"text_align"`
	TextColor       string        `json:"text_color"`
	Sticker         string        `json:"sticker"`
	TextPosition    string        `json:"text_position"`
	StickerPosition string        `json:"sticker_position"`
	TextStyle       string        `json:"text_style"`
	TextSize        string        `json:"text_size"`
	StickerSize     string        `json:"sticker_size"`
	ViewsCount      int           `json:"views_count"`
	CreatedAt       time.Time     `json:"created_at"`
	ExpiresAt       time.Time     `json:"expires_at"`
	User            *User         `json:"user,omitempty"`
	IsViewed        bool          `json:"is_viewed"`
	Viewers         []StoryViewer `json:"viewers,omitempty"`
}

type StoryGroup struct {
	UserID      int       `json:"user_id"`
	User        User      `json:"user"`
	Stories     []Story   `json:"stories"`
	HasUnviewed bool      `json:"has_unviewed"`
	LatestAt    time.Time `json:"latest_at"`
}

type CreateStoryRequest struct {
	MediaURL        string `json:"media_url"`
	Caption         string `json:"caption"`
	BgGradient      string `json:"bg_gradient"`
	FontFamily      string `json:"font_family,omitempty"`
	TextAlign       string `json:"text_align,omitempty"`
	TextColor       string `json:"text_color,omitempty"`
	Sticker         string `json:"sticker,omitempty"`
	TextPosition    string `json:"text_position,omitempty"`
	StickerPosition string `json:"sticker_position,omitempty"`
	TextStyle       string `json:"text_style,omitempty"`
	TextSize        string `json:"text_size,omitempty"`
	StickerSize     string `json:"sticker_size,omitempty"`
	DurationHours   int    `json:"duration_hours,omitempty"`
}

// =========================================================
// ЧЕРНЫЙ СПИСОК (USER BLACKLIST / BLOCKS)
// =========================================================
type UserBlock struct {
	BlockerID   int       `json:"blocker_id"`
	BlockedID   int       `json:"blocked_id"`
	CreatedAt   time.Time `json:"created_at"`
	BlockedUser *User     `json:"blocked_user,omitempty"`
}

type BlockUserRequest struct {
	BlockedID int `json:"blocked_id"`
}

// =========================================================
// КОЛЛЕКЦИИ / ПОДБОРКИ (PINTEREST-LIKE BOARDS)
// =========================================================
type PostCollection struct {
	ID          int       `json:"id"`
	UserID      int       `json:"user_id"`
	Title       string    `json:"title"`
	Description string    `json:"description"`
	CoverURL    string    `json:"cover_url"`
	IsPublic    bool      `json:"is_public"`
	PostsCount  int       `json:"posts_count"`
	CreatedAt   time.Time `json:"created_at"`
	UpdatedAt   time.Time `json:"updated_at"`
	User        *User     `json:"user,omitempty"`
	RecentPosts []Post    `json:"recent_posts,omitempty"`
	IsSaved     bool      `json:"is_saved,omitempty"`
}

type CollectionDetail struct {
	Collection PostCollection `json:"collection"`
	Posts      []Post         `json:"posts"`
}

type CreateCollectionRequest struct {
	Title       string `json:"title"`
	Description string `json:"description"`
	CoverURL    string `json:"cover_url"`
	IsPublic    *bool  `json:"is_public,omitempty"`
}

type UpdateCollectionRequest struct {
	Title       string `json:"title"`
	Description string `json:"description"`
	CoverURL    string `json:"cover_url"`
	IsPublic    *bool  `json:"is_public,omitempty"`
}

type AddPostToCollectionRequest struct {
	PostID int `json:"post_id"`
}

type UserAvatar struct {
	ID        int       `json:"id"`
	UserID    int       `json:"user_id"`
	AvatarURL string    `json:"avatar_url"`
	CreatedAt time.Time `json:"created_at"`
}
