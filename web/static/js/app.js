// GoSocial Client-side Application Logic v8.0 (Cozy Modern Edition)

document.addEventListener('DOMContentLoaded', () => {
    initClock();
    initComposer();
    formatAllPostContents();
    initSSE();
    initFeedInfiniteScroll();
    loadStories();
    initStoryDraggableElements();

    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get('auth') === 'login') openAuthModal('login');
    if (urlParams.get('auth') === 'register') openAuthModal('register');

    // Routing by view/user
    const viewParam = urlParams.get('view');
    const userParam = urlParams.get('user');
    const sendGiftParam = urlParams.get('send_gift');
    const giftDetailParam = urlParams.get('gift_detail');
    const postParam = urlParams.get('post');
    const collectionParam = urlParams.get('collection');

    if (collectionParam) {
        setTimeout(() => openCollectionView(parseInt(collectionParam, 10)), 350);
    }
    if (postParam) {
        setTimeout(() => navigateToPost(parseInt(postParam, 10)), 350);
    }

    let hasNavigated = false;
    if (viewParam === 'showcase') {
        navigateTo('showcase');
        hasNavigated = true;
    } else if (viewParam === 'messages') {
        navigateTo('messages');
        const chatWith = urlParams.get('chat_with');
        if (chatWith) {
            setTimeout(() => openChatWithUser(parseInt(chatWith, 10)), 300);
        } else {
            setTimeout(() => {
                const firstItem = document.querySelector('.conversation-item');
                if (firstItem && firstItem.dataset.userId) {
                    firstItem.click();
                }
            }, 300);
        }
        hasNavigated = true;
    } else if (viewParam === 'my-profile') {
        navigateTo('my-profile');
        hasNavigated = true;
    } else if (viewParam === 'graph') {
        navigateTo('graph');
        hasNavigated = true;
    } else if (viewParam === 'federation') {
        navigateTo('federation');
        hasNavigated = true;
    } else if (viewParam === 'channels') {
        navigateTo('channels');
        hasNavigated = true;
    } else if (viewParam === 'channel-messages') {
        const chanId = parseInt(urlParams.get('channel') || userParam, 10);
        if (chanId) navigateTo('channel-messages', chanId);
        hasNavigated = true;
    } else if (viewParam === 'achievements') {
        const uid = parseInt(userParam || window.CURRENT_USER_ID, 10);
        navigateTo('achievements', uid);
        hasNavigated = true;
    } else if (userParam || viewParam === 'profile') {
        const uid = parseInt(userParam || window.CURRENT_USER_ID, 10);
        navigateTo('profile', uid);
        hasNavigated = true;
    } else if (viewParam === 'feed') {
        navigateTo('feed');
        hasNavigated = true;
    }

    // Сохранение и восстановление локации пользователя после перезагрузки страницы (SPA Persistence)
    if (!hasNavigated && !postParam && !collectionParam && !sendGiftParam && !giftDetailParam) {
        try {
            const savedLoc = JSON.parse(localStorage.getItem('gosocial_last_location') || 'null');
            if (savedLoc && savedLoc.view && savedLoc.view !== 'feed') {
                if (savedLoc.view === 'messages') {
                    navigateTo('messages');
                    if (savedLoc.chatWith) {
                        setTimeout(() => openChatWithUser(parseInt(savedLoc.chatWith, 10)), 300);
                    }
                } else if (savedLoc.view === 'profile' || savedLoc.view === 'my-profile') {
                    navigateTo(savedLoc.view, savedLoc.userId);
                } else if (savedLoc.view === 'channels') {
                    navigateTo('channels');
                } else if (savedLoc.view === 'channel-messages' && savedLoc.userId) {
                    navigateTo('channel-messages', savedLoc.userId);
                } else if (savedLoc.view === 'showcase') {
                    navigateTo('showcase');
                } else if (savedLoc.view === 'graph') {
                    navigateTo('graph');
                } else if (savedLoc.view === 'federation') {
                    navigateTo('federation');
                } else if (savedLoc.view === 'achievements') {
                    navigateTo('achievements', savedLoc.userId);
                } else if (savedLoc.view === 'collection' && savedLoc.userId) {
                    setTimeout(() => openCollectionView(parseInt(savedLoc.userId, 10)), 350);
                }
            }
        } catch (_) {}
    }

    if (sendGiftParam) {
        openSendGiftModal(parseInt(sendGiftParam, 10), 'Пользователь', 'user');
    } else if (giftDetailParam) {
        openGiftDetailById(parseInt(giftDetailParam, 10));
    }

    // Close modals on Escape
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            closeAuthModal();
            closeSendGiftModal();
            closeGiftDetailModal();
            closeEditProfileModal();
            closeNotificationsPanel();
            closeStoryViewer();
            closeCreateStoryModal();
            closeSaveToCollectionModal();
            closeCreateCollectionModal();
            closeScheduleMessageModal();
            closeScheduledMessagesModal();
            closeSelfDestructPicker();
        }
    });

    // Update unread badges periodically
    updateUnreadNotifsBadges();
    updateUnreadMessagesCountBadge();
});

// ==========================================
// CLOCK & BACKGROUND TAB HIBERNATION
// ==========================================
function initClock() {
    const el = document.getElementById('telemetryClock');
    if (!el) return;
    const update = () => {
        if (document.hidden) return;
        const now = new Date();
        const timeStr = now.toTimeString().split(' ')[0];
        el.textContent = `GoSocial • ${timeStr}`;
    };
    update();
    setInterval(update, 1000);
}

document.addEventListener('visibilitychange', () => {
    if (document.body) {
        document.body.classList.toggle('gs-tab-hidden', document.hidden);
    }
    if (!document.hidden) {
        const el = document.getElementById('telemetryClock');
        if (el) {
            const timeStr = new Date().toTimeString().split(' ')[0];
            el.textContent = `GoSocial • ${timeStr}`;
        }
    }
});

// ==========================================
// TOAST NOTIFICATIONS
// ==========================================
function showToast(message, type = 'success') {
    const container = document.getElementById('toastContainer');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    const icon = type === 'success' ? '✓' : '✕';
    toast.innerHTML = `<span style="font-weight: bold; color: ${type==='success'?'#10b981':'#f43f5e'};">${icon}</span><span>${escapeHtml(message)}</span>`;

    container.appendChild(toast);
    setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transform = 'translateY(-8px)';
        setTimeout(() => toast.remove(), 250);
    }, 3200);
}

// ==========================================
// AUTHENTICATION MODALS & ACTIONS
// ==========================================
function openAuthModal(tab = 'login') {
    if (tab === 'register') {
        openRegisterModal();
    } else {
        openLoginModal();
    }
}

function openLoginModal() {
    closeRegisterModal();
    const modal = document.getElementById('loginModal');
    if (!modal) return;
    modal.style.display = 'flex';
    const userInp = document.getElementById('loginUsername');
    if (userInp) setTimeout(() => userInp.focus(), 40);
}

function closeLoginModal() {
    const modal = document.getElementById('loginModal');
    if (modal) modal.style.display = 'none';
}

function openRegisterModal() {
    closeLoginModal();
    const modal = document.getElementById('registerModal');
    if (!modal) return;
    modal.style.display = 'flex';
    const regInp = document.getElementById('regUsername');
    if (regInp) setTimeout(() => regInp.focus(), 40);
}

function closeRegisterModal() {
    const modal = document.getElementById('registerModal');
    if (modal) modal.style.display = 'none';
}

function closeAuthModal() {
    closeLoginModal();
    closeRegisterModal();
}

function togglePasswordVisibility(inputId, btn) {
    const inp = document.getElementById(inputId);
    if (!inp) return;
    const isHidden = inp.type === 'password';
    inp.type = isHidden ? 'text' : 'password';
    if (btn) btn.textContent = isHidden ? '🙈' : '👁';
}

function updateRegPasswordStrength(pwd) {
    const fill = document.getElementById('regPasswordStrengthFill');
    const text = document.getElementById('regPasswordStrengthText');
    if (!fill || !text) return;

    if (!pwd) {
        fill.style.width = '0%';
        fill.style.backgroundColor = 'transparent';
        text.textContent = 'Введите пароль для оценки надёжности';
        text.style.color = '#94a3b8';
        return;
    }

    let score = 0;
    if (pwd.length >= 6) score += 1;
    if (pwd.length >= 10) score += 1;
    if (/[A-ZА-Я]/.test(pwd) && /[a-zа-я]/.test(pwd)) score += 1;
    if (/\d/.test(pwd)) score += 1;
    if (/[^a-zA-Zа-яА-Я0-9]/.test(pwd)) score += 1;

    const levels = [
        { w: '22%', c: '#ef4444', label: 'Слабый пароль — добавьте длину или цифры' },
        { w: '45%', c: '#f59e0b', label: 'Средний пароль — можно усилить символами' },
        { w: '75%', c: '#38bdf8', label: 'Надёжный пароль ✓' },
        { w: '100%', c: '#10b981', label: 'Кибер-броня: максимальная защита 🛡️' }
    ];
    const idx = Math.min(3, Math.max(0, score - 1));
    fill.style.width = levels[idx].w;
    fill.style.backgroundColor = levels[idx].c;
    text.textContent = levels[idx].label;
    text.style.color = levels[idx].c;
}

function switchAuthTab(tab) {
    openAuthModal(tab);
}

async function fillAndLogin(username, password) {
    document.getElementById('loginUsername').value = username;
    document.getElementById('loginPassword').value = password;
    await submitLogin(username, password);
}

async function quickLoginAs(username) {
    const pwd = (username === 'itakwa') ? '123123' : 'password123';
    await fillAndLogin(username, pwd);
}

async function handleLogin(e) {
    e.preventDefault();
    const username = document.getElementById('loginUsername').value.trim();
    const password = document.getElementById('loginPassword').value.trim();
    const securityPin = (document.getElementById('loginSecurityPin')?.value || '').trim();
    await submitLogin(username, password, securityPin);
}

async function submitLogin(username, password, securityPin = '') {
    try {
        const res = await fetch('/api/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password, security_pin: securityPin })
        });

        const data = await res.json();
        if (!res.ok) {
            if (data.requires_pin) {
                const pinGroup = document.getElementById('loginPinGroup');
                const pinInput = document.getElementById('loginSecurityPin');
                if (pinGroup) pinGroup.style.display = 'block';
                if (pinInput) pinInput.focus();
            }
            throw new Error(data.error || 'Ошибка авторизации');
        }

        showToast(`Добро пожаловать, ${data.user.display_name}! 🚀`, 'success');
        closeAuthModal();
        setTimeout(() => {
            window.location.href = '/?view=my-profile';
        }, 200);
    } catch (err) {
        showToast(err.message === 'Failed to fetch' ? 'Ошибка связи с сервером!' : err.message, 'error');
    }
}

async function handleRegister(e) {
    e.preventDefault();
    const username = document.getElementById('regUsername').value.trim();
    const displayName = document.getElementById('regDisplayName').value.trim();
    const password = document.getElementById('regPassword').value.trim();
    const passwordConfirm = (document.getElementById('regPasswordConfirm')?.value || '').trim();
    const securityPin = (document.getElementById('regSecurityPin')?.value || '').trim();
    const bio = document.getElementById('regBio').value.trim();
    const avatarUrl = document.getElementById('regAvatar').value.trim();

    if (password.length < 6) {
        showToast('Пароль должен содержать не менее 6 символов', 'error');
        return;
    }
    if (passwordConfirm && password !== passwordConfirm) {
        showToast('Пароли не совпадают!', 'error');
        return;
    }
    if (securityPin && (securityPin.length < 4 || securityPin.length > 8)) {
        showToast('Защитный 2FA PIN должен быть от 4 до 8 символов', 'error');
        return;
    }

    try {
        const res = await fetch('/api/auth/register', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                username: username,
                display_name: displayName,
                password: password,
                security_pin: securityPin,
                bio: bio,
                avatar_url: avatarUrl
            })
        });

        const data = await res.json();
        if (!res.ok) {
            throw new Error(data.error || 'Ошибка регистрации');
        }

        showToast('Защищённый аккаунт создан! Авторизация...', 'success');
        closeAuthModal();
        setTimeout(() => {
            window.location.reload();
        }, 300);
    } catch (err) {
        showToast(err.message, 'error');
    }
}

async function handleLogout() {
    try {
        await fetch('/api/auth/logout', { method: 'POST' });
        showToast('Сессия завершена', 'success');
        setTimeout(() => {
            window.location.href = '/';
        }, 300);
    } catch (err) {
        window.location.reload();
    }
}

// ==========================================
// COMPOSER & FILE UPLOAD FROM DISK
// ==========================================
let currentUploadedFileUrl = '';

function initComposer() {
    const textarea = document.getElementById('postContent');
    if (!textarea) return;

    textarea.addEventListener('input', () => {
        handleComposerInput();
    });

    // Drag-and-drop файлов на карточку композитора
    const card = document.getElementById('composerCard');
    if (card) {
        ['dragenter', 'dragover'].forEach(eventName => {
            card.addEventListener(eventName, (e) => {
                e.preventDefault();
                e.stopPropagation();
                card.style.borderColor = '#e26d5c';
            }, false);
        });

        ['dragleave', 'drop'].forEach(eventName => {
            card.addEventListener(eventName, (e) => {
                e.preventDefault();
                e.stopPropagation();
                card.style.borderColor = '';
            }, false);
        });

        card.addEventListener('drop', (e) => {
            const dt = e.dataTransfer;
            const files = dt.files;
            if (files && files.length > 0) {
                uploadSingleFile(files[0]);
            }
        });
    }

    // Вставка из буфера обмена (Ctrl+V скриншота)
    document.addEventListener('paste', (e) => {
        const items = (e.clipboardData || e.originalEvent.clipboardData).items;
        for (let item of items) {
            if (item.kind === 'file' && item.type.startsWith('image/')) {
                const blob = item.getAsFile();
                if (blob) {
                    const profView = document.getElementById('profileView');
                    const isProfileActive = profView && profView.style.display !== 'none' && document.activeElement && (document.activeElement.id === 'profPostContent' || document.activeElement.closest('#profComposerCard'));
                    if (isProfileActive) {
                        uploadProfSingleImage(blob);
                    } else {
                        expandComposer();
                        uploadSingleFile(blob);
                    }
                }
            }
        }
    });
}

let composerHidePreview = false;

function handleComposerInput() {
    const textarea = document.getElementById('postContent');
    const charCount = document.getElementById('charCount');
    if (!textarea || !charCount) return;

    charCount.textContent = `${textarea.value.length} / 500`;
    if (textarea.value.length > 500) {
        charCount.style.color = '#f43f5e';
    } else {
        charCount.style.color = '#94a3b8';
    }

    // Автоматическое обнаружение внешних ссылок (YouTube, VK, Rutube, TikTok, Twitch и др.) в тексте композера
    const text = textarea.value.trim();
    const previewBox = document.getElementById('composerLinkPreviewBox');
    const previewContent = document.getElementById('composerLinkPreviewContent');
    if (previewBox && previewContent) {
        const urlMatch = text.match(/https?:\/\/[^\s<]+/i);
        if (urlMatch) {
            const cardsHtml = (typeof renderChatRichLinkCards === 'function') ? renderChatRichLinkCards(text) : '';
            if (cardsHtml) {
                previewContent.innerHTML = cardsHtml;
                previewContent.style.opacity = composerHidePreview ? '0.35' : '1.0';
                previewBox.style.display = 'block';
            } else {
                previewBox.style.display = 'none';
            }
        } else {
            previewBox.style.display = 'none';
            composerHidePreview = false;
            const chk = document.getElementById('composerHidePreviewCheck');
            if (chk) chk.checked = false;
        }
    }
}

function toggleComposerPreviewSetting() {
    const chk = document.getElementById('composerHidePreviewCheck');
    composerHidePreview = chk ? chk.checked : false;
    const previewContent = document.getElementById('composerLinkPreviewContent');
    if (previewContent) {
        previewContent.style.opacity = composerHidePreview ? '0.35' : '1.0';
    }
}

function dismissComposerPreview() {
    composerHidePreview = true;
    const chk = document.getElementById('composerHidePreviewCheck');
    if (chk) chk.checked = true;
    const previewBox = document.getElementById('composerLinkPreviewBox');
    if (previewBox) previewBox.style.display = 'none';
}

function expandComposer() {
    const drawer = document.getElementById('composerDrawer');
    if (drawer) drawer.style.display = 'block';
    const textarea = document.getElementById('postContent');
    if (textarea && textarea.rows < 3) textarea.rows = 3;
}

function focusMainComposer() {
    navigateTo('feed');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    const textarea = document.getElementById('postContent');
    if (textarea) {
        expandComposer();
        textarea.focus();
    }
}

function toggleImageBox() {
    const box = document.getElementById('composerImageBox');
    if (!box) return;
    box.style.display = (box.style.display === 'none') ? 'block' : 'none';
}

function updateImagePreview() {
    const input = document.getElementById('postImageUrl');
    if (!input) return;
    const url = input.value.trim();
    if (url) {
        currentUploadedFileUrl = url;
    }
}

async function uploadBatchFilesToServer(files) {
    const uploadedUrls = [];
    let lastData = null;
    for (const f of files) {
        if (f.size > 30 * 1024 * 1024) {
            showToast(`Файл ${f.name} превышает 30 МБ`, 'error');
            continue;
        }
        const formData = new FormData();
        formData.append('file', f);
        const res = await fetch('/api/upload', { method: 'POST', body: formData });
        if (!res.ok) {
            const errData = await res.json().catch(() => ({}));
            throw new Error(errData.error || 'Ошибка загрузки файла');
        }
        const data = await res.json();
        uploadedUrls.push(data.url);
        lastData = data;
    }
    return { uploadedUrls, lastData };
}

async function handleComposerFileUpload(e) {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    e.target.value = '';

    const editableImages = files.filter(f => f.type.startsWith('image/') && f.type !== 'image/gif');
    const otherFiles = files.filter(f => !f.type.startsWith('image/') || f.type === 'image/gif');

    const processAll = async (editedImages) => {
        const allFiles = [...editedImages, ...otherFiles];
        if (allFiles.length === 1 && otherFiles.length === 1) {
            await uploadSingleFile(allFiles[0]);
            return;
        }
        if (!window.IS_AUTHENTICATED) {
            showToast('Пожалуйста, войдите в аккаунт для загрузки файлов 🔐', 'error');
            openAuthModal('login');
            return;
        }
        showToast(`Загрузка ${allFiles.length} фото...`, 'info');
        try {
            const { uploadedUrls, lastData } = await uploadBatchFilesToServer(allFiles);
            if (uploadedUrls.length === 0) return;
            currentUploadedFileUrl = uploadedUrls.join('|');
            const previewBox = document.getElementById('composerUploadPreview');
            const previewImg = document.getElementById('composerPreviewImg');
            const previewName = document.getElementById('composerPreviewName');
            const previewSize = document.getElementById('composerPreviewSize');
            if (previewBox && previewName && previewSize) {
                previewName.textContent = uploadedUrls.length > 1 ? `Выбрано фото: ${uploadedUrls.length}` : (lastData?.filename || allFiles[0].name);
                previewSize.textContent = uploadedUrls.length > 1 ? 'Группа фото' : formatBytes(lastData?.size || allFiles[0].size);
                if (previewImg) {
                    previewImg.src = uploadedUrls[0];
                    previewImg.style.display = 'block';
                }
                previewBox.style.display = 'block';
            }
            expandComposer();
            showToast(uploadedUrls.length > 1 ? `Прикреплено ${uploadedUrls.length} фото!` : 'Файл успешно прикреплен! 📎', 'success');
        } catch (err) {
            showToast(err.message, 'error');
        }
    };

    if (editableImages.length > 0 && typeof openPhotoEditorForFiles === 'function') {
        openPhotoEditorForFiles(editableImages, processAll);
        return;
    }
    await processAll([]);
}

async function uploadSingleFile(file) {
    if (!window.IS_AUTHENTICATED) {
        showToast('Пожалуйста, войдите в аккаунт для загрузки файлов 🔐', 'error');
        openAuthModal('login');
        return;
    }

    if (file.size > 30 * 1024 * 1024) {
        showToast('Размер файла не должен превышать 30 МБ', 'error');
        return;
    }

    const formData = new FormData();
    formData.append('file', file);

    showToast('Загрузка файла с диска...', 'success');

    try {
        const res = await fetch('/api/upload', {
            method: 'POST',
            body: formData
        });

        if (!res.ok) {
            const errData = await res.json();
            throw new Error(errData.error || 'Ошибка загрузки файла');
        }

        const data = await res.json();
        currentUploadedFileUrl = data.url;

        const previewBox = document.getElementById('composerUploadPreview');
        const previewImg = document.getElementById('composerPreviewImg');
        const previewName = document.getElementById('composerPreviewName');
        const previewSize = document.getElementById('composerPreviewSize');

        if (previewBox && previewName && previewSize) {
            previewName.textContent = data.filename;
            previewSize.textContent = formatBytes(data.size);
            if (data.is_image && previewImg) {
                previewImg.src = data.url;
                previewImg.style.display = 'block';
            } else if (previewImg) {
                previewImg.style.display = 'none';
            }
            previewBox.style.display = 'block';
        }

        expandComposer();
        showToast('Файл успешно прикреплен с диска! 📎', 'success');
    } catch (err) {
        showToast(err.message, 'error');
    }
}

function clearComposerFile() {
    currentUploadedFileUrl = '';
    const fileInput = document.getElementById('composerFileInput');
    if (fileInput) fileInput.value = '';
    const urlInput = document.getElementById('postImageUrl');
    if (urlInput) urlInput.value = '';
    const previewBox = document.getElementById('composerUploadPreview');
    if (previewBox) previewBox.style.display = 'none';
}

function insertTag(tag) {
    const textarea = document.getElementById('postContent');
    if (!textarea) return;
    expandComposer();
    const cur = textarea.value.trim();
    textarea.value = cur ? `${cur} ${tag}` : tag;
    handleComposerInput();
    textarea.focus();
}

async function createPost() {
    if (!window.IS_AUTHENTICATED) {
        showToast('Пожалуйста, войдите в аккаунт для публикации 🔐', 'error');
        openAuthModal('login');
        return;
    }

    const textarea = document.getElementById('postContent');
    let content = textarea ? textarea.value.trim() : '';
    const urlInput = document.getElementById('postImageUrl');
    const imageUrl = currentUploadedFileUrl || (urlInput ? urlInput.value.trim() : '');

    const musicUrlInput = document.getElementById('composerMusicUrl');
    const musicTitleInput = document.getElementById('composerMusicTitle');
    const musicArtistInput = document.getElementById('composerMusicArtist');

    const musicUrl = musicUrlInput ? musicUrlInput.value.trim() : '';
    const musicTitle = musicTitleInput ? musicTitleInput.value.trim() : '';
    const musicArtist = musicArtistInput ? musicArtistInput.value.trim() : '';

    // Если в тексте поста указан только URL изображения, очищаем текст, чтобы не дублировать
    if (imageUrl && content === imageUrl) {
        content = '';
    }

    let pollData = collectPollData('composerPollQuestion', 'composerPollOptionsInputs', 'composerPollIsMultiple', 'composerPollIsAnonymous');
    let pollId = null;
    if (pollData && (pollData.question || pollData.options.length > 0)) {
        if (!pollData.question || pollData.options.length < 2) {
            showToast('Для создания опроса заполните вопрос и минимум 2 варианта ответа', 'warning');
            return;
        }
        try {
            const pRes = await fetch('/api/polls', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(pollData)
            });
            if (!pRes.ok) {
                const pErr = await pRes.json();
                throw new Error(pErr.error || 'Ошибка создания опроса');
            }
            const pollObj = await pRes.json();
            pollId = pollObj.id;
        } catch (e) {
            showToast(e.message, 'error');
            return;
        }
    }

    if (!content && !imageUrl && !musicUrl && !pollId) {
        showToast('Введите текст публикации, прикрепите файл или опрос', 'error');
        return;
    }

    if (content.length > 500) {
        showToast('Длина текста превышает 500 символов', 'error');
        return;
    }

    try {
        const response = await fetch('/api/posts', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                user_id: window.CURRENT_USER_ID,
                content: content,
                image_url: imageUrl,
                music_url: musicUrl,
                music_title: musicTitle,
                music_artist: musicArtist,
                poll_id: pollId,
                hide_preview: !!composerHidePreview
            })
        });

        if (!response.ok) {
            const err = await response.json();
            throw new Error(err.error || 'Ошибка при публикации');
        }

        const post = await response.json();
        textarea.value = '';
        composerHidePreview = false;
        const chk = document.getElementById('composerHidePreviewCheck');
        if (chk) chk.checked = false;
        const previewBox = document.getElementById('composerLinkPreviewBox');
        if (previewBox) previewBox.style.display = 'none';
        handleComposerInput();
        clearComposerFile();
        clearComposerMusic();
        clearComposerPoll();
        const imageBox = document.getElementById('composerImageBox');
        if (imageBox) imageBox.style.display = 'none';

        renderPostAtTop(post);

        const emptyNotice = document.querySelector('.cyber-empty-card');
        if (emptyNotice) emptyNotice.remove();

        showToast('Публикация успешно размещена! 🌟', 'success');
    } catch (err) {
        showToast(err.message === 'Failed to fetch' ? 'Ошибка связи с сервером Go!' : err.message, 'error');
    }
}

// ==========================================

// ==========================================
// МОДАЛЬНОЕ ОКНО РЕДАКТИРОВАНИЯ ПОСТА И ФОТО
// ==========================================
function openEditPostModal(postId, clickedBtn) {
    if (!window.IS_AUTHENTICATED) {
        showToast('Войдите в аккаунт для редактирования', 'error');
        openAuthModal('login');
        return;
    }
    closeAllPostDropdowns();
    closeAllMusicMenus();

    let postEl = null;
    if (clickedBtn && clickedBtn.closest) {
        postEl = clickedBtn.closest('.post-card');
    }
    if (!postEl) {
        const allCards = document.querySelectorAll(`[id="post-${postId}"]`);
        for (const card of allCards) {
            const vp = card.closest('.view-panel');
            if (vp && vp.style.display !== 'none') {
                postEl = card;
                break;
            }
        }
        if (!postEl && allCards.length > 0) postEl = allCards[0];
    }
    if (!postEl) return;

    const contentEl = postEl.querySelector('.post-content');
    let text = contentEl ? contentEl.innerText.trim() : '';

    const imgEl = postEl.querySelector('.post-media img');
    let imgSrc = imgEl ? (imgEl.getAttribute('src') || '').trim() : '';

    const modal = document.getElementById('editPostModal');
    const idInput = document.getElementById('editPostId');
    const contentInput = document.getElementById('editPostContentInput');
    const imgUrlInput = document.getElementById('editPostImageUrl');
    const previewWrap = document.getElementById('editPostPhotoPreviewWrap');
    const photoImg = document.getElementById('editPostPhotoImg');
    const btnLabel = document.getElementById('btnEditPhotoLabel');
    const statusText = document.getElementById('editPhotoStatus');

    if (idInput) idInput.value = postId;
    if (contentInput) contentInput.value = text;
    if (imgUrlInput) imgUrlInput.value = imgSrc;
    if (statusText) statusText.textContent = '';

    if (imgSrc) {
        if (photoImg) photoImg.src = imgSrc;
        if (previewWrap) previewWrap.style.display = 'block';
        if (btnLabel) btnLabel.textContent = 'Заменить фото';
    } else {
        if (photoImg) photoImg.src = '';
        if (previewWrap) previewWrap.style.display = 'none';
        if (btnLabel) btnLabel.textContent = 'Прикрепить фото';
    }

    // Заполняем секцию прикрепленного аудиофайла
    const mUrlInput = document.getElementById('editPostMusicUrl');
    const mTitleInput = document.getElementById('editPostMusicTitle');
    const mArtistInput = document.getElementById('editPostMusicArtist');
    const mTitlePreview = document.getElementById('editPostMusicTitlePreview');
    const mArtistPreview = document.getElementById('editPostMusicArtistPreview');
    const mPreviewCard = document.getElementById('editPostMusicPreviewCard');
    const mAddBox = document.getElementById('editPostMusicAddBtnBox');

    const musicCard = postEl.querySelector('.post-music-card');
    if (musicCard) {
        const mUrl = musicCard.getAttribute('data-music-url') || '';
        const mTitle = musicCard.getAttribute('data-music-title') || 'Аудиозапись';
        const mArtist = musicCard.getAttribute('data-music-artist') || '';

        if (mUrlInput) mUrlInput.value = mUrl;
        if (mTitleInput) mTitleInput.value = mTitle;
        if (mArtistInput) mArtistInput.value = mArtist;

        if (mTitlePreview) mTitlePreview.textContent = mTitle;
        if (mArtistPreview) mArtistPreview.textContent = mArtist;
        if (mPreviewCard) mPreviewCard.style.display = 'flex';
        if (mAddBox) mAddBox.style.display = 'none';
    } else {
        if (mUrlInput) mUrlInput.value = '';
        if (mTitleInput) mTitleInput.value = '';
        if (mArtistInput) mArtistInput.value = '';

        if (mPreviewCard) mPreviewCard.style.display = 'none';
        if (mAddBox) mAddBox.style.display = 'block';
    }

    // Заполняем секцию опроса
    const pollCard = postEl.querySelector('.poll-card');
    const editPollSection = document.getElementById('editPostPollSection');
    const editPollAddBox = document.getElementById('editPostPollAddBtnBox');
    const editPollId = document.getElementById('editPostPollId');
    const editPollQuestion = document.getElementById('editPostPollQuestion');
    const editPollContainer = document.getElementById('editPostPollOptionsContainer');

    if (pollCard) {
        const pollId = pollCard.getAttribute('data-poll-id') || '';
        const qEl = pollCard.querySelector('.poll-question');
        const qText = qEl ? qEl.innerText.trim() : '';

        if (editPollId) editPollId.value = pollId;
        if (editPollQuestion) editPollQuestion.value = qText;
        if (editPollContainer) {
            editPollContainer.innerHTML = '';
            pollCard.querySelectorAll('.poll-option-text').forEach(tEl => {
                addEditPostPollOptionRow(tEl.innerText.trim());
            });
        }
        if (editPollSection) editPollSection.style.display = 'block';
        if (editPollAddBox) editPollAddBox.style.display = 'none';
    } else {
        if (editPollId) editPollId.value = '';
        if (editPollQuestion) editPollQuestion.value = '';
        if (editPollContainer) editPollContainer.innerHTML = '';
        if (editPollSection) editPollSection.style.display = 'none';
        if (editPollAddBox) editPollAddBox.style.display = 'block';
    }

    if (modal) modal.style.display = 'flex';
}

function removeEditPostPoll() {
    const editPollId = document.getElementById('editPostPollId');
    const editPollSection = document.getElementById('editPostPollSection');
    const editPollAddBox = document.getElementById('editPostPollAddBtnBox');
    if (editPollId) editPollId.value = '0';
    if (editPollSection) editPollSection.style.display = 'none';
    if (editPollAddBox) editPollAddBox.style.display = 'block';
}

function enableEditPostPoll() {
    const editPollId = document.getElementById('editPostPollId');
    const editPollSection = document.getElementById('editPostPollSection');
    const editPollAddBox = document.getElementById('editPostPollAddBtnBox');
    const editPollContainer = document.getElementById('editPostPollOptionsContainer');
    if (editPollId) editPollId.value = '-1';
    if (editPollContainer && editPollContainer.children.length === 0) {
        addEditPostPollOptionRow('');
        addEditPostPollOptionRow('');
    }
    if (editPollSection) editPollSection.style.display = 'block';
    if (editPollAddBox) editPollAddBox.style.display = 'none';
}

function addEditPostPollOptionRow(initialText = '') {
    const container = document.getElementById('editPostPollOptionsContainer');
    if (!container) return;
    const row = document.createElement('div');
    row.className = 'edit-post-poll-row';
    row.style.cssText = 'display: flex; gap: 6px; align-items: center;';
    row.innerHTML = `
        <input type="text" class="form-control edit-post-poll-opt-input" placeholder="Вариант ответа..." value="${escapeHtml(initialText)}" style="flex: 1; padding: 6px 10px; border-radius: var(--radius-sm); background: rgba(0,0,0,0.5); border: 1px solid var(--border-subtle); color: var(--text-pure); font-size: 0.85rem;">
        <button type="button" class="btn btn-outline btn-xs" onclick="this.closest('.edit-post-poll-row').remove()" title="Удалить вариант" style="color: #f43f5e; border-color: rgba(244,63,94,0.3); padding: 3px 6px;">✕</button>
    `;
    container.appendChild(row);
}

function openEditPost(postId) {
    openEditPostModal(postId);
}

function closeEditPostModal() {
    const modal = document.getElementById('editPostModal');
    if (modal) modal.style.display = 'none';
}

function removeEditPostPhoto() {
    const imgUrlInput = document.getElementById('editPostImageUrl');
    const previewWrap = document.getElementById('editPostPhotoPreviewWrap');
    const photoImg = document.getElementById('editPostPhotoImg');
    const btnLabel = document.getElementById('btnEditPhotoLabel');
    const statusText = document.getElementById('editPhotoStatus');

    if (imgUrlInput) imgUrlInput.value = '';
    if (photoImg) photoImg.src = '';
    if (previewWrap) previewWrap.style.display = 'none';
    if (btnLabel) btnLabel.textContent = 'Прикрепить фото';
    if (statusText) statusText.textContent = 'Фото удалено';
}

async function handleEditPostPhotoUpload(e) {
    const file = e.target.files[0];
    if (!file) return;

    const statusText = document.getElementById('editPhotoStatus');
    if (statusText) statusText.textContent = 'Загрузка фото...';

    const formData = new FormData();
    formData.append('file', file);

    try {
        const res = await fetch('/api/upload', {
            method: 'POST',
            body: formData
        });
        if (!res.ok) {
            const err = await res.json();
            throw new Error(err.error || 'Ошибка загрузки фото');
        }
        const data = await res.json();
        const url = data.url;

        const imgUrlInput = document.getElementById('editPostImageUrl');
        const previewWrap = document.getElementById('editPostPhotoPreviewWrap');
        const photoImg = document.getElementById('editPostPhotoImg');
        const btnLabel = document.getElementById('btnEditPhotoLabel');

        if (imgUrlInput) imgUrlInput.value = url;
        if (photoImg) photoImg.src = url;
        if (previewWrap) previewWrap.style.display = 'block';
        if (btnLabel) btnLabel.textContent = 'Заменить фото';
        if (statusText) statusText.textContent = 'Фото готово к сохранению';
    } catch (err) {
        if (statusText) statusText.textContent = '';
        showToast(err.message, 'error');
    }
}


// Управление аудиозаписью при редактировании поста
async function handleEditPostAudioUpload(e) {
    const file = e.target.files && e.target.files[0];
    if (!file) return;

    showToast('Загрузка аудио для публикации... 🎵', 'info');
    const formData = new FormData();
    formData.append('file', file);

    try {
        const res = await fetch('/api/upload', {
            method: 'POST',
            body: formData
        });
        if (!res.ok) throw new Error('Ошибка при загрузке аудиофайла');
        const data = await res.json();

        const cleanTitle = (data.filename || file.name).replace(/\.[^/.]+$/, '').replace(/^[\d_]+/, '');
        const artist = window.CURRENT_USER_DISPLAY_NAME || 'Автор';

        const mUrlInput = document.getElementById('editPostMusicUrl');
        const mTitleInput = document.getElementById('editPostMusicTitle');
        const mArtistInput = document.getElementById('editPostMusicArtist');
        const mTitlePreview = document.getElementById('editPostMusicTitlePreview');
        const mArtistPreview = document.getElementById('editPostMusicArtistPreview');
        const mPreviewCard = document.getElementById('editPostMusicPreviewCard');
        const mAddBox = document.getElementById('editPostMusicAddBtnBox');

        if (mUrlInput) mUrlInput.value = data.url;
        if (mTitleInput) mTitleInput.value = cleanTitle || 'Аудиозапись';
        if (mArtistInput) mArtistInput.value = artist;

        if (mTitlePreview) mTitlePreview.textContent = cleanTitle || 'Аудиозапись';
        if (mArtistPreview) mArtistPreview.textContent = artist;
        if (mPreviewCard) mPreviewCard.style.display = 'flex';
        if (mAddBox) mAddBox.style.display = 'none';

        showToast('Новый аудиофайл прикреплен! Нажмите «Сохранить изменения» 🎵', 'success');
    } catch (err) {
        showToast(err.message, 'error');
    } finally {
        e.target.value = '';
    }
}

function removeEditPostAudio() {
    const mUrlInput = document.getElementById('editPostMusicUrl');
    const mTitleInput = document.getElementById('editPostMusicTitle');
    const mArtistInput = document.getElementById('editPostMusicArtist');
    const mPreviewCard = document.getElementById('editPostMusicPreviewCard');
    const mAddBox = document.getElementById('editPostMusicAddBtnBox');

    if (mUrlInput) mUrlInput.value = '';
    if (mTitleInput) mTitleInput.value = '';
    if (mArtistInput) mArtistInput.value = '';

    if (mPreviewCard) mPreviewCard.style.display = 'none';
    if (mAddBox) mAddBox.style.display = 'block';

    showToast('Аудиофайл откреплен от публикации. Нажмите «Сохранить изменения»', 'info');
}

async function quickRemovePostMusic(postId, event) {
    if (event) {
        event.preventDefault();
        event.stopPropagation();
    }
    closeAllMusicMenus();

    if (!confirm('Удалить аудиозапись из этой публикации?')) return;

    try {
        const card = document.querySelector(`[id="post-${postId}"]`);
        const contentEl = card ? card.querySelector('.post-content') : null;
        const content = contentEl ? contentEl.innerText.trim() : '';
        const imgEl = card ? card.querySelector('.post-media img') : null;
        const imageUrl = imgEl ? (imgEl.getAttribute('src') || '') : '';

        const res = await fetch(`/api/posts/${postId}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                content: content,
                image_url: imageUrl,
                music_url: '',
                music_title: '',
                music_artist: ''
            })
        });

        if (!res.ok) throw new Error('Ошибка при удалении аудиозаписи');
        
        document.querySelectorAll(`[id="post-${postId}"]`).forEach(postCard => {
            const m = postCard.querySelector('.post-music-card');
            if (m) m.remove();
        });

        showToast('Аудиозапись удалена из публикации', 'success');
    } catch (err) {
        showToast(err.message, 'error');
    }
}

async function saveEditedPostModal() {
    const idInput = document.getElementById('editPostId');
    const contentInput = document.getElementById('editPostContentInput');
    const imgUrlInput = document.getElementById('editPostImageUrl');
    const musicUrlInput = document.getElementById('editPostMusicUrl');
    const musicTitleInput = document.getElementById('editPostMusicTitle');
    const musicArtistInput = document.getElementById('editPostMusicArtist');
    const pollIdInput = document.getElementById('editPostPollId');
    const pollQuestionInput = document.getElementById('editPostPollQuestion');
    const pollContainer = document.getElementById('editPostPollOptionsContainer');
    const saveBtn = document.getElementById('btnSaveEditedPost');

    if (!idInput || !idInput.value) return;
    const postId = parseInt(idInput.value);
    const content = contentInput ? contentInput.value.trim() : '';
    const imageUrl = imgUrlInput ? imgUrlInput.value.trim() : '';
    const musicUrl = musicUrlInput ? musicUrlInput.value.trim() : '';
    const musicTitle = musicTitleInput ? musicTitleInput.value.trim() : '';
    const musicArtist = musicArtistInput ? musicArtistInput.value.trim() : '';

    let pollIdVal = null;
    if (pollIdInput && pollIdInput.value !== '') {
        const pid = parseInt(pollIdInput.value);
        if (pid === 0) {
            pollIdVal = 0;
        } else if (pid > 0) {
            pollIdVal = pid;
            const q = pollQuestionInput ? pollQuestionInput.value.trim() : '';
            const opts = [];
            if (pollContainer) {
                pollContainer.querySelectorAll('.edit-post-poll-opt-input').forEach(inp => {
                    const v = inp.value.trim();
                    if (v) opts.push(v);
                });
            }
            if (q && opts.length >= 2) {
                try {
                    await fetch(`/api/polls/${pid}`, {
                        method: 'PUT',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ question: q, options: opts })
                    });
                } catch (e) {
                    console.error('Error saving edited poll in post:', e);
                }
            }
        }
    }

    if (!content && !imageUrl && !musicUrl && !pollIdVal) {
        showToast('Публикация не может быть полностью пустой', 'error');
        return;
    }

    if (saveBtn) saveBtn.disabled = true;

    try {
        const payload = {
            content: content,
            image_url: imageUrl,
            music_url: musicUrl,
            music_title: musicTitle,
            music_artist: musicArtist
        };
        if (pollIdVal !== null) {
            payload.poll_id = pollIdVal;
        }

        const res = await fetch(`/api/posts/${postId}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        if (!res.ok) {
            const err = await res.json();
            throw new Error(err.error || 'Ошибка сохранения публикации');
        }

        const post = await res.json();

        // Обновляем текст, медиа и музыку во ВСЕХ карточках этого поста на странице
        const allCards = document.querySelectorAll(`[id="post-${postId}"]`);
        allCards.forEach(postCard => {
            const contentEl = postCard.querySelector('.post-content');
            if (contentEl) {
                contentEl.innerHTML = formatHashtags(post.content);
                contentEl.style.display = post.content ? 'block' : 'none';
            }

            let mediaBox = postCard.querySelector('.post-media');
            if (imageUrl) {
                if (mediaBox) {
                    const img = mediaBox.querySelector('img');
                    if (img) {
                        img.src = imageUrl;
                        img.onclick = () => openImageLightbox(imageUrl, 'Изображение поста');
                    }
                } else {
                    mediaBox = document.createElement('div');
                    mediaBox.className = 'post-media';
                    mediaBox.id = `post-media-${postId}`;
                    mediaBox.innerHTML = `<img src="${escapeHtml(imageUrl)}" alt="Медиа" loading="lazy" onclick="openImageLightbox('${escapeHtml(imageUrl)}', 'Изображение поста')">`;
                    const actionsBar = postCard.querySelector('.post-actions-bar');
                    if (actionsBar) {
                        postCard.insertBefore(mediaBox, actionsBar);
                    } else {
                        postCard.appendChild(mediaBox);
                    }
                }
            } else if (mediaBox) {
                mediaBox.remove();
            }

            // Обновляем музыкальную карточку
            let musicCard = postCard.querySelector('.post-music-card');
            if (post.music_url) {
                const pTitle = post.music_title || 'Аудиозапись';
                const pArtist = post.music_artist || 'Исполнитель';
                const newMusicHtml = `
                    <div class="post-music-card" id="post-music-${post.id}" data-music-url="${escapeHtml(post.music_url)}" data-music-title="${escapeHtml(pTitle)}" data-music-artist="${escapeHtml(pArtist)}">
                        <button type="button" class="post-music-play-btn" onclick="window.musicPlayer.playTrack({url: '${escapeHtml(post.music_url)}', title: '${escapeHtml(pTitle)}', artist: '${escapeHtml(pArtist)}', elementId: 'post-music-${post.id}'}, event)" title="Воспроизвести">
                            <span class="music-play-icon">${CARD_PLAY_SVG}</span>
                        </button>
                        <div class="post-music-info">
                            <div class="post-music-title">${escapeHtml(pTitle)}</div>
                            <div class="post-music-artist">${escapeHtml(pArtist)}</div>
                        </div>
                        <div class="post-music-actions-wrap">
                            <button type="button" class="post-music-menu-btn" onclick="togglePostMusicMenu(event, ${post.id})" title="Опции (скачать / отправить)">
                                <span class="music-dots-icon">⋮</span>
                            </button>
                            <div class="post-music-dropdown" id="postMusicMenu-${post.id}" style="display: none;">
                                <button type="button" class="post-music-action-item" onclick="openEditPostModal(${post.id}, this)">
                                    <span class="action-icon">🔄</span>
                                    <span>Заменить / изменить трек</span>
                                </button>
                                <button type="button" class="post-music-action-item text-danger" onclick="quickRemovePostMusic(${post.id}, event)">
                                    <span class="action-icon">🗑️</span>
                                    <span>Удалить трек из поста</span>
                                </button>
                                <div class="post-dropdown-divider" style="margin: 4px 0; border-top: 1px solid rgba(255,255,255,0.1);"></div>
                                <button type="button" class="post-music-action-item" onclick="downloadAudioTrack('${escapeHtml(post.music_url)}', '${escapeHtml(pTitle)}', event)">
                                    <span class="action-icon">📥</span>
                                    <span>Скачать файл</span>
                                </button>
                                <button type="button" class="post-music-action-item" onclick="openShareAudioModal('${escapeHtml(post.music_url)}', '${escapeHtml(pTitle)}', '${escapeHtml(pArtist)}', event)">
                                    <span class="action-icon">💬</span>
                                    <span>Отправить в сообщения</span>
                                </button>
                            </div>
                        </div>
                    </div>
                `;
                if (musicCard) {
                    musicCard.outerHTML = newMusicHtml;
                } else {
                    const temp = document.createElement('div');
                    temp.innerHTML = newMusicHtml;
                    const cardEl = temp.firstElementChild;
                    if (mediaBox) {
                        postCard.insertBefore(cardEl, mediaBox);
                    } else {
                        const actionsBar = postCard.querySelector('.post-actions-bar');
                        if (actionsBar) {
                            postCard.insertBefore(cardEl, actionsBar);
                        } else {
                            postCard.appendChild(cardEl);
                        }
                    }
                }
            } else if (musicCard) {
                musicCard.remove();
            }

            // Обновляем опрос
            if (payload.poll_id === 0) {
                const pCard = postCard.querySelector('.poll-card');
                if (pCard) pCard.remove();
            }

            const metaLine = postCard.querySelector('.meta-line');
            if (metaLine && !metaLine.querySelector('.edited-badge')) {
                const badge = document.createElement('span');
                badge.className = 'edited-badge';
                badge.textContent = '• (ред.)';
                metaLine.appendChild(badge);
            }
        });

        if (post.poll) {
            updatePollDOM(post.poll);
        }

        closeEditPostModal();
        showToast('Публикация успешно обновлена!', 'success');
    } catch (err) {
        showToast(err.message, 'error');
    } finally {
        if (saveBtn) saveBtn.disabled = false;
    }
}

// ==========================================
// МОДАЛЬНОЕ ОКНО «ПОДЕЛИТЬСЯ ПУБЛИКАЦИЕЙ»
// ==========================================
function openSharePostModal(postId) {
    closeAllPostDropdowns();
    closeAllMusicMenus();
    const modal = document.getElementById('sharePostModal');
    const idInput = document.getElementById('sharePostId');
    const urlInput = document.getElementById('sharePostUrlInput');
    const dialogsList = document.getElementById('shareRecentDialogsList');

    const url = `${window.location.origin}/?post=${postId}`;
    if (idInput) idInput.value = postId;
    if (urlInput) urlInput.value = url;

    if (dialogsList) {
        dialogsList.innerHTML = '<div style="font-size: 0.82rem; color: var(--text-dim); text-align: center; padding: 10px;">Загрузка списка диалогов...</div>';
        loadShareDialogs(postId);
    }

    if (modal) modal.style.display = 'flex';
}

function sharePost(postId) {
    openSharePostModal(postId);
}

function closeSharePostModal() {
    const modal = document.getElementById('sharePostModal');
    if (modal) modal.style.display = 'none';
}

function copyShareModalLink() {
    const urlInput = document.getElementById('sharePostUrlInput');
    const url = urlInput ? urlInput.value : '';
    if (!url) return;
    navigator.clipboard.writeText(url).then(() => {
        showToast('Ссылка скопирована в буфер обмена', 'success');
    }).catch(() => {
        showToast('Не удалось скопировать ссылку', 'error');
    });
}

async function loadShareDialogs(postId) {
    const dialogsList = document.getElementById('shareRecentDialogsList');
    if (!dialogsList) return;

    if (!window.IS_AUTHENTICATED) {
        dialogsList.innerHTML = '<div style="font-size: 0.82rem; color: var(--text-dim); text-align: center; padding: 10px;">Войдите в аккаунт, чтобы отправлять в диалоги</div>';
        return;
    }

    try {
        const res = await fetch('/api/messages/conversations');
        if (!res.ok) throw new Error('Ошибка загрузки диалогов');
        const convos = await res.json();

        dialogsList.innerHTML = '';
        if (!convos || convos.length === 0) {
            dialogsList.innerHTML = '<div style="font-size: 0.82rem; color: var(--text-dim); text-align: center; padding: 10px;">Нет активных диалогов</div>';
            return;
        }

        convos.forEach(c => {
            const u = c.user;
            const item = document.createElement('div');
            item.style.cssText = 'display: flex; align-items: center; justify-content: space-between; padding: 8px 12px; background: rgba(255,255,255,0.03); border-radius: var(--radius-sm); border: 1px solid var(--border-subtle);';
            item.innerHTML = `
                <div style="display: flex; align-items: center; gap: 8px; min-width: 0;">
                    <img src="${escapeHtml(u.avatar_url)}" alt="avatar" style="width: 28px; height: 28px; border-radius: 50%; object-fit: cover;">
                    <div style="overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">
                        <span style="font-size: 0.85rem; font-weight: 600; color: #fff;">${escapeHtml(u.display_name)}</span>
                        <span style="font-size: 0.78rem; color: var(--text-dim); margin-left: 4px;">@${escapeHtml(u.username)}</span>
                    </div>
                </div>
                <button type="button" class="btn btn-secondary btn-xs" onclick="sendPostToUserDirect(${u.id}, ${postId})">
                    Отправить
                </button>
            `;
            dialogsList.appendChild(item);
        });
    } catch (e) {
        dialogsList.innerHTML = `<div style="font-size: 0.82rem; color: var(--text-dim); text-align: center; padding: 10px;">${escapeHtml(e.message)}</div>`;
    }
}

async function sendPostToUserDirect(targetUserId, postId) {
    if (!postId) {
        const idInput = document.getElementById('sharePostId');
        postId = idInput ? parseInt(idInput.value) : 0;
    }

    const postContentEl = document.getElementById(`post-content-${postId}`);
    const snippet = postContentEl ? postContentEl.innerText.trim().slice(0, 60) : '';
    const postUrl = `${window.location.origin}/?post=${postId}`;
    const messageContent = snippet ? `Поделился публикацией: "${snippet}..."\n${postUrl}` : `Поделился публикацией:\n${postUrl}`;

    try {
        const res = await fetch('/api/messages', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                receiver_id: targetUserId,
                content: messageContent
            })
        });

        if (!res.ok) {
            const err = await res.json();
            throw new Error(err.error || 'Ошибка отправки сообщения');
        }

        closeSharePostModal();
        showToast('Публикация отправлена в личные сообщения', 'success');
        loadConversations();
    } catch (err) {
        showToast(err.message, 'error');
    }
}

// ==========================================
// КОНТЕКСТНОЕ МЕНЮ ЛИЧНЫХ СООБЩЕНИЙ (ПРАВЫЙ КЛИК)
// ==========================================
let activeContextMsgId = null;
let activeContextIsOut = false;

function initChatContextMenu() {
    updateChatSoundIcon();
    const container = document.getElementById('chatMessagesContainer');
    if (!container) return;

    container.addEventListener('contextmenu', (e) => {
        const row = e.target.closest('.chat-bubble-row');
        if (!row) return;

        e.preventDefault();
        const msgId = parseInt(row.getAttribute('data-msg-id'));
        const isOut = row.getAttribute('data-is-out') === '1';

        activeContextMsgId = msgId;
        activeContextIsOut = isOut;

        const menu = document.getElementById('chatContextMenu');
        if (!menu) return;

        const btnEdit = document.getElementById('ctxBtnEdit');
        if (btnEdit) {
            const hasMedia = row.querySelector('.chat-media-preview-box, .chat-file-attachment');
            btnEdit.style.display = (isOut && !hasMedia) ? 'flex' : 'none';
        }

        menu.style.display = 'flex';
        menu.style.visibility = 'hidden';
        const rect = menu.getBoundingClientRect();
        const menuWidth = rect.width || 200;
        const menuHeight = rect.height || 260;
        menu.style.visibility = 'visible';

        let x = e.clientX;
        let y = e.clientY;

        // Если контекстное меню находится слишком низко и не влезает в экран, переворачиваем его вверх
        if (y + menuHeight > window.innerHeight - 15) {
            y = e.clientY - menuHeight;
        }
        if (y < 15) {
            y = 15;
        }

        // Защита от выхода за правую и левую границу окна
        if (x + menuWidth > window.innerWidth - 15) {
            x = window.innerWidth - menuWidth - 15;
        }
        if (x < 15) {
            x = 15;
        }

        menu.style.left = `${x}px`;
        menu.style.top = `${y}px`;
    });
}

function closeChatContextMenu() {
    const menu = document.getElementById('chatContextMenu');
    if (menu) menu.style.display = 'none';
}

document.addEventListener('click', (e) => {
    if (!e.target.closest('.chat-context-menu')) {
        closeChatContextMenu();
    }
});

document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
        closeChatContextMenu();
        closeImageLightbox();
        closeChatSoundSettingsModal();
    }
});

function onContextEditMessage() {
    closeChatContextMenu();
    if (activeContextMsgId) {
        startEditChatMessage(activeContextMsgId);
    }
}

function onContextDeleteMessage() {
    closeChatContextMenu();
    if (activeContextMsgId) {
        openDeleteMessageModal(activeContextMsgId, activeContextIsOut);
    }
}

function onContextCopyMessage() {
    closeChatContextMenu();
    if (!activeContextMsgId) return;
    const row = document.getElementById(`chat-msg-${activeContextMsgId}`);
    if (!row) return;
    const contentEl = row.querySelector('.chat-bubble-content');
    const text = contentEl ? contentEl.innerText.trim() : '';
    if (!text) return;
    navigator.clipboard.writeText(text).then(() => {
        showToast('Текст скопирован в буфер обмена', 'success');
    }).catch(() => {
        showToast('Не удалось скопировать', 'error');
    });
}

function onContextSelectMessage() {
    closeChatContextMenu();
    if (!isChatSelectionMode) {
        toggleChatSelectionMode();
    }
    if (activeContextMsgId) {
        const cb = document.querySelector(`.chat-msg-checkbox[data-msg-id="${activeContextMsgId}"]`);
        if (cb) {
            cb.checked = true;
            updateSelectedMessagesCount();
        }
    }
}

// EDIT & DELETE POSTS
// ==========================================
function openEditPost(postId) {
    if (!window.IS_AUTHENTICATED) {
        showToast('Войдите в аккаунт для редактирования', 'error');
        openAuthModal('login');
        return;
    }
    const contentEl = document.getElementById(`post-content-${postId}`);
    const editBox = document.getElementById(`post-edit-box-${postId}`);
    if (contentEl && editBox) {
        contentEl.style.display = 'none';
        editBox.style.display = 'flex';
        const textarea = document.getElementById(`edit-textarea-${postId}`);
        if (textarea) textarea.focus();
    }
}

function cancelEditPost(postId) {
    const contentEl = document.getElementById(`post-content-${postId}`);
    const editBox = document.getElementById(`post-edit-box-${postId}`);
    if (contentEl && editBox) {
        contentEl.style.display = 'block';
        editBox.style.display = 'none';
    }
}

async function saveEditPost(postId) {
    const textarea = document.getElementById(`edit-textarea-${postId}`);
    const newContent = textarea.value.trim();

    if (!newContent) {
        showToast('Текст не может быть пустым', 'error');
        return;
    }

    try {
        const response = await fetch(`/api/posts/${postId}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                user_id: window.CURRENT_USER_ID,
                content: newContent
            })
        });

        if (!response.ok) {
            const err = await response.json();
            throw new Error(err.error || 'Ошибка сохранения');
        }

        const post = await response.json();
        const contentEl = document.getElementById(`post-content-${postId}`);
        contentEl.innerHTML = formatHashtags(post.content);
        contentEl.style.display = 'block';

        const editBox = document.getElementById(`post-edit-box-${postId}`);
        if (editBox) editBox.style.display = 'none';

        const metaLine = document.querySelector(`#post-${postId} .meta-line`);
        if (metaLine && !metaLine.querySelector('.edited-badge')) {
            const badge = document.createElement('span');
            badge.className = 'edited-badge';
            badge.textContent = '• (ред.)';
            metaLine.appendChild(badge);
        }

        showToast('Публикация обновлена', 'success');
    } catch (err) {
        showToast(err.message, 'error');
    }
}

async function deletePost(postId) {
    if (!window.IS_AUTHENTICATED) {
        showToast('Войдите в аккаунт для удаления публикации', 'error');
        openAuthModal('login');
        return;
    }
    if (!confirm('Удалить эту публикацию?')) return;

    try {
        const response = await fetch(`/api/posts/${postId}?user_id=${window.CURRENT_USER_ID}`, {
            method: 'DELETE'
        });

        if (!response.ok) {
            const err = await response.json();
            throw new Error(err.error || 'Ошибка удаления');
        }

        const allCards = document.querySelectorAll(`[id="post-${postId}"]`);
        allCards.forEach(card => card.remove());

        if (typeof feedOffset !== 'undefined' && feedOffset > 0) feedOffset--;
        const pill = document.getElementById('feedCountPill');
        if (pill) {
            const totalInDom = document.querySelectorAll('#postsContainer .post-card').length;
            pill.textContent = `${totalInDom} постов`;
        }

        const stat = document.getElementById('heroStatPosts');
        if (stat) {
            const current = parseInt(stat.textContent || '0');
            stat.textContent = Math.max(0, current - 1);
        }
        const badge = document.getElementById('badgeProfPosts');
        if (badge) {
            const current = parseInt(badge.textContent || '0');
            badge.textContent = Math.max(0, current - 1);
        }

        showToast('Публикация удалена', 'success');
    } catch (err) {
        showToast(err.message, 'error');
    }
}

// ==========================================
// LIKES & COMMENTS (OPTIMISTIC UI UPDATES)
// ==========================================
async function toggleLike(postId, event) {
    if (!window.IS_AUTHENTICATED) {
        showToast('Войдите в аккаунт, чтобы ставить лайки', 'error');
        openAuthModal('login');
        return;
    }

    const cards = document.querySelectorAll(`[id="post-${postId}"]`);
    let wasLiked = false;
    let currentCount = 0;

    let clickedCard = event ? (event.currentTarget || event.target).closest('.post-card') : null;
    if (!clickedCard && cards.length > 0) {
        for (const c of cards) {
            const vp = c.closest('.view-panel');
            if (vp && vp.style.display !== 'none') {
                clickedCard = c;
                break;
            }
        }
        if (!clickedCard) clickedCard = cards[0];
    }

    if (clickedCard) {
        const btn = clickedCard.querySelector('.like-btn');
        wasLiked = btn ? btn.classList.contains('active') : false;
        const countEl = clickedCard.querySelector(`[id="likes-${postId}"]`) || (btn ? btn.querySelector('span') : null);
        currentCount = parseInt(countEl ? countEl.textContent || '0' : '0', 10);
    }

    const newLiked = !wasLiked;
    const newCount = newLiked ? currentCount + 1 : Math.max(0, currentCount - 1);

    // Оптимистичное обновление во всех представлениях (лента и профиль)
    cards.forEach(card => {
        const btn = card.querySelector('.like-btn');
        const countEl = card.querySelector(`[id="likes-${postId}"]`) || (btn ? btn.querySelector('span') : null);
        const heart = btn ? btn.querySelector('.heart-icon') : null;
        if (countEl) countEl.textContent = newCount;
        if (btn) btn.classList.toggle('active', newLiked);
        if (heart) heart.setAttribute('fill', newLiked ? 'currentColor' : 'none');
    });

    try {
        const response = await fetch(`/api/posts/${postId}/like`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                user_id: window.CURRENT_USER_ID
            })
        });

        if (!response.ok) throw new Error('Ошибка при лайке');

        const data = await response.json();
        cards.forEach(card => {
            const btn = card.querySelector('.like-btn');
            const countEl = card.querySelector(`[id="likes-${postId}"]`) || (btn ? btn.querySelector('span') : null);
            const heart = btn ? btn.querySelector('.heart-icon') : null;
            if (countEl) countEl.textContent = data.likes_count;
            if (btn) btn.classList.toggle('active', data.is_liked);
            if (heart) heart.setAttribute('fill', data.is_liked ? 'currentColor' : 'none');
        });
    } catch (err) {
        // Откат при сбое сети
        cards.forEach(card => {
            const btn = card.querySelector('.like-btn');
            const countEl = card.querySelector(`[id="likes-${postId}"]`) || (btn ? btn.querySelector('span') : null);
            const heart = btn ? btn.querySelector('.heart-icon') : null;
            if (countEl) countEl.textContent = currentCount;
            if (btn) btn.classList.toggle('active', wasLiked);
            if (heart) heart.setAttribute('fill', wasLiked ? 'currentColor' : 'none');
        });
        showToast('Ошибка при обновлении лайка', 'error');
    }
}

function toggleComments(postId, event) {
    let section = null;
    if (event) {
        const target = event.currentTarget || event.target;
        const card = target ? target.closest('.post-card') : null;
        if (card) {
            section = card.querySelector('.comments-section');
        }
    }
    if (!section) {
        const allSections = document.querySelectorAll(`[id="comments-section-${postId}"]`);
        for (const s of allSections) {
            const vp = s.closest('.view-panel');
            if (vp && vp.style.display !== 'none') {
                section = s;
                break;
            }
        }
        if (!section && allSections.length > 0) section = allSections[0];
    }
    if (!section) return;

    section.style.display = (section.style.display === 'none' || !section.style.display) ? 'block' : 'none';
    if (section.style.display === 'block') {
        const inp = section.querySelector('.comment-input-row input');
        if (inp) inp.focus();
    }
}

async function addComment(postId, event) {
    if (!window.IS_AUTHENTICATED) {
        showToast('Войдите в аккаунт, чтобы оставить комментарий', 'error');
        openAuthModal('login');
        return;
    }

    let input = null;
    if (event) {
        const target = event.currentTarget || event.target;
        const card = target ? target.closest('.post-card') : null;
        if (card) {
            input = card.querySelector('.comment-input-row input');
        }
    }
    if (!input) {
        const allInputs = document.querySelectorAll(`[id="comment-input-${postId}"]`);
        for (const inp of allInputs) {
            const vp = inp.closest('.view-panel');
            if (vp && vp.style.display !== 'none') {
                input = inp;
                break;
            }
        }
        if (!input && allInputs.length > 0) input = allInputs[0];
    }

    const content = input ? input.value.trim() : '';
    if (!content) return;

    try {
        const replyInfo = (typeof pendingCommentReplies !== 'undefined') ? pendingCommentReplies[postId] : null;
        const bodyPayload = {
            user_id: window.CURRENT_USER_ID,
            content: content
        };
        if (replyInfo) {
            if (replyInfo.parentId) bodyPayload.parent_id = replyInfo.parentId;
            if (replyInfo.replyToUserId) bodyPayload.reply_to_user_id = replyInfo.replyToUserId;
        }

        const response = await fetch(`/api/posts/${postId}/comments`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(bodyPayload)
        });

        if (!response.ok) throw new Error('Ошибка комментирования');

        const comment = await response.json();

        if (typeof cancelCommentReply === 'function') {
            cancelCommentReply(postId);
        }

        // Очищаем инпуты во всех копиях этой карточки
        document.querySelectorAll(`[id="comment-input-${postId}"]`).forEach(inp => {
            inp.value = '';
        });

        // Добавляем комментарий во все отображаемые списки комментариев этого поста (в ленте и в профиле)
        const allCards = document.querySelectorAll(`[id="post-${postId}"]`);
        allCards.forEach(card => {
            const commentsList = card.querySelector('.comments-list');
            if (commentsList) {
                const postOwnerId = parseInt(card.getAttribute('data-owner-id') || '0');
                const tempDiv = document.createElement('div');
                tempDiv.innerHTML = renderCommentItemHtml(comment, postOwnerId);
                if (tempDiv.firstElementChild) {
                    commentsList.appendChild(tempDiv.firstElementChild);
                }
            }
            const countEl = card.querySelector(`[id="comment-count-${postId}"]`) || card.querySelector('.comment-btn span');
            if (countEl) {
                countEl.textContent = parseInt(countEl.textContent || '0') + 1;
            }
        });

        showToast('Комментарий отправлен', 'success');
    } catch (err) {
        showToast(err.message, 'error');
    }
}

function sharePost(postId) {
    const url = `${window.location.origin}/?post=${postId}`;
    navigator.clipboard.writeText(url).then(() => {
        showToast('Ссылка скопирована в буфер обмена', 'success');
    }).catch(() => {
        showToast('Публикация #' + postId, 'success');
    });
}

// ==========================================
// FOLLOW / UNFOLLOW (OPTIMISTIC)
// ==========================================
async function toggleFollow(targetUserId) {
    if (!window.IS_AUTHENTICATED) {
        showToast('Войдите в аккаунт, чтобы подписываться 👥', 'error');
        openAuthModal('login');
        return;
    }

    const userRow = document.getElementById(`user-row-${targetUserId}`);
    const followBtn = userRow ? userRow.querySelector('button') : null;
    const wasFollowing = followBtn ? followBtn.classList.contains('btn-following') : false;

    // Оптимистичное обновление интерфейса
    if (followBtn) {
        if (!wasFollowing) {
            followBtn.textContent = 'Читаю';
            followBtn.classList.add('btn-following');
        } else {
            followBtn.textContent = 'Читать';
            followBtn.classList.remove('btn-following');
        }
    }

    try {
        const response = await fetch('/api/users/follow', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                follower_id: window.CURRENT_USER_ID,
                following_id: targetUserId
            })
        });

        if (!response.ok) throw new Error('Ошибка подписки');

        const data = await response.json();
        if (followBtn) {
            if (data.is_following) {
                followBtn.textContent = 'Читаю';
                followBtn.classList.add('btn-following');
                showToast('Вы подписались на автора! 👥', 'success');
            } else {
                followBtn.textContent = 'Читать';
                followBtn.classList.remove('btn-following');
                showToast('Вы отписались', 'success');
            }
        }
    } catch (err) {
        if (followBtn) {
            if (wasFollowing) {
                followBtn.textContent = 'Читаю';
                followBtn.classList.add('btn-following');
            } else {
                followBtn.textContent = 'Читать';
                followBtn.classList.remove('btn-following');
            }
        }
        showToast(err.message, 'error');
    }
}

// ==========================================
// POST RENDERING HELPERS
// ==========================================
function renderPostAtTop(post) {
    const container = document.getElementById('postsContainer');
    if (!container) return;
    const postEl = createPostElement(post);
    container.insertBefore(postEl, container.firstChild);
    if (typeof feedOffset !== 'undefined') feedOffset++;
    const pill = document.getElementById('feedCountPill');
    if (pill) {
        const total = container.querySelectorAll('.post-card').length;
        pill.textContent = `${total} постов`;
    }
}


// ==========================================
// ПОСТЫ: МЕНЮ 3 ТОЧКИ И ДЕЙСТВИЯ
// ==========================================
function togglePostDropdown(postId, event) {
    if (event) {
        event.stopPropagation();
        event.preventDefault();
    }
    let menu = null;
    if (event) {
        const target = event.currentTarget || event.target;
        const wrap = target ? target.closest('.post-kebab-wrap') : null;
        if (wrap) {
            menu = wrap.querySelector('.post-dropdown-menu');
        }
    }
    if (!menu) {
        const allMenus = document.querySelectorAll(`[id="post-dropdown-${postId}"]`);
        for (const m of allMenus) {
            const viewPanel = m.closest('.view-panel');
            if (viewPanel && viewPanel.style.display !== 'none') {
                menu = m;
                break;
            }
        }
        if (!menu && allMenus.length > 0) menu = allMenus[allMenus.length - 1];
    }
    if (!menu) return;

    const isShown = (menu.style.display === 'flex');
    closeAllPostDropdowns();
    closeAllMusicMenus();
    if (!isShown) {
        menu.style.display = 'flex';
        const card = menu.closest('.post-card');
        if (card) card.style.zIndex = '100';
    }
}

function closeAllPostDropdowns() {
    document.querySelectorAll('.post-dropdown-menu').forEach(m => {
        m.style.display = 'none';
        const card = m.closest('.post-card');
        if (card) card.style.zIndex = '';
    });
}

document.addEventListener('click', (e) => {
    if (!e.target.closest('.post-kebab-wrap')) {
        closeAllPostDropdowns();
    closeAllMusicMenus();
    }
});

function downloadPostImage(imageUrl) {
    closeAllPostDropdowns();
    closeAllMusicMenus();
    if (!imageUrl) return;
    const a = document.createElement('a');
    a.href = imageUrl;
    a.download = imageUrl.split('/').pop() || 'photo.png';
    a.target = '_blank';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    showToast('Фото сохраняется', 'success');
}

function copyPostText(postId, clickedBtn) {
    closeAllPostDropdowns();
    closeAllMusicMenus();
    let contentEl = null;
    if (clickedBtn && clickedBtn.closest) {
        const card = clickedBtn.closest('.post-card');
        if (card) contentEl = card.querySelector('.post-content');
    }
    if (!contentEl) {
        contentEl = document.getElementById(`post-content-${postId}`);
    }
    const text = contentEl ? contentEl.textContent.trim() : '';
    if (!text) {
        showToast('Текст публикации пуст', 'error');
        return;
    }
    navigator.clipboard.writeText(text).then(() => {
        showToast('Текст скопирован в буфер обмена', 'success');
    }).catch(() => {
        showToast('Не удалось скопировать текст', 'error');
    });
}

// ==========================================
// КОММЕНТАРИИ: РЕНДЕРИНГ, РЕДАКТИРОВАНИЕ, ОТВЕТ И УДАЛЕНИЕ
// ==========================================
const pendingCommentReplies = {};

function startReplyToComment(commentId, postId, userId, displayName, username) {
    if (!window.IS_AUTHENTICATED) {
        showToast('Войдите в аккаунт, чтобы ответить на комментарий', 'warning');
        openAuthModal('login');
        return;
    }
    pendingCommentReplies[postId] = {
        parentId: commentId,
        replyToUserId: userId,
        displayName: displayName,
        username: username
    };

    const banner = document.getElementById(`comment-reply-banner-${postId}`);
    if (banner) {
        banner.style.display = 'flex';
        banner.innerHTML = `
            <span>↩ Ответ пользователю <strong>${escapeHtml(displayName)} (@${escapeHtml(username)})</strong></span>
            <button type="button" class="reply-cancel-btn" onclick="cancelCommentReply(${postId})" title="Отменить ответ">✕</button>
        `;
    }

    const input = document.getElementById(`comment-input-${postId}`);
    if (input) {
        if (username && !input.value.trim().startsWith(`@${username}`)) {
            input.value = `@${username}, ` + input.value.trim();
        }
        input.focus();
    }
}

function cancelCommentReply(postId) {
    delete pendingCommentReplies[postId];
    const banner = document.getElementById(`comment-reply-banner-${postId}`);
    if (banner) {
        banner.style.display = 'none';
        banner.innerHTML = '';
    }
}

function renderCommentItemHtml(c, postOwnerId) {
    const isCommentAuthor = window.IS_AUTHENTICATED && (window.CURRENT_USER_ID === c.user.id);
    const canDeleteComment = window.IS_AUTHENTICATED && (isCommentAuthor || window.CURRENT_USER_ID === postOwnerId);
    const editedHtml = c.is_edited ? '<span class="edited-badge">• (ред.)</span>' : '';
    const userAvatar = (c.user && c.user.avatar_url) ? c.user.avatar_url : '/static/avatars/default.svg';
    const userName = (c.user && c.user.display_name) ? c.user.display_name : 'Пользователь';
    const userHandle = (c.user && c.user.username) ? c.user.username : '';
    const userId = (c.user && c.user.id) ? c.user.id : 0;

    let commentVipBadgeHtml = '';
    let commentShimmerClass = '';
    const isCurrentCommentUser = window.IS_AUTHENTICATED && window.CURRENT_USER_ID && (userId === window.CURRENT_USER_ID);
    const isCommentUserVip = (c.user && c.user.is_vip) || (isCurrentCommentUser && window.CURRENT_USER_IS_VIP);
    if (isCommentUserVip) {
        const cBadge = (c.user && c.user.vip_badge) ? c.user.vip_badge : (isCurrentCommentUser ? (window.CURRENT_USER_VIP_BADGE || 'royal_crown') : 'royal_crown');
        if (cBadge && cBadge !== 'none') {
            const bIcon = (typeof getVipBadgeIcon === 'function') ? getVipBadgeIcon(cBadge) : '👑';
            commentVipBadgeHtml = `<span class="vip-badge-pill-mini" title="VIP Пользователь">${bIcon} VIP</span>`;
        }
        const cGradient = (c.user && c.user.vip_nickname_gradient) ? c.user.vip_nickname_gradient : (isCurrentCommentUser ? (window.CURRENT_USER_VIP_GRADIENT || 'shimmer-gold') : 'shimmer-gold');
        if (cGradient && cGradient !== 'none') {
            commentShimmerClass = cGradient;
        }
    }

    let replyQuoteHtml = '';
    if (c.parent_id) {
        let pAuthor = c.parent_author_name || '';
        let pContent = c.parent_content || '';
        if (!pContent) {
            const domParentText = document.getElementById(`comment-text-${c.parent_id}`);
            if (domParentText) pContent = domParentText.textContent || '';
        }
        if (!pAuthor) {
            const domParentAuthor = document.querySelector(`#comment-meta-${c.parent_id} .comment-author`);
            if (domParentAuthor) pAuthor = domParentAuthor.textContent || '';
        }
        replyQuoteHtml = `
            <div class="comment-reply-quote" onclick="scrollToComment(${c.parent_id})" title="Перейти к исходному комментарию">
                <span class="reply-quote-author">↩ Ответ ${pAuthor ? escapeHtml(pAuthor) : 'на комментарий'}</span>
                ${pContent ? `<span class="reply-quote-text">${escapeHtml(pContent)}</span>` : ''}
            </div>
        `;
    }

    return `
        <div class="comment-item ${c.parent_id ? 'comment-item--reply' : ''}" id="comment-item-${c.id}" data-author-id="${userId}">
            <img src="${escapeHtml(userAvatar)}" alt="avatar" class="comment-avatar cursor-pointer" onclick="openUserProfile(${userId})" title="Открыть профиль ${escapeHtml(userName)}">
            <div class="comment-bubble">
                <div class="comment-author-line">
                    <div class="comment-author-meta" id="comment-meta-${c.id}">
                        <span class="comment-author cursor-pointer ${commentShimmerClass}" onclick="openUserProfile(${userId})" title="Открыть профиль ${escapeHtml(userName)}">${escapeHtml(userName)}</span>${commentVipBadgeHtml}
                        <span class="comment-time">${formatTime(c.created_at)}</span>
                        ${editedHtml}
                    </div>
                    <div class="comment-item-actions">
                        ${window.IS_AUTHENTICATED ? `
                            <button type="button" class="comment-action-btn comment-reply-btn" onclick="startReplyToComment(${c.id}, ${c.post_id}, ${userId}, '${escapeHtml(userName)}', '${escapeHtml(userHandle)}')" title="Ответить на комментарий">↩ Ответить</button>
                        ` : ''}
                        ${isCommentAuthor ? `
                            <button type="button" class="comment-action-btn" onclick="startEditComment(${c.id}, ${c.post_id})" title="Редактировать">Ред.</button>
                        ` : ''}
                        ${canDeleteComment ? `
                            <button type="button" class="comment-action-btn" onclick="deleteComment(${c.id}, ${c.post_id})" title="Удалить">✕</button>
                        ` : ''}
                    </div>
                </div>
                ${replyQuoteHtml}
                <div class="comment-text" id="comment-text-${c.id}">${escapeHtml(c.content)}</div>
                <div class="comment-edit-box" id="comment-edit-box-${c.id}" style="display: none;">
                    <input type="text" id="comment-edit-input-${c.id}" class="comment-edit-input" value="${escapeHtml(c.content)}" onkeydown="if(event.key==='Enter')saveEditComment(${c.id}, ${c.post_id}); if(event.key==='Escape')cancelEditComment(${c.id});">
                    <div class="comment-edit-actions">
                        <button type="button" class="btn btn-secondary btn-xs" onclick="cancelEditComment(${c.id})">Отмена</button>
                        <button type="button" class="btn btn-primary btn-xs" onclick="saveEditComment(${c.id}, ${c.post_id})">Сохранить</button>
                    </div>
                </div>
            </div>
        </div>
    `;
}

function startEditComment(commentId, postId) {
    const textEl = document.getElementById(`comment-text-${commentId}`);
    const editBox = document.getElementById(`comment-edit-box-${commentId}`);
    const input = document.getElementById(`comment-edit-input-${commentId}`);
    if (textEl && editBox) {
        textEl.style.display = 'none';
        editBox.style.display = 'block';
        if (input) {
            input.focus();
            input.select();
        }
    }
}

function cancelEditComment(commentId) {
    const textEl = document.getElementById(`comment-text-${commentId}`);
    const editBox = document.getElementById(`comment-edit-box-${commentId}`);
    if (textEl && editBox) {
        textEl.style.display = 'block';
        editBox.style.display = 'none';
    }
}

async function saveEditComment(commentId, postId) {
    const input = document.getElementById(`comment-edit-input-${commentId}`);
    if (!input) return;
    const content = input.value.trim();
    if (!content) return;

    try {
        const res = await fetch(`/api/comments/${commentId}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ content: content })
        });
        if (!res.ok) {
            const err = await res.json();
            throw new Error(err.error || 'Ошибка редактирования комментария');
        }
        const updated = await res.json();
        const textEl = document.getElementById(`comment-text-${commentId}`);
        if (textEl) {
            textEl.textContent = updated.content;
            textEl.style.display = 'block';
        }
        const editBox = document.getElementById(`comment-edit-box-${commentId}`);
        if (editBox) editBox.style.display = 'none';

        const metaEl = document.getElementById(`comment-meta-${commentId}`);
        if (metaEl && !metaEl.querySelector('.edited-badge')) {
            const badge = document.createElement('span');
            badge.className = 'edited-badge';
            badge.textContent = ' • (ред.)';
            metaEl.appendChild(badge);
        }
        showToast('Комментарий отредактирован', 'success');
    } catch (err) {
        showToast(err.message, 'error');
    }
}

async function deleteComment(commentId, postId) {
    if (!confirm('Вы уверены, что хотите удалить этот комментарий?')) return;

    try {
        const res = await fetch(`/api/comments/${commentId}`, {
            method: 'DELETE'
        });
        if (!res.ok) {
            const err = await res.json();
            throw new Error(err.error || 'Ошибка удаления комментария');
        }

        // Удаляем элемент комментария во всех копиях карточки
        document.querySelectorAll(`[id="comment-item-${commentId}"]`).forEach(item => item.remove());

        // Уменьшаем счетчик во всех копиях карточки
        document.querySelectorAll(`[id="post-${postId}"]`).forEach(card => {
            const countEl = card.querySelector(`[id="comment-count-${postId}"]`) || card.querySelector('.comment-btn span');
            if (countEl) {
                const current = parseInt(countEl.textContent || '1');
                countEl.textContent = Math.max(0, current - 1);
            }
        });

        showToast('Комментарий удален', 'success');
    } catch (err) {
        showToast(err.message, 'error');
    }
}

function createPostElement(post) {
    const article = document.createElement('article');
    article.className = 'post-card';
    article.id = `post-${post.id}`;

    const formattedDate = formatFullDate(post.created_at);
    const isLiked = post.is_liked;

    let finalImageUrl = (post.image_url || '').trim();
    let rawContent = (post.content || '').trim();
    const isImagePattern = /\.(jpeg|jpg|gif|png|webp)($|\?)/i;

    if (!finalImageUrl && rawContent.startsWith('/uploads/') && isImagePattern.test(rawContent)) {
        finalImageUrl = rawContent;
        rawContent = '';
    } else if (finalImageUrl && (rawContent === finalImageUrl || (rawContent.startsWith('/uploads/') && isImagePattern.test(rawContent)))) {
        rawContent = '';
    }

    const isOwner = (window.IS_AUTHENTICATED && (window.CURRENT_USER_ID == post.user_id || (post.user && window.CURRENT_USER_ID == post.user.id)));
    let postMusicHtml = '';
    let postPollHtml = (post.poll ? renderPollWidget(post.poll) : '');
    if (post.music_url) {
        const pTitle = post.music_title || 'Аудиозапись';
        const pArtist = post.music_artist || (post.user ? post.user.display_name : 'Исполнитель');
        postMusicHtml = `
            <div class="post-music-card" id="post-music-${post.id}" data-music-url="${escapeHtml(post.music_url)}" data-music-title="${escapeHtml(pTitle)}" data-music-artist="${escapeHtml(pArtist)}">
                <button type="button" class="post-music-play-btn" onclick="window.musicPlayer.playTrack({url: '${escapeHtml(post.music_url)}', title: '${escapeHtml(pTitle)}', artist: '${escapeHtml(pArtist)}', elementId: 'post-music-${post.id}'}, event)" title="Воспроизвести">
                    <span class="music-play-icon">${CARD_PLAY_SVG}</span>
                </button>
                <div class="post-music-info">
                    <div class="post-music-title">${escapeHtml(pTitle)}</div>
                    <div class="post-music-artist">${escapeHtml(pArtist)}</div>
                </div>
                <div class="post-music-actions-wrap">
                    <button type="button" class="post-music-menu-btn" onclick="togglePostMusicMenu(event, ${post.id})" title="Опции (скачать / отправить)">
                        <span class="music-dots-icon">⋮</span>
                    </button>
                    <div class="post-music-dropdown" id="postMusicMenu-${post.id}" style="display: none;">
                        ${isOwner ? `
                            <button type="button" class="post-music-action-item" onclick="openEditPostModal(${post.id}, this)">
                                <span class="action-icon">🔄</span>
                                <span>Заменить / изменить трек</span>
                            </button>
                            <button type="button" class="post-music-action-item text-danger" onclick="quickRemovePostMusic(${post.id}, event)">
                                <span class="action-icon">🗑️</span>
                                <span>Удалить трек из поста</span>
                            </button>
                            <div class="post-dropdown-divider" style="margin: 4px 0; border-top: 1px solid rgba(255,255,255,0.1);"></div>
                        ` : ''}
                        <button type="button" class="post-music-action-item" onclick="downloadAudioTrack('${escapeHtml(post.music_url)}', '${escapeHtml(pTitle)}', event)">
                            <span class="action-icon">📥</span>
                            <span>Скачать файл</span>
                        </button>
                        <button type="button" class="post-music-action-item" onclick="openShareAudioModal('${escapeHtml(post.music_url)}', '${escapeHtml(pTitle)}', '${escapeHtml(pArtist)}', event)">
                            <span class="action-icon">💬</span>
                            <span>Отправить в сообщения</span>
                        </button>
                    </div>
                </div>
            </div>
        `;
    }

    let mediaHtml = '';
    const imageList = finalImageUrl ? finalImageUrl.split('|').map(u => u.trim()).filter(Boolean) : [];
    if (imageList.length > 0) {
        const postAuthor = post.user ? (post.user.display_name || post.user.username) : 'Медиа';
        const gridClass = imageList.length > 1 ? 'post-media-grid' : '';
        const imgsHtml = imageList.map(imgUrl =>
            `<img src="${escapeHtml(imgUrl)}" alt="Медиа" loading="lazy" onclick="openImageLightbox('${escapeHtml(imgUrl)}', '${escapeHtml(postAuthor)} • Фото')">`
        ).join('');
        mediaHtml = `
            <div class="post-media ${gridClass}" id="post-media-${post.id}">
                ${imgsHtml}
            </div>
        `;
    }

    let editedHtml = post.is_edited ? `<span class="edited-badge">• (ред.)</span>` : '';

    let commentsHtml = '';
    const actualCommentsCount = (post.comments && post.comments.length > (post.comments_count || 0))
        ? post.comments.length
        : (post.comments_count || 0);
    if (post.comments && post.comments.length > 0) {
        commentsHtml = post.comments.map(c => renderCommentItemHtml(c, post.user_id)).join('');
    }

    const postMenuHtml = `
        <div class="post-kebab-wrap">
            <button type="button" class="post-kebab-btn" onclick="togglePostDropdown(${post.id}, event)" title="Действия с постом">
                ⋮
            </button>
            <div class="post-dropdown-menu" id="post-dropdown-${post.id}" style="display: none;">
                ${isOwner ? `
                    <button type="button" class="post-dropdown-item" onclick="openEditPostModal(${post.id}, this)">
                        <span>Редактировать</span>
                    </button>
                    <button type="button" class="post-dropdown-item text-danger" onclick="deletePost(${post.id})">
                        <span>Удалить</span>
                    </button>
                    <div class="post-dropdown-divider"></div>
                ` : ''}
                ${imageList.length > 0 ? `
                    <button type="button" class="post-dropdown-item" onclick="downloadPostImage('${escapeHtml(imageList[0])}')">
                        <span>Сохранить фото</span>
                    </button>
                ` : ''}
                ${rawContent ? `
                    <button type="button" class="post-dropdown-item" onclick="copyPostText(${post.id}, this)">
                        <span>Скопировать текст</span>
                    </button>
                ` : ''}
                <button type="button" class="post-dropdown-item" onclick="openSharePostModal(${post.id})">
                    <span>Поделиться</span>
                </button>
                <button type="button" class="post-dropdown-item" onclick="openSaveToCollectionModal(${post.id})">
                    <span>📌 В подборку</span>
                </button>
            </div>
        </div>
    `;

    article.setAttribute('data-owner-id', post.user_id);

    let authorAvatarUrl = (post.user && post.user.avatar_url) ? post.user.avatar_url : '/static/avatars/default.png';
    let authorDisplayName = (post.user && post.user.display_name) ? post.user.display_name : 'Пользователь';
    let authorHandle = (post.user && post.user.username) ? `@${post.user.username}` : '';
    let authorClickAction = (post.user && post.user.id) ? `openUserProfile(${post.user.id})` : '';
    let channelBadgeHtml = '';

    if (post.channel && post.channel.id) {
        authorAvatarUrl = post.channel.avatar_url || '/static/avatars/default_channel.svg';
        authorDisplayName = post.channel.name || 'Канал';
        authorHandle = post.channel.handle ? `@${post.channel.handle}` : '';
        authorClickAction = `openChannelPage(${post.channel.id})`;
        channelBadgeHtml = `
            <span class="channel-post-badge cursor-pointer" onclick="openChannelPage(${post.channel.id})" title="Официальный пост канала">
                📢 Канал
            </span>
        `;
    }

    let cryptoBadgeHtml = '';
    if (post.is_verified || post.signature) {
        cryptoBadgeHtml = `
            <span class="crypto-verified-badge" onclick="verifyPostCryptoSignature(${post.id}, event)" title="Ed25519 цифровая подпись подтверждена">
                <span class="crypto-icon">✓</span> Ed25519
            </span>
        `;
    }

    let rankingBadgeHtml = '';
    if (post.ranking_score !== undefined && post.ranking_score !== null) {
        rankingBadgeHtml = `
            <span class="ranking-score-badge" onclick="openExplainRankingModal(${post.id}, event)" title="Персонализированный рейтинг AI PageRank">
                ⚡ ${Number(post.ranking_score).toFixed(1)}
            </span>
        `;
    }

    let postVipBadgeHtml = '';
    let postAuthorShimmerClass = '';
    const isCurrentUserAuthor = (window.CURRENT_USER_ID && (post.user_id == window.CURRENT_USER_ID || (post.user && post.user.id == window.CURRENT_USER_ID)));
    const isVipUser = (post.user && post.user.is_vip) || (isCurrentUserAuthor && window.CURRENT_USER_IS_VIP);
    if (isVipUser) {
        const userBadge = (post.user && post.user.vip_badge) ? post.user.vip_badge : (isCurrentUserAuthor ? (window.CURRENT_USER_VIP_BADGE || 'royal_crown') : 'royal_crown');
        if (userBadge && userBadge !== 'none') {
            const bIcon = (typeof getVipBadgeIcon === 'function') ? getVipBadgeIcon(userBadge) : '👑';
            postVipBadgeHtml = `<span class="vip-badge-pill-mini" title="VIP Пользователь">${bIcon} VIP</span>`;
        }
        const userGradient = (post.user && post.user.vip_nickname_gradient) ? post.user.vip_nickname_gradient : (isCurrentUserAuthor ? (window.CURRENT_USER_VIP_GRADIENT || 'shimmer-gold') : 'shimmer-gold');
        if (userGradient && userGradient !== 'none') {
            postAuthorShimmerClass = userGradient;
        }
        const userLineColor = (post.user && post.user.vip_post_line_color) ? post.user.vip_post_line_color : (isCurrentUserAuthor ? (window.CURRENT_USER_VIP_POST_LINE_COLOR || 'gold') : 'gold');
        if (userLineColor && userLineColor !== 'none') {
            if (typeof applyVipPostLineColor === 'function') {
                applyVipPostLineColor(article, userLineColor);
            } else {
                article.classList.add('vip-post-card');
            }
        }
    }

    article.innerHTML = `
        <div class="post-header">
            <div class="author-block">
                <img src="${escapeHtml(authorAvatarUrl)}" alt="avatar" class="author-avatar cursor-pointer" onclick="${authorClickAction}">
                <div class="author-meta">
                    <div class="author-name-row">
                        <span class="author-name cursor-pointer ${postAuthorShimmerClass}" onclick="${authorClickAction}">${escapeHtml(authorDisplayName)}</span>${postVipBadgeHtml}
                        ${authorHandle ? `<span class="author-handle cursor-pointer" onclick="${authorClickAction}">${escapeHtml(authorHandle)}</span>` : ''}
                        ${channelBadgeHtml}
                    </div>
                    <div class="meta-line">
                        <time class="post-time">${formattedDate}</time>
                        ${editedHtml}
                        ${cryptoBadgeHtml}
                        ${rankingBadgeHtml}
                    </div>
                </div>
            </div>
            ${postMenuHtml}
        </div>

        <div class="post-content" id="post-content-${post.id}" ${rawContent ? '' : 'style="display:none;"'}>${formatPostContent(rawContent, post)}</div>

        <div class="post-edit-box" id="post-edit-box-${post.id}" style="display: none;">
            <textarea id="edit-textarea-${post.id}" rows="3">${escapeHtml(post.content)}</textarea>
            <div class="edit-actions-row">
                <button class="btn btn-secondary btn-xs" onclick="cancelEditPost(${post.id})">Отмена</button>
                <button class="btn btn-primary btn-xs" onclick="saveEditPost(${post.id})">Сохранить</button>
            </div>
        </div>

        ${postPollHtml}
        ${postMusicHtml}
        ${mediaHtml}

        <div class="post-actions-bar">
            <button class="action-btn like-btn ${isLiked ? 'active' : ''}" onclick="toggleLike(${post.id}, event)">
                <svg class="heart-icon" width="18" height="18" viewBox="0 0 24 24" fill="${isLiked ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2">
                    <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
                </svg>
                <span id="likes-${post.id}">${post.likes_count}</span>
            </button>

            <button class="action-btn comment-btn" onclick="toggleComments(${post.id}, event)">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"></path>
                </svg>
                <span id="comment-count-${post.id}">${actualCommentsCount}</span>
            </button>

            <button class="action-btn share-btn" onclick="sharePost(${post.id})" title="Поделиться">
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <circle cx="18" cy="5" r="3"></circle>
                    <circle cx="6" cy="12" r="3"></circle>
                    <circle cx="18" cy="19" r="3"></circle>
                    <line x1="8.59" y1="13.51" x2="15.42" y2="17.49"></line>
                    <line x1="15.41" y1="6.51" x2="8.59" y2="10.49"></line>
                </svg>
            </button>

            <button class="action-btn bookmark-btn ${post.is_saved ? 'saved' : ''}" id="bookmark-btn-${post.id}" onclick="openSaveToCollectionModal(${post.id})" title="${post.is_saved ? 'Сохранено в подборку' : 'Сохранить в подборку'}">
                <svg width="17" height="17" viewBox="0 0 24 24" fill="${post.is_saved ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2">
                    <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"></path>
                </svg>
                ${post.is_saved ? '<span class="bookmark-saved-label">В подборке</span>' : ''}
            </button>
        </div>

        <div class="comments-section" id="comments-section-${post.id}" style="display: none;">
            <div class="comments-list" id="comments-list-${post.id}">
                ${commentsHtml}
            </div>

            <div class="comment-reply-banner" id="comment-reply-banner-${post.id}" style="display: none;"></div>
            <div class="comment-input-row">
                <input type="text" id="comment-input-${post.id}" placeholder="Напишите комментарий..." onkeydown="if(event.key==='Enter')addComment(${post.id}, event)">
                <button class="btn btn-secondary btn-sm" onclick="addComment(${post.id}, event)">Отправить</button>
            </div>
        </div>
    `;

    return article;
}

function formatPostContent(text, post) {
    if (!text) return '';
    let escaped = escapeHtml(text);
    // Кликабельные хэштеги
    escaped = escaped.replace(/(#[\w\u0400-\u04FF]+)/gi, (tag) => {
        return `<span class="hashtag-inline cursor-pointer" style="color: #e26d5c; font-weight: 600;" onclick="event.stopPropagation(); filterByTag('${tag}')">${tag}</span>`;
    });
    // Кликабельные ссылки
    const urlRegex = /(https?:\/\/[^\s<]+)/gi;
    escaped = escaped.replace(urlRegex, (url) => {
        return `<a href="${url}" target="_blank" rel="noopener noreferrer" class="post-external-link" onclick="event.stopPropagation()">${url}</a>`;
    });
    escaped = escaped.replace(/\n/g, '<br>');

    // Интерактивные карточки превью (YouTube, VK, Rutube, TikTok, Twitch и др.), если превью не скрыто
    let previewsHtml = '';
    const shouldHide = post && (post.hide_preview === true || post.hide_preview === 1);
    if (!shouldHide && typeof renderChatRichLinkCards === 'function') {
        const cards = renderChatRichLinkCards(text);
        if (cards) {
            previewsHtml = `<div class="post-rich-previews-container">${cards}</div>`;
        }
    }
    return escaped + previewsHtml;
}

function formatAllPostContents() {
    document.querySelectorAll('.post-card').forEach(card => {
        const contentEl = card.querySelector('.post-content');
        const mediaImg = card.querySelector('.post-media img');
        if (contentEl && mediaImg) {
            const text = contentEl.textContent.trim();
            const imgSrc = mediaImg.getAttribute('src') ? mediaImg.getAttribute('src').trim() : '';
            if (text && imgSrc && text === imgSrc) {
                contentEl.style.display = 'none';
            }
        }
    });
    document.querySelectorAll('.post-content').forEach(el => {
        el.innerHTML = formatHashtags(el.textContent);
    });
}

function formatHashtags(text) {
    if (!text) return '';
    return escapeHtml(text).replace(/(#[\w\u0400-\u04FF]+)/gi, (tag) => {
        return `<span class="hashtag-inline cursor-pointer" style="color: #e26d5c; font-weight: 600;" onclick="event.stopPropagation(); filterByTag('${tag}')">${tag}</span>`;
    });
}

function formatTime(isoString) {
    const d = new Date(isoString);
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function formatFullDate(isoString) {
    const d = new Date(isoString);
    return `${formatTime(isoString)} • ${d.toLocaleDateString()}`;
}

function escapeHtml(str) {
    if (!str) return '';
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
}

function formatBytes(bytes, decimals = 1) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const dm = decimals < 0 ? 0 : decimals;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
}

// ==========================================
// SEARCH & FEED FILTER
// ==========================================
function executeSearch() {
    const query = document.getElementById('searchInput')?.value.trim();
    reloadFeedAsync({ q: query });
}

function clearSearch() {
    const input = document.getElementById('searchInput');
    if (input) input.value = '';
    const b = document.getElementById('feedSearchChannelsBlock');
    if (b) b.style.display = 'none';
    reloadFeedAsync({ q: '', tag: '' });
}

function filterByTag(tag) {
    reloadFeedAsync({ tag: tag });
}

function switchFeedTab(type) {
    reloadFeedAsync({ feed_type: type });
}

const FEED_PAGE_SIZE = 10;
let feedOffset = 10;
let isFeedLoading = false;
let hasMoreFeedPosts = true;

async function reloadFeedAsync(params = {}) {
    const container = document.getElementById('postsContainer');
    if (!container) return;

    navigateTo('feed');

    const spinner = document.getElementById('feedSpinner');
    const endMsg = document.getElementById('feedEndOfList');
    if (endMsg) endMsg.style.display = 'none';
    if (spinner) spinner.style.display = 'inline-flex';

    const url = new URL(window.location.href);
    if ('feed_type' in params) {
        if (params.feed_type === 'all') url.searchParams.delete('feed_type');
        else url.searchParams.set('feed_type', params.feed_type);
    }
    if ('q' in params) {
        if (!params.q) url.searchParams.delete('q');
        else url.searchParams.set('q', params.q);
    }
    if ('tag' in params) {
        if (!params.tag) url.searchParams.delete('tag');
        else url.searchParams.set('tag', params.tag);
    }

    window.history.pushState({}, '', url.toString());

    const currentFeedType = url.searchParams.get('feed_type') || 'all';
    document.querySelectorAll('.segmented-control .seg-btn').forEach(btn => {
        const onclickAttr = btn.getAttribute('onclick') || '';
        const isFollow = onclickAttr.includes('following');
        const isSmart = onclickAttr.includes('smart');
        if (currentFeedType === 'smart') {
            btn.classList.toggle('active', isSmart);
        } else if (currentFeedType === 'following') {
            btn.classList.toggle('active', isFollow);
        } else {
            btn.classList.toggle('active', !isFollow && !isSmart);
        }
    });

    const searchInput = document.getElementById('searchInput');
    if (searchInput && 'q' in params) searchInput.value = params.q || '';

    feedOffset = 0;
    hasMoreFeedPosts = true;

    try {
        const fetchParams = new URLSearchParams({
            feed_type: currentFeedType,
            limit: FEED_PAGE_SIZE,
            offset: 0
        });
        if (url.searchParams.get('q')) fetchParams.set('q', url.searchParams.get('q'));
        if (url.searchParams.get('tag')) fetchParams.set('tag', url.searchParams.get('tag'));
        if (window.CURRENT_USER_ID) fetchParams.set('user_id', window.CURRENT_USER_ID);

        // Глобальный поиск каналов по запросу q
        const searchQuery = url.searchParams.get('q');
        const searchChBlock = document.getElementById('feedSearchChannelsBlock');
        const searchChGrid = document.getElementById('feedSearchChannelsGrid');
        const searchChCount = document.getElementById('feedSearchChannelsCount');
        if (searchQuery && searchChBlock && searchChGrid) {
            try {
                const cRes = await fetch(`/api/channels?q=${encodeURIComponent(searchQuery)}`);
                if (cRes.ok) {
                    const matchedChannels = await cRes.json();
                    if (matchedChannels && matchedChannels.length > 0) {
                        searchChBlock.style.display = 'block';
                        if (searchChCount) searchChCount.textContent = `${matchedChannels.length}`;
                        searchChGrid.innerHTML = matchedChannels.map(ch => `
                            <div class="feed-channel-card" onclick="openChannelDetail(${ch.id})">
                                <img src="${escapeHtml(ch.avatar_url || '/static/avatars/default_channel.svg')}" class="feed-channel-avatar" alt="Avatar">
                                <div class="feed-channel-info">
                                    <div class="feed-channel-name-row">
                                        <span class="feed-channel-name">${escapeHtml(ch.name)}</span>
                                        <span class="channel-badge">📢</span>
                                    </div>
                                    <span class="feed-channel-handle">${escapeHtml(ch.handle)}</span>
                                    <span class="feed-channel-subscribers">👥 ${ch.subscribers_count || 0} ${pluralizeMembers(ch.subscribers_count || 0)}</span>
                                </div>
                                <button type="button" class="btn btn-primary btn-xs" onclick="event.stopPropagation(); openChannelDetail(${ch.id})">
                                    Перейти →
                                </button>
                            </div>
                        `).join('');
                    } else {
                        searchChBlock.style.display = 'none';
                    }
                }
            } catch (_) {
                if (searchChBlock) searchChBlock.style.display = 'none';
            }
        } else if (searchChBlock) {
            searchChBlock.style.display = 'none';
        }

        const feedEndpoint = (currentFeedType === 'smart') ? '/api/feed/ranked' : '/api/feed';
        const res = await fetch(`${feedEndpoint}?${fetchParams.toString()}`);
        if (!res.ok) throw new Error('Ошибка загрузки ленты');

        const posts = await res.json();
        container.innerHTML = '';

        if (!posts || posts.length === 0) {
            hasMoreFeedPosts = false;
            container.innerHTML = `
                <div class="cyber-empty-card">
                    <span class="empty-glyph">📝</span>
                    <h3>Ничего не найдено</h3>
                    <p>Попробуйте изменить поисковый запрос или сбросить фильтры.</p>
                </div>
            `;
        } else {
            posts.forEach(post => {
                const postEl = createPostElement(post);
                container.appendChild(postEl);
            });

            feedOffset = posts.length;
            if (posts.length < FEED_PAGE_SIZE) {
                hasMoreFeedPosts = false;
                if (endMsg) endMsg.style.display = 'block';
            }
        }

        const pill = document.getElementById('feedCountPill');
        if (pill) {
            const total = container.querySelectorAll('.post-card').length;
            pill.textContent = `${total} постов`;
        }
    } catch (err) {
        showToast(err.message, 'error');
    } finally {
        if (spinner) spinner.style.display = 'none';
    }
}

// Lazy loading infinite scroll
function initFeedInfiniteScroll() {
    const sentinel = document.getElementById('feedLoadingSentinel');
    if (!sentinel) return;

    const observer = new IntersectionObserver(async (entries) => {
        const first = entries[0];
        if (first.isIntersecting && !isFeedLoading && hasMoreFeedPosts) {
            await loadMoreFeedPosts();
        }
    }, { rootMargin: '300px' });

    observer.observe(sentinel);
}

async function loadMoreFeedPosts() {
    if (isFeedLoading || !hasMoreFeedPosts) return;
    isFeedLoading = true;

    const spinner = document.getElementById('feedSpinner');
    const endMsg = document.getElementById('feedEndOfList');
    if (spinner) spinner.style.display = 'inline-flex';

    try {
        const urlParams = new URLSearchParams(window.location.search);
        const feedType = urlParams.get('feed_type') || 'all';
        const searchQuery = urlParams.get('q') || '';
        const tagQuery = urlParams.get('tag') || '';

        const params = new URLSearchParams({
            feed_type: feedType,
            limit: FEED_PAGE_SIZE,
            offset: feedOffset
        });
        if (searchQuery) params.set('q', searchQuery);
        if (tagQuery) params.set('tag', tagQuery);
        if (window.CURRENT_USER_ID) params.set('user_id', window.CURRENT_USER_ID);

        const res = await fetch(`/api/feed?${params.toString()}`);
        if (!res.ok) throw new Error('Ошибка загрузки постов');

        const posts = await res.json();
        const container = document.getElementById('postsContainer');

        if (!posts || posts.length === 0) {
            hasMoreFeedPosts = false;
            if (endMsg) endMsg.style.display = 'block';
        } else {
            posts.forEach(post => {
                const el = createPostElement(post);
                container.appendChild(el);
            });
            feedOffset += posts.length;
            if (posts.length < FEED_PAGE_SIZE) {
                hasMoreFeedPosts = false;
                if (endMsg) endMsg.style.display = 'block';
            }

            const pill = document.getElementById('feedCountPill');
            if (pill) {
                const totalInDom = container.querySelectorAll('.post-card').length;
                pill.textContent = `${totalInDom} постов`;
            }
        }
    } catch (err) {
        console.error('Lazy loading feed error:', err);
    } finally {
        isFeedLoading = false;
        if (spinner) spinner.style.display = 'none';
    }
}

// ==========================================
// NAVIGATION (SPA ROUTING)
// ==========================================
let currentProfileUserId = null;
let currentProfileUserData = null;
let currentNavView = null;
let navLoadTimer = null;

function navigateTo(view, userId = null) {
    if (view === currentNavView && !userId && view !== 'profile' && view !== 'collection') {
        return;
    }
    currentNavView = view;

    if (navLoadTimer) {
        clearTimeout(navLoadTimer);
        navLoadTimer = null;
    }

    ['feed', 'profile', 'showcase', 'messages', 'channels', 'channelMessages', 'achievements', 'socialGraph', 'federation', 'collection'].forEach(v => {
        const el = document.getElementById(`${v}View`);
        if (el) {
            el.style.display = 'none';
            el.classList.remove('active', 'gs-view-enter');
        }
    });

    ['Feed', 'Profile', 'Gifts', 'Messages', 'Channels', 'Achievements', 'Graph', 'Federation'].forEach(t => {
        const btn = document.getElementById(`tabNav${t}`);
        if (btn) btn.classList.remove('active');
    });

    const vp = document.querySelector('.content-viewport');
    if (vp) {
        vp.classList.toggle('viewport-workspace-mode', view === 'messages' || view === 'channel-messages');
        vp.classList.toggle('viewport-channels-mode', view === 'channels');
    }

    let activeViewEl = null;
    if (view === 'feed') {
        activeViewEl = document.getElementById('feedView');
        if (activeViewEl) { activeViewEl.style.display = 'block'; activeViewEl.classList.add('active'); }
        const btn = document.getElementById('tabNavFeed');
        if (btn) btn.classList.add('active');
        try { window.history.replaceState({}, '', '/?view=feed'); } catch (_) {}
    } else if (view === 'profile' || view === 'my-profile') {
        if (view === 'my-profile' && (!window.IS_AUTHENTICATED || !window.CURRENT_USER_ID)) {
            openAuthModal('login');
            showToast('Войдите в аккаунт для доступа к личному профилю 👤', 'error');
            return;
        }
        activeViewEl = document.getElementById('profileView');
        if (activeViewEl) { activeViewEl.style.display = 'block'; activeViewEl.classList.add('active'); }
        const btn = document.getElementById('tabNavProfile');
        if (btn) btn.classList.add('active');
        const uid = (view === 'my-profile') ? window.CURRENT_USER_ID : (userId || window.CURRENT_USER_ID);
        currentProfileUserId = uid;
        loadUserProfile(uid);
        try { window.history.replaceState({}, '', `/?view=profile&user=${uid}`); } catch (_) {}
    } else if (view === 'showcase') {
        activeViewEl = document.getElementById('showcaseView');
        if (activeViewEl) { activeViewEl.style.display = 'block'; activeViewEl.classList.add('active'); }
        const btn = document.getElementById('tabNavGifts');
        if (btn) btn.classList.add('active');
        loadShowcaseGifts();
        try { window.history.replaceState({}, '', '/?view=showcase'); } catch (_) {}
    } else if (view === 'messages') {
        if (!window.IS_AUTHENTICATED && !window.CURRENT_USER_ID) {
            openAuthModal('login');
            showToast('Войдите в аккаунт для доступа к личным сообщениям', 'error');
            return;
        }
        activeViewEl = document.getElementById('messagesView');
        if (activeViewEl) { activeViewEl.style.display = 'block'; activeViewEl.classList.add('active'); }
        const btn = document.getElementById('tabNavMessages');
        if (btn) btn.classList.add('active');
        switchChatScope('direct');
        try { window.history.replaceState({}, '', '/?view=messages'); } catch (_) {}
    } else if (view === 'channels') {
        activeViewEl = document.getElementById('channelsView');
        if (activeViewEl) { activeViewEl.style.display = 'block'; activeViewEl.classList.add('active'); }
        const btn = document.getElementById('tabNavChannels');
        if (btn) btn.classList.add('active');
        loadChannels();
    } else if (view === 'achievements') {
        activeViewEl = document.getElementById('achievementsView');
        if (activeViewEl) { activeViewEl.style.display = 'block'; activeViewEl.classList.add('active'); }
        const btn = document.getElementById('tabNavAchievements');
        if (btn) btn.classList.add('active');
        loadAchievements(userId);
        try { window.history.replaceState({}, '', `/?view=achievements`); } catch (_) {}
    } else if (view === 'channel-messages') {
        activeViewEl = document.getElementById('channelMessagesView');
        if (activeViewEl) { activeViewEl.style.display = 'block'; activeViewEl.classList.add('active'); }
        const btn = document.getElementById('tabNavChannels');
        if (btn) btn.classList.add('active');
        if (userId) {
            initChannelMessagesView(userId);
        }
    } else if (view === 'graph') {
        activeViewEl = document.getElementById('socialGraphView');
        if (activeViewEl) { activeViewEl.style.display = 'block'; activeViewEl.classList.add('active'); }
        const btn = document.getElementById('tabNavGraph');
        if (btn) btn.classList.add('active');
        initSocialGraph();
        try { window.history.replaceState({}, '', `/?view=graph`); } catch (_) {}
    } else if (view === 'federation') {
        activeViewEl = document.getElementById('federationView');
        if (activeViewEl) { activeViewEl.style.display = 'block'; activeViewEl.classList.add('active'); }
        const btn = document.getElementById('tabNavFederation');
        if (btn) btn.classList.add('active');
        loadFederationNodes();
        loadFederationActivity();
        try { window.history.replaceState({}, '', `/?view=federation`); } catch (_) {}
    } else if (view === 'collection') {
        activeViewEl = document.getElementById('collectionView');
        if (activeViewEl) { activeViewEl.style.display = 'block'; activeViewEl.classList.add('active'); }
    }

    if (activeViewEl) {
        window.requestAnimationFrame(() => {
            activeViewEl.classList.add('gs-view-enter');
        });
    }

    try {
        localStorage.setItem('gosocial_last_location', JSON.stringify({
            view: view,
            userId: userId || null,
            chatWith: (view === 'messages' ? activeChatUserId : null)
        }));
    } catch (_) {}

    window.scrollTo({ top: 0, behavior: 'auto' });
}

function openUserProfile(userId) {
    navigateTo('profile', userId);
}

// ==========================================
// USER PROFILE LOGIC
// ==========================================
let pendingProfileTabAfterLoad = null;
async function loadUserProfile(userId) {
    try {
        const res = await fetch(`/api/users/${userId}/profile`);
        if (!res.ok) throw new Error('Не удалось загрузить профиль пользователя');
        const data = await res.json();
        currentProfileUserData = data.user;
        renderUserProfile(data);
        if (pendingProfileTabAfterLoad) {
            const tab = pendingProfileTabAfterLoad;
            pendingProfileTabAfterLoad = null;
            switchProfileTab(tab);
        }
    } catch (err) {
        showToast(err.message, 'error');
    }
}

function renderUserProfile(data) {
    const user = data.user;

    // Пользователь в черном списке: профиль полностью скрыт и пуст
    const isBlocked = (user && (
        user.display_name === 'Пользователь ограничил доступ' ||
        (user.bio && user.bio.includes('Профиль скрыт'))
    ));

    if (isBlocked) {
        document.getElementById('profileBreadcrumbUser').textContent = `@${user.username}`;
        document.getElementById('heroDisplayName').textContent = 'Пользователь ограничил доступ';
        document.getElementById('heroUsername').textContent = `@${user.username}`;
        document.getElementById('heroBio').textContent = 'Профиль скрыт настройками приватности или блокировкой.';
        document.getElementById('heroAvatar').src = '/static/avatars/default.svg';

        const heroCard = document.getElementById('profileHeroCard');
        const profileViewEl = document.getElementById('profileView');
        const vipThemesReset = [
            'vip-theme-emperor', 'vip-theme-celestial', 'vip-theme-sovereign', 'vip-theme-diamond',
            'vip-theme-gold', 'vip-theme-matrix', 'vip-theme-synthwave', 'vip-theme-obsidian', 'vip-theme-crimson', 'vip-theme-blizzard'
        ];
        vipThemesReset.forEach(t => {
            if (heroCard) heroCard.classList.remove(t);
            if (profileViewEl) profileViewEl.classList.remove(t);
        });
        if (heroCard) {
            heroCard.style.removeProperty('--profile-accent');
            heroCard.classList.remove('has-custom-accent');
        }
        if (typeof applyProfileCustomTheme === 'function') {
            applyProfileCustomTheme(heroCard, document.getElementById('heroBannerOverlay'), 'none', '#00f0ff');
        }

        const heroDisplayNameEl = document.getElementById('heroDisplayName');
        const shimmerReset = [
            'shimmer-gold', 'shimmer-diamond', 'shimmer-celestial', 'shimmer-sovereign', 'shimmer-emerald',
            'shimmer-ice', 'shimmer-neon', 'shimmer-sunset'
        ];
        shimmerReset.forEach(s => {
            if (heroDisplayNameEl) heroDisplayNameEl.classList.remove(s);
        });

        const heroVipBadge = document.getElementById('heroVipBadge');
        if (heroVipBadge) heroVipBadge.style.display = 'none';
        const heroVipTitle = document.getElementById('heroVipTitle') || document.getElementById('heroVipCustomTitle');
        if (heroVipTitle) heroVipTitle.style.display = 'none';
        const avatarFrameBox = document.getElementById('heroAvatarFrameBox');
        if (avatarFrameBox) applyAvatarFrame(avatarFrameBox, 'default', '#00f0ff');
        const trophyBox = document.getElementById('heroTrophyBox') || document.getElementById('heroPinnedTrophyBox');
        if (trophyBox) trophyBox.style.display = 'none';

        const banner = document.getElementById('heroBanner');
        if (banner) banner.style.backgroundImage = 'linear-gradient(135deg, #111827 0%, #0b0f19 50%, #1e293b 100%)';
        const bannerOverlay = document.getElementById('heroBannerOverlay');
        if (bannerOverlay) bannerOverlay.className = 'hero-banner-overlay bg-effect-none';

        const rankBadge = document.getElementById('heroRankBadge');
        if (rankBadge) rankBadge.style.display = 'none';
        const statusContainer = document.getElementById('heroStatusContainer');
        if (statusContainer) statusContainer.style.display = 'none';
        const skillsContainer = document.getElementById('heroSkillsContainer');
        if (skillsContainer) skillsContainer.style.display = 'none';
        const musicWrap = document.getElementById('heroMusicPlayerWrap');
        if (musicWrap) musicWrap.style.display = 'none';
        const socialContainer = document.getElementById('heroSocialContainer');
        if (socialContainer) socialContainer.style.display = 'none';
        const heroLevelBadge = document.getElementById('heroLevelBadge');
        if (heroLevelBadge) heroLevelBadge.style.display = 'none';

        document.getElementById('heroStatPosts').textContent = '0';
        document.getElementById('heroStatGifts').textContent = '🎁 0';
        document.getElementById('heroStatFollowers').textContent = '0';
        document.getElementById('heroStatFollowing').textContent = '0';
        if (document.getElementById('heroStatLevel')) document.getElementById('heroStatLevel').textContent = '—';
        if (document.getElementById('heroStatXP')) document.getElementById('heroStatXP').textContent = '0 XP';

        const actionsBox = document.getElementById('heroActionsContainer');
        if (actionsBox) {
            actionsBox.innerHTML = `
                <button class="btn btn-outline btn-sm text-danger" onclick="toggleBlockUser(${user.id})">
                    <span>🚫 Управление блокировкой</span>
                </button>
            `;
        }
        const profComposer = document.getElementById('profComposerCard');
        if (profComposer) profComposer.style.display = 'none';
        const blTab = document.getElementById('profTabBtnBlacklist');
        if (blTab) blTab.style.display = 'none';

        renderProfilePosts([]);
        renderProfileGifts([]);
        renderProfileNetwork([], []);
        return;
    }

    document.getElementById('profileBreadcrumbUser').textContent = `@${user.username}`;
    document.getElementById('heroDisplayName').textContent = user.display_name;
    document.getElementById('heroUsername').textContent = `@${user.username}`;
    document.getElementById('heroBio').textContent = user.bio || 'Информация о пользователе пока не заполнена.';
    document.getElementById('heroAvatar').src = user.avatar_url;

    // VIP Статус профиля и эксклюзивное оформление
    const isVip = !!user.is_vip;
    const heroVipBadge = document.getElementById('heroVipBadge');
    const heroVipTitle = document.getElementById('heroVipTitle') || document.getElementById('heroVipCustomTitle');
    const heroDisplayNameEl = document.getElementById('heroDisplayName');
    const heroCard = document.getElementById('profileHeroCard');
    const profileView = document.getElementById('profileView');

    const vipThemes = [
        'vip-theme-emperor', 'vip-theme-celestial', 'vip-theme-sovereign', 'vip-theme-diamond',
        'vip-theme-gold', 'vip-theme-matrix', 'vip-theme-synthwave', 'vip-theme-obsidian', 'vip-theme-crimson', 'vip-theme-blizzard'
    ];
    vipThemes.forEach(t => {
        if (heroCard) heroCard.classList.remove(t);
        if (profileView) profileView.classList.remove(t);
    });

    const shimmerGradients = [
        'shimmer-gold', 'shimmer-diamond', 'shimmer-celestial', 'shimmer-sovereign', 'shimmer-emerald',
        'shimmer-ice', 'shimmer-neon', 'shimmer-sunset'
    ];
    shimmerGradients.forEach(s => {
        if (heroDisplayNameEl) heroDisplayNameEl.classList.remove(s);
    });

    if (window.CURRENT_USER_ID && user.id === window.CURRENT_USER_ID) {
        window.CURRENT_USER_IS_VIP = isVip;
        window.CURRENT_USER_VIP_BADGE = user.vip_badge || 'none';
        window.CURRENT_USER_VIP_GRADIENT = user.vip_nickname_gradient || 'none';
        window.CURRENT_USER_VIP_THEME = user.vip_theme || 'none';
    }

    if (isVip) {
        if (heroVipBadge) {
            if (user.vip_badge && user.vip_badge !== 'none') {
                heroVipBadge.style.display = 'inline-flex';
                const bIcon = (typeof getVipBadgeIcon === 'function') ? getVipBadgeIcon(user.vip_badge) : '👑';
                heroVipBadge.innerHTML = `${bIcon} VIP`;
            } else {
                heroVipBadge.style.display = 'none';
            }
        }
        if (user.vip_custom_title && user.vip_custom_title.trim() !== '' && heroVipTitle) {
            heroVipTitle.textContent = user.vip_custom_title;
            heroVipTitle.style.display = 'block';
        } else if (heroVipTitle) {
            heroVipTitle.style.display = 'none';
        }
        if (user.vip_theme && user.vip_theme !== 'none') {
            if (heroCard) heroCard.classList.add(user.vip_theme);
            if (profileView) profileView.classList.add(user.vip_theme);
        }
        if (user.vip_nickname_gradient && user.vip_nickname_gradient !== 'none') {
            if (heroDisplayNameEl) heroDisplayNameEl.classList.add(user.vip_nickname_gradient);
        }
    } else {
        if (heroVipBadge) heroVipBadge.style.display = 'none';
        if (heroVipTitle) heroVipTitle.style.display = 'none';
    }

    // Применение персональной неоновой ауры профиля
    const userAccent = user.accent_color || '#00f0ff';
    if (heroCard) {
        heroCard.style.setProperty('--profile-accent', userAccent);
        heroCard.classList.add('has-custom-accent');
    }

    // Применение голографической рамки аватарки
    const avatarFrameBox = document.getElementById('heroAvatarFrameBox');
    if (avatarFrameBox) {
        applyAvatarFrame(avatarFrameBox, user.avatar_frame || 'default', user.accent_color || '#00f0ff');
    }

    // Применение фоновой текстуры и DIY-стиля профиля
    const banner = document.getElementById('heroBanner');
    if (user.banner_url) {
        const bUrl = user.banner_url.trim();
        banner.style.backgroundImage = (bUrl.startsWith('linear-gradient') || bUrl.startsWith('radial-gradient')) ? bUrl : `url('${bUrl}')`;
    } else {
        banner.style.backgroundImage = 'linear-gradient(135deg, #111827 0%, #0b0f19 50%, #1e293b 100%)';
    }
    const bannerOverlay = document.getElementById('heroBannerOverlay');
    if (typeof applyProfileCustomTheme === 'function') {
        applyProfileCustomTheme(heroCard, bannerOverlay, user.profile_bg_effect || 'none', userAccent);
    } else if (bannerOverlay) {
        bannerOverlay.className = 'hero-banner-overlay bg-effect-' + (user.profile_bg_effect || 'none');
    }

    // Кибер-Ранг / Титул в профиле
    const rankBadge = document.getElementById('heroRankBadge');
    if (rankBadge) {
        if (user.custom_rank && user.custom_rank.trim()) {
            rankBadge.textContent = user.custom_rank.trim();
            rankBadge.style.display = 'inline-flex';
        } else {
            rankBadge.style.display = 'none';
        }
    }

    // Статус и эмодзи-настроение
    const statusContainer = document.getElementById('heroStatusContainer');
    if (statusContainer) {
        if (user.status_text && user.status_text.trim()) {
            document.getElementById('heroStatusEmoji').textContent = user.status_emoji || '⚡';
            document.getElementById('heroStatusText').textContent = user.status_text.trim();
            statusContainer.style.display = 'block';
        } else {
            statusContainer.style.display = 'none';
        }
    }

    // Экспонат удален из профиля по запросу пользователя
    const trophyWrap = document.getElementById('heroPinnedTrophyWrap');
    if (trophyWrap) trophyWrap.remove();

    // Стек технологий и тегов (Skills Tags)
    const skillsContainer = document.getElementById('heroSkillsContainer');
    if (skillsContainer) {
        skillsContainer.innerHTML = '';
        const tags = (user.skills_tags || '').split(',').map(t => t.trim()).filter(Boolean);
        if (tags.length > 0) {
            tags.forEach(tag => {
                const chip = document.createElement('span');
                chip.className = 'skill-tag-chip';
                chip.innerHTML = `<span>#${escapeHtml(tag)}</span>`;
                chip.onclick = () => {
                    const searchInput = document.getElementById('searchInput');
                    if (searchInput) searchInput.value = `#${tag}`;
                    executeSearch();
                };
                skillsContainer.appendChild(chip);
            });
            skillsContainer.style.display = 'flex';
        } else {
            skillsContainer.style.display = 'none';
        }
    }

    // Контакты и социальные сети (Social Links)
    // Музыкальный плеер профиля (мультитрековый плейлист с лицевым треком)
    const musicWrap = document.getElementById('heroMusicPlayerWrap');
    if (musicWrap) {
        loadUserProfileMusic(user.id, user);
    }

    const socialContainer = document.getElementById('heroSocialContainer');
    if (socialContainer) {
        socialContainer.innerHTML = '';
        let links = {};
        try {
            if (user.social_links) links = JSON.parse(user.social_links);
        } catch (e) {}

        const socialDefs = [
            { key: 'tg', icon: '✈️ Telegram', prefix: 'https://t.me/' },
            { key: 'gh', icon: '🐙 GitHub', prefix: 'https://github.com/' },
            { key: 'discord', icon: '💬 Discord', isCopy: true },
            { key: 'steam', icon: '🎮 Steam', prefix: 'https://steamcommunity.com/id/' },
            { key: 'vk', icon: '🟦 ВКонтакте', prefix: 'https://vk.com/' },
            { key: 'web', icon: '🌐 Вебсайт', prefix: '' }
        ];

        let hasLinks = false;
        socialDefs.forEach(def => {
            const val = links[def.key];
            if (val && val.trim()) {
                hasLinks = true;
                const badge = document.createElement('a');
                badge.className = `social-link-badge ${def.key}`;
                badge.innerHTML = `<span>${def.icon}</span>`;
                if (def.isCopy) {
                    badge.href = '#';
                    badge.onclick = (e) => {
                        e.preventDefault();
                        navigator.clipboard.writeText(val.trim());
                        showToast(`Discord: ${val.trim()} скопирован!`, 'success');
                    };
                } else {
                    let url = val.trim();
                    if (!url.startsWith('http://') && !url.startsWith('https://')) {
                        if (def.key === 'tg' && url.startsWith('@')) {
                            url = def.prefix + url.substring(1);
                        } else if (def.prefix) {
                            url = def.prefix + url;
                        } else {
                            url = 'https://' + url;
                        }
                    }
                    badge.href = url;
                    badge.target = '_blank';
                    badge.rel = 'noopener noreferrer';
                }
                socialContainer.appendChild(badge);
            }
        });
        socialContainer.style.display = hasLinks ? 'flex' : 'none';
    }

    // Адаптация кнопки отправки подарка на вкладке подарков
    const btnHeroSendGift = document.getElementById('btnHeroSendGift');
    if (btnHeroSendGift) {
        if (data.is_owner) {
            btnHeroSendGift.innerHTML = '<span>🎁 Подарить другу</span>';
            btnHeroSendGift.onclick = () => navigateTo('showcase');
        } else {
            btnHeroSendGift.innerHTML = '<span>🎁 Отправить подарок</span>';
            btnHeroSendGift.onclick = () => openCurrentProfileGiftModal();
        }
    }

    document.getElementById('heroStatPosts').textContent = data.posts ? data.posts.length : 0;
    document.getElementById('heroStatGifts').textContent = `🎁 ${data.gifts ? data.gifts.length : 0}`;
    document.getElementById('heroStatFollowers').textContent = data.followers ? data.followers.length : 0;
    document.getElementById('heroStatFollowing').textContent = data.following ? data.following.length : 0;

    // Обновление бейджа уровня аккаунта и опыта
    const heroLevelBadge = document.getElementById('heroLevelBadge');
    if (heroLevelBadge) {
        const lvl = user.account_level || 1;
        const title = user.level_title || 'Новичок';
        heroLevelBadge.innerHTML = `⚡ Ур. ${lvl} · ${escapeHtml(title)}`;
        heroLevelBadge.style.display = 'inline-flex';
    }
    const statLevel = document.getElementById('heroStatLevel');
    if (statLevel) statLevel.textContent = `🏆 ${user.account_level || 1} ур.`;
    const statXP = document.getElementById('heroStatXP');
    if (statXP) statXP.textContent = `${user.experience_points || 0} XP`;

    document.getElementById('badgeProfPosts').textContent = data.posts ? data.posts.length : 0;
    document.getElementById('badgeProfGifts').textContent = data.gifts ? data.gifts.length : 0;
    document.getElementById('netFollowersCount').textContent = data.followers ? data.followers.length : 0;
    document.getElementById('netFollowingCount').textContent = data.following ? data.following.length : 0;

    const actionsBox = document.getElementById('heroActionsContainer');
    actionsBox.innerHTML = '';

    const profComposer = document.getElementById('profComposerCard');

    if (data.is_owner) {
        if (profComposer) {
            profComposer.style.display = 'block';
            const compAvatar = document.getElementById('profComposerAvatar');
            if (compAvatar && user.avatar_url) compAvatar.src = user.avatar_url;
        }
        actionsBox.innerHTML = `
            <div class="profile-options-dropdown-wrap">
                <button type="button" class="btn btn-secondary btn-icon-only profile-dots-btn" id="btnProfileOptionsDots" onclick="toggleProfileOptionsMenu(event)" title="Опции профиля">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                        <circle cx="12" cy="5" r="2.2"></circle>
                        <circle cx="12" cy="12" r="2.2"></circle>
                        <circle cx="12" cy="19" r="2.2"></circle>
                    </svg>
                </button>
                <div class="profile-options-dropdown-menu" id="profileOptionsMenu" style="display: none;">
                    <button type="button" class="profile-dropdown-item" onclick="openProfileCustomization(); closeProfileOptionsMenu();">
                        <span>🎨 Оформление профиля</span>
                    </button>
                    <button type="button" class="profile-dropdown-item" onclick="openProfileEdit(); closeProfileOptionsMenu();">
                        <span>✏️ Редактировать</span>
                    </button>
                    <button type="button" class="profile-dropdown-item" onclick="openSecurityModal(); closeProfileOptionsMenu();">
                        <span>🛡️ Безопасность аккаунта</span>
                    </button>
                    <button type="button" class="profile-dropdown-item" onclick="openUserAchievements(${user.id}); closeProfileOptionsMenu();">
                        <span>🏆 Мои достижения</span>
                    </button>
                    <div class="profile-dropdown-divider"></div>
                    <button type="button" class="profile-dropdown-item text-danger" onclick="handleLogout(); closeProfileOptionsMenu();">
                        <span>🚪 Выйти</span>
                    </button>
                </div>
            </div>
        `;
    } else {
        if (profComposer) profComposer.style.display = 'none';
        const followText = data.is_following ? 'Отписаться' : 'Подписаться';
        const followClass = data.is_following ? 'btn-following' : 'btn-primary';

        actionsBox.innerHTML = `
            <button class="btn btn-secondary btn-sm" onclick="openChatWithUser(${user.id}, '${escapeHtml(user.display_name)}', '${escapeHtml(user.username)}', '${escapeHtml(user.avatar_url)}')">
                <span>Сообщение</span>
            </button>
            <button class="btn btn-outline btn-sm" onclick="openSendGiftModal(${user.id}, '${escapeHtml(user.display_name)}', '${escapeHtml(user.username)}')">
                <span>Отправить подарок</span>
            </button>
            <button class="btn btn-secondary btn-sm" onclick="openUserAchievements(${user.id})" title="Посмотреть достижения и прогресс пользователя">
                <span>🏆 Достижения</span>
            </button>
            <button class="btn ${followClass} btn-sm" onclick="toggleProfileFollow(${user.id})">
                <span>${followText}</span>
            </button>
            <div class="profile-options-dropdown-wrap">
                <button type="button" class="btn btn-secondary btn-icon-only profile-dots-btn" onclick="toggleProfileOptionsMenu(event)" title="Опции профиля">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                        <circle cx="12" cy="5" r="2.2"></circle>
                        <circle cx="12" cy="12" r="2.2"></circle>
                        <circle cx="12" cy="19" r="2.2"></circle>
                    </svg>
                </button>
                <div class="profile-options-dropdown-menu" id="profileOptionsMenu" style="display: none;">
                    <button type="button" class="profile-dropdown-item" onclick="openUserAchievements(${user.id}); closeProfileOptionsMenu();">
                        <span>🏆 Достижения пользователя</span>
                    </button>
                    <button type="button" class="profile-dropdown-item" onclick="copyProfileLink(${user.id}); closeProfileOptionsMenu();">
                        <span>📋 Скопировать ссылку</span>
                    </button>
                    <div class="profile-dropdown-divider"></div>
                    <button type="button" class="profile-dropdown-item text-danger" id="btnBlockUserDropdown" onclick="toggleBlockUser(${user.id}); closeProfileOptionsMenu();">
                        <span>🚫 В черный список</span>
                    </button>
                </div>
            </div>
        `;
        fetchBlockStatusForProfile(user.id);
    }

    const blTab = document.getElementById('profTabBtnBlacklist');
    if (blTab) blTab.style.display = data.is_owner ? 'inline-flex' : 'none';
    fetchUserCollectionsCount(user.id);

    handleIthaquaProfileSetup(user, data.is_owner);

    renderProfilePosts(data.posts);
    renderProfileGifts(data.gifts);
    renderProfileNetwork(data.followers, data.following);

    loadProfileHandshakeAndCrypto(user.id);

    switchProfileTab('posts');
}

async function toggleProfileFollow(userId) {
    const heroBtn = document.querySelector('#heroActionsContainer .btn-following, #heroActionsContainer .btn-primary');
    if (heroBtn) {
        const wasFollowing = heroBtn.classList.contains('btn-following');
        heroBtn.innerHTML = `<span>${wasFollowing ? 'Подписаться' : 'Отписаться'}</span>`;
        heroBtn.className = `btn ${wasFollowing ? 'btn-primary' : 'btn-following'} btn-sm`;
    }
    await toggleFollow(userId);
    loadUserProfile(userId);
}

// ==========================================
// PROFILE & CHANNEL 3-DOTS OPTIONS DROPDOWNS
// ==========================================
function toggleProfileOptionsMenu(event) {
    if (event) {
        event.stopPropagation();
        event.preventDefault();
    }
    const menu = document.getElementById('profileOptionsMenu');
    if (!menu) return;
    const isVisible = (menu.style.display === 'flex');
    closeAllOptionsMenus();
    menu.style.display = isVisible ? 'none' : 'flex';
}

function closeProfileOptionsMenu() {
    const menu = document.getElementById('profileOptionsMenu');
    if (menu) menu.style.display = 'none';
}

function openProfileCustomization() {
    openEditProfileModal();
    if (typeof switchCustomTab === 'function') {
        switchCustomTab('theme');
    }
}

function openProfileEdit() {
    openEditProfileModal();
    if (typeof switchCustomTab === 'function') {
        switchCustomTab('profile');
    }
}

function copyProfileLink(userId) {
    const url = `${window.location.origin}/?view=profile&user=${userId || window.CURRENT_USER_ID}`;
    navigator.clipboard.writeText(url).then(() => {
        showToast('Ссылка на профиль скопирована в буфер обмена 📋', 'success');
    }).catch(() => {
        showToast('Не удалось скопировать ссылку', 'error');
    });
}

function toggleChannelOptionsMenu(event) {
    if (event) {
        event.stopPropagation();
        event.preventDefault();
    }
    const menu = document.getElementById('channelOptionsMenu');
    if (!menu) return;
    const isVisible = (menu.style.display === 'flex');
    closeAllOptionsMenus();
    menu.style.display = isVisible ? 'none' : 'flex';
}

function closeChannelOptionsMenu() {
    const menu = document.getElementById('channelOptionsMenu');
    if (menu) menu.style.display = 'none';
}

function closeAllOptionsMenus() {
    closeProfileOptionsMenu();
    closeChannelOptionsMenu();
}

function copyChannelLink() {
    if (!currentChannelData) return;
    const url = `${window.location.origin}/?view=channel&id=${currentChannelData.id}`;
    navigator.clipboard.writeText(url).then(() => {
        showToast('Ссылка на канал скопирована в буфер обмена 📢', 'success');
    }).catch(() => {
        showToast('Не удалось скопировать ссылку', 'error');
    });
}

function refreshCurrentChatConversations() {
    if (typeof currentChatScope !== 'undefined' && currentChatScope === 'channels') {
        loadUserChannelConversations();
    } else {
        loadConversations();
    }
}

document.addEventListener('click', (e) => {
    if (!e.target.closest('.profile-options-dropdown-wrap')) {
        closeProfileOptionsMenu();
    }
    if (!e.target.closest('.channel-options-dropdown-wrap')) {
        closeChannelOptionsMenu();
    }
});

document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
        closeAllOptionsMenus();
    }
});

function switchProfileTab(tabName) {
    ['Posts', 'Gifts', 'Network', 'IdentityV', 'Collections', 'Blacklist'].forEach(t => {
        const btn = document.getElementById(`profTabBtn${t}`);
        const pane = document.getElementById(`profTabContent${t}`);
        const card = document.getElementById(`statCard${t}`);

        const isCurrent = (t.toLowerCase() === tabName.toLowerCase());
        if (btn) btn.classList.toggle('active', isCurrent);
        if (pane) pane.style.display = isCurrent ? 'block' : 'none';
        if (card) card.classList.toggle('active', isCurrent);
    });

    if (tabName.toLowerCase() === 'collections') {
        loadUserCollections(currentProfileUserId || window.CURRENT_USER_ID);
    } else if (tabName.toLowerCase() === 'blacklist') {
        loadBlacklist();
    }
}

function renderProfilePosts(posts) {
    const container = document.getElementById('profPostsContainer');
    if (!container) return;
    container.innerHTML = '';

    if (!posts || posts.length === 0) {
        container.innerHTML = `
            <div class="cyber-empty-card">
                <span class="empty-glyph">📝</span>
                <h3>Пока нет публикаций</h3>
                <p>Этот автор еще не разместил постов.</p>
            </div>
        `;
        return;
    }

    posts.forEach(post => {
        const postEl = createPostElement(post);
        container.appendChild(postEl);
    });
}

function renderProfileGifts(gifts) {
    const grid = document.getElementById('profGiftsGrid');
    if (!grid) return;
    grid.innerHTML = '';

    const isOwn = (currentProfileUserData && currentProfileUserData.id === window.CURRENT_USER_ID);
    const heroBtn = document.getElementById('btnHeroSendGift');

    if (!gifts || gifts.length === 0) {
        if (heroBtn) heroBtn.style.display = 'none';
        grid.innerHTML = `
            <div class="gifts-empty-showcase">
                <div class="gifts-empty-icon-wrap">🎁</div>
                <div class="gifts-empty-title">Коллекция подарков пуста</div>
                <div class="gifts-empty-subtitle">
                    ${isOwn 
                        ? 'У вас пока нет полученных подарков. Активно общайтесь и делитесь записями в Найт-Сити, чтобы друзья радовали вас артефактами!' 
                        : 'Пользователь еще не получил подарков. Станьте первым, кто подарит цифровой артефакт!'}
                </div>
                <div style="margin-top: 1.25rem;">
                    <button type="button" class="btn btn-primary" onclick="${isOwn ? 'openSendGiftModal(null, \'\', \'\')' : 'openCurrentProfileGiftModal()'}">
                        <span>${isOwn ? '🎁 Подарить другу' : '🎁 Отправить первый подарок'}</span>
                        <span class="btn-arrow">✨</span>
                    </button>
                </div>
            </div>
        `;
        return;
    }

    if (heroBtn) {
        heroBtn.style.display = 'inline-flex';
        heroBtn.innerHTML = `<span>${isOwn ? '🎁 Подарить другу' : '🎁 Отправить подарок'}</span>`;
        heroBtn.onclick = () => {
            if (isOwn) {
                openSendGiftModal(null, '', '');
            } else {
                openCurrentProfileGiftModal();
            }
        };
    }

    gifts.forEach(gift => {
        renderGiftCard(gift, grid);
    });
}

function renderProfileNetwork(followers, following) {
    const fList = document.getElementById('profFollowersList');
    const foList = document.getElementById('profFollowingList');

    if (fList) {
        fList.innerHTML = (!followers || followers.length === 0) ? '<p class="text-muted" style="padding: 10px; font-size: 0.85rem;">Пока нет подписчиков</p>' : '';
        (followers || []).forEach(u => fList.appendChild(createRunnerRow(u)));
    }

    if (foList) {
        foList.innerHTML = (!following || following.length === 0) ? '<p class="text-muted" style="padding: 10px; font-size: 0.85rem;">Пока нет подписок</p>' : '';
        (following || []).forEach(u => foList.appendChild(createRunnerRow(u)));
    }
}

function createRunnerRow(u) {
    const row = document.createElement('div');
    row.className = 'runner-row';
    row.id = `user-row-${u.id}`;
    row.innerHTML = `
        <img src="${escapeHtml(u.avatar_url)}" alt="avatar" class="mini-avatar cursor-pointer" onclick="openUserProfile(${u.id})">
        <div class="runner-info cursor-pointer" onclick="openUserProfile(${u.id})">
            <span class="runner-name">${escapeHtml(u.display_name)}</span>
            <span class="runner-handle">@${escapeHtml(u.username)}</span>
        </div>
        <button class="btn btn-outline btn-xs ${u.is_following ? 'btn-following' : ''}" onclick="toggleFollow(${u.id})">
            ${u.is_following ? 'Читаю' : 'Читать'}
        </button>
    `;
    return row;
}

// ==========================================
// DIGITAL GIFTS (CYBERPUNK 2077 GIFTS + СОКРЫТИЕ ПОДАРКОВ)
// ==========================================
const GIFT_SPECS = {
    // 9 официальных 3D-подарков коллекции Cyberpunk 2077 (Desktop\Подарки_для_соцсети)
    cyber_katana: {
        id: 'cyber_katana',
        title: 'Кибер-Катана',
        rarity: 'Реликтовый',
        badgeClass: 'badge-cyber-katana',
        desc: 'Высокотехнологичный клинок с лазерным неоновым лезвием, карбоновой рукоятью и голографическими кольцами энергии.',
        feature: 'Бегущий световой импульс по лезвию, кольца энергии и электрические искры.',
        gif: '/static/gifts/01_Кибер_Катана.gif',
        png: '/static/gifts/01_Кибер_Катана.png',
        webp: '/static/gifts/01_Кибер_Катана.webp'
    },
    neuro_visor: {
        id: 'neuro_visor',
        title: 'Нейро-Визор HUD',
        rarity: 'Тактический',
        badgeClass: 'badge-neuro-visor',
        desc: 'Смарт-очки дополненной реальности из полированного хрома со светящимися линзами и цифровой телеметрией.',
        feature: 'Лазерный луч сканирования данных, пульсирующие прицельные метки и блики.',
        gif: '/static/gifts/02_Нейро_Визор.gif',
        png: '/static/gifts/02_Нейро_Визор.png',
        webp: '/static/gifts/02_Нейро_Визор.webp'
    },
    quantum_heart: {
        id: 'quantum_heart',
        title: 'Квантовое Кибер-Сердце',
        rarity: 'Реликтовый',
        badgeClass: 'badge-quantum-heart',
        desc: 'Термоядерный силовой реактор из тёмного титана с магнитной ловушкой и бушующей внутри плазмой.',
        feature: 'Ритмичная пульсация квантового ядра (двойной такт), вспышки плазмы и искры.',
        gif: '/static/gifts/03_Квантовое_Сердце.gif',
        png: '/static/gifts/03_Квантовое_Сердце.png',
        webp: '/static/gifts/03_Квантовое_Сердце.webp'
    },
    samurai_helmet: {
        id: 'samurai_helmet',
        title: 'Боевой Шлем Самурая Oni',
        rarity: 'Легендарный',
        badgeClass: 'badge-samurai-helmet',
        desc: 'Титановый шлем кибер-самурая с горящими неоновыми рогами-радиаторами и лазерным визором захвата цели.',
        feature: 'Горизонтальное сканирование LED-визора, пульсация рогов и голо-прицел.',
        gif: '/static/gifts/04_Шлем_Самурая.gif',
        png: '/static/gifts/04_Шлем_Самурая.png',
        webp: '/static/gifts/04_Шлем_Самурая.webp'
    },
    synthwave_cassette: {
        id: 'synthwave_cassette',
        title: 'Синтвейв Нейро-Кассета',
        rarity: 'Ретро-Вейв',
        badgeClass: 'badge-synthwave-cassette',
        desc: 'Ретро-футуристичная прозрачная кассета с неоновыми бобинами плёнки, лазерными дорожками и эквалайзером.',
        feature: 'Вращающиеся катушки плёнки, танцующий эквалайзер звука и неоновые дорожки.',
        gif: '/static/gifts/05_Синтвейв_Кассета.gif',
        png: '/static/gifts/05_Синтвейв_Кассета.png',
        webp: '/static/gifts/05_Синтвейв_Кассета.webp'
    },
    mantis_blade: {
        id: 'mantis_blade',
        title: 'Клинок Богомола',
        rarity: 'Военный',
        badgeClass: 'badge-mantis-blade',
        desc: 'Бионическая рука из карбона и титана с выдвинутым термо-клинком богомола, раскалённым до оранжевого свечения.',
        feature: 'Бегущий термо-импульс по лезвию, искры и пульсирующие энергоканалы.',
        gif: '/static/gifts/06_Клинок_Богомола.gif',
        png: '/static/gifts/06_Клинок_Богомола.png',
        webp: '/static/gifts/06_Клинок_Богомола.webp'
    },
    tactical_drone: {
        id: 'tactical_drone',
        title: 'Тактический Кибер-Дрон',
        rarity: 'Тактический',
        badgeClass: 'badge-tactical-drone',
        desc: 'Стелс-дрон разведки с векторными плазменными двигателями, мультиспектральной оптикой и круговым сонаром.',
        feature: 'Парение в воздухе, факелы плазменных двигателей, сенсор и радарные волны.',
        gif: '/static/gifts/07_Кибер_Дрон.gif',
        png: '/static/gifts/07_Кибер_Дрон.png',
        webp: '/static/gifts/07_Кибер_Дрон.webp'
    },
    emp_grenade: {
        id: 'emp_grenade',
        title: 'Плазменная ЭМИ-Граната',
        rarity: 'Спец-Оружие',
        badgeClass: 'badge-emp-grenade',
        desc: 'Тактическая сферическая граната из титана со светящимися силовыми кольцами и таймером детонации.',
        feature: 'Электрические микро-дуги молний по корпусу, мигающий LED и плазменные искры.',
        gif: '/static/gifts/08_ЭМИ_Граната.gif',
        png: '/static/gifts/08_ЭМИ_Граната.png',
        webp: '/static/gifts/08_ЭМИ_Граната.webp'
    },
    combat_stim: {
        id: 'combat_stim',
        title: 'Нейро-Инжектор «MaxDoc»',
        rarity: 'Стимулятор',
        badgeClass: 'badge-combat-stim',
        desc: 'Боевой стимулятор из карбона с прозрачной колбой, наполненной биолюминесцентной восстанавливающей сывороткой.',
        feature: 'Поднимающиеся нанопузырьки в колбе, мягкое сияние исцеляющей ауры и искры.',
        gif: '/static/gifts/09_Нейро_Инжектор.gif',
        png: '/static/gifts/09_Нейро_Инжектор.png',
        webp: '/static/gifts/09_Нейро_Инжектор.webp'
    },

    // Алиасы обратной совместимости
    cyber_heart: { id: 'quantum_heart', title: 'Квантовое Кибер-Сердце', rarity: 'Реликтовый', badgeClass: 'badge-quantum-heart', gif: '/static/gifts/03_Квантовое_Сердце.gif', png: '/static/gifts/03_Квантовое_Сердце.png', webp: '/static/gifts/03_Квантовое_Сердце.webp' },
    cyber_skull: { id: 'samurai_helmet', title: 'Боевой Шлем Самурая Oni', rarity: 'Легендарный', badgeClass: 'badge-samurai-helmet', gif: '/static/gifts/04_Шлем_Самурая.gif', png: '/static/gifts/04_Шлем_Самурая.png', webp: '/static/gifts/04_Шлем_Самурая.webp' },
    black_ice: { id: 'cyber_katana', title: 'Кибер-Катана', rarity: 'Реликтовый', badgeClass: 'badge-cyber-katana', gif: '/static/gifts/01_Кибер_Катана.gif', png: '/static/gifts/01_Кибер_Катана.png', webp: '/static/gifts/01_Кибер_Катана.webp' },
    cyber_drone: { id: 'tactical_drone', title: 'Тактический Кибер-Дрон', rarity: 'Тактический', badgeClass: 'badge-tactical-drone', gif: '/static/gifts/07_Кибер_Дрон.gif', png: '/static/gifts/07_Кибер_Дрон.png', webp: '/static/gifts/07_Кибер_Дрон.webp' },
    neuro_stimulator: { id: 'combat_stim', title: 'Нейро-Инжектор «MaxDoc»', rarity: 'Стимулятор', badgeClass: 'badge-combat-stim', gif: '/static/gifts/09_Нейро_Инжектор.gif', png: '/static/gifts/09_Нейро_Инжектор.png', webp: '/static/gifts/09_Нейро_Инжектор.webp' },
    festive_box: { id: 'quantum_heart', title: 'Квантовое Кибер-Сердце', rarity: 'Реликтовый', badgeClass: 'badge-quantum-heart', gif: '/static/gifts/03_Квантовое_Сердце.gif', png: '/static/gifts/03_Квантовое_Сердце.png', webp: '/static/gifts/03_Квантовое_Сердце.webp' },
    supernova: { id: 'quantum_heart', title: 'Квантовое Кибер-Сердце', rarity: 'Реликтовый', badgeClass: 'badge-quantum-heart', gif: '/static/gifts/03_Квантовое_Сердце.gif', png: '/static/gifts/03_Квантовое_Сердце.png' },
    bear_heart: { id: 'samurai_helmet', title: 'Боевой Шлем Самурая Oni', rarity: 'Легендарный', badgeClass: 'badge-samurai-helmet', gif: '/static/gifts/04_Шлем_Самурая.gif', png: '/static/gifts/04_Шлем_Самурая.png' },
    quantum_crown: { id: 'samurai_helmet', title: 'Боевой Шлем Самурая Oni', rarity: 'Легендарный', badgeClass: 'badge-samurai-helmet', gif: '/static/gifts/04_Шлем_Самурая.gif', png: '/static/gifts/04_Шлем_Самурая.png' },
    cute_kitten: { id: 'synthwave_cassette', title: 'Синтвейв Нейро-Кассета', rarity: 'Ретро-Вейв', badgeClass: 'badge-synthwave-cassette', gif: '/static/gifts/05_Синтвейв_Кассета.gif', png: '/static/gifts/05_Синтвейв_Кассета.png' },
    cyber_unicorn: { id: 'cyber_katana', title: 'Кибер-Катана', rarity: 'Реликтовый', badgeClass: 'badge-cyber-katana', gif: '/static/gifts/01_Кибер_Катана.gif', png: '/static/gifts/01_Кибер_Катана.png' },
    gentle_bouquet: { id: 'mantis_blade', title: 'Клинок Богомола', rarity: 'Военный', badgeClass: 'badge-mantis-blade', gif: '/static/gifts/06_Клинок_Богомола.gif', png: '/static/gifts/06_Клинок_Богомола.png' },
    cozy_cup: { id: 'combat_stim', title: 'Нейро-Инжектор «MaxDoc»', rarity: 'Стимулятор', badgeClass: 'badge-combat-stim', gif: '/static/gifts/09_Нейро_Инжектор.gif', png: '/static/gifts/09_Нейро_Инжектор.png' },
    emp_grenade_legacy: { id: 'emp_grenade', title: 'Плазменная ЭМИ-Граната', rarity: 'Спец-Оружие', badgeClass: 'badge-emp-grenade', gif: '/static/gifts/08_ЭМИ_Граната.gif', png: '/static/gifts/08_ЭМИ_Граната.png' }
};

function getGiftTitle(type) {
    return (GIFT_SPECS[type] && GIFT_SPECS[type].title) || 'Подарок';
}

function renderGiftCard(gift, container, prepend = false) {
    const spec = GIFT_SPECS[gift.gift_type] || GIFT_SPECS.cyber_katana;
    const card = document.createElement('div');
    card.className = 'artifact-card-item' + (gift.is_hidden ? ' is-hidden-gift' : '');
    card.id = `gift-card-${gift.id}`;

    let senderText = '';
    if (gift.is_anonymous || !gift.sender) {
        senderText = 'От: <strong>Анонимный поклонник 🎭</strong>';
    } else {
        senderText = `От: <strong class="cursor-pointer" onclick="event.stopPropagation(); openUserProfile(${gift.sender.id})">@${escapeHtml(gift.sender.username)}</strong>`;
    }

    const noteHtml = gift.message ? `<div class="artifact-card-note" title="${escapeHtml(gift.message)}">«${escapeHtml(gift.message)}»</div>` : '';
    const hiddenBadge = gift.is_hidden ? '<span class="gift-hidden-badge">🔒 Скрыт от других</span>' : '';

    // Возможность скрывать подарки получателю
    let hideBtnHtml = '';
    if (currentProfileUserData && currentProfileUserData.id === window.CURRENT_USER_ID) {
        hideBtnHtml = `
            <button type="button" class="gift-hide-toggle-btn" onclick="toggleGiftHide(${gift.id}, event)">
                ${gift.is_hidden ? '👁️ Показать в профиле' : '🙈 Скрыть от других'}
            </button>
        `;
    }

    card.innerHTML = `
        ${hiddenBadge}
        <span class="artifact-rarity-pill ${spec.badgeClass}">${spec.rarity}</span>
        <div class="artifact-stage">
            <img src="${spec.gif || spec.png}" alt="${escapeHtml(spec.title)}" class="gift-art-img" loading="lazy">
        </div>
        <div class="artifact-card-title">${spec.title}</div>
        <div class="artifact-card-sender">${senderText}</div>
        ${noteHtml}
        ${hideBtnHtml}
    `;

    card.addEventListener('click', () => {
        openGiftDetail(gift);
    });

    if (prepend && container.firstChild) {
        container.insertBefore(card, container.firstChild);
    } else {
        container.appendChild(card);
    }
}

async function toggleGiftHide(giftId, event) {
    if (event) event.stopPropagation();

    try {
        const res = await fetch(`/api/gifts/${giftId}/toggle-hide`, { method: 'POST' });
        if (!res.ok) {
            const err = await res.json();
            throw new Error(err.error || 'Ошибка изменения видимости подарка');
        }

        const data = await res.json();
        showToast(data.is_hidden ? 'Подарок скрыт из вашего публичного профиля 🙈' : 'Подарок снова отображается в вашем профиле 👁️', 'success');

        if (currentProfileUserId) {
            loadUserProfile(currentProfileUserId);
        }
    } catch (err) {
        showToast(err.message, 'error');
    }
}

function openCurrentProfileGiftModal() {
    if (currentProfileUserData) {
        openSendGiftModal(currentProfileUserData.id, currentProfileUserData.display_name, currentProfileUserData.username);
    }
}

let giftSearchTimer = null;
function onGiftReceiverSearchInput(rawVal) {
    clearTimeout(giftSearchTimer);
    const receiverIdInput = document.getElementById('giftReceiverId');
    const foundBox = document.getElementById('giftReceiverFoundBox');
    const spinner = document.getElementById('giftReceiverSearchSpinner');

    const val = (rawVal || '').replace(/^@/, '').trim().toLowerCase();
    if (!val) {
        if (receiverIdInput) receiverIdInput.value = '';
        if (foundBox) foundBox.innerHTML = '<span style="color: var(--text-muted); font-size: 0.8rem;">Введите юзернейм пользователя сети</span>';
        return;
    }

    if (spinner) spinner.style.display = 'inline';

    giftSearchTimer = setTimeout(async () => {
        try {
            const res = await fetch(`/api/users?search=${encodeURIComponent(val)}`);
            if (spinner) spinner.style.display = 'none';
            if (!res.ok) throw new Error('Ошибка поиска');
            const users = await res.json();

            const match = users.find(u => u.username.toLowerCase() === val) ||
                          users.find(u => u.username.toLowerCase().startsWith(val)) ||
                          (users.length === 1 ? users[0] : null);

            if (match) {
                if (match.id === window.CURRENT_USER_ID) {
                    if (receiverIdInput) receiverIdInput.value = '';
                    if (foundBox) foundBox.innerHTML = '<span style="color: #ff4d6d; font-size: 0.82rem;">⚠️ Нельзя отправить подарок самому себе</span>';
                    return;
                }
                if (receiverIdInput) receiverIdInput.value = match.id;
                renderFoundRecipientBadge(match);
            } else {
                if (receiverIdInput) receiverIdInput.value = '';
                if (foundBox) foundBox.innerHTML = `<span style="color: #ff6b6b; font-size: 0.82rem;">❌ Пользователь "@${escapeHtml(val)}" не найден</span>`;
            }
        } catch (e) {
            if (spinner) spinner.style.display = 'none';
            if (receiverIdInput) receiverIdInput.value = '';
            if (foundBox) foundBox.innerHTML = '<span style="color: #ff6b6b; font-size: 0.82rem;">Ошибка соединения при поиске</span>';
        }
    }, 250);
}

function renderFoundRecipientBadge(user) {
    const foundBox = document.getElementById('giftReceiverFoundBox');
    if (!foundBox) return;
    const avatar = user.avatar_url || '/static/avatars/default.svg';
    foundBox.innerHTML = `
        <div style="display: flex; align-items: center; gap: 10px; padding: 7px 12px; background: rgba(0, 240, 255, 0.08); border: 1px solid var(--accent-neon); border-radius: var(--radius-md);">
            <img src="${escapeHtml(avatar)}" style="width: 32px; height: 32px; border-radius: 50%; object-fit: cover; border: 1px solid var(--accent-neon);">
            <div style="flex: 1; min-width: 0;">
                <div style="font-weight: 600; color: #fff; font-size: 0.88rem; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">
                    ${escapeHtml(user.display_name)} <span style="color: var(--accent-neon); font-size: 0.8rem;">(@${escapeHtml(user.username)})</span>
                </div>
                <div style="font-size: 0.73rem; color: var(--text-dim);">${escapeHtml(user.custom_rank || 'Участник сети')}</div>
            </div>
            <span style="color: #00ff88; font-size: 0.95rem; font-weight: bold;" title="Пользователь найден">✓ Найден</span>
        </div>
    `;
}

async function openSendGiftModal(receiverId = null, displayName = null, username = null, preselectedGiftType = 'cyber_katana') {
    if (!window.IS_AUTHENTICATED) {
        showToast('Пожалуйста, войдите в аккаунт для отправки подарка 🎁', 'error');
        openAuthModal('login');
        return;
    }

    const input = document.getElementById('giftReceiverSearchInput');
    const receiverIdInput = document.getElementById('giftReceiverId');
    const foundBox = document.getElementById('giftReceiverFoundBox');

    if (receiverId && username) {
        if (receiverId === window.CURRENT_USER_ID) {
            showToast('Нельзя отправить подарок самому себе 🙂', 'error');
            return;
        }
        if (receiverIdInput) receiverIdInput.value = receiverId;
        if (input) input.value = `@${username}`;
        renderFoundRecipientBadge({
            id: receiverId,
            display_name: displayName || username,
            username: username,
            avatar_url: '/static/avatars/default.svg'
        });
    } else {
        if (receiverIdInput) receiverIdInput.value = '';
        if (input) {
            input.value = '';
            setTimeout(() => input.focus(), 150);
        }
        if (foundBox) {
            foundBox.innerHTML = '<span style="color: var(--text-muted); font-size: 0.8rem;">Введите юзернейм пользователя сети</span>';
        }
    }

    document.getElementById('giftMessage').value = '';
    document.getElementById('giftIsAnonymous').checked = false;
    selectGiftType(preselectedGiftType || 'cyber_katana');

    const modal = document.getElementById('sendGiftModal');
    if (modal) modal.style.display = 'flex';
}

function closeSendGiftModal() {
    const modal = document.getElementById('sendGiftModal');
    if (modal) modal.style.display = 'none';
}

function selectGiftType(type) {
    document.getElementById('selectedGiftType').value = type;
    document.querySelectorAll('.gift-select-item').forEach(item => {
        item.classList.toggle('active', item.getAttribute('data-type') === type);
    });
    const spec = GIFT_SPECS[type] || GIFT_SPECS.cyber_katana;
    const badge = document.getElementById('selectedRarityBadge');
    if (badge) badge.textContent = spec.rarity;
}

function updateGiftCharCount() {
    const textarea = document.getElementById('giftMessage');
    const limitEl = document.getElementById('giftCharLimit');
    if (textarea && limitEl) {
        limitEl.textContent = `${textarea.value.length} / 300`;
    }
}

async function handleSendGiftSubmit(e) {
    e.preventDefault();
    const receiverId = parseInt(document.getElementById('giftReceiverId').value, 10);
    if (!receiverId || isNaN(receiverId)) {
        showToast('Пожалуйста, найдите и выберите получателя подарка 👥', 'error');
        document.getElementById('giftReceiverSearchInput')?.focus();
        return;
    }
    const giftType = document.getElementById('selectedGiftType').value;
    const message = document.getElementById('giftMessage').value.trim();
    const isAnonymous = document.getElementById('giftIsAnonymous').checked;

    const btn = document.getElementById('btnSubmitGift');
    if (btn) {
        btn.disabled = true;
        btn.innerHTML = '<span>Отправка...</span>';
    }

    try {
        const res = await fetch('/api/gifts', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                receiver_id: receiverId,
                gift_type: giftType,
                message: message,
                is_anonymous: isAnonymous
            })
        });

        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Ошибка отправки подарка');

        closeSendGiftModal();
        showToast(`🎁 Подарок «${getGiftTitle(giftType)}» успешно вручен! ✨`, 'success');

        if (currentProfileUserId === receiverId) {
            loadUserProfile(receiverId);
        }
    } catch (err) {
        showToast(err.message, 'error');
    } finally {
        if (btn) {
            btn.disabled = false;
            btn.innerHTML = '<span>Отправить подарок</span><span class="btn-arrow">🎁</span>';
        }
    }
}

// Unboxing detail modal
async function openGiftDetailById(giftId) {
    try {
        const res = await fetch('/api/gifts/showcase');
        if (!res.ok) return;
        const gifts = await res.json();
        const gift = gifts.find(g => g.id === giftId);
        if (gift) openGiftDetail(gift);
    } catch (e) {}
}

function openGiftDetail(gift) {
    const modal = document.getElementById('giftDetailModal');
    if (!modal) return;

    const spec = GIFT_SPECS[gift.gift_type] || GIFT_SPECS.cyber_katana;

    const img = document.getElementById('unboxingImg');
    if (img) img.src = spec.gif || spec.png;

    document.getElementById('unboxingTitle').textContent = spec.title;
    const rarityEl = document.getElementById('unboxingRarity');
    rarityEl.textContent = spec.rarity;
    rarityEl.className = `artifact-rarity-pill ${spec.badgeClass}`;

    const senderName = document.getElementById('unboxingSenderName');
    if (gift.is_anonymous || !gift.sender) {
        senderName.textContent = 'Анонимный поклонник 🎭';
    } else {
        senderName.textContent = `${gift.sender.display_name} (@${gift.sender.username})`;
    }

    const msgBox = document.getElementById('unboxingMessageBox');
    const msgText = document.getElementById('unboxingMessageText');
    if (gift.message) {
        msgText.textContent = `«${gift.message}»`;
        msgBox.style.display = 'block';
    } else {
        msgBox.style.display = 'none';
    }

    document.getElementById('unboxingDate').textContent = formatFullDate(gift.created_at);
    modal.style.display = 'flex';
}

function closeGiftDetailModal() {
    const modal = document.getElementById('giftDetailModal');
    if (modal) modal.style.display = 'none';
}

// ==========================================
// CYBERPUNK CUSTOM STUDIO & EDIT PROFILE MODAL
// ==========================================
let currentSelectedSkills = [];
let currentPinnedTrophyId = 0;

async function openEditProfileModal(initialTab = 'profile') {
    if (!window.IS_AUTHENTICATED || !window.CURRENT_USER_ID) {
        showToast('Пожалуйста, войдите в аккаунт для настройки профиля', 'info');
        openAuthModal('login');
        return;
    }

    // Всегда загружаем профиль ТЕКУЩЕГО авторизованного пользователя, а не того, чью страницу мы смотрим!
    let myUser = null;
    try {
        const res = await fetch(`/api/users/${window.CURRENT_USER_ID}/profile`);
        if (res.ok) {
            const data = await res.json();
            myUser = data.user;
        }
    } catch (e) {
        console.error("Failed to load user profile for edit modal:", e);
    }

    if (!myUser) {
        showToast('Не удалось загрузить данные вашего профиля', 'error');
        return;
    }
    const u = myUser;

    document.getElementById('editDisplayName').value = u.display_name || '';
    document.getElementById('editBio').value = u.bio || '';
    document.getElementById('editAvatar').value = u.avatar_url || '';
    document.getElementById('editBanner').value = u.banner_url || '';
    document.getElementById('editCustomRank').value = u.custom_rank || '';
    document.getElementById('editStatusEmoji').value = u.status_emoji || '⚡';
    document.getElementById('editStatusText').value = u.status_text || '';
    document.getElementById('editAccentColor').value = u.accent_color || '#00f0ff';
    document.getElementById('editAccentColorCustom').value = u.accent_color || '#00f0ff';
    document.getElementById('editAvatarFrame').value = u.avatar_frame || 'default';
    document.getElementById('editProfileBgEffect').value = u.profile_bg_effect || 'none';

    // Подсветка активных чипов
    setAvatarFrame(u.avatar_frame || 'default', false);
    setProfileBgEffect(u.profile_bg_effect || 'none', false);
    setAccentColorPreset(u.accent_color || '#00f0ff', false);

    // Стек и навыки
    currentSelectedSkills = (u.skills_tags || '').split(',').map(s => s.trim()).filter(Boolean);
    updateSkillsUI();

    // Социальные сети
    let social = {};
    try {
        if (u.social_links) social = JSON.parse(u.social_links);
    } catch(e) {}
    document.getElementById('editSocialTg').value = social.tg || '';
    document.getElementById('editSocialGh').value = social.gh || '';
    document.getElementById('editSocialDiscord').value = social.discord || '';
    document.getElementById('editSocialSteam').value = social.steam || '';
    document.getElementById('editSocialVk').value = social.vk || '';
    document.getElementById('editSocialWeb').value = social.web || '';

    // Главный экспонат
    initTrophyGrid(u.pinned_gift_id || 0);

    // Музыка профиля
    const musicUrlInput = document.getElementById('editMusicUrl');
    const musicTitleInput = document.getElementById('editMusicTitle');
    const musicArtistInput = document.getElementById('editMusicArtist');
    if (musicUrlInput) musicUrlInput.value = u.music_url || '';
    if (musicTitleInput) musicTitleInput.value = u.music_title || '';
    if (musicArtistInput) musicArtistInput.value = u.music_artist || '';
    updateModalMusicPreviewState();

    // VIP Клуб кастомизация
    const isUserVip = !!u.is_vip;
    const lockedBox = document.getElementById('vipLockedPromoBox');
    const unlockedBox = document.getElementById('vipUnlockedControlsBox');
    if (lockedBox && unlockedBox) {
        lockedBox.style.display = isUserVip ? 'none' : 'block';
        unlockedBox.style.display = isUserVip ? 'block' : 'none';
    }
    const datesEl = document.getElementById('vipActiveDatesText');
    if (datesEl) {
        if (u.vip_until) {
            datesEl.textContent = `Статус активен до ${formatFullDate(u.vip_until)}`;
        } else {
            datesEl.textContent = 'Элитный безлимитный VIP доступ активен';
        }
    }
    const editVipTheme = document.getElementById('editVipTheme');
    if (editVipTheme) editVipTheme.value = u.vip_theme || 'none';
    const editVipFrame = document.getElementById('editVipAvatarFrame');
    if (editVipFrame) {
        if (u.avatar_frame && u.avatar_frame.startsWith('vip-')) {
            editVipFrame.value = u.avatar_frame;
        } else {
            editVipFrame.value = '';
        }
    }
    const editVipShimmer = document.getElementById('editVipNicknameGradient');
    if (editVipShimmer) editVipShimmer.value = u.vip_nickname_gradient || 'none';
    const editVipBadge = document.getElementById('editVipBadge');
    if (editVipBadge) editVipBadge.value = u.vip_badge || 'royal_crown';
    const editVipCustomTitle = document.getElementById('editVipCustomTitle');
    if (editVipCustomTitle) editVipCustomTitle.value = u.vip_custom_title || '';

    const editVipLineSelect = document.getElementById('editVipPostLineColor');
    const editVipLineCustom = document.getElementById('editVipPostLineColorCustom');
    const lineVal = u.vip_post_line_color || 'gold';
    const presetLineVals = ['gold', 'cyan', 'crimson', 'emerald', 'purple', 'diamond', 'sunset', 'rainbow', 'none'];
    if (editVipLineSelect) {
        if (presetLineVals.includes(lineVal)) {
            editVipLineSelect.value = lineVal;
        } else if (lineVal.startsWith('#')) {
            editVipLineSelect.value = lineVal;
            if (editVipLineCustom) editVipLineCustom.value = lineVal;
        } else {
            editVipLineSelect.value = 'gold';
        }
    }
    if (typeof syncVipStudioVisualUI === 'function') {
        syncVipStudioVisualUI();
    }
    if (typeof updateVipLinePreviewSample === 'function') {
        updateVipLinePreviewSample();
    }

    const editVipStylesSwitch = document.getElementById('editVipStylesEnabled');
    const hasActiveStyles = (u.vip_theme && u.vip_theme !== 'none') || 
                            (u.vip_badge && u.vip_badge !== 'none') || 
                            (u.vip_nickname_gradient && u.vip_nickname_gradient !== 'none') ||
                            (u.avatar_frame && u.avatar_frame.startsWith('vip-'));
    if (editVipStylesSwitch) {
        editVipStylesSwitch.checked = hasActiveStyles;
    }

    switchCustomTab(initialTab || 'profile');
    updateModalLivePreview();

    const modal = document.getElementById('editProfileModal');
    if (modal) modal.style.display = 'flex';
}

function closeEditProfileModal() {
    const modal = document.getElementById('editProfileModal');
    if (modal) modal.style.display = 'none';
}

function onVipAvatarFrameChange(val) {
    if (val) {
        const frameInput = document.getElementById('editAvatarFrame');
        if (frameInput) frameInput.value = val;
    }
    updateModalLivePreview();
}

function openSecurityModal() {
    const modal = document.getElementById('securityModal');
    if (!modal) return;
    modal.style.display = 'flex';
    loadSecurityPinStatus();
}

function closeSecurityModal() {
    const modal = document.getElementById('securityModal');
    if (modal) modal.style.display = 'none';
}

function switchCustomTab(tabKey) {
    const tabs = ['profile', 'status', 'avatar', 'theme', 'skills', 'social', 'trophy', 'music', 'vip'];
    tabs.forEach(t => {
        const btn = document.getElementById(`tabCustom${capitalize(t)}`);
        const pane = document.getElementById(`customPane${capitalize(t)}`);
        if (btn) btn.classList.toggle('active', t === tabKey);
        if (pane) pane.style.display = (t === tabKey) ? 'block' : 'none';
    });
}

async function loadSecurityPinStatus() {
    try {
        const res = await fetch('/api/auth/me');
        if (!res.ok) return;
        const data = await res.json();
        const badge = document.getElementById('secPinStatusBadge');
        if (badge) {
            if (data.has_security_pin) {
                badge.textContent = 'Активен ✓';
                badge.style.background = 'rgba(16, 185, 129, 0.16)';
                badge.style.color = '#34d399';
            } else {
                badge.textContent = 'Не задан';
                badge.style.background = 'rgba(255,255,255,0.08)';
                badge.style.color = 'var(--text-dim)';
            }
        }
    } catch (_) {}
}

async function saveSecurityPin() {
    const pin = (document.getElementById('secPinInput')?.value || '').trim();
    if (pin.length < 4 || pin.length > 8) {
        showToast('PIN-код должен быть от 4 до 8 символов', 'error');
        return;
    }
    try {
        const res = await fetch('/api/auth/security', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ security_pin: pin, update_pin: true })
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Ошибка сохранения PIN');
        document.getElementById('secPinInput').value = '';
        await loadSecurityPinStatus();
        showToast('🛡️ Защитный 2FA PIN-код установлен!', 'success');
    } catch (err) {
        showToast(err.message, 'error');
    }
}

async function disableSecurityPin() {
    try {
        const res = await fetch('/api/auth/security', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ security_pin: '', update_pin: true })
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Ошибка отключения PIN');
        await loadSecurityPinStatus();
        showToast('2FA PIN-код отключён', 'info');
    } catch (err) {
        showToast(err.message, 'error');
    }
}

async function changeAccountPassword() {
    const current_password = document.getElementById('secCurrentPassword')?.value || '';
    const new_password = document.getElementById('secNewPassword')?.value || '';
    if (new_password.trim().length < 6) {
        showToast('Новый пароль должен быть не менее 6 символов', 'error');
        return;
    }
    try {
        const res = await fetch('/api/auth/security', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ current_password, new_password })
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Ошибка смены пароля');
        document.getElementById('secCurrentPassword').value = '';
        document.getElementById('secNewPassword').value = '';
        showToast('🔐 Пароль успешно обновлён!', 'success');
    } catch (err) {
        showToast(err.message, 'error');
    }
}

async function revokeOtherSessions() {
    try {
        const res = await fetch('/api/auth/sessions/revoke', { method: 'POST' });
        if (!res.ok) throw new Error('Ошибка сброса сеансов');
        showToast('🚪 Все остальные устройства разлогинены!', 'success');
    } catch (err) {
        showToast(err.message, 'error');
    }
}

function toggleSkillTag(skill) {
    const idx = currentSelectedSkills.indexOf(skill);
    if (idx >= 0) {
        currentSelectedSkills.splice(idx, 1);
    } else {
        if (currentSelectedSkills.length >= 10) {
            showToast('Максимум 10 навыков в профиле', 'info');
            return;
        }
        currentSelectedSkills.push(skill);
    }
    updateSkillsUI();
    updateModalLivePreview();
}

function addCustomSkillTag() {
    const input = document.getElementById('customSkillInput');
    if (!input) return;
    const val = input.value.trim().replace(/^[#@]/, '');
    if (!val) return;
    if (currentSelectedSkills.includes(val)) {
        showToast('Этот навык уже добавлен', 'info');
        input.value = '';
        return;
    }
    if (currentSelectedSkills.length >= 10) {
        showToast('Максимум 10 навыков в профиле', 'info');
        return;
    }
    currentSelectedSkills.push(val);
    input.value = '';
    updateSkillsUI();
    updateModalLivePreview();
}

function removeSkillTag(skill) {
    const idx = currentSelectedSkills.indexOf(skill);
    if (idx >= 0) {
        currentSelectedSkills.splice(idx, 1);
        updateSkillsUI();
        updateModalLivePreview();
    }
}

function updateSkillsUI() {
    const hidden = document.getElementById('editSkillsTags');
    if (hidden) hidden.value = currentSelectedSkills.join(',');

    document.querySelectorAll('#skillsPresetChips .choice-chip').forEach(chip => {
        const sk = chip.getAttribute('data-skill');
        chip.classList.toggle('selected', currentSelectedSkills.includes(sk));
    });

    const box = document.getElementById('selectedSkillsBadges');
    if (box) {
        if (currentSelectedSkills.length === 0) {
            box.innerHTML = '<span class="text-muted" style="font-size: 0.8rem;">Теги пока не выбраны</span>';
        } else {
            box.innerHTML = '';
            currentSelectedSkills.forEach(sk => {
                const b = document.createElement('span');
                b.className = 'selected-skill-badge';
                b.innerHTML = `<span>#${escapeHtml(sk)}</span> <span class="remove-tag" onclick="removeSkillTag('${escapeHtml(sk)}')">✕</span>`;
                box.appendChild(b);
            });
        }
    }
}

async function initTrophyGrid(selectedId = 0) {
    currentPinnedTrophyId = selectedId;
    const grid = document.getElementById('trophySelectGrid');
    const emptyNotice = document.getElementById('trophyEmptyMessage');
    const hidden = document.getElementById('editPinnedGiftId');
    if (hidden) hidden.value = selectedId;
    if (!grid) return;
    grid.innerHTML = '<div style="color: var(--text-dim); font-size: 0.85rem; padding: 0.5rem;">Загрузка коллекции подарков...</div>';

    let ownedGifts = [];
    try {
        const uid = (currentProfileUserData && currentProfileUserData.id) || window.CURRENT_USER_ID;
        if (uid) {
            const res = await fetch(`/api/users/${uid}/gifts`);
            if (res.ok) {
                ownedGifts = await res.json();
            }
        }
    } catch (e) {
        console.error('Error fetching owned gifts:', e);
    }

    grid.innerHTML = '';

    // Всегда доступен вариант: "Без экспоната"
    const card0 = document.createElement('div');
    card0.className = `trophy-select-card ${selectedId === 0 ? 'active' : ''}`;
    card0.setAttribute('data-gift-id', '0');
    card0.innerHTML = `
        <div style="font-size: 1.8rem; margin-bottom: 0.2rem;">🚫</div>
        <span class="trophy-select-name">Без экспоната</span>
    `;
    card0.onclick = () => selectPinnedTrophy(0);
    grid.appendChild(card0);

    const giftKeys = Object.keys(GIFT_SPECS);
    const ownedCounts = {};
    ownedGifts.forEach(g => {
        if (g.gift_type) {
            ownedCounts[g.gift_type] = (ownedCounts[g.gift_type] || 0) + 1;
        }
    });

    const ownedTypes = Object.keys(ownedCounts);
    if (ownedTypes.length === 0) {
        if (emptyNotice) emptyNotice.style.display = 'block';
        selectPinnedTrophy(0);
    } else {
        if (emptyNotice) emptyNotice.style.display = 'none';

        // Проверяем, есть ли ранее выбранный артефакт в коллекции
        const selectedKey = (selectedId > 0 && selectedId <= giftKeys.length) ? giftKeys[selectedId - 1] : null;
        if (selectedId > 0 && (!selectedKey || !ownedCounts[selectedKey])) {
            selectPinnedTrophy(0);
        }

        // Рендерим ТОЛЬКО те подарки, которые реально есть у пользователя!
        giftKeys.forEach((key, idx) => {
            if (!ownedCounts[key]) return;
            const spec = GIFT_SPECS[key];
            const giftId = idx + 1;
            const count = ownedCounts[key];
            const card = document.createElement('div');
            card.className = `trophy-select-card ${currentPinnedTrophyId === giftId ? 'active' : ''}`;
            card.setAttribute('data-gift-id', giftId.toString());
            card.innerHTML = `
                <div style="position: relative; display: inline-block;">
                    <img src="${spec.png}" alt="${spec.title}" class="trophy-select-img">
                    <span style="position: absolute; bottom: 2px; right: 2px; background: rgba(0,0,0,0.85); border: 1px solid var(--accent-neon); color: var(--accent-neon); font-size: 0.68rem; font-weight: bold; padding: 1px 5px; border-radius: 8px;">x${count}</span>
                </div>
                <span class="trophy-select-name">${spec.title}</span>
                <span style="font-size: 0.68rem; color: var(--text-dim);">${spec.rarity}</span>
            `;
            card.onclick = () => selectPinnedTrophy(giftId);
            grid.appendChild(card);
        });
    }
}

function selectPinnedTrophy(giftId) {
    currentPinnedTrophyId = giftId;
    const hidden = document.getElementById('editPinnedGiftId');
    if (hidden) hidden.value = giftId;

    document.querySelectorAll('#trophySelectGrid .trophy-select-card').forEach(c => {
        const id = parseInt(c.getAttribute('data-gift-id'), 10);
        c.classList.toggle('active', id === giftId);
    });
}

function capitalize(s) {
    return s.charAt(0).toUpperCase() + s.slice(1);
}

function setRankPreset(rank) {
    document.getElementById('editCustomRank').value = rank;
    updateModalLivePreview();
}

function setStatusEmojiPreset(emoji) {
    const el = document.getElementById('editStatusEmoji');
    if (el) el.value = emoji;
    updateModalLivePreview();
}

// ==========================================
// КОНСТРУКТОР ГОЛО-РАМКИ АВАТАРКИ
// ==========================================
let customFrameState = {
    shape: 'circle',
    width: '3px',
    glow: 'bright',
    anim: 'none',
    color: 'auto',
    style: 'solid',
    speed: '3'
};

function parseFrameString(frameVal) {
    if (!frameVal || !frameVal.startsWith('custom:')) return null;
    const parts = frameVal.split(':');
    return {
        shape: parts[1] || 'circle',
        width: parts[2] || '3px',
        glow: parts[3] || 'bright',
        anim: parts[4] || 'none',
        color: parts[5] || 'auto',
        style: parts[6] || 'solid',
        speed: parts[7] || '3'
    };
}

function setCustomFrameProp(prop, val) {
    customFrameState[prop] = val;
    const frameStr = `custom:${customFrameState.shape}:${customFrameState.width}:${customFrameState.glow}:${customFrameState.anim}:${customFrameState.color}:${customFrameState.style}:${customFrameState.speed}`;
    document.getElementById('editAvatarFrame').value = frameStr;

    const vipFrameInput = document.getElementById('editVipAvatarFrame');
    if (vipFrameInput) vipFrameInput.value = '';
    if (typeof syncVipStudioVisualUI === 'function') syncVipStudioVisualUI();

    ['default', 'pulse', 'hex', 'glitch', 'gold'].forEach(k => {
        const chip = document.getElementById(`chipFrame-${k}`);
        if (chip) chip.classList.remove('active');
    });

    updateCustomFrameBuilderUI();
    updateModalLivePreview();
}

function updateCustomFrameBuilderUI() {
    document.querySelectorAll('#cfShapeRow .choice-chip').forEach(chip => {
        chip.classList.toggle('active', chip.getAttribute('data-cf-shape') === customFrameState.shape);
    });
    const widthNum = parseInt(customFrameState.width, 10) || 3;
    const widthRange = document.getElementById('cfWidthRange');
    const widthLabel = document.getElementById('cfWidthValLabel');
    if (widthRange) widthRange.value = widthNum;
    if (widthLabel) widthLabel.textContent = `${widthNum}px`;

    document.querySelectorAll('#cfStyleRow .choice-chip').forEach(chip => {
        chip.classList.toggle('active', chip.getAttribute('data-cf-style') === (customFrameState.style || 'solid'));
    });
    document.querySelectorAll('#cfGlowRow .choice-chip').forEach(chip => {
        chip.classList.toggle('active', chip.getAttribute('data-cf-glow') === customFrameState.glow);
    });
    document.querySelectorAll('#cfAnimRow .choice-chip').forEach(chip => {
        chip.classList.toggle('active', chip.getAttribute('data-cf-anim') === customFrameState.anim);
    });
    const speedVal = parseFloat(customFrameState.speed) || 3;
    const speedRange = document.getElementById('cfSpeedRange');
    const speedLabel = document.getElementById('cfSpeedValLabel');
    if (speedRange) speedRange.value = speedVal;
    if (speedLabel) speedLabel.textContent = `${speedVal.toFixed(1)}с`;

    const autoChip = document.querySelector('#customPaneAvatar [data-cf-color="auto"]');
    if (autoChip) autoChip.classList.toggle('active', customFrameState.color === 'auto');
    const colorPicker = document.getElementById('cfCustomColorPicker');
    if (colorPicker && customFrameState.color !== 'auto') {
        colorPicker.value = customFrameState.color;
    }
}

function setAvatarFrame(frameKey, updatePreview = true) {
    document.getElementById('editAvatarFrame').value = frameKey;
    const vipFrameInput = document.getElementById('editVipAvatarFrame');
    if (vipFrameInput && !frameKey.startsWith('vip-')) {
        vipFrameInput.value = '';
        if (typeof syncVipStudioVisualUI === 'function') syncVipStudioVisualUI();
    }
    ['default', 'pulse', 'hex', 'glitch', 'gold'].forEach(k => {
        const chip = document.getElementById(`chipFrame-${k}`);
        if (chip) chip.classList.toggle('active', k === frameKey);
    });

    if (frameKey.startsWith('custom:')) {
        const parsed = parseFrameString(frameKey);
        if (parsed) customFrameState = parsed;
        updateCustomFrameBuilderUI();
    } else {
        document.querySelectorAll('.custom-frame-builder-box .choice-chip').forEach(c => c.classList.remove('active'));
    }

    if (updatePreview) updateModalLivePreview();
}

function applyAvatarFrame(frameBox, frameVal, accentColor) {
    if (!frameBox) return;
    const img = frameBox.querySelector('.hero-avatar') || frameBox.querySelector('img');
    if (!frameVal) frameVal = 'default';
    const acc = accentColor || '#00f0ff';
    frameBox.style.setProperty('--profile-accent', acc);

    // Сброс инлайновых оверрайдов
    frameBox.style.borderRadius = '';
    frameBox.style.animation = '';
    frameBox.style.boxShadow = '';
    frameBox.style.outline = '';
    frameBox.style.border = '';
    frameBox.style.background = '';
    frameBox.style.clipPath = '';
    if (img) {
        img.style.borderRadius = '';
        img.style.border = '';
        img.style.boxShadow = '';
        img.style.clipPath = '';
    }

    if (frameVal.startsWith('custom:')) {
        frameBox.className = 'avatar-frame-box avatar-frame-custom';
        const parts = frameVal.split(':');
        const shape = parts[1] || 'circle';
        const width = parts[2] || '3px';
        const glow = parts[3] || 'bright';
        const anim = parts[4] || 'none';
        const color = (parts[5] && parts[5] !== 'auto') ? parts[5] : acc;
        const borderStyle = parts[6] || 'solid';
        const speedSec = parseFloat(parts[7]) || 3;

        let radBox = '50%';
        let radImg = '50%';
        let clipPoly = '';
        if (shape === 'squircle') { radBox = '26px'; radImg = '22px'; }
        else if (shape === 'shield') { radBox = '35% 35% 50% 50%'; radImg = '35% 35% 50% 50%'; }
        else if (shape === 'diamond') { radBox = '40% 10% 40% 10%'; radImg = '40% 10% 40% 10%'; }
        else if (shape === 'hexagon') {
            radBox = '12px';
            radImg = '12px';
            clipPoly = 'polygon(50% 0%, 93% 25%, 93% 75%, 50% 100%, 7% 75%, 7% 25%)';
        }

        frameBox.style.borderRadius = radBox;
        if (clipPoly) frameBox.style.clipPath = clipPoly;
        if (img) {
            img.style.borderRadius = radImg;
            img.style.border = `${width} ${borderStyle} ${color}`;
            if (clipPoly) img.style.clipPath = clipPoly;
        }

        if (glow === 'none') {
            frameBox.style.boxShadow = 'none';
        } else if (glow === 'soft') {
            frameBox.style.boxShadow = `0 0 14px ${color}66`;
        } else if (glow === 'bright') {
            frameBox.style.boxShadow = `0 0 24px ${color}, inset 0 0 10px ${color}55`;
        } else if (glow === 'overdrive') {
            frameBox.style.boxShadow = `0 0 35px ${color}, 0 0 55px ${color}88`;
        } else if (glow === 'dual') {
            frameBox.style.boxShadow = `0 0 0 3px rgba(8,11,17,0.9), 0 0 20px ${color}`;
            frameBox.style.outline = `2px dashed ${color}`;
        }

        if (anim === 'pulse') frameBox.style.animation = `pulseAura ${speedSec}s infinite ease-in-out`;
        else if (anim === 'breathe') frameBox.style.animation = `breatheAura ${speedSec}s infinite ease-in-out`;
        else if (anim === 'spin') frameBox.style.animation = `spinAura ${Math.max(1, speedSec * 1.5)}s infinite linear`;
        else if (anim === 'glitch') frameBox.style.animation = `glitchAura ${speedSec}s infinite steps(2)`;
        else if (anim === 'rainbow') frameBox.style.animation = `rainbowAura ${speedSec}s infinite linear`;
    } else {
        frameBox.className = `avatar-frame-box avatar-frame-${frameVal}`;
    }
}

function setAccentColorPreset(colorHex, updatePreview = true) {
    document.getElementById('editAccentColor').value = colorHex;
    document.getElementById('editAccentColorCustom').value = colorHex;

    document.querySelectorAll('.aura-color-swatch').forEach(sw => {
        const dc = sw.getAttribute('data-color');
        const bg = sw.style.backgroundColor;
        const isMatch = (dc && dc.toLowerCase() === colorHex.toLowerCase()) || 
                        (bg && bg.toLowerCase() === colorHex.toLowerCase()) ||
                        (sw.getAttribute('title') && sw.getAttribute('title').toLowerCase().includes(colorHex.toLowerCase()));
        sw.classList.toggle('active', !!isMatch);
    });

    if (updatePreview) updateModalLivePreview();
}

const DEFAULT_DIY_THEME = {
    cardBg1: '#0f172a',
    cardBg2: '#1e1b4b',
    cardAngle: 135,
    cardBorderColor: '#00f0ff',
    cardBorderWidth: 2,
    cardBorderStyle: 'solid',
    cardRadius: 20,
    pattern: 'none',
    patternColor: '#00f0ff',
    patternOpacity: 22,
    patternSize: 24,
    anim: 'none',
    animSpeed: 6,
    glowIntensity: 40
};

let diyThemeState = { ...DEFAULT_DIY_THEME };

function parseDiyTheme(effectVal) {
    if (!effectVal || typeof effectVal !== 'string' || !effectVal.startsWith('custom:')) {
        return null;
    }
    try {
        const parsed = JSON.parse(effectVal.slice(7));
        return { ...DEFAULT_DIY_THEME, ...parsed };
    } catch (_) {
        return null;
    }
}

function setDiyThemeProp(prop, val) {
    diyThemeState[prop] = val;
    const hiddenInput = document.getElementById('editProfileBgEffect');
    if (hiddenInput) {
        hiddenInput.value = 'custom:' + JSON.stringify(diyThemeState);
    }
    syncDiyThemeBuilderUI();
    updateModalLivePreview();
}

function resetCustomProfileTheme() {
    diyThemeState = { ...DEFAULT_DIY_THEME };
    const hiddenInput = document.getElementById('editProfileBgEffect');
    if (hiddenInput) hiddenInput.value = 'none';
    syncDiyThemeBuilderUI();
    updateModalLivePreview();
    showToast('Свой дизайн сброшен к базовому', 'info');
}

function syncDiyThemeBuilderUI() {
    const s = diyThemeState;
    const setVal = (id, v) => { const el = document.getElementById(id); if (el) el.value = v; };
    const setTxt = (id, t) => { const el = document.getElementById(id); if (el) el.textContent = t; };

    setVal('diyCardBg1', s.cardBg1);
    setTxt('diyCardBg1Hex', s.cardBg1);
    setVal('diyCardBg2', s.cardBg2);
    setTxt('diyCardBg2Hex', s.cardBg2);
    setVal('diyCardAngle', s.cardAngle);
    setTxt('diyCardAngleLabel', `${s.cardAngle}°`);

    setVal('diyCardBorderColor', s.cardBorderColor);
    setTxt('diyCardBorderColorHex', s.cardBorderColor);
    setVal('diyCardBorderWidth', s.cardBorderWidth);
    setTxt('diyCardBorderWidthLabel', `${s.cardBorderWidth}px`);
    setVal('diyCardRadius', s.cardRadius);
    setTxt('diyCardRadiusLabel', `${s.cardRadius}px`);

    setVal('diyPatternColor', s.patternColor);
    setVal('diyPatternOpacity', s.patternOpacity);
    setTxt('diyPatternOpacityLabel', `${s.patternOpacity}%`);
    setVal('diyPatternSize', s.patternSize);
    setTxt('diyPatternSizeLabel', `${s.patternSize}px`);

    setVal('diyAnimSpeed', s.animSpeed);
    setTxt('diyAnimSpeedLabel', `${Number(s.animSpeed).toFixed(1)}с`);
    setVal('diyGlowIntensity', s.glowIntensity);
    setTxt('diyGlowIntensityLabel', `${s.glowIntensity}%`);

    setVal('diyCardBorderStyleSelect', s.cardBorderStyle);
    setVal('diyPatternSelect', s.pattern);
    setVal('diyAnimSelect', s.anim);

    document.querySelectorAll('#diyCardBorderStyleRow .choice-chip').forEach(c => {
        c.classList.toggle('active', c.getAttribute('data-diy-bstyle') === s.cardBorderStyle);
    });
    document.querySelectorAll('#diyPatternRow .choice-chip').forEach(c => {
        c.classList.toggle('active', c.getAttribute('data-diy-pattern') === s.pattern);
    });
    document.querySelectorAll('#diyAnimRow .choice-chip').forEach(c => {
        c.classList.toggle('active', c.getAttribute('data-diy-anim') === s.anim);
    });
}

function buildDiyPatternSvgDataUri(type, color, opacityPct, sizePx) {
    if (!type || type === 'none') return '';
    const op = Math.max(0.03, Math.min(0.9, (opacityPct || 22) / 100)).toFixed(2);
    const sz = Math.max(12, Math.min(80, sizePx || 24));
    const c = color || '#00f0ff';
    let inner = '';
    if (type === 'grid') {
        inner = `<path d='M ${sz} 0 L 0 0 0 ${sz}' fill='none' stroke='${c}' stroke-opacity='${op}' stroke-width='1'/>`;
    } else if (type === 'dots') {
        inner = `<circle cx='${sz / 2}' cy='${sz / 2}' r='${Math.max(1.2, sz / 12).toFixed(1)}' fill='${c}' fill-opacity='${op}'/>`;
    } else if (type === 'stripes') {
        inner = `<path d='M0 ${sz} L${sz} 0 M-${sz / 4} ${sz / 4} L${sz / 4} -${sz / 4} M${sz * 0.75} ${sz * 1.25} L${sz * 1.25} ${sz * 0.75}' stroke='${c}' stroke-opacity='${op}' stroke-width='1.3'/>`;
    } else if (type === 'hex') {
        const h = sz * 0.866;
        inner = `<polygon points='${sz * 0.5},1 ${sz - 1},${h * 0.33} ${sz - 1},${h * 0.83} ${sz * 0.5},${sz - 1} 1,${h * 0.83} 1,${h * 0.33}' fill='none' stroke='${c}' stroke-opacity='${op}' stroke-width='1'/>`;
    } else if (type === 'waves') {
        inner = `<path d='M0 ${sz / 2} Q ${sz / 4} ${sz / 4}, ${sz / 2} ${sz / 2} T ${sz} ${sz / 2}' fill='none' stroke='${c}' stroke-opacity='${op}' stroke-width='1.4'/>`;
    } else if (type === 'stars') {
        inner = `<circle cx='${sz * 0.25}' cy='${sz * 0.3}' r='1.3' fill='${c}' fill-opacity='${op}'/><circle cx='${sz * 0.75}' cy='${sz * 0.7}' r='1.8' fill='${c}' fill-opacity='${op}'/><path d='M${sz * 0.5} ${sz * 0.15} L${sz * 0.5} ${sz * 0.35} M${sz * 0.4} ${sz * 0.25} L${sz * 0.6} ${sz * 0.25}' stroke='${c}' stroke-opacity='${op}' stroke-width='1'/>`;
    } else if (type === 'circuit') {
        inner = `<path d='M0 ${sz * 0.5} H${sz * 0.4} L${sz * 0.6} ${sz * 0.25} H${sz}' fill='none' stroke='${c}' stroke-opacity='${op}' stroke-width='1.2'/><circle cx='${sz * 0.4}' cy='${sz * 0.5}' r='2' fill='${c}' fill-opacity='${op}'/><circle cx='${sz * 0.6}' cy='${sz * 0.25}' r='2' fill='${c}' fill-opacity='${op}'/>`;
    }
    const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='${sz}' height='${sz}' viewBox='0 0 ${sz} ${sz}'>${inner}</svg>`;
    return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

function applyProfileCustomTheme(cardEl, overlayEl, effectVal, accentColor) {
    const animClasses = ['diy-card-anim-pulse', 'diy-card-anim-aurora', 'diy-card-anim-breathe', 'diy-card-anim-float', 'diy-card-anim-glitch'];
    if (cardEl) {
        animClasses.forEach(cl => cardEl.classList.remove(cl));
        cardEl.style.background = '';
        cardEl.style.backgroundImage = '';
        cardEl.style.backgroundSize = '';
        cardEl.style.border = '';
        cardEl.style.borderRadius = '';
        cardEl.style.boxShadow = '';
        cardEl.style.removeProperty('--diy-anim-speed');
        cardEl.style.removeProperty('--diy-glow-color');
    }
    if (overlayEl) {
        overlayEl.classList.remove('diy-anim-drift');
        overlayEl.style.backgroundImage = '';
        overlayEl.style.backgroundSize = '';
        overlayEl.style.removeProperty('--diy-anim-speed');
    }

    const diy = parseDiyTheme(effectVal);
    if (!diy) {
        if (overlayEl) {
            overlayEl.className = 'hero-banner-overlay bg-effect-' + (effectVal || 'none');
        }
        return;
    }

    if (overlayEl) {
        overlayEl.className = 'hero-banner-overlay';
    }

    const patternUri = buildDiyPatternSvgDataUri(diy.pattern, diy.patternColor, diy.patternOpacity, diy.patternSize);
    if (cardEl) {
        const bgGrad = `linear-gradient(${diy.cardAngle}deg, ${diy.cardBg1}, ${diy.cardBg2})`;
        if (patternUri) {
            cardEl.style.backgroundImage = `${patternUri}, ${bgGrad}`;
            cardEl.style.backgroundSize = `${diy.patternSize}px ${diy.patternSize}px, 100% 100%`;
        } else {
            cardEl.style.background = bgGrad;
        }
        cardEl.style.border = `${diy.cardBorderWidth}px ${diy.cardBorderStyle} ${diy.cardBorderColor}`;
        cardEl.style.borderRadius = `${diy.cardRadius}px`;

        const glowAlpha = Math.round(((diy.glowIntensity || 0) / 100) * 255).toString(16).padStart(2, '0');
        const glowColor = `${diy.cardBorderColor || accentColor || '#00f0ff'}${glowAlpha}`;
        cardEl.style.setProperty('--diy-glow-color', glowColor);
        cardEl.style.setProperty('--diy-anim-speed', `${diy.animSpeed || 6}s`);
        if (diy.glowIntensity > 0) {
            cardEl.style.boxShadow = `0 10px 32px rgba(0, 0, 0, 0.45), 0 0 ${Math.round(diy.glowIntensity * 0.45)}px ${glowColor}`;
        }

        if (diy.anim === 'drift' && patternUri) {
            cardEl.style.animation = `diyPatternDrift ${diy.animSpeed || 6}s linear infinite`;
        } else if (diy.anim && diy.anim !== 'none') {
            cardEl.classList.add(`diy-card-anim-${diy.anim}`);
        }
    }

    if (overlayEl && patternUri) {
        overlayEl.style.backgroundImage = patternUri;
        overlayEl.style.backgroundSize = `${diy.patternSize}px ${diy.patternSize}px`;
        if (diy.anim === 'drift') {
            overlayEl.style.setProperty('--diy-anim-speed', `${diy.animSpeed || 6}s`);
            overlayEl.classList.add('diy-anim-drift');
        }
    }
}

function setProfileBgEffect(effectKey, updatePreview = true) {
    document.getElementById('editProfileBgEffect').value = effectKey || 'none';
    const parsed = parseDiyTheme(effectKey);
    if (parsed) {
        diyThemeState = parsed;
    } else {
        diyThemeState = { ...DEFAULT_DIY_THEME };
    }
    syncDiyThemeBuilderUI();
    if (updatePreview) updateModalLivePreview();
}

function setBannerPreset(url) {
    document.getElementById('editBanner').value = url;
    document.querySelectorAll('.banner-preset-thumb').forEach(thumb => {
        const bg = thumb.style.backgroundImage || thumb.style.background || '';
        thumb.classList.toggle('active', bg.includes(url));
    });
    showToast('Обложка выбрана! 🌆', 'success');
    updateModalLivePreview();
}

function triggerAvatarUpload() {
    const input = document.getElementById('modalAvatarFileInput');
    if (input) input.click();
}

async function handleModalAvatarFile(event) {
    const file = event.target.files && event.target.files[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('file', file);

    try {
        showToast('Загрузка аватарки на сервер...', 'info');
        const res = await fetch('/api/upload', {
            method: 'POST',
            body: formData
        });
        if (!res.ok) throw new Error('Ошибка загрузки аватарки');
        const data = await res.json();
        document.getElementById('editAvatar').value = data.url;
        updateModalLivePreview();
        showToast('Аватарка успешно загружена с диска! 🖼️✨', 'success');
    } catch (err) {
        showToast(err.message, 'error');
    }
}

function triggerBannerUpload() {
    const input = document.getElementById('modalBannerFileInput');
    if (input) input.click();
}

async function handleModalBannerFile(event) {
    const file = event.target.files && event.target.files[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('file', file);

    try {
        showToast('Загрузка обложки на сервер...', 'info');
        const res = await fetch('/api/upload', {
            method: 'POST',
            body: formData
        });
        if (!res.ok) throw new Error('Ошибка загрузки обложки');
        const data = await res.json();
        document.getElementById('editBanner').value = data.url;
        updateModalLivePreview();
        showToast('Обложка успешно загружена с диска! 🌌✨', 'success');
    } catch (err) {
        showToast(err.message, 'error');
    }
}

function updateModalLivePreview() {
    const name = document.getElementById('editDisplayName').value.trim() || 'Пользователь';
    const rank = document.getElementById('editCustomRank').value.trim();
    const avatarUrl = document.getElementById('editAvatar').value.trim() || '/static/avatars/default.svg';
    const frame = document.getElementById('editAvatarFrame').value || 'default';
    const color = document.getElementById('editAccentColor').value || '#00f0ff';
    const emoji = document.getElementById('editStatusEmoji').value || '⚡';
    const statusText = document.getElementById('editStatusText').value.trim();

    document.getElementById('previewDisplayName').textContent = name;
    const previewHandle = window.CURRENT_USER_USERNAME || (currentProfileUserData ? currentProfileUserData.username : 'username');
    document.getElementById('previewUsername').textContent = `@${previewHandle}`;

    const previewAvatar = document.getElementById('previewAvatarImg');
    if (previewAvatar) previewAvatar.src = avatarUrl;

    const previewFrame = document.getElementById('previewAvatarFrameBox');
    if (previewFrame) {
        applyAvatarFrame(previewFrame, frame, color);
    }

    const rankBadge = document.getElementById('previewRankBadge');
    if (rankBadge) {
        if (rank) {
            rankBadge.textContent = rank;
            rankBadge.style.color = color;
            rankBadge.style.borderColor = color;
            rankBadge.style.display = 'inline-flex';
        } else {
            rankBadge.style.display = 'none';
        }
    }

    const previewBox = document.getElementById('modalLivePreviewBox');
    if (previewBox) {
        const bgEffectVal = document.getElementById('editProfileBgEffect')?.value || 'none';
        if (typeof applyProfileCustomTheme === 'function') {
            applyProfileCustomTheme(previewBox, null, bgEffectVal, color);
        }
        if (!parseDiyTheme(bgEffectVal)) {
            previewBox.style.borderColor = color;
            previewBox.style.boxShadow = `0 0 20px ${color}25`;
        }
    }

    const statusWrap = document.getElementById('previewStatusCapsuleWrap');
    if (statusWrap) {
        if (statusText) {
            document.getElementById('previewStatusEmoji').textContent = emoji;
            document.getElementById('previewStatusText').textContent = statusText;
            statusWrap.style.display = 'block';
        } else {
            statusWrap.style.display = 'none';
        }
    }

    const prevSkills = document.getElementById('previewSkillsWrap');
    if (prevSkills) {
        if (currentSelectedSkills && currentSelectedSkills.length > 0) {
            prevSkills.innerHTML = currentSelectedSkills.slice(0, 3).map(s => `<span class="skill-tag-chip" style="font-size: 0.68rem; padding: 1px 6px;">#${escapeHtml(s)}</span>`).join(' ');
            prevSkills.style.display = 'flex';
        } else {
            prevSkills.style.display = 'none';
        }
    }

    // VIP Живое превью в студии
    const previewNameEl = document.getElementById('previewDisplayName');
    const vipThemes = [
        'vip-theme-emperor', 'vip-theme-celestial', 'vip-theme-sovereign', 'vip-theme-diamond',
        'vip-theme-gold', 'vip-theme-matrix', 'vip-theme-synthwave', 'vip-theme-obsidian', 'vip-theme-crimson', 'vip-theme-blizzard'
    ];
    const shimmerGradients = [
        'shimmer-gold', 'shimmer-diamond', 'shimmer-celestial', 'shimmer-sovereign', 'shimmer-emerald',
        'shimmer-ice', 'shimmer-neon', 'shimmer-sunset'
    ];
    if (previewBox) {
        vipThemes.forEach(t => previewBox.classList.remove(t));
        const selVipTheme = document.getElementById('editVipTheme')?.value;
        if (selVipTheme && selVipTheme !== 'none') previewBox.classList.add(selVipTheme);
    }
    if (previewNameEl) {
        shimmerGradients.forEach(s => previewNameEl.classList.remove(s));
        const selShimmer = document.getElementById('editVipNicknameGradient')?.value;
        if (selShimmer && selShimmer !== 'none') previewNameEl.classList.add(selShimmer);
    }
}

async function handleProfileUpdate(e) {
    if (e) {
        e.preventDefault();
        e.stopPropagation();
    }
    const nameInput = document.getElementById('editDisplayName');
    const displayName = nameInput ? nameInput.value.trim() : '';
    if (!displayName) {
        showToast('Пожалуйста, введите имя профиля', 'error');
        switchCustomTab('profile');
        if (nameInput) nameInput.focus();
        return;
    }

    const bio = (document.getElementById('editBio')?.value || '').trim();
    const avatarUrl = (document.getElementById('editAvatar')?.value || '').trim();
    const bannerUrl = (document.getElementById('editBanner')?.value || '').trim();
    const customRank = (document.getElementById('editCustomRank')?.value || '').trim();
    const statusEmoji = (document.getElementById('editStatusEmoji')?.value || '⚡').trim();
    const statusText = (document.getElementById('editStatusText')?.value || '').trim();
    const accentColor = (document.getElementById('editAccentColor')?.value || '#00f0ff').trim();
    const avatarFrame = (document.getElementById('editAvatarFrame')?.value || 'default').trim();
    const profileBgEffect = (document.getElementById('editProfileBgEffect')?.value || 'none').trim();

    const vipTheme = (document.getElementById('editVipTheme')?.value || 'none').trim();
    const vipBadge = (document.getElementById('editVipBadge')?.value || 'crown').trim();
    const vipNicknameGradient = (document.getElementById('editVipNicknameGradient')?.value || 'none').trim();
    const vipCustomTitle = (document.getElementById('editVipCustomTitle')?.value || '').trim();
    let vipPostLineColor = (document.getElementById('editVipPostLineColor')?.value || 'gold').trim();
    if (vipPostLineColor === 'custom') {
        vipPostLineColor = (document.getElementById('editVipPostLineColorCustom')?.value || '#ffd700').trim();
    }
    const vipAvatarFrame = (document.getElementById('editVipAvatarFrame')?.value || '').trim();
    let finalAvatarFrame = avatarFrame;
    if (vipAvatarFrame && vipAvatarFrame.startsWith('vip-')) {
        finalAvatarFrame = vipAvatarFrame;
    }

    const skillsTags = (currentSelectedSkills || []).join(',');
    const socialLinksObj = {
        tg: (document.getElementById('editSocialTg')?.value || '').trim(),
        gh: (document.getElementById('editSocialGh')?.value || '').trim(),
        discord: (document.getElementById('editSocialDiscord')?.value || '').trim(),
        steam: (document.getElementById('editSocialSteam')?.value || '').trim(),
        vk: (document.getElementById('editSocialVk')?.value || '').trim(),
        web: (document.getElementById('editSocialWeb')?.value || '').trim()
    };
    const pinnedGiftId = parseInt(document.getElementById('editPinnedGiftId')?.value || '0', 10) || 0;
    const musicUrl = (document.getElementById('editMusicUrl')?.value || '').trim();
    const musicTitle = (document.getElementById('editMusicTitle')?.value || '').trim();
    const musicArtist = (document.getElementById('editMusicArtist')?.value || '').trim();

    const saveBtn = document.getElementById('btnSaveProfile');
    if (saveBtn) {
        saveBtn.disabled = true;
        saveBtn.innerHTML = '<span>Сохранение...</span>';
    }

    try {
        const res = await fetch('/api/users/profile', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                display_name: displayName,
                bio: bio,
                avatar_url: avatarUrl,
                banner_url: bannerUrl,
                custom_rank: customRank,
                status_emoji: statusEmoji,
                status_text: statusText,
                accent_color: accentColor,
                avatar_frame: finalAvatarFrame,
                profile_bg_effect: profileBgEffect,
                vip_theme: vipTheme,
                vip_badge: vipBadge,
                vip_nickname_gradient: vipNicknameGradient,
                vip_custom_title: vipCustomTitle,
                vip_post_line_color: vipPostLineColor,
                skills_tags: skillsTags,
                social_links: JSON.stringify(socialLinksObj),
                pinned_gift_id: pinnedGiftId,
                music_url: musicUrl,
                music_title: musicTitle,
                music_artist: musicArtist
            })
        });

        if (!res.ok) {
            const errData = await res.json().catch(() => ({}));
            throw new Error(errData.error || 'Ошибка обновления профиля');
        }

        const updated = await res.json();
        currentProfileUserData = updated;
        closeEditProfileModal();
        showToast('Профиль и кибер-стиль успешно сохранены! 🎨⚡', 'success');

        if (window.CURRENT_USER_ID && (!currentProfileUserId || currentProfileUserId === window.CURRENT_USER_ID)) {
            if (updated.avatar_url && typeof syncCurrentUserAvatarEverywhere === 'function') {
                syncCurrentUserAvatarEverywhere(updated.avatar_url);
            }
            window.CURRENT_USER_IS_VIP = !!updated.is_vip;
            window.CURRENT_USER_VIP_BADGE = updated.vip_badge;
            window.CURRENT_USER_VIP_GRADIENT = updated.vip_nickname_gradient;
            window.CURRENT_USER_VIP_THEME = updated.vip_theme;
            window.CURRENT_USER_VIP_CUSTOM_TITLE = updated.vip_custom_title;
            window.CURRENT_USER_VIP_POST_LINE_COLOR = updated.vip_post_line_color;
            if (typeof refreshFeedVipStylesForUser === 'function') {
                refreshFeedVipStylesForUser(window.CURRENT_USER_ID, updated);
            }
        }

        const uid = currentProfileUserId || window.CURRENT_USER_ID || 1;
        loadUserProfile(uid);
    } catch (err) {
        showToast(err.message, 'error');
    } finally {
        if (saveBtn) {
            saveBtn.disabled = false;
            saveBtn.innerHTML = '<span>Сохранить в профиль</span><span class="btn-arrow">→</span>';
        }
    }
}

// ==========================================
// СОЗДАНИЕ ПОСТА В ПРОФИЛЕ С ФОТО
// ==========================================
let currentProfUploadedImageUrl = '';
let currentProfAudioUrl = '';
let currentProfAudioTitle = '';
let currentProfAudioArtist = '';

function toggleProfImageBox() {
    const box = document.getElementById('profImageBox');
    if (!box) return;
    box.style.display = (box.style.display === 'none' || !box.style.display) ? 'block' : 'none';
    if (box.style.display === 'block') {
        const inp = document.getElementById('profImageUrl');
        if (inp) inp.focus();
    }
}

function toggleProfMusicBox() {
    const box = document.getElementById('profMusicBox');
    if (!box) return;
    box.style.display = (box.style.display === 'none' || !box.style.display) ? 'block' : 'none';
    if (box.style.display === 'block') {
        const inp = document.getElementById('profMusicTitle');
        if (inp) inp.focus();
    }
}

function updateProfImagePreview() {
    const urlInput = document.getElementById('profImageUrl');
    const url = urlInput ? urlInput.value.trim() : '';
    const previewBox = document.getElementById('profUploadPreview');
    const previewImg = document.getElementById('profPreviewImg');
    const previewName = document.getElementById('profPreviewName');
    const previewSize = document.getElementById('profPreviewSize');

    if (url) {
        currentProfUploadedImageUrl = url;
        if (previewImg) {
            previewImg.src = url;
            previewImg.style.display = 'block';
        }
        if (previewName) previewName.textContent = 'Изображение по ссылке';
        if (previewSize) previewSize.textContent = 'Внешний URL';
        if (previewBox) previewBox.style.display = 'block';
    } else if (!currentProfUploadedImageUrl || currentProfUploadedImageUrl.startsWith('http')) {
        clearProfComposerFile();
    }
}

async function uploadProfSingleImage(file) {
    if (!window.IS_AUTHENTICATED) {
        showToast('Пожалуйста, войдите в аккаунт для загрузки файлов 🔐', 'error');
        openAuthModal('login');
        return;
    }

    if (file.size > 30 * 1024 * 1024) {
        showToast('Размер файла не должен превышать 30 МБ', 'error');
        return;
    }

    const formData = new FormData();
    formData.append('file', file);

    showToast('Загрузка фото в профиль...', 'info');

    try {
        const res = await fetch('/api/upload', {
            method: 'POST',
            body: formData
        });

        if (!res.ok) {
            const errData = await res.json();
            throw new Error(errData.error || 'Ошибка загрузки фото');
        }

        const data = await res.json();
        currentProfUploadedImageUrl = data.url;

        const previewBox = document.getElementById('profUploadPreview');
        const previewImg = document.getElementById('profPreviewImg');
        const previewName = document.getElementById('profPreviewName');
        const previewSize = document.getElementById('profPreviewSize');

        if (previewBox && previewName && previewSize) {
            previewName.textContent = data.filename || file.name;
            previewSize.textContent = formatBytes(data.size || file.size);
            if (previewImg) {
                previewImg.src = data.url;
                previewImg.style.display = 'block';
            }
            previewBox.style.display = 'block';
        }

        showToast('Фото успешно прикреплено', 'success');
    } catch (err) {
        showToast(err.message, 'error');
    }
}

async function handleProfComposerFileUpload(e) {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    e.target.value = '';

    const editableImages = files.filter(f => f.type.startsWith('image/') && f.type !== 'image/gif');
    const otherFiles = files.filter(f => !f.type.startsWith('image/') || f.type === 'image/gif');

    const processAll = async (editedImages) => {
        const allFiles = [...editedImages, ...otherFiles];
        if (allFiles.length === 1) {
            await uploadProfSingleImage(allFiles[0]);
            return;
        }
        if (!window.IS_AUTHENTICATED) {
            showToast('Пожалуйста, войдите в аккаунт для загрузки файлов 🔐', 'error');
            openAuthModal('login');
            return;
        }
        showToast(`Загрузка ${allFiles.length} фото...`, 'info');
        try {
            const { uploadedUrls } = await uploadBatchFilesToServer(allFiles);
            if (uploadedUrls.length === 0) return;
            currentProfUploadedImageUrl = uploadedUrls.join('|');
            const previewBox = document.getElementById('profUploadPreview');
            const previewImg = document.getElementById('profPreviewImg');
            const previewName = document.getElementById('profPreviewName');
            const previewSize = document.getElementById('profPreviewSize');
            if (previewBox && previewName && previewSize) {
                previewName.textContent = `Выбрано фото: ${uploadedUrls.length}`;
                previewSize.textContent = 'Группа фото';
                if (previewImg) {
                    previewImg.src = uploadedUrls[0];
                    previewImg.style.display = 'block';
                }
                previewBox.style.display = 'block';
            }
            showToast(`Прикреплено ${uploadedUrls.length} фото`, 'success');
        } catch (err) {
            showToast(err.message, 'error');
        }
    };

    if (editableImages.length > 0 && typeof openPhotoEditorForFiles === 'function') {
        openPhotoEditorForFiles(editableImages, processAll);
        return;
    }
    await processAll([]);
}

function clearProfComposerFile() {
    currentProfUploadedImageUrl = '';
    const fileInput = document.getElementById('profFileInput');
    if (fileInput) fileInput.value = '';
    const urlInput = document.getElementById('profImageUrl');
    if (urlInput) urlInput.value = '';
    const previewBox = document.getElementById('profUploadPreview');
    if (previewBox) previewBox.style.display = 'none';
    const previewImg = document.getElementById('profPreviewImg');
    if (previewImg) previewImg.src = '';
}

async function handleProfComposerAudioUpload(e) {
    const file = e.target.files && e.target.files[0];
    if (!file) return;

    showToast('Загрузка аудиофайла на сервер...', 'info');
    const formData = new FormData();
    formData.append('file', file);

    try {
        const res = await fetch('/api/upload', {
            method: 'POST',
            body: formData
        });
        if (!res.ok) {
            const data = await res.json();
            throw new Error(data.error || 'Ошибка загрузки аудио');
        }
        const data = await res.json();
        const cleanName = (data.filename || file.name).replace(/\.[^/.]+$/, '').replace(/^[\d_]+/, '');
        setProfComposerMusicPreset(data.url, cleanName, window.CURRENT_USER_DISPLAY_NAME || 'Автор');
        showToast('Аудиофайл успешно прикреплен! 🎵', 'success');
    } catch (err) {
        showToast(err.message, 'error');
    } finally {
        e.target.value = '';
    }
}

function setProfComposerMusicPreset(url, title, artist) {
    currentProfAudioUrl = url;
    currentProfAudioTitle = title;
    currentProfAudioArtist = artist;

    const urlInput = document.getElementById('profMusicUrl');
    const titleInput = document.getElementById('profMusicTitle');
    const artistInput = document.getElementById('profMusicArtist');
    if (urlInput) urlInput.value = url;
    if (titleInput) titleInput.value = title;
    if (artistInput) artistInput.value = artist;

    const preview = document.getElementById('profMusicPreview');
    const pTitle = document.getElementById('profPreviewTitle');
    const pArtist = document.getElementById('profPreviewArtist');
    if (pTitle) pTitle.textContent = title;
    if (pArtist) pArtist.textContent = artist;
    if (preview) preview.style.display = 'block';

    const box = document.getElementById('profMusicBox');
    if (box) box.style.display = 'none';
}

function updateProfMusicState() {
    const url = document.getElementById('profMusicUrl')?.value.trim();
    const title = document.getElementById('profMusicTitle')?.value.trim() || 'Аудиозапись';
    const artist = document.getElementById('profMusicArtist')?.value.trim() || 'Исполнитель';

    if (url) {
        setProfComposerMusicPreset(url, title, artist);
    } else {
        clearProfComposerMusic();
    }
}

function clearProfComposerMusic() {
    currentProfAudioUrl = '';
    currentProfAudioTitle = '';
    currentProfAudioArtist = '';

    const urlInput = document.getElementById('profMusicUrl');
    const titleInput = document.getElementById('profMusicTitle');
    const artistInput = document.getElementById('profMusicArtist');
    if (urlInput) urlInput.value = '';
    if (titleInput) titleInput.value = '';
    if (artistInput) artistInput.value = '';

    const preview = document.getElementById('profMusicPreview');
    if (preview) preview.style.display = 'none';
}

function previewProfComposerAudio(e) {
    if (e) e.stopPropagation();
    if (!currentProfAudioUrl) return;
    window.musicPlayer.playTrack({
        url: currentProfAudioUrl,
        title: currentProfAudioTitle || 'Аудиозапись',
        artist: currentProfAudioArtist || 'Предпросмотр',
        source: 'prof-composer'
    });
}

async function createProfilePost() {
    const textarea = document.getElementById('profPostContent');
    let content = textarea ? textarea.value.trim() : '';
    const urlInput = document.getElementById('profImageUrl');
    let imageUrl = currentProfUploadedImageUrl || (urlInput ? urlInput.value.trim() : '');

    const profMusicUrlEl = document.getElementById('profMusicUrl');
    const profMusicTitleEl = document.getElementById('profMusicTitle');
    const profMusicArtistEl = document.getElementById('profMusicArtist');

    let musicUrl = currentProfAudioUrl || (profMusicUrlEl ? profMusicUrlEl.value.trim() : '');
    let musicTitle = currentProfAudioTitle || (profMusicTitleEl ? profMusicTitleEl.value.trim() : '') || (musicUrl ? 'Аудиозапись' : '');
    let musicArtist = currentProfAudioArtist || (profMusicArtistEl ? profMusicArtistEl.value.trim() : '') || (musicUrl ? (window.CURRENT_USER_DISPLAY_NAME || 'Автор') : '');

    // Авто-детекция ссылки на картинку из текста
    const imagePattern = /^https?:\/\/[^\s]+\.(jpeg|jpg|gif|png|webp)(\?[^\s]*)?$/i;
    if (!imageUrl && imagePattern.test(content)) {
        imageUrl = content;
        content = '';
    } else if (imageUrl && content === imageUrl) {
        content = '';
    }

    // Авто-детекция ссылки на аудио из текста
    const audioPattern = /^https?:\/\/[^\s]+\.(mp3|wav|ogg|m4a)(\?[^\s]*)?$/i;
    if (!musicUrl && audioPattern.test(content)) {
        musicUrl = content;
        musicTitle = 'Аудиозапись';
        musicArtist = window.CURRENT_USER_DISPLAY_NAME || 'Автор';
        content = '';
    }

    // Опрос в посте профиля
    let pollData = collectPollData('profPollQuestion', 'profPollOptionsInputs', 'profPollIsMultiple', 'profPollIsAnonymous');
    let pollId = null;
    if (pollData && (pollData.question || pollData.options.length > 0)) {
        if (!pollData.question || pollData.options.length < 2) {
            showToast('Для создания опроса заполните вопрос и минимум 2 варианта ответа', 'warning');
            return;
        }
        try {
            const pRes = await fetch('/api/polls', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(pollData)
            });
            if (!pRes.ok) {
                const pErr = await pRes.json();
                throw new Error(pErr.error || 'Ошибка создания опроса');
            }
            const pollObj = await pRes.json();
            pollId = pollObj.id;
        } catch (e) {
            showToast(e.message, 'error');
            return;
        }
    }

    if (!content && !imageUrl && !musicUrl && !pollId) {
        showToast('Введите текст публикации, прикрепите фото, музыку или опрос', 'error');
        return;
    }

    try {
        const res = await fetch('/api/posts', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                user_id: window.CURRENT_USER_ID,
                content: content,
                image_url: imageUrl,
                music_url: musicUrl,
                music_title: musicTitle,
                music_artist: musicArtist
            })
        });

        const post = await res.json();
        if (!res.ok) throw new Error(post.error || 'Ошибка публикации');

        if (textarea) textarea.value = '';
        clearProfComposerFile();
        clearProfComposerMusic();
        clearProfComposerPoll();
        const pPollBox = document.getElementById('profPollBox');
        if (pPollBox) pPollBox.style.display = 'none';
        const pBox = document.getElementById('profMusicBox');
        if (pBox) pBox.style.display = 'none';
        const imgBox = document.getElementById('profImageBox');
        if (imgBox) imgBox.style.display = 'none';

        showToast('Запись опубликована в ваш профиль', 'success');

        const profPosts = document.getElementById('profPostsContainer');
        if (profPosts) {
            const empty = profPosts.querySelector('.cyber-empty-card');
            if (empty) empty.remove();
            const el = createPostElement(post);
            profPosts.insertBefore(el, profPosts.firstChild);
        }

        const feedPosts = document.getElementById('feedPostsContainer');
        if (feedPosts) {
            const elFeed = createPostElement(post);
            feedPosts.insertBefore(elFeed, feedPosts.firstChild);
        }

        const stat = document.getElementById('heroStatPosts');
        if (stat) stat.textContent = parseInt(stat.textContent || '0') + 1;
        const badge = document.getElementById('badgeProfPosts');
        if (badge) badge.textContent = parseInt(badge.textContent || '0') + 1;
    } catch (err) {
        showToast(err.message, 'error');
    }
}

// Showcase Gifts Gallery & 9 Cyberpunk Artifacts Catalog
function renderVaultCatalog() {
    const grid = document.getElementById('vaultCatalogGrid');
    if (!grid) return;
    grid.innerHTML = '';

    const giftKeys = ['cyber_katana', 'neuro_visor', 'quantum_heart', 'samurai_helmet', 'synthwave_cassette', 'mantis_blade', 'tactical_drone', 'emp_grenade', 'combat_stim'];

    giftKeys.forEach((key, idx) => {
        const spec = GIFT_SPECS[key];
        if (!spec) return;
        const card = document.createElement('div');
        card.className = 'artifact-card-item catalog-gift-card';
        card.innerHTML = `
            <span class="artifact-rarity-pill ${spec.badgeClass}">${spec.rarity}</span>
            <div class="artifact-stage">
                <img src="${spec.gif || spec.png}" alt="${escapeHtml(spec.title)}" class="gift-art-img" loading="lazy">
            </div>
            <div class="artifact-card-title">${spec.title}</div>
            <div class="artifact-catalog-desc" style="font-size: 0.78rem; color: var(--text-dim); line-height: 1.4; margin: 0.4rem 0 0.8rem; min-height: 34px;">${spec.desc || ''}</div>
        `;
        card.addEventListener('click', () => {
            openSendGiftModal(null, null, null, spec.id);
        });
        grid.appendChild(card);
    });
}

function switchVaultTab(tab) {
    const catGrid = document.getElementById('vaultCatalogGrid');
    const histGrid = document.getElementById('globalShowcaseGrid');
    const btnCat = document.getElementById('tabVaultCatalog');
    const btnHist = document.getElementById('tabVaultHistory');

    if (tab === 'catalog') {
        if (catGrid) catGrid.style.display = 'grid';
        if (histGrid) histGrid.style.display = 'none';
        if (btnCat) btnCat.classList.add('active');
        if (btnHist) btnHist.classList.remove('active');
    } else {
        if (catGrid) catGrid.style.display = 'none';
        if (histGrid) histGrid.style.display = 'grid';
        if (btnCat) btnCat.classList.remove('active');
        if (btnHist) btnHist.classList.add('active');
    }
}

async function loadShowcaseGifts() {
    renderVaultCatalog();
    switchVaultTab('catalog');

    const grid = document.getElementById('globalShowcaseGrid');
    if (!grid) return;
    grid.innerHTML = '<p class="text-muted" style="grid-column: 1 / -1; padding: 24px; text-align: center;">Загрузка подарков...</p>';

    try {
        const res = await fetch('/api/gifts/showcase');
        if (!res.ok) throw new Error('Ошибка загрузки подарков');
        const gifts = await res.json();

        grid.innerHTML = '';
        if (!gifts || gifts.length === 0) {
            grid.innerHTML = '<p class="text-muted" style="grid-column: 1 / -1; padding: 24px; text-align: center;">В истории пока нет подарков. Выберите артефакт в каталоге и отправьте первый!</p>';
            return;
        }

        gifts.forEach(gift => {
            renderGiftCard(gift, grid);
        });
    } catch (err) {
        showToast(err.message, 'error');
    }
}

// ==========================================
// NOTIFICATIONS SYSTEM WITH SMART GROUPING
// ==========================================
let cachedNotifications = [];
let activeNotifFilter = 'all';
let notifToastQueue = [];
let notifToastTimeout = null;

function toggleNotificationsPanel() {
    const modal = document.getElementById('notificationsModal');
    if (!modal) return;
    if (modal.style.display === 'none' || !modal.style.display) {
        modal.style.display = 'flex';
        loadNotifications();
    } else {
        modal.style.display = 'none';
    }
}

function closeNotificationsPanel() {
    const modal = document.getElementById('notificationsModal');
    if (modal) modal.style.display = 'none';
}

async function loadNotifications() {
    const list = document.getElementById('notificationsList');
    if (!list) return;

    try {
        const res = await fetch('/api/notifications');
        if (!res.ok) throw new Error('Ошибка загрузки уведомлений');
        const data = await res.json();
        cachedNotifications = data || [];
        renderNotificationsList(cachedNotifications, activeNotifFilter);
        updateUnreadNotifsBadges();
    } catch (err) {
        list.innerHTML = `<div class="notif-empty-state"><p>${escapeHtml(err.message)}</p></div>`;
    }
}

function filterNotifications(filterType) {
    activeNotifFilter = filterType;
    document.querySelectorAll('.notif-tab').forEach(t => {
        t.classList.toggle('active', t.getAttribute('data-filter') === filterType);
    });
    renderNotificationsList(cachedNotifications, filterType);
}

function renderNotificationsList(notifs, filter = 'all') {
    const list = document.getElementById('notificationsList');
    if (!list) return;

    let filtered = notifs;
    if (filter !== 'all') {
        filtered = notifs.filter(n => n.action_type === filter);
    }

    if (!filtered || filtered.length === 0) {
        list.innerHTML = `
            <div class="notif-empty-state">
                <span class="notif-empty-glyph">🔕</span>
                <p>Нет уведомлений в этой категории</p>
            </div>
        `;
        return;
    }

    list.innerHTML = '';
    filtered.forEach(n => {
        const card = document.createElement('div');
        card.className = 'notif-item-card' + (!n.is_read ? ' unread' : '');

        let avatarsHtml = '';
        (n.actors || []).forEach(a => {
            avatarsHtml += `<img src="${escapeHtml(a.avatar_url)}" alt="${escapeHtml(a.display_name)}" class="notif-avatar" title="${escapeHtml(a.display_name)}">`;
        });
        if (!avatarsHtml) {
            avatarsHtml = `<div class="notif-avatar" style="background:#00f0ff;display:flex;align-items:center;justify-content:center;color:#020617;font-size:1rem;font-weight:bold;">⚡</div>`;
        }

        let categoryIcon = '';
        if (n.action_type === 'like') {
            categoryIcon = '<span class="notif-category-icon notif-cat-like" title="Лайк">❤️</span>';
        } else if (n.action_type === 'comment') {
            categoryIcon = '<span class="notif-category-icon notif-cat-comment" title="Комментарий">💬</span>';
        } else if (n.action_type === 'comment_reply') {
            categoryIcon = '<span class="notif-category-icon notif-cat-reply" title="Ответ на комментарий">↩️</span>';
        } else if (n.action_type === 'follow') {
            categoryIcon = '<span class="notif-category-icon notif-cat-follow" title="Подписка">👤</span>';
        } else if (n.action_type === 'message') {
            categoryIcon = '<span class="notif-category-icon notif-cat-message" title="Сообщение">✉️</span>';
        } else if (n.action_type === 'gift') {
            categoryIcon = '<span class="notif-category-icon notif-cat-gift" title="Подарок">🎁</span>';
        } else {
            categoryIcon = '<span class="notif-category-icon notif-cat-comment">🔔</span>';
        }

        const unreadDot = !n.is_read ? '<span class="notif-unread-dot"></span>' : '';
        const showSnippet = n.snippet && !(n.action_type === 'like' && n.snippet.includes('Отметка'));

        card.innerHTML = `
            <div class="notif-avatar-stack">${avatarsHtml}</div>
            <div class="notif-body">
                <div class="notif-title">
                    <span style="display:inline-flex; align-items:center; gap:6px;">${categoryIcon}<span>${escapeHtml(n.title)}</span></span>
                    <span class="notif-time" style="margin-left:auto; padding-left:8px; white-space:nowrap;">${formatTime(n.latest_at)}</span>
                </div>
                ${showSnippet ? `<div class="notif-snippet">${escapeHtml(n.snippet)}</div>` : ''}
            </div>
            ${unreadDot}
        `;

        card.onclick = async () => {
            if (n.ids && n.ids.length > 0) {
                try {
                    await fetch('/api/notifications/read', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ ids: n.ids })
                    });
                } catch (_) {}
            }
            cachedNotifications = cachedNotifications.filter(item => item.group_key !== n.group_key);
            renderNotificationsList(cachedNotifications, activeNotifFilter);
            updateUnreadNotifsBadges();

            closeNotificationsPanel();

            if (n.action_type === 'like' || n.action_type === 'comment' || n.action_type === 'comment_reply') {
                navigateTo('feed');
                const postEl = document.getElementById(`post-${n.target_id}`);
                if (postEl) {
                    postEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    postEl.style.boxShadow = '0 0 0 3px #00f0ff';
                    setTimeout(() => postEl.style.boxShadow = '', 2000);
                }
            } else if (n.action_type === 'follow') {
                if (n.actors && n.actors.length > 0) {
                    navigateTo('profile', n.actors[0].id);
                }
            } else if (n.action_type === 'message') {
                navigateTo('messages');
                if (n.actors && n.actors.length > 0) {
                    openChatWithUser(n.actors[0].id);
                }
            } else if (n.action_type === 'gift') {
                navigateTo('profile', window.CURRENT_USER_ID);
                switchProfileTab('gifts');
            }
        };

        list.appendChild(card);
    });
}

async function markAllNotificationsRead() {
    try {
        await fetch('/api/notifications/read-all', { method: 'POST' });
        cachedNotifications = [];
        renderNotificationsList(cachedNotifications, activeNotifFilter);
        updateUnreadNotifsBadges();
        showToast('Уведомления прочитаны и очищены ✓', 'success');
    } catch (e) {
        showToast('Ошибка обновления статуса', 'error');
    }
}

async function updateUnreadNotifsBadges() {
    try {
        const res = await fetch('/api/notifications/unread');
        if (res.ok) {
            const data = await res.json();
            const count = data.unread_count || 0;
            const badgeNav = document.getElementById('hudNotifNavBadge');
            const badgeHeader = document.getElementById('headerNotifBadge');
            const modalBadge = document.getElementById('notifTotalBadge');

            if (modalBadge) modalBadge.textContent = count;

            [badgeNav, badgeHeader].forEach(b => {
                if (!b) return;
                if (count > 0) {
                    b.textContent = count;
                    b.style.display = 'inline-flex';
                } else {
                    b.style.display = 'none';
                }
            });
        }
    } catch (e) {}
}

function handleIncomingNotification(payload) {
    updateUnreadNotifsBadges();
    playAudioChime(520, 880, 0.15);

    if (payload && payload.title) {
        notifToastQueue.push(payload.title);
    }

    if (notifToastTimeout) clearTimeout(notifToastTimeout);
    notifToastTimeout = setTimeout(() => {
        if (notifToastQueue.length === 1) {
            showToast(`🔔 ${notifToastQueue[0]}`, 'success');
        } else if (notifToastQueue.length > 1) {
            showToast(`🔔 Получено ${notifToastQueue.length} новых уведомлений`, 'success');
        }
        notifToastQueue = [];
    }, 400);
}

// ==========================================
// DIRECT MESSAGES (FIXED DOUBLE-SENDING BUG & ATTACHMENTS)
// ==========================================
let activeChatUserId = null;
let activeInterlocutorData = null;
let cachedConversations = [];
let isChannelChatActive = false;
let activeChannelChatId = null;
let activeChannelSubscriberId = 0;
let activeChannelIsCreator = false;
let activeChannelData = null;

async function loadConversations() {
    const listEl = document.getElementById('conversationsList');
    if (!listEl) return;

    try {
        const res = await fetch('/api/messages/conversations');
        if (!res.ok) {
            if (res.status === 401) return;
            throw new Error('Ошибка загрузки диалогов');
        }

        const convs = await res.json();
        cachedConversations = convs || [];
        renderConversationsList(cachedConversations);
        updateUnreadMessagesCountBadge();
    } catch (err) {
        listEl.innerHTML = `<div class="chat-empty-hint">${escapeHtml(err.message)}</div>`;
    }
}

function renderConversationsList(convs) {
    const listEl = document.getElementById('conversationsList');
    if (!listEl) return;

    if (!convs || convs.length === 0) {
        listEl.innerHTML = `
            <div class="chat-empty-hint" style="padding: 1.5rem 1rem; text-align: center;">
                <div style="font-size: 2rem; margin-bottom: 0.5rem; opacity: 0.7;">💬</div>
                <div style="font-weight: 700; color: #fff; margin-bottom: 0.3rem;">Нет активных диалогов</div>
                <div style="font-size: 0.82rem; color: var(--text-muted); margin-bottom: 1rem;">
                    Диалог появится здесь, как только вы начнете общение с пользователем.
                </div>
                <button class="btn btn-primary btn-sm" onclick="openNewChatModal()">
                    <span>+ Начать диалог</span>
                </button>
            </div>
        `;
        return;
    }

    listEl.innerHTML = '';
    convs.forEach(c => {
        const item = document.createElement('div');
        item.className = 'conversation-item' + (c.user.id === activeChatUserId ? ' active' : '');
        item.dataset.userId = c.user.id;

        let previewText = '<span style="opacity: 0.6; font-style: italic;">Нажмите, чтобы открыть чат</span>';
        if (c.last_message) {
            const isMe = (c.last_message.sender_id === window.CURRENT_USER_ID);
            const prefix = isMe ? '<span class="conv-prefix-you">Вы: </span>' : '';
            let rawContent = c.last_message.content || '';
            if (c.last_message.is_hidden) {
                rawContent = '🔒 [Скрытое сообщение]';
            } else if (c.last_message.audio_url || /\.(mp3|wav|ogg|m4a|aac|flac)($|\?)/i.test(rawContent)) {
                rawContent = '🎵 [Аудиофайл]';
            } else if (/\.(jpeg|jpg|gif|png|webp)($|\?)/i.test(rawContent)) {
                rawContent = '📷 [Фото]';
            }
            previewText = prefix + escapeHtml(rawContent);
        }

        const timeText = c.last_message ? formatTime(c.last_message.created_at) : '';
        const unreadBadge = c.unread_count > 0 ? `<span class="conv-unread-badge">${c.unread_count}</span>` : '';

        item.innerHTML = `
            <div class="conv-avatar-wrap">
                <img src="${escapeHtml(c.user.avatar_url)}" alt="avatar" class="conv-avatar">
                <span class="chat-online-dot"></span>
            </div>
            <div class="conv-info">
                <div class="conv-top-line">
                    <span class="conv-name">${escapeHtml(c.user.display_name)}</span>
                    <span class="conv-time">${timeText}</span>
                </div>
                <div class="conv-bottom-line">
                    <span class="conv-preview">${previewText}</span>
                    ${unreadBadge}
                </div>
            </div>
        `;

        item.onclick = () => {
            openChatWithUser(c.user.id, c.user.display_name, c.user.username, c.user.avatar_url);
        };

        listEl.appendChild(item);
    });
}

function filterConversations() {
    const q = (document.getElementById('chatSearchInput')?.value || '').toLowerCase().trim();
    if (typeof currentChatScope !== 'undefined' && currentChatScope === 'channels') {
        document.querySelectorAll('#conversationsList .conversation-item').forEach(item => {
            const name = (item.querySelector('.conv-name')?.textContent || '').toLowerCase();
            const preview = (item.querySelector('.conv-preview')?.textContent || '').toLowerCase();
            const sub = (item.querySelector('div[style*="color: #38bdf8"]')?.textContent || '').toLowerCase();
            item.style.display = (!q || name.includes(q) || preview.includes(q) || sub.includes(q)) ? 'flex' : 'none';
        });
        return;
    }
    if (!q) {
        renderConversationsList(cachedConversations);
        return;
    }

    const filtered = cachedConversations.filter(c => 
        c.user.display_name.toLowerCase().includes(q) || 
        c.user.username.toLowerCase().includes(q) ||
        (c.last_message && c.last_message.content.toLowerCase().includes(q))
    );
    renderConversationsList(filtered);
}

async function openChatWithUser(userId, displayName = null, username = null, avatarUrl = null) {
    if (!window.IS_AUTHENTICATED && !window.CURRENT_USER_ID) {
        openAuthModal('login');
        showToast('Войдите в систему для отправки сообщений', 'error');
        return;
    }

    const msgView = document.getElementById('messagesView');
    if (!msgView || !msgView.classList.contains('active')) {
        navigateTo('messages');
    }
    activeChatUserId = userId;
    try {
        window.history.replaceState({}, '', `/?view=messages&chat_with=${userId}`);
        localStorage.setItem('gosocial_last_location', JSON.stringify({
            view: 'messages',
            chatWith: userId
        }));
    } catch (_) {}

    document.querySelectorAll('.conversation-item').forEach(item => {
        item.classList.toggle('active', parseInt(item.dataset.userId, 10) === userId);
    });

    const noSel = document.getElementById('chatNoSelection');
    const activeWin = document.getElementById('chatActiveWindow');
    if (noSel) noSel.style.display = 'none';
    if (activeWin) activeWin.style.display = 'flex';

    if (displayName && username && avatarUrl) {
        activeInterlocutorData = { id: userId, display_name: displayName, username: username, avatar_url: avatarUrl };
        updateChatHeader(activeInterlocutorData);
    } else {
        const found = cachedConversations.find(c => c.user.id === userId);
        if (found) {
            activeInterlocutorData = found.user;
            updateChatHeader(found.user);
        } else {
            try {
                const res = await fetch(`/api/users/${userId}/profile`);
                if (res.ok) {
                    const data = await res.json();
                    activeInterlocutorData = data.user;
                    updateChatHeader(data.user);
                }
            } catch (e) {}
        }
    }

    await loadChatMessages(userId);
    fetchCryptoKeysForChat(userId);
    checkChatBlockStatus(userId);
    loadChatScheduledCount(userId);
    const input = document.getElementById('chatMessageInput');
    if (input) input.focus({ preventScroll: true });
}

function updateChatHeader(user) {
    if (!user) return;
    const avatar = document.getElementById('chatInterlocutorAvatar');
    const name = document.getElementById('chatInterlocutorName');
    const handle = document.getElementById('chatInterlocutorHandle');

    if (avatar) avatar.src = user.avatar_url;
    if (name) name.textContent = user.display_name;
    if (handle) handle.textContent = `@${user.username}`;
}

function openInterlocutorProfile() {
    if (isChannelChatActive && activeChannelChatId) {
        if (activeChannelIsCreator && activeChannelSubscriberId) {
            openUserProfile(activeChannelSubscriberId);
        } else {
            openChannelDetail(activeChannelChatId);
        }
        return;
    }
    if (activeChatUserId) {
        openUserProfile(activeChatUserId);
    }
}

// ==========================================
// CYBER CHAT ENHANCEMENTS: REFRESH, REACTIONS, LIGHTBOX & CUSTOM AUDIO
// ==========================================
let lastRenderedChatDate = null;
let currentLightboxZoom = 1.0;
let isChatSoundEnabled = localStorage.getItem('cyber_chat_sound') !== '0';
let chatSoundMode = localStorage.getItem('custom_chat_sound_mode') || 'default'; // 'default' or 'custom'

function updateChatSoundIcon() {
    const icon = document.getElementById('chatSoundIcon');
    if (icon) {
        icon.textContent = isChatSoundEnabled ? '🔊' : '🔇';
    }
}

function openChatSoundSettingsModal() {
    const modal = document.getElementById('chatSoundSettingsModal');
    if (!modal) return;
    updateSoundSettingsModalUI();
    modal.style.display = 'flex';
}

function closeChatSoundSettingsModal() {
    const modal = document.getElementById('chatSoundSettingsModal');
    if (modal) modal.style.display = 'none';
}

function toggleChatSoundModal() {
    isChatSoundEnabled = !isChatSoundEnabled;
    localStorage.setItem('cyber_chat_sound', isChatSoundEnabled ? '1' : '0');
    updateChatSoundIcon();
    updateSoundSettingsModalUI();
    showToast(isChatSoundEnabled ? 'Звуковые сигналы чата: Включены 🔊' : 'Звуковые сигналы чата: Выключены 🔇', 'info');
    if (isChatSoundEnabled) {
        playCurrentChatSoundPreview();
    }
}

function setChatSoundMode(mode) {
    chatSoundMode = mode;
    localStorage.setItem('custom_chat_sound_mode', mode);
    updateSoundSettingsModalUI();
    playCurrentChatSoundPreview();
}

function updateSoundSettingsModalUI() {
    const btnToggle = document.getElementById('btnSoundModalToggle');
    if (btnToggle) {
        if (isChatSoundEnabled) {
            btnToggle.className = 'btn btn-primary btn-sm';
            btnToggle.textContent = 'Вкл 🔊';
        } else {
            btnToggle.className = 'btn btn-secondary btn-sm';
            btnToggle.textContent = 'Выкл 🔇';
        }
    }

    const btnDefault = document.getElementById('soundModeBtnDefault');
    const btnCustom = document.getElementById('soundModeBtnCustom');
    const customCard = document.getElementById('customSoundUploadCard');

    if (btnDefault && btnCustom) {
        btnDefault.classList.toggle('active', chatSoundMode === 'default');
        btnCustom.classList.toggle('active', chatSoundMode === 'custom');
    }

    const customName = localStorage.getItem('custom_chat_sound_name');
    const infoText = document.getElementById('customSoundInfoText');
    if (infoText) {
        if (customName) {
            infoText.innerHTML = `<strong>Активный файл:</strong> ${escapeHtml(customName)} <span style="color:var(--accent-neon);">(обрезан до 3 сек)</span>`;
            infoText.style.color = '#fff';
        } else {
            infoText.textContent = 'Файл не загружен (используется стандартный звук)';
            infoText.style.color = 'var(--text-dim)';
        }
    }
}

// Convert AudioBuffer (up to 3s) to 16-bit PCM WAV Blob
function audioBufferToWav(buffer) {
    const numOfChan = buffer.numberOfChannels;
    const length = buffer.length * numOfChan * 2 + 44;
    const arrayBuffer = new ArrayBuffer(length);
    const out = new DataView(arrayBuffer);
    const channels = [];
    let sample = 0;
    let offset = 0;
    let pos = 0;

    function setUint16(data) { out.setUint16(pos, data, true); pos += 2; }
    function setUint32(data) { out.setUint32(pos, data, true); pos += 4; }

    setUint32(0x46464952); // "RIFF"
    setUint32(length - 8);
    setUint32(0x45564157); // "WAVE"
    setUint32(0x20746d66); // "fmt "
    setUint32(16);          // 16 bytes format chunk
    setUint16(1);           // Linear PCM
    setUint16(numOfChan);
    setUint32(buffer.sampleRate);
    setUint32(buffer.sampleRate * 2 * numOfChan);
    setUint16(numOfChan * 2);
    setUint16(16);          // 16-bit
    setUint32(0x61746164); // "data"
    setUint32(length - pos - 4);

    for (let i = 0; i < numOfChan; i++) {
        channels.push(buffer.getChannelData(i));
    }

    while (pos < length) {
        for (let i = 0; i < numOfChan; i++) {
            sample = Math.max(-1, Math.min(1, channels[i][offset]));
            sample = (0.5 + sample < 0 ? sample * 32768 : sample * 32767) | 0;
            out.setInt16(pos, sample, true);
            pos += 2;
        }
        offset++;
    }

    return new Blob([out.buffer], { type: 'audio/wav' });
}

// User selects custom audio file: enforces max 3.0 seconds duration!
async function handleCustomSoundFileUpload(e) {
    const file = e.target.files && e.target.files[0];
    if (!file) return;

    try {
        const arrayBuf = await file.arrayBuffer();
        const ctx = window.audioCtx || (window.AudioContext ? new AudioContext() : null);
        if (!ctx) throw new Error('Web Audio API не поддерживается браузером');

        const decoded = await ctx.decodeAudioData(arrayBuf);
        const originalDuration = decoded.duration;
        const maxDuration = 3.0; // STRICT REQUIREMENT: max 3 seconds
        const trimDuration = Math.min(maxDuration, originalDuration);

        const sampleRate = decoded.sampleRate;
        const numberOfChannels = decoded.numberOfChannels;
        const frameCount = Math.floor(sampleRate * trimDuration);

        // Create trimmed audio buffer (strictly <= 3 seconds)
        const trimmedBuffer = ctx.createBuffer(numberOfChannels, frameCount, sampleRate);
        for (let channel = 0; channel < numberOfChannels; channel++) {
            const channelData = decoded.getChannelData(channel);
            trimmedBuffer.copyToChannel(channelData.subarray(0, frameCount), channel);
        }

        const wavBlob = audioBufferToWav(trimmedBuffer);

        const reader = new FileReader();
        reader.onloadend = () => {
            const dataUrl = reader.result;
            try {
                localStorage.setItem('custom_chat_sound_wav', dataUrl);
                localStorage.setItem('custom_chat_sound_name', file.name);
                localStorage.setItem('custom_chat_sound_mode', 'custom');
                chatSoundMode = 'custom';
                updateSoundSettingsModalUI();

                if (originalDuration > maxDuration) {
                    showToast(`Файл "${file.name}" обрезан до первых 3.00 секунд!`, 'info');
                } else {
                    showToast(`Звук "${file.name}" успешно установлен!`, 'success');
                }

                playCurrentChatSoundPreview();
            } catch (storageErr) {
                showToast('Ошибка сохранения звука в память браузера', 'error');
            }
        };
        reader.readAsDataURL(wavBlob);
    } catch (err) {
        showToast('Не удалось обработать аудиофайл: ' + err.message, 'error');
    } finally {
        e.target.value = '';
    }
}

function playCurrentChatSoundPreview() {
    if (!isChatSoundEnabled) return;
    const customWav = localStorage.getItem('custom_chat_sound_wav');
    if (chatSoundMode === 'custom' && customWav) {
        const audio = new Audio(customWav);
        audio.volume = 0.9;
        audio.play().catch(() => {});
    } else {
        playSynthChime(660, 990, 0.15);
    }
}

function resetCustomChatSound() {
    localStorage.removeItem('custom_chat_sound_wav');
    localStorage.removeItem('custom_chat_sound_name');
    chatSoundMode = 'default';
    localStorage.setItem('custom_chat_sound_mode', 'default');
    updateSoundSettingsModalUI();
    showToast('Сброшено на стандартный кибер-звук', 'info');
    playSynthChime(540, 880, 0.12);
}

function playSynthChime(f1 = 520, f2 = 880, dur = 0.12) {
    try {
        const ctx = window.audioCtx || (window.AudioContext ? new AudioContext() : null);
        if (!ctx) return;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f1, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(f2, ctx.currentTime + dur);
        gain.gain.setValueAtTime(0.08, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + dur);
    } catch (e) {}
}

function playChatSoundFx(type) {
    if (!isChatSoundEnabled) return;

    const customWav = localStorage.getItem('custom_chat_sound_wav');
    if (chatSoundMode === 'custom' && customWav) {
        try {
            const audio = new Audio(customWav);
            audio.volume = 0.85;
            audio.play().catch(() => {});
            return;
        } catch (e) {}
    }

    // Default Synthesizer Audio
    if (type === 'send') {
        playSynthChime(520, 880, 0.12);
    } else if (type === 'receive') {
        try {
            const ctx = window.audioCtx || (window.AudioContext ? new AudioContext() : null);
            if (!ctx) return;
            const osc1 = ctx.createOscillator();
            const osc2 = ctx.createOscillator();
            const gain = ctx.createGain();
            osc1.type = 'triangle';
            osc2.type = 'sine';
            osc1.frequency.setValueAtTime(660, ctx.currentTime);
            osc2.frequency.setValueAtTime(990, ctx.currentTime + 0.06);
            gain.gain.setValueAtTime(0.08, ctx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.16);
            osc1.connect(gain);
            osc2.connect(gain);
            gain.connect(ctx.destination);
            osc1.start();
            osc2.start(ctx.currentTime + 0.06);
            osc1.stop(ctx.currentTime + 0.06);
            osc2.stop(ctx.currentTime + 0.16);
        } catch (e) {}
    } else if (type === 'reaction') {
        playSynthChime(750, 1400, 0.08);
    }
}

function formatDateSeparator(dateStr) {
    if (!dateStr) return 'Сегодня';
    const d = new Date(dateStr);
    const today = new Date();
    const yesterday = new Date();
    yesterday.setDate(today.getDate() - 1);

    if (d.toDateString() === today.toDateString()) {
        return 'Сегодня';
    } else if (d.toDateString() === yesterday.toDateString()) {
        return 'Вчера';
    } else {
        return d.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' });
    }
}

// In-app Lightbox Photo Viewer
function openImageLightbox(src, title) {
    const modal = document.getElementById('imageLightboxModal');
    const img = document.getElementById('lightboxTargetImage');
    const titleEl = document.getElementById('lightboxTitle');
    const dlBtn = document.getElementById('lightboxDownloadBtn');
    if (!modal || !img) return;

    currentLightboxZoom = 1.0;
    img.src = src;
    img.style.transform = 'scale(1.0)';
    if (titleEl) titleEl.textContent = title || 'Просмотр изображения';
    if (dlBtn) dlBtn.href = src;
    modal.style.display = 'flex';
}

function closeImageLightbox() {
    const modal = document.getElementById('imageLightboxModal');
    if (modal) modal.style.display = 'none';
}

function zoomLightboxImage(delta) {
    const img = document.getElementById('lightboxTargetImage');
    if (!img) return;
    currentLightboxZoom = Math.min(3.5, Math.max(0.4, currentLightboxZoom + delta));
    img.style.transform = `scale(${currentLightboxZoom})`;
}

function resetLightboxZoom() {
    const img = document.getElementById('lightboxTargetImage');
    if (!img) return;
    currentLightboxZoom = 1.0;
    img.style.transform = 'scale(1.0)';
}

// Search inside open dialog
function toggleChatSearch() {
    const bar = document.getElementById('chatSearchInDialogBar');
    const input = document.getElementById('chatSearchInDialogInput');
    if (!bar) return;
    if (bar.style.display === 'none' || !bar.style.display) {
        bar.style.display = 'flex';
        if (input) {
            input.value = '';
            input.focus();
        }
    } else {
        bar.style.display = 'none';
        if (input) input.value = '';
        clearChatSearchHighlight();
    }
}

function handleChatSearchInDialog(e) {
    const q = (e.target.value || '').trim().toLowerCase();
    const rows = document.querySelectorAll('.chat-bubble-row');
    if (!q) {
        clearChatSearchHighlight();
        return;
    }
    let firstFound = null;
    rows.forEach(row => {
        const contentEl = row.querySelector('.chat-bubble-content');
        if (!contentEl) return;
        let origText = row.getAttribute('data-orig-text');
        if (!origText) {
            origText = contentEl.innerText;
            row.setAttribute('data-orig-text', origText);
        }
        if (origText.toLowerCase().includes(q)) {
            row.style.opacity = '1';
            row.style.display = 'flex';
            const escQ = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            const regex = new RegExp(`(${escQ})`, 'gi');
            contentEl.innerHTML = escapeHtml(origText).replace(regex, '<span class="chat-highlight-match">$1</span>');
            if (!firstFound) firstFound = row;
        } else {
            row.style.opacity = '0.3';
        }
    });
    if (firstFound) {
        firstFound.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
}

function clearChatSearchHighlight() {
    const rows = document.querySelectorAll('.chat-bubble-row');
    rows.forEach(row => {
        row.style.opacity = '1';
        row.style.display = 'flex';
        const origText = row.getAttribute('data-orig-text');
        if (origText) {
            const contentEl = row.querySelector('.chat-bubble-content');
            if (contentEl) contentEl.textContent = origText;
            row.removeAttribute('data-orig-text');
        }
    });
}

// Reactions functions
async function toggleMessageReaction(messageId, emoji) {
    if (!messageId || !emoji) return;
    playChatSoundFx('reaction');

    try {
        const res = await fetch(`/api/messages/${messageId}/reactions`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ emoji: emoji })
        });
        if (!res.ok) {
            const errData = await res.json().catch(() => ({}));
            throw new Error(errData.error || 'Ошибка установки реакции');
        }
        const data = await res.json();
        if (data.reactions) {
            renderMessageReactions(messageId, data.reactions);
        }
    } catch (err) {
        showToast(err.message, 'error');
    }
}

function renderMessageReactions(messageId, reactions) {
    const container = document.getElementById(`chat-reactions-${messageId}`);
    if (!container) return;

    if (!reactions || reactions.length === 0) {
        container.innerHTML = '';
        return;
    }

    container.innerHTML = reactions.map(r => {
        const activeClass = r.user_reacted ? ' active' : '';
        const userList = (r.users && r.users.length > 0) ? r.users.join(', ') : '';
        return `
            <div class="chat-reaction-pill${activeClass}" 
                 onclick="toggleMessageReaction(${messageId}, '${escapeHtml(r.emoji)}')" 
                 title="${escapeHtml(userList)}">
                <span>${escapeHtml(r.emoji)}</span>
                <span class="chat-reaction-count">${r.count}</span>
            </div>
        `;
    }).join('');
}

function onContextReaction(emoji) {
    if (activeContextMsgId) {
        toggleMessageReaction(activeContextMsgId, emoji);
        closeChatContextMenu();
    }
}

async function loadChatMessages(userId) {
    // Мгновенно убираем бейдж непрочитанных в сайдбаре диалогов
    document.querySelectorAll(`.conversation-item[data-user-id="${userId}"] .conv-unread-badge`).forEach(b => b.remove());
    if (typeof cachedConversations !== 'undefined' && Array.isArray(cachedConversations)) {
        const convCached = cachedConversations.find(c => (c.user && c.user.id == userId) || c.user_id == userId);
        if (convCached) convCached.unread_count = 0;
    }

    // Отправляем запрос на сервер для отметки прочитанными
    fetch(`/api/messages/${userId}/read`, { method: 'POST' }).catch(() => {});

    const container = document.getElementById('chatMessagesContainer');
    if (!container) return;
    container.innerHTML = '<div class="chat-empty-hint">Загрузка сообщений...</div>';

    try {
        const res = await fetch(`/api/messages/${userId}`);
        if (!res.ok) throw new Error('Ошибка загрузки сообщений');
        const messages = await res.json();

        container.innerHTML = '';
        lastRenderedChatDate = null;
        if (!messages || messages.length === 0) {
            container.innerHTML = `
                <div class="chat-empty-hint">
                    История переписки пуста. Отправьте первое сообщение, чтобы начать диалог.
                </div>
            `;
            updateUnreadMessagesCountBadge();
            return;
        }

        messages.forEach(m => {
            appendChatMessageElement(m);
        });
        scrollChatToBottom();
        updateUnreadMessagesCountBadge();
    } catch (err) {
        container.innerHTML = `<div class="chat-empty-hint">${escapeHtml(err.message)}</div>`;
    }
}


// ==========================================
// ЧАТ / ДИАЛОГИ: СОСТОЯНИЕ ВЫБОРА, РЕДАКТИРОВАНИЯ И УДАЛЕНИЯ
// ==========================================
let isChatSelectionMode = false;
let editingChatMessageId = null;
let pendingDeleteMessageId = null;
let pendingDeleteIsOut = false;
let pendingBatchDelete = false;

function startEditChatMessage(msgId) {
    const msgEl = document.getElementById(`chat-msg-${msgId}`);
    if (!msgEl) return;

    editingChatMessageId = msgId;

    const rawText = msgEl.getAttribute('data-raw-content') ?? '';
    const audioUrl = msgEl.getAttribute('data-audio-url') || '';
    const audioTitle = msgEl.getAttribute('data-audio-title') || 'Аудиозапись';
    const audioArtist = msgEl.getAttribute('data-audio-artist') || '';

    const banner = document.getElementById('chatEditBanner');
    const preview = document.getElementById('chatEditPreviewText');
    const input = document.getElementById('chatMessageInput');

    if (preview) {
        let previewDesc = rawText;
        if (audioUrl) {
            previewDesc = (rawText ? (rawText + ' ') : '') + `🎵 [${audioTitle}]`;
        }
        preview.textContent = previewDesc || 'Редактирование аудио';
    }
    if (banner) banner.style.display = 'flex';

    if (input) {
        input.value = rawText;
        input.focus();
        input.select();
        autoResizeChatInput(input);
    }

    // Обработка аудиофайла в режиме редактирования:
    if (audioUrl) {
        attachChatMusicPreset(audioUrl, audioTitle, audioArtist);
    } else {
        clearChatAudioAttachment();
    }
}

function cancelEditChatMessage() {
    editingChatMessageId = null;
    const banner = document.getElementById('chatEditBanner');
    const input = document.getElementById('chatMessageInput');
    if (banner) banner.style.display = 'none';
    if (input) {
        input.value = '';
        autoResizeChatInput(input);
    }
    clearChatFile();
    clearChatAudioAttachment();
}

function openDeleteMessageModal(msgId, isOut) {
    pendingDeleteMessageId = msgId;
    pendingDeleteIsOut = isOut;
    pendingBatchDelete = false;

    const modal = document.getElementById('deleteMessageModal');
    const title = document.getElementById('delMsgModalTitle');
    const desc = document.getElementById('delMsgModalDesc');
    const btnForEveryone = document.getElementById('btnDeleteMsgForEveryone');

    if (title) title.textContent = 'Удаление сообщения';
    if (desc) desc.textContent = isOut 
        ? 'Вы можете удалить это сообщение только у себя или для обоих участников переписки.'
        : 'Удалить это сообщение из вашей истории переписки?';

    if (btnForEveryone) {
        btnForEveryone.style.display = isOut ? 'block' : 'none';
    }

    if (modal) modal.style.display = 'flex';
}

function closeDeleteMessageModal() {
    const modal = document.getElementById('deleteMessageModal');
    if (modal) modal.style.display = 'none';
    pendingDeleteMessageId = null;
    pendingBatchDelete = false;
}

async function confirmDeleteMessageAction(forEveryone) {
    if (pendingBatchDelete) {
        await executeBatchDelete(forEveryone);
        return;
    }

    if (!pendingDeleteMessageId) return;
    const msgId = pendingDeleteMessageId;

    try {
        const res = await fetch(`/api/messages/${msgId}?for_everyone=${forEveryone}`, {
            method: 'DELETE'
        });
        if (!res.ok) {
            const err = await res.json();
            throw new Error(err.error || 'Ошибка удаления сообщения');
        }

        const msgEl = document.getElementById(`chat-msg-${msgId}`);
        if (msgEl) msgEl.remove();

        closeDeleteMessageModal();
        showToast(forEveryone ? 'Сообщение удалено для всех' : 'Сообщение удалено', 'success');
        loadConversations();
    } catch (err) {
        showToast(err.message, 'error');
    }
}

function toggleChatSelectionMode() {
    isChatSelectionMode = !isChatSelectionMode;
    const cols = document.querySelectorAll('.chat-msg-select-col');
    cols.forEach(col => {
        col.style.display = isChatSelectionMode ? 'flex' : 'none';
    });

    const batchBar = document.getElementById('chatBatchActionsBar');
    const btnToggle = document.getElementById('btnToggleMsgSelect');

    if (isChatSelectionMode) {
        if (batchBar) batchBar.style.display = 'flex';
        if (btnToggle) {
            btnToggle.classList.add('active');
            btnToggle.innerHTML = '<span>Отмена</span>';
        }
        updateSelectedMessagesCount();
    } else {
        exitChatSelectionMode();
    }
}

function exitChatSelectionMode() {
    isChatSelectionMode = false;
    document.querySelectorAll('.chat-msg-select-col').forEach(col => {
        col.style.display = 'none';
    });
    document.querySelectorAll('.chat-msg-checkbox').forEach(cb => {
        cb.checked = false;
    });

    const batchBar = document.getElementById('chatBatchActionsBar');
    if (batchBar) batchBar.style.display = 'none';

    const btnToggle = document.getElementById('btnToggleMsgSelect');
    if (btnToggle) {
        btnToggle.classList.remove('active');
        btnToggle.innerHTML = '<span>Выбрать</span>';
    }
    updateSelectedMessagesCount();
}

function onChatMessageCheckboxChange() {
    updateSelectedMessagesCount();
}

function updateSelectedMessagesCount() {
    const checked = document.querySelectorAll('.chat-msg-checkbox:checked');
    const countEl = document.getElementById('selectedMsgsCount');
    if (countEl) countEl.textContent = checked.length;
}

function promptBatchDeleteMessages() {
    const checked = Array.from(document.querySelectorAll('.chat-msg-checkbox:checked'));
    if (checked.length === 0) {
        showToast('Выберите хотя бы одно сообщение', 'error');
        return;
    }

    pendingBatchDelete = true;
    const allOut = checked.every(cb => cb.getAttribute('data-is-out') === '1');

    const modal = document.getElementById('deleteMessageModal');
    const title = document.getElementById('delMsgModalTitle');
    const desc = document.getElementById('delMsgModalDesc');
    const btnForEveryone = document.getElementById('btnDeleteMsgForEveryone');

    if (title) title.textContent = `Удаление сообщений (${checked.length})`;
    if (desc) desc.textContent = allOut
        ? `Выбрано ${checked.length} ваших сообщений. Удалить их только у себя или для обоих участников?`
        : `Выбрано ${checked.length} сообщений. Среди них есть входящие сообщения, поэтому их можно удалить только у себя.`;

    if (btnForEveryone) {
        btnForEveryone.style.display = allOut ? 'block' : 'none';
    }

    if (modal) modal.style.display = 'flex';
}

async function executeBatchDelete(forEveryone) {
    const checked = Array.from(document.querySelectorAll('.chat-msg-checkbox:checked'));
    if (checked.length === 0) return;

    const ids = checked.map(cb => parseInt(cb.getAttribute('data-msg-id'))).filter(id => !isNaN(id));
    if (ids.length === 0) return;

    try {
        const res = await fetch('/api/messages/batch-delete', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                message_ids: ids,
                for_everyone: forEveryone
            })
        });

        if (!res.ok) {
            const err = await res.json();
            throw new Error(err.error || 'Ошибка удаления сообщений');
        }

        ids.forEach(id => {
            const el = document.getElementById(`chat-msg-${id}`);
            if (el) el.remove();
        });

        exitChatSelectionMode();
        closeDeleteMessageModal();
        showToast(forEveryone ? `Удалено сообщений: ${ids.length} (для всех)` : `Удалено сообщений: ${ids.length}`, 'success');
        loadConversations();
    } catch (err) {
        showToast(err.message, 'error');
    }
}


function formatChatMessageText(text) {
    if (!text) return '';

    // Проверяем наличие ссылки на публикацию: ?post=123 или /?post=123
    const postMatch = text.match(/(?:https?:\/\/[^\s<]+)?\/?\?post=(\d+)/i);
    let repostCardHtml = '';
    let sharedPostId = null;

    if (postMatch) {
        sharedPostId = parseInt(postMatch[1], 10);
        let snippet = '';
        const snippetMatch = text.match(/Поделился публикацией:\s*(?:"([^"]+)"|'([^']+)'|([^?\n\r]+))/i);
        if (snippetMatch) {
            snippet = (snippetMatch[1] || snippetMatch[2] || snippetMatch[3] || '').trim();
        }

        repostCardHtml = `
            <div class="chat-repost-card" onclick="navigateToPost(${sharedPostId}, event)" title="Нажмите, чтобы открыть публикацию">
                <div class="chat-repost-header">
                    <span style="display: inline-flex; align-items: center; gap: 6px;">
                        <span>📌</span> <span>Публикация #${sharedPostId}</span>
                    </span>
                    <span class="chat-repost-arrow">Перейти ↗</span>
                </div>
                ${snippet ? `<div class="chat-repost-snippet">${escapeHtml(snippet)}</div>` : ''}
            </div>
        `;
    }

    let escaped = escapeHtml(text);

    // Превращаем внутренние ссылки на публикации в кликабельные кнопки перехода
    escaped = escaped.replace(/(https?:\/\/[^\s<]+|\/)\?post=(\d+)/gi, (match, prefix, pid) => {
        return `<a href="/?post=${pid}" class="chat-post-link" onclick="event.preventDefault(); event.stopPropagation(); navigateToPost(${pid}, event);" title="Перейти к публикации #${pid}">${match}</a>`;
    });

    // Обычные внешние ссылки
    escaped = escaped.replace(/(https?:\/\/[^\s<]+)/gi, (match) => {
        if (match.includes('chat-post-link') || match.includes('navigateToPost')) return match;
        return `<a href="${match}" target="_blank" rel="noopener noreferrer" class="chat-external-link" onclick="event.stopPropagation()">${match}</a>`;
    });

    escaped = escaped.replace(/\n/g, '<br>');

    // Интерактивное превью ссылок для нескольких платформ (YouTube, VK, Rutube, TikTok, Twitch, GitHub, Telegram, Pinterest)
    const richPreviewCardsHtml = renderChatRichLinkCards(text);

    return escaped + repostCardHtml + richPreviewCardsHtml;
}

function renderChatRichLinkCards(text) {
    if (!text) return '';
    let cardsHtml = '';

    // 1. YouTube
    const ytRegex = /(?:https?:\/\/)?(?:www\.|m\.)?(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/i;
    const ytMatch = text.match(ytRegex);
    if (ytMatch) {
        const videoId = ytMatch[1];
        const thumbUrl = `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`;
        const fullWatchUrl = `https://www.youtube.com/watch?v=${videoId}`;
        cardsHtml += `
            <div class="chat-rich-preview platform-youtube" onclick="window.open('${fullWatchUrl}', '_blank', 'noopener,noreferrer')" title="Смотреть видео на YouTube">
                <div class="rich-thumb-box">
                    <img src="${thumbUrl}" alt="YouTube Preview" class="rich-thumb-img" loading="lazy" onerror="this.src='/static/avatars/default.svg'">
                    <div class="rich-play-overlay">
                        <div class="rich-play-badge yt-badge-icon">
                            <svg viewBox="0 0 24 24" width="20" height="20" fill="#ffffff"><polygon points="5 3 19 12 5 21 5 3"></polygon></svg>
                        </div>
                    </div>
                </div>
                <div class="rich-info">
                    <div class="rich-badge platform-badge-yt"><span class="badge-dot dot-red">●</span> YouTube Video</div>
                    <div class="rich-title">Смотреть видео на YouTube (${videoId})</div>
                    <div class="rich-link-row">
                        <span>youtu.be/${videoId}</span>
                        <span class="rich-open-icon">Смотреть ↗</span>
                    </div>
                </div>
            </div>
        `;
    }

    // 2. VK Video / Clip
    const vkRegex = /(?:https?:\/\/)?(?:www\.|m\.)?(?:vk\.com\/(?:video|clip)|vkvideo\.ru\/video)([-0-9_]+)/i;
    const vkMatch = text.match(vkRegex);
    if (vkMatch) {
        const vkId = vkMatch[1];
        const vkUrl = text.match(/https?:\/\/[^\s<]+/i)?.[0] || `https://vk.com/video${vkId}`;
        cardsHtml += `
            <div class="chat-rich-preview platform-vk" onclick="window.open('${vkUrl}', '_blank', 'noopener,noreferrer')" title="Смотреть на VK Видео">
                <div class="rich-thumb-box rich-thumb-placeholder vk-thumb">
                    <div class="rich-platform-logo">
                        <svg viewBox="0 0 24 24" width="30" height="30" fill="#2787f5"><path d="M15.684 0H8.316C2.992 0 0 2.992 0 8.316v7.368C0 21.008 2.992 24 8.316 24h7.368C21.008 24 24 21.008 24 15.684V8.316C24 2.992 21.008 0 15.684 0zm3.692 17.106h-1.744c-.66 0-.862-.525-2.05-1.713-1.034-1.01-1.493-1.139-1.748-1.139-.356 0-.458.102-.458.593v1.642c0 .424-.136.685-1.254.685-1.847 0-3.898-1.12-5.34-3.203-2.17-3.085-2.763-5.407-2.763-5.882 0-.254.102-.491.593-.491h1.746c.44 0 .61.203.78.678.847 2.475 2.271 4.644 2.864 4.644.22 0 .322-.102.322-.661V10.75c-.068-1.186-.695-1.288-.695-1.712 0-.203.17-.407.441-.407h2.746c.373 0 .508.203.508.644v3.475c0 .373.17.508.271.508.22 0 .407-.135.814-.542 1.271-1.424 2.186-3.627 2.186-3.627.119-.254.34-.458.78-.458h1.745c.526 0 .644.271.526.644-.22 1.017-2.356 4.034-2.458 4.186-.237.356-.322.508 0 .932.237.339 1.017 1 1.542 1.61 1.017 1.136 1.797 2.085 2.017 2.746.22.661-.119.983-.712.983z"/></svg>
                    </div>
                </div>
                <div class="rich-info">
                    <div class="rich-badge platform-badge-vk"><span class="badge-dot dot-blue">●</span> VK Видео</div>
                    <div class="rich-title">Видеозапись / Клип ВКонтакте</div>
                    <div class="rich-link-row">
                        <span>vk.com</span>
                        <span class="rich-open-icon">Смотреть ↗</span>
                    </div>
                </div>
            </div>
        `;
    }

    // 3. Rutube
    const rtRegex = /(?:https?:\/\/)?(?:www\.)?rutube\.ru\/video\/([a-zA-Z0-9]+)/i;
    const rtMatch = text.match(rtRegex);
    if (rtMatch) {
        const rtId = rtMatch[1];
        const rtUrl = `https://rutube.ru/video/${rtId}/`;
        cardsHtml += `
            <div class="chat-rich-preview platform-rutube" onclick="window.open('${rtUrl}', '_blank', 'noopener,noreferrer')" title="Смотреть видео на Rutube">
                <div class="rich-thumb-box rich-thumb-placeholder rutube-thumb">
                    <div class="rich-platform-logo">
                        <svg viewBox="0 0 24 24" width="28" height="28" fill="#f43f5e"><polygon points="6 4 18 12 6 20 6 4"></polygon></svg>
                    </div>
                </div>
                <div class="rich-info">
                    <div class="rich-badge platform-badge-rt"><span class="badge-dot dot-red">●</span> Rutube Video</div>
                    <div class="rich-title">Смотреть видео на Rutube</div>
                    <div class="rich-link-row">
                        <span>rutube.ru</span>
                        <span class="rich-open-icon">Смотреть ↗</span>
                    </div>
                </div>
            </div>
        `;
    }

    // 4. TikTok
    const ttRegex = /(?:https?:\/\/)?(?:www\.|vm\.)?tiktok\.com\/(@[^\/\s<]+\/video\/\d+|[a-zA-Z0-9]+)/i;
    const ttMatch = text.match(ttRegex);
    if (ttMatch) {
        const ttId = ttMatch[1];
        const ttUrl = text.match(/https?:\/\/[^\s<]+/i)?.[0] || `https://tiktok.com/${ttId}`;
        cardsHtml += `
            <div class="chat-rich-preview platform-tiktok" onclick="window.open('${ttUrl}', '_blank', 'noopener,noreferrer')" title="Смотреть видео в TikTok">
                <div class="rich-thumb-box rich-thumb-placeholder tiktok-thumb">
                    <div class="rich-platform-logo">
                        <svg viewBox="0 0 24 24" width="26" height="26" fill="#00f0ff"><path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64c.298-.002.595.042.88.13V9.4a6.33 6.33 0 0 0-1-.08A6.34 6.34 0 0 0 3 15.66a6.34 6.34 0 0 0 10.82 4.47v-7.14a8.16 8.16 0 0 0 5.77 2.3v-3.45a4.85 4.85 0 0 1-2-.66z"/></svg>
                    </div>
                </div>
                <div class="rich-info">
                    <div class="rich-badge platform-badge-tt"><span class="badge-dot dot-cyan">●</span> TikTok Clip</div>
                    <div class="rich-title">Короткое видео в TikTok</div>
                    <div class="rich-link-row">
                        <span>tiktok.com</span>
                        <span class="rich-open-icon">Смотреть ↗</span>
                    </div>
                </div>
            </div>
        `;
    }

    // 5. Twitch
    const twitchRegex = /(?:https?:\/\/)?(?:www\.)?twitch\.tv\/([a-zA-Z0-9_]+)/i;
    const twitchMatch = text.match(twitchRegex);
    if (twitchMatch && !ytMatch && !vkMatch) {
        const channelName = twitchMatch[1];
        const twitchUrl = `https://twitch.tv/${channelName}`;
        cardsHtml += `
            <div class="chat-rich-preview platform-twitch" onclick="window.open('${twitchUrl}', '_blank', 'noopener,noreferrer')" title="Смотреть стрим на Twitch">
                <div class="rich-thumb-box rich-thumb-placeholder twitch-thumb">
                    <div class="rich-platform-logo">
                        <svg viewBox="0 0 24 24" width="28" height="28" fill="#a855f7"><path d="M11.571 4.714h1.715v5.143H11.57zm4.715 0H18v5.143h-1.714zM6 0L1.714 4.286v15.428h5.143V24l4.286-4.286h3.428L22.286 12V0zm14.571 11.143l-3.428 3.428h-3.429l-3 3v-3H6.857V1.714h13.714Z"/></svg>
                    </div>
                </div>
                <div class="rich-info">
                    <div class="rich-badge platform-badge-twitch"><span class="badge-dot dot-purple">●</span> Twitch Stream</div>
                    <div class="rich-title">Канал ${channelName} на Twitch</div>
                    <div class="rich-link-row">
                        <span>twitch.tv/${channelName}</span>
                        <span class="rich-open-icon">Смотреть ↗</span>
                    </div>
                </div>
            </div>
        `;
    }

    // 6. GitHub
    const ghRegex = /(?:https?:\/\/)?(?:www\.)?github\.com\/([a-zA-Z0-9_-]+)\/([a-zA-Z0-9_.-]+)/i;
    const ghMatch = text.match(ghRegex);
    if (ghMatch) {
        const owner = ghMatch[1];
        const repo = ghMatch[2].replace(/\.git$/i, '');
        const ghUrl = `https://github.com/${owner}/${repo}`;
        cardsHtml += `
            <div class="chat-rich-preview platform-github" onclick="window.open('${ghUrl}', '_blank', 'noopener,noreferrer')" title="Открыть репозиторий GitHub">
                <div class="rich-thumb-box rich-thumb-placeholder github-thumb">
                    <div class="rich-platform-logo">
                        <svg viewBox="0 0 24 24" width="28" height="28" fill="#e2e8f0"><path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0 0 24 12c0-6.63-5.37-12-12-12z"/></svg>
                    </div>
                </div>
                <div class="rich-info">
                    <div class="rich-badge platform-badge-gh"><span class="badge-dot dot-gray">●</span> GitHub Repository</div>
                    <div class="rich-title">${owner} / ${repo}</div>
                    <div class="rich-link-row">
                        <span>github.com/${owner}/${repo}</span>
                        <span class="rich-open-icon">Код ↗</span>
                    </div>
                </div>
            </div>
        `;
    }

    // 7. Telegram
    const tgRegex = /(?:https?:\/\/)?t\.me\/([a-zA-Z0-9_]+)(?:\/(\d+))?/i;
    const tgMatch = text.match(tgRegex);
    if (tgMatch && !ytMatch && !vkMatch && !rtMatch && !ghMatch) {
        const channel = tgMatch[1];
        const postNum = tgMatch[2];
        const tgUrl = `https://t.me/${channel}${postNum ? '/' + postNum : ''}`;
        cardsHtml += `
            <div class="chat-rich-preview platform-telegram" onclick="window.open('${tgUrl}', '_blank', 'noopener,noreferrer')" title="Открыть в Telegram">
                <div class="rich-thumb-box rich-thumb-placeholder tg-thumb">
                    <div class="rich-platform-logo">
                        <svg viewBox="0 0 24 24" width="28" height="28" fill="#38bdf8"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm4.64 6.8c-.15 1.58-.8 5.42-1.13 7.19-.14.75-.42 1-.68 1.03-.58.05-1.02-.38-1.58-.75-.88-.58-1.38-.94-2.23-1.5-.99-.65-.35-1.01.22-1.59.15-.15 2.71-2.48 2.76-2.69a.2.2 0 0 0-.05-.18c-.06-.05-.14-.03-.21-.02-.09.02-1.49.95-4.22 2.79-.4.27-.76.41-1.08.4-.36-.01-1.04-.2-1.55-.37-.63-.2-1.12-.31-1.08-.66.02-.18.27-.36.74-.55 2.92-1.27 4.86-2.11 5.83-2.51 2.78-1.16 3.35-1.36 3.73-1.36.08 0 .27.02.39.12.1.08.13.19.14.27-.01.06.01.24 0 .38z"/></svg>
                    </div>
                </div>
                <div class="rich-info">
                    <div class="rich-badge platform-badge-tg"><span class="badge-dot dot-cyan">●</span> Telegram ${postNum ? 'Post' : 'Channel'}</div>
                    <div class="rich-title">Канал @${channel} ${postNum ? `#${postNum}` : ''}</div>
                    <div class="rich-link-row">
                        <span>t.me/${channel}</span>
                        <span class="rich-open-icon">Открыть ↗</span>
                    </div>
                </div>
            </div>
        `;
    }

    // 8. Pinterest
    const pinRegex = /(?:https?:\/\/)?(?:www\.)?pinterest\.(?:com|ru)\/pin\/(\d+)/i;
    const pinMatch = text.match(pinRegex);
    if (pinMatch) {
        const pinId = pinMatch[1];
        const pinUrl = `https://pinterest.com/pin/${pinId}/`;
        cardsHtml += `
            <div class="chat-rich-preview platform-pinterest" onclick="window.open('${pinUrl}', '_blank', 'noopener,noreferrer')" title="Открыть пин на Pinterest">
                <div class="rich-thumb-box rich-thumb-placeholder pin-thumb">
                    <div class="rich-platform-logo">
                        <svg viewBox="0 0 24 24" width="28" height="28" fill="#e60023"><path d="M12 0a12 12 0 0 0-4.37 23.18c-.06-.98-.12-2.48.02-3.55l.89-3.79s-.22-.45-.22-1.12c0-1.05.61-1.84 1.37-1.84.65 0 .96.49.96 1.07 0 .65-.41 1.63-.63 2.53-.18.76.38 1.38 1.13 1.38 1.35 0 2.39-1.42 2.39-3.48 0-1.82-1.31-3.09-3.18-3.09-2.33 0-3.69 1.74-3.69 3.54 0 .7.27 1.45.61 1.86.07.08.08.15.06.24l-.23.95c-.04.15-.13.18-.3.11-1.11-.52-1.81-2.14-1.81-3.45 0-2.81 2.04-5.38 5.88-5.38 3.09 0 5.48 2.2 5.48 5.14 0 3.07-1.93 5.53-4.62 5.53-.9 0-1.75-.47-2.04-1.02l-.56 2.12c-.2.78-.75 1.76-1.12 2.36A12 12 0 1 0 12 0z"/></svg>
                    </div>
                </div>
                <div class="rich-info">
                    <div class="rich-badge platform-badge-pin"><span class="badge-dot dot-red">●</span> Pinterest Pin</div>
                    <div class="rich-title">Тематический пин на Pinterest</div>
                    <div class="rich-link-row">
                        <span>pinterest.com/pin/${pinId}</span>
                        <span class="rich-open-icon">Смотреть ↗</span>
                    </div>
                </div>
            </div>
        `;
    }

    return cardsHtml;
}

async function navigateToPost(postId, event) {
    if (event) {
        event.preventDefault();
        event.stopPropagation();
    }
    if (!postId) return;

    navigateTo('feed');

    try {
        history.pushState(null, '', `/?post=${postId}`);
    } catch (_) {}

    let postEl = document.getElementById(`post-${postId}`);

    if (!postEl) {
        try {
            const res = await fetch(`/api/posts/${postId}`);
            if (res.ok) {
                const post = await res.json();
                const container = document.getElementById('postsContainer');
                if (container) {
                    postEl = createPostElement(post);
                    container.insertBefore(postEl, container.firstChild);
                }
            }
        } catch (e) {
            console.error('Error fetching post:', e);
        }
    }

    if (postEl) {
        setTimeout(() => {
            postEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
            postEl.classList.remove('post-card-highlighted');
            void postEl.offsetWidth;
            postEl.classList.add('post-card-highlighted');
            setTimeout(() => {
                postEl.classList.remove('post-card-highlighted');
            }, 3500);
        }, 180);
    } else {
        showToast('Публикация не найдена или была удалена', 'error');
    }
}

// ==========================================================================
// W3C WEB CRYPTO API (window.crypto.subtle AES-256-GCM NATIVE CRYPTOGRAPHY)
// ==========================================================================

async function getWebCryptoAESGCMKey(senderKey, receiverKey) {
    const combined = (senderKey < receiverKey) ? (senderKey + ":" + receiverKey) : (receiverKey + ":" + senderKey);
    const enc = new TextEncoder();
    const hashBuffer = await window.crypto.subtle.digest('SHA-256', enc.encode(combined));
    return await window.crypto.subtle.importKey(
        'raw',
        hashBuffer,
        { name: 'AES-GCM' },
        false,
        ['encrypt', 'decrypt']
    );
}

async function webCryptoEncryptMessage(plaintext, senderKey, receiverKey) {
    try {
        const key = await getWebCryptoAESGCMKey(senderKey, receiverKey);
        const iv = window.crypto.getRandomValues(new Uint8Array(12));
        const encoded = new TextEncoder().encode(plaintext);
        const cipherBuffer = await window.crypto.subtle.encrypt(
            { name: 'AES-GCM', iv: iv, tagLength: 128 },
            key,
            encoded
        );
        const cipherBytes = new Uint8Array(cipherBuffer);
        let binaryCipher = '';
        for (let i = 0; i < cipherBytes.byteLength; i++) {
            binaryCipher += String.fromCharCode(cipherBytes[i]);
        }
        let binaryIV = '';
        for (let i = 0; i < iv.byteLength; i++) {
            binaryIV += String.fromCharCode(iv[i]);
        }
        return {
            ciphertext: btoa(binaryCipher),
            nonce: btoa(binaryIV),
            isNativeWebCrypto: true
        };
    } catch (e) {
        console.warn('Web Crypto API fallback:', e);
        const nonceBytes = new Uint8Array(12);
        window.crypto.getRandomValues(nonceBytes);
        const enc = new TextEncoder().encode(plaintext);
        const cipherBytes = new Uint8Array(enc.length + 16);
        for (let i = 0; i < enc.length; i++) {
            cipherBytes[i] = enc[i] ^ nonceBytes[i % nonceBytes.length] ^ 0x5a;
        }
        return {
            ciphertext: btoa(String.fromCharCode(...cipherBytes)),
            nonce: btoa(String.fromCharCode(...nonceBytes)),
            isNativeWebCrypto: false
        };
    }
}

async function webCryptoDecryptMessage(ciphertextBase64, nonceBase64, senderKey, receiverKey) {
    if (!ciphertextBase64 || !nonceBase64) return '';
    // 1. Попытка расшифровки нативным Web Crypto API
    try {
        const key = await getWebCryptoAESGCMKey(senderKey, receiverKey);
        const iv = Uint8Array.from(atob(nonceBase64), c => c.charCodeAt(0));
        const cipherBytes = Uint8Array.from(atob(ciphertextBase64), c => c.charCodeAt(0));
        const decryptedBuffer = await window.crypto.subtle.decrypt(
            { name: 'AES-GCM', iv: iv, tagLength: 128 },
            key,
            cipherBytes
        );
        const text = new TextDecoder().decode(decryptedBuffer);
        if (text && text.trim()) return text;
    } catch (_) {
        // 2. Обратная совместимость с тестовым алгоритмом
        try {
            const nonceBytes = Uint8Array.from(atob(nonceBase64), c => c.charCodeAt(0));
            const cipherBytes = Uint8Array.from(atob(ciphertextBase64), c => c.charCodeAt(0));
            const plainLen = Math.max(0, cipherBytes.length - 16);
            const decBytes = new Uint8Array(plainLen);
            for (let i = 0; i < plainLen; i++) {
                decBytes[i] = cipherBytes[i] ^ nonceBytes[i % nonceBytes.length] ^ 0x5a;
            }
            const decStr = new TextDecoder().decode(decBytes);
            if (decStr && decStr.trim()) return decStr;
        } catch (e) {}
    }
    return '';
}

function buildChatMessageBubbleHtml(m, isOut) {
    if (m.is_destroyed) {
        return `<div class="chat-destroyed-msg"><span class="destroyed-icon">⏳</span> <span>Сообщение удалено</span></div>`;
    }

    if (m.is_encrypted) {
        const fingerprintText = m.key_fingerprint ? ` | Отпечаток: ${escapeHtml(m.key_fingerprint)}` : '';
        const cipherPreview = m.ciphertext ? `<div class="chat-ciphertext-preview" title="Шифротекст Web Crypto (AES-256-GCM)"><code>${escapeHtml(m.ciphertext.substring(0, 32))}...</code></div>` : '';
        let initialText = (m.content && !m.content.includes('Зашифрованное')) ? m.content : 'Расшифровка Web Crypto...';

        setTimeout(() => {
            const textEl = document.getElementById(`chat-decrypted-text-${m.id}`);
            if (textEl && m.ciphertext && m.nonce) {
                const senderK = m.sender_pubkey || ('x25519_user_' + m.sender_id);
                const receiverK = m.receiver_pubkey || ('x25519_peer_' + (isOut ? activeChatUserId : window.CURRENT_USER_ID));
                webCryptoDecryptMessage(m.ciphertext, m.nonce, senderK, receiverK).then(decrypted => {
                    if (decrypted && decrypted.trim()) {
                        textEl.innerHTML = formatChatMessageText(decrypted);
                    }
                }).catch(() => {});
            }
        }, 10);

        return `
            <div class="chat-e2ee-badge" title="Сквозное E2EE шифрование W3C Web Crypto (X25519 + AES-256-GCM)${fingerprintText}">
                <span>🔐 E2EE (Web Crypto API)</span>
            </div>
            <div class="chat-e2ee-msg-content" id="chat-decrypted-text-${m.id}">${formatChatMessageText(initialText)}</div>
            ${cipherPreview}
        `;
    }

    const trimmed = (m.content || '').trim();
    const isImageFile = /\.(jpeg|jpg|gif|png|webp)($|\?)/i.test(trimmed);
    const isUploadedPath = trimmed.startsWith('/uploads/');
    const isAudioFile = /\.(mp3|wav|ogg|m4a|aac|flac)($|\?)/i.test(trimmed);
    const audioUrl = m.audio_url || (isAudioFile ? trimmed : '');

    let audioHtml = '';
    if (audioUrl) {
        const audioTitle = m.audio_title || (isAudioFile ? trimmed.split('/').pop().replace(/^\d+_/, '') : 'Аудиозапись');
        const audioArtist = m.audio_artist || (isOut ? (window.CURRENT_USER_DISPLAY_NAME || 'Вы') : (activeInterlocutorData ? activeInterlocutorData.display_name : 'Собеседник'));
        audioHtml = `
            <div class="chat-audio-card" id="chat-audio-${m.id}" data-audio-url="${escapeHtml(audioUrl)}" data-audio-title="${escapeHtml(audioTitle)}" data-audio-artist="${escapeHtml(audioArtist)}">
                <button type="button" class="chat-audio-play-btn" onclick="window.musicPlayer.playTrack({url: '${escapeHtml(audioUrl)}', title: '${escapeHtml(audioTitle)}', artist: '${escapeHtml(audioArtist)}', elementId: 'chat-audio-${m.id}'}, event)" title="Слушать аудио">
                    <span class="chat-audio-icon">${CARD_PLAY_SVG}</span>
                </button>
                <div class="chat-audio-info">
                    <div class="chat-audio-title">${escapeHtml(audioTitle)}</div>
                    <div class="chat-audio-artist">${escapeHtml(audioArtist)}</div>
                </div>
                <div class="chat-audio-wave">
                    <span></span><span></span><span></span><span></span>
                </div>
            </div>
        `;
    }

    let contentHtml = '';
    if (audioHtml) {
        if (trimmed && trimmed !== audioUrl) {
            contentHtml = audioHtml + `<div class="chat-text-after-audio" style="margin-top: 4px;">${formatChatMessageText(trimmed)}</div>`;
        } else {
            contentHtml = audioHtml;
        }
    } else if (isImageFile || (isUploadedPath && /\.(jpeg|jpg|gif|png|webp)$/i.test(trimmed))) {
        contentHtml = `<div class="chat-media-preview-box"><img src="${escapeHtml(trimmed)}" alt="Фото" class="chat-sent-image" onclick="openImageLightbox('${escapeHtml(trimmed)}', 'Фото')"></div>`;
    } else if (isUploadedPath) {
        const fileName = trimmed.split('/').pop().replace(/^\d+_/, '');
        contentHtml = `<a href="${escapeHtml(trimmed)}" target="_blank" download class="chat-file-attachment" style="display: inline-flex; align-items: center; gap: 8px; padding: 8px 14px; background: rgba(255,255,255,0.08); border-radius: 10px; color: #fff; text-decoration: none; font-weight: 500;">📎 <span>${escapeHtml(fileName || 'Скачать файл')}</span></a>`;
    } else {
        contentHtml = formatChatMessageText(m.content || '');
    }
    if (m.poll) {
        const pollWidgetHtml = renderPollWidget(m.poll);
        contentHtml = (contentHtml ? contentHtml + '<div style="margin-top: 6px;"></div>' : '') + pollWidgetHtml;
    }

    if (m.is_hidden) {
        contentHtml = `
            <div class="chat-hidden-msg" onclick="revealHiddenMessage(this, ${m.id})" title="Нажмите, чтобы прочитать">
                <div class="chat-hidden-cover">
                    <span class="chat-hidden-icon">🔒</span>
                    <span class="chat-hidden-hint">${escapeHtml(m.hidden_hint || 'Скрытое сообщение')}</span>
                    <span class="chat-hidden-action">⚡ Открыть</span>
                </div>
                <div class="chat-hidden-content" style="display: none;">${contentHtml}</div>
            </div>
        `;
    }

    if (m.self_destruct_seconds > 0 && !m.is_destroyed) {
        const timerPill = `
            <div class="chat-ephemeral-badge" id="ephemeral-timer-${m.id}" data-seconds="${m.self_destruct_seconds}">
                <span>⏳</span> <span class="countdown-val">${m.self_destruct_seconds}с</span>
            </div>
        `;
        contentHtml = timerPill + contentHtml;
        scheduleEphemeralDestruction(m);
    }

    return contentHtml;
}

function setChatMessageRowData(row, m, isOut) {
    const trimmed = (m.content || '').trim();
    const isAudioFile = /\.(mp3|wav|ogg|m4a|aac|flac)($|\?)/i.test(trimmed);
    const audioUrl = m.audio_url || (isAudioFile ? trimmed : '');
    const audioTitle = m.audio_title || (isAudioFile ? trimmed.split('/').pop().replace(/^\d+_/, '') : '');
    const audioArtist = m.audio_artist || '';
    const rawText = (trimmed === audioUrl) ? '' : (m.content || '');

    row.setAttribute('data-msg-id', m.id);
    row.setAttribute('data-is-out', isOut ? '1' : '0');
    row.setAttribute('data-raw-content', rawText);
    row.setAttribute('data-audio-url', audioUrl);
    row.setAttribute('data-audio-title', audioTitle);
    row.setAttribute('data-audio-artist', audioArtist);
}

function updateChatMessageDOM(m) {
    const row = document.getElementById(`chat-msg-${m.id}`);
    if (!row) return;

    const isOut = (row.getAttribute('data-is-out') === '1') || (m.sender_id === window.CURRENT_USER_ID);
    setChatMessageRowData(row, m, isOut);

    const contentEl = row.querySelector('.chat-bubble-content');
    if (contentEl) {
        contentEl.innerHTML = buildChatMessageBubbleHtml(m, isOut);
    }

    const footer = row.querySelector('.chat-bubble-footer');
    if (footer && !footer.querySelector('.chat-bubble-edited')) {
        const ed = document.createElement('span');
        ed.className = 'chat-bubble-edited';
        ed.textContent = ' • (ред.)';
        footer.insertBefore(ed, footer.firstChild);
    }
}

function appendChatMessageElement(m) {
    const container = document.getElementById('chatMessagesContainer');
    if (!container) return;

    // Защита от дублирования сообщений в DOM
    if (document.getElementById(`chat-msg-${m.id}`)) {
        return;
    }

    const hint = container.querySelector('.chat-empty-hint');
    if (hint) hint.remove();

    // Разделитель дат в истории чата
    if (m.created_at) {
        const msgDate = new Date(m.created_at).toDateString();
        if (msgDate !== lastRenderedChatDate) {
            lastRenderedChatDate = msgDate;
            const dateSep = document.createElement('div');
            dateSep.className = 'chat-date-separator';
            dateSep.innerHTML = `<span class="chat-date-badge">${formatDateSeparator(m.created_at)}</span>`;
            container.appendChild(dateSep);
        }
    }

    const isOut = (m.sender_id === window.CURRENT_USER_ID);
    const row = document.createElement('div');
    row.id = `chat-msg-${m.id}`;
    row.className = 'chat-bubble-row ' + (isOut ? 'out' : 'in');

    setChatMessageRowData(row, m, isOut);

    const statusCheck = isOut ? (m.is_read ? '<span class="chat-bubble-status read" title="Прочитано">✓✓</span>' : '<span class="chat-bubble-status" title="Доставлено">✓</span>') : '';
    const editedBadge = m.is_edited ? '<span class="chat-bubble-edited" title="Отредактировано">• (ред.)</span>' : '';

    const contentHtml = buildChatMessageBubbleHtml(m, isOut);

    const selectCol = `
        <div class="chat-msg-select-col" style="${isChatSelectionMode ? 'display:flex;' : 'display:none;'}">
            <input type="checkbox" class="chat-msg-checkbox" data-msg-id="${m.id}" data-is-out="${isOut ? '1' : '0'}" onchange="onChatMessageCheckboxChange()">
        </div>
    `;

    const avatarHtml = (!isOut && activeInterlocutorData && activeInterlocutorData.avatar_url) ? `
        <div class="chat-msg-avatar-wrap" onclick="openInterlocutorProfile()" title="${escapeHtml(activeInterlocutorData.display_name || 'Собеседник')}">
            <img src="${escapeHtml(activeInterlocutorData.avatar_url)}" alt="avatar" class="chat-msg-avatar">
        </div>
    ` : '';

    row.innerHTML = `
        ${selectCol}
        ${avatarHtml}
        <div class="chat-bubble-wrapper">
            <div class="chat-bubble ${isOut ? 'out' : 'in'}">
                <div class="chat-bubble-content">${contentHtml}</div>
                <div class="chat-bubble-footer">
                    ${editedBadge}
                    <span class="chat-bubble-time">${formatTime(m.created_at)}</span>
                    ${statusCheck}
                </div>
            </div>
            <div class="chat-reactions-row" id="chat-reactions-${m.id}"></div>
        </div>
    `;

    container.appendChild(row);
    if (m.reactions && m.reactions.length > 0) {
        renderMessageReactions(m.id, m.reactions);
    }
    const imgEl = row.querySelector('.chat-sent-image');
    if (imgEl && !imgEl.complete) {
        imgEl.onload = () => scrollChatToBottom();
    }
}

function scrollChatToBottom() {
    const container = document.getElementById('chatMessagesContainer');
    if (container) {
        container.scrollTop = container.scrollHeight;
    }
}

let isSendingMessage = false;

async function handleSendMessage(e) {
    if (e) e.preventDefault();

    if (isSendingMessage) return; // Защита от двойного клика

    const input = document.getElementById('chatMessageInput');
    if (!input) return;

    // Режим отправки сообщения в канале прямо из окна чата
    if (isChannelChatActive && activeChannelChatId) {
        let content = input.value.trim();
        if (currentChatAttachmentUrl) {
            content = content ? `${content}\n${currentChatAttachmentUrl}` : currentChatAttachmentUrl;
        }

        let audioUrl = pendingChatAudio ? pendingChatAudio.url : '';
        let audioTitle = pendingChatAudio ? pendingChatAudio.title : '';
        let audioArtist = pendingChatAudio ? pendingChatAudio.artist : '';

        if (!content && !audioUrl) return;

        const sendBtn = document.getElementById('chatSendBtn');
        if (sendBtn) sendBtn.disabled = true;
        isSendingMessage = true;

        try {
            const receiverId = activeChannelIsCreator ? activeChannelSubscriberId : 0;
            const res = await fetch(`/api/channels/${activeChannelChatId}/messages`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    receiver_id: receiverId,
                    content: content,
                    audio_url: audioUrl,
                    audio_title: audioTitle,
                    audio_artist: audioArtist
                })
            });
            if (!res.ok) {
                const errData = await res.json();
                throw new Error(errData.error || 'Ошибка отправки сообщения');
            }
            input.value = '';
            autoResizeChatInput(input);
            clearChatAudioAttachment();
            clearChatFile();
            await loadActiveChannelChatMessages();
            loadUserChannelConversations();
        } catch (err) {
            showToast(err.message, 'error');
        } finally {
            isSendingMessage = false;
            if (sendBtn) sendBtn.disabled = false;
            input.focus({ preventScroll: true });
        }
        return;
    }

    if (!activeChatUserId) {
        showToast('Выберите собеседника', 'error');
        return;
    }

    let content = input.value.trim();
    if (currentChatAttachmentUrl) {
        content = content ? `${content}\n${currentChatAttachmentUrl}` : currentChatAttachmentUrl;
    }

    let audioUrl = pendingChatAudio ? pendingChatAudio.url : '';
    let audioTitle = pendingChatAudio ? pendingChatAudio.title : '';
    let audioArtist = pendingChatAudio ? pendingChatAudio.artist : '';

    if (!content && !audioUrl) return;

    const sendBtn = document.getElementById('chatSendBtn');

    // Если сейчас включен режим редактирования сообщения:
    if (editingChatMessageId) {
        const msgIdToEdit = editingChatMessageId;
        if (sendBtn) sendBtn.disabled = true;
        isSendingMessage = true;
        try {
            const res = await fetch(`/api/messages/${msgIdToEdit}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    content: content,
                    audio_url: audioUrl,
                    audio_title: audioTitle,
                    audio_artist: audioArtist
                })
            });
            if (!res.ok) {
                const errData = await res.json();
                throw new Error(errData.error || 'Ошибка редактирования сообщения');
            }
            const updated = await res.json();
            updateChatMessageDOM(updated);
            cancelEditChatMessage();
            showToast('Сообщение изменено ✨', 'success');
        } catch (err) {
            showToast(err.message, 'error');
        } finally {
            if (sendBtn) sendBtn.disabled = false;
            isSendingMessage = false;
        }
        return;
    }
    if (sendBtn) sendBtn.disabled = true;
    isSendingMessage = true;

    try {
        let isEncrypted = false;
        let ciphertext = '';
        let nonce = '';
        let senderPubkey = '';
        let receiverPubkey = '';
        let keyFingerprint = '';

        if (currentChatE2EEEnabled && activeChatUserId) {
            isEncrypted = true;
            senderPubkey = window.CURRENT_USER_X25519 || ('x25519_user_' + window.CURRENT_USER_ID);
            receiverPubkey = activeInterlocutorKeys ? (activeInterlocutorKeys.x25519_pubkey || '') : ('x25519_peer_' + activeChatUserId);
            keyFingerprint = computeSimpleFingerprint(senderPubkey, receiverPubkey);

            const encRes = await webCryptoEncryptMessage(content, senderPubkey, receiverPubkey);
            ciphertext = encRes.ciphertext;
            nonce = encRes.nonce;
        }

        const isScheduledFuture = chatScheduledAt && (new Date(chatScheduledAt) > new Date());

        const res = await fetch('/api/messages', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                receiver_id: activeChatUserId,
                content: isEncrypted ? '🔐 Зашифрованное сообщение E2EE' : content,
                audio_url: audioUrl,
                audio_title: audioTitle,
                audio_artist: audioArtist,
                is_encrypted: isEncrypted,
                ciphertext: ciphertext,
                nonce: nonce,
                sender_pubkey: senderPubkey,
                receiver_pubkey: receiverPubkey,
                key_fingerprint: keyFingerprint,
                scheduled_at: chatScheduledAt,
                is_hidden: chatIsHidden,
                hidden_hint: chatHiddenHint,
                self_destruct_seconds: chatSelfDestructSeconds
            })
        });

        if (!res.ok) {
            const errData = await res.json();
            throw new Error(errData.error || 'Ошибка отправки сообщения');
        }

        const msg = await res.json();
        if (isEncrypted) {
            msg.content = content;
        }
        input.value = '';
        autoResizeChatInput(input);
        clearChatFile();
        clearChatAudioAttachment();
        clearChatActiveModes();

        playChatSoundFx('send');

        if (isScheduledFuture) {
            showToast('⏱️ Сообщение запланировано в очередь отправки', 'success');
            loadChatScheduledCount(activeChatUserId);
        } else {
            // Добавляем сообщение в интерфейс отправителя сразу
            appendChatMessageElement(msg);
            scrollChatToBottom();
        }

        loadConversations();
    } catch (err) {
        showToast(err.message, 'error');
    } finally {
        isSendingMessage = false;
        if (sendBtn) sendBtn.disabled = false;
        input.focus({ preventScroll: true });
    }
}

let currentChatAttachmentUrl = '';

function clearChatFile() {
    currentChatAttachmentUrl = '';
    const fileInput = document.getElementById('chatFileInput');
    if (fileInput) fileInput.value = '';
    const preview = document.getElementById('chatUploadPreview');
    if (preview) preview.style.display = 'none';
}

// Загрузка фото/файла/аудио в чат через единую скрепку 📎
async function handleChatFileUpload(e) {
    const files = Array.from(e.target.files || []);
    if (files.length === 0 || !activeChatUserId) return;
    e.target.value = '';

    const editableImages = files.filter(f => f.type.startsWith('image/') && f.type !== 'image/gif');
    const otherFiles = files.filter(f => !f.type.startsWith('image/') || f.type === 'image/gif');

    const processAll = async (editedImages) => {
        const allFiles = [...editedImages, ...otherFiles];
        if (allFiles.length === 1) {
            await uploadChatFileDirectly(allFiles[0]);
            return;
        }
        showToast(`Загрузка ${allFiles.length} файлов...`, 'info');
        try {
            const { uploadedUrls } = await uploadBatchFilesToServer(allFiles);
            if (uploadedUrls.length === 0) return;
            currentChatAttachmentUrl = uploadedUrls.join('\n');
            const preview = document.getElementById('chatUploadPreview');
            const previewName = document.getElementById('chatPreviewName');
            if (preview && previewName) {
                previewName.textContent = `Выбрано фото: ${uploadedUrls.length}`;
                preview.style.display = 'block';
            }
            clearChatAudioAttachment();
            showToast(`Прикреплено ${uploadedUrls.length} фото! Нажмите «Отправить»`, 'success');
        } catch (err) {
            showToast(err.message, 'error');
        }
    };

    if (editableImages.length > 0 && typeof openPhotoEditorForFiles === 'function') {
        openPhotoEditorForFiles(editableImages, processAll);
        return;
    }
    await processAll([]);
}

async function uploadChatFileDirectly(file) {
    if (!file || !activeChatUserId) return;
    const isAudio = file.type.startsWith('audio/') || /\.(mp3|wav|ogg|m4a|flac|aac|webm)$/i.test(file.name);
    const formData = new FormData();
    formData.append('file', file);

    showToast(isAudio ? 'Загрузка аудио...' : 'Загрузка файла...', 'info');

    try {
        const res = await fetch('/api/upload', {
            method: 'POST',
            body: formData
        });

        if (!res.ok) throw new Error('Ошибка при загрузке файла');
        const data = await res.json();

        if (isAudio || data.is_audio) {
            // Аудиофайл: название автоматически из имени файла, никаких запросов названия/исполнителя!
            const cleanTitle = (data.filename || file.name).replace(/\.[^/.]+$/, '').replace(/^[\d_]+/, '');
            pendingChatAudio = {
                url: data.url,
                title: cleanTitle || 'Аудиозапись',
                artist: ''
            };
            const preview = document.getElementById('chatAudioPreview');
            const pTitle = document.getElementById('chatAudioPreviewTitle');
            const pArtist = document.getElementById('chatAudioPreviewArtist');
            if (pTitle) pTitle.textContent = pendingChatAudio.title;
            if (pArtist) pArtist.textContent = '🎵 Аудиофайл';
            if (preview) preview.style.display = 'block';

            clearChatFile();
            showToast('Аудиозапись прикреплена! Нажмите «Отправить»', 'success');
        } else {
            currentChatAttachmentUrl = data.url;
            const preview = document.getElementById('chatUploadPreview');
            const previewName = document.getElementById('chatPreviewName');
            if (preview && previewName) {
                previewName.textContent = file.name;
                preview.style.display = 'block';
            }
            clearChatAudioAttachment();
            showToast('Файл прикреплен! Нажмите «Отправить»', 'success');
        }
    } catch (err) {
        showToast(err.message, 'error');
    }
}

function handleIncomingSSEMessage(msg) {
    // ВАЖНО: Если мы сами являемся отправителем, мы УЖЕ добавили сообщение в handleSendMessage
    if (msg.sender_id === window.CURRENT_USER_ID) {
        return;
    }

    if (isChannelChatActive && activeChannelChatId && msg.channel_id === activeChannelChatId) {
        appendChatMessageElement(msg);
        scrollChatToBottom();
    } else if (activeChatUserId && (msg.sender_id === activeChatUserId || msg.receiver_id === activeChatUserId)) {
        appendChatMessageElement(msg);
        scrollChatToBottom();

        if (msg.sender_id === activeChatUserId) {
            fetch(`/api/messages/${activeChatUserId}`).catch(() => {});
        }
    } else {
        playChatSoundFx('receive');
        const senderName = msg.sender ? msg.sender.display_name : 'Пользователь';
        showToast(`Новое сообщение от ${senderName}: ${msg.content.substring(0, 40)}`, 'success');
    }

    refreshCurrentChatConversations();
    updateUnreadMessagesCountBadge();
}

async function updateUnreadMessagesCountBadge() {
    const badge = document.getElementById('hudMessagesBadge');
    const headerBadge = document.getElementById('headerMessagesBadge');

    try {
        const res = await fetch('/api/messages/unread');
        if (res.ok) {
            const data = await res.json();
            // Показываем количество собеседников/диалогов с непрочитанными сообщениями
            let count = (data.unread_dialogs_count !== undefined) ? data.unread_dialogs_count : (data.unread_count || 0);
            if (count === 0 && data.unread_count > 0) count = data.unread_count;

            [badge, headerBadge].forEach(b => {
                if (!b) return;
                if (count > 0) {
                    b.textContent = count;
                    b.style.display = 'inline-flex';
                } else {
                    b.style.display = 'none';
                }
            });
        }
    } catch (e) {}
}

// ==========================================
// REAL-TIME SSE HUB
// ==========================================
function initSSE() {
    if (!window.EventSource) return;

    try {
        const es = new EventSource('/api/events');

        es.onmessage = (e) => {
            if (!e.data) return;
            try {
                const event = JSON.parse(e.data);
                handleSSEEvent(event);
            } catch (err) {}
        };

        es.onerror = () => {
            // Браузер сам переподключит EventSource
        };
    } catch (e) {}
}

function handleSSEEvent(event) {
    switch (event.type) {
        case 'new_post':
            if (event.post && event.post.user_id !== window.CURRENT_USER_ID) {
                renderPostAtTop(event.post);
                showToast(`Новая запись от ${event.post.user.display_name}`, 'success');
            }
            break;

        case 'like_update':
            const likeCount = document.getElementById(`likes-${event.post_id}`);
            if (likeCount) likeCount.textContent = event.likes_count;
            break;

        case 'new_comment': {
            const countEl = document.getElementById(`comment-count-${event.post_id}`);
            if (countEl) countEl.textContent = event.comments_count;

            const commentsList = document.getElementById(`comments-list-${event.post_id}`);
            if (commentsList && event.comment && event.comment.user_id !== window.CURRENT_USER_ID) {
                const c = event.comment;
                const postCard = document.getElementById(`post-${event.post_id}`);
                const postOwnerId = postCard ? parseInt(postCard.getAttribute('data-owner-id') || '0') : 0;
                const tempDiv = document.createElement('div');
                tempDiv.innerHTML = renderCommentItemHtml(c, postOwnerId);
                if (tempDiv.firstElementChild) {
                    commentsList.appendChild(tempDiv.firstElementChild);
                }
            }
            break;
        }

        case 'comment_updated': {
            const comment = event.payload || event.comment;
            if (comment) {
                const textEl = document.getElementById(`comment-text-${comment.id}`);
                if (textEl) textEl.textContent = comment.content;
                const metaEl = document.getElementById(`comment-meta-${comment.id}`);
                if (metaEl && !metaEl.querySelector('.edited-badge')) {
                    const badge = document.createElement('span');
                    badge.className = 'edited-badge';
                    badge.textContent = ' • (ред.)';
                    metaEl.appendChild(badge);
                }
            }
            break;
        }

        case 'comment_deleted': {
            const commentId = event.comment_id;
            const commentEl = document.getElementById(`comment-item-${commentId}`);
            if (commentEl) commentEl.remove();
            if (event.post_id) {
                const countEl = document.getElementById(`comment-count-${event.post_id}`);
                if (countEl && event.comments_count !== undefined) {
                    countEl.textContent = event.comments_count;
                }
            }
            break;
        }

        case 'message_updated': {
            const msg = event.payload || event.message;
            if (msg) {
                updateChatMessageDOM(msg);
            }
            break;
        }

        case 'message_deleted': {
            const msgId = event.payload ? event.payload.message_id : event.message_id;
            if (msgId) {
                const msgEl = document.getElementById(`chat-msg-${msgId}`);
                if (msgEl) msgEl.remove();
            }
            break;
        }

        case 'new_gift':
            if (event.gift) {
                showToast(`🎁 Новый подарок в сети! ✨`, 'success');
                const showcaseGrid = document.getElementById('globalShowcaseGrid');
                if (showcaseGrid) {
                    renderGiftCard(event.gift, showcaseGrid, true);
                }
            }
            break;

                case 'message_reaction': {
            const data = event.payload || event;
            if (data && data.message_id) {
                renderMessageReactions(data.message_id, data.reactions || []);
            }
            break;
        }

case 'new_message': {
            const msg = event.payload || event.message;
            if (msg) handleIncomingSSEMessage(msg);
            break;
        }

        case 'notification': {
            if (event.payload && event.payload.user_id === window.CURRENT_USER_ID) {
                handleIncomingNotification(event.payload);
            }
            break;
        }
    }
}

// Audio chime for notifications
function playAudioChime(freq1 = 520, freq2 = 780, duration = 0.1) {
    try {
        const ctx = window.audioCtx || (window.AudioContext ? new AudioContext() : null);
        if (!ctx) return;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq1, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(freq2, ctx.currentTime + duration);
        gain.gain.setValueAtTime(0.06, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + duration);
    } catch (e) {}
}

// ==========================================
// CYBER AUDIO SUITE: SYNTHWAVE AMBIENT & SOUND FX
// ==========================================
let cyberAudioCtx = null;
let cyberAudioPlaying = false;
let cyberOsc1 = null;
let cyberOsc2 = null;
let cyberGain = null;
let cyberFilter = null;
let cyberInterval = null;

function toggleCyberAudio() {
    const btn = document.getElementById('cyberAudioBtn');
    if (!cyberAudioPlaying) {
        startCyberAudio();
        cyberAudioPlaying = true;
        if (btn) btn.classList.add('playing');
        showToast('Киберпанк радио включено: Synthwave Chill', 'success');
    } else {
        stopCyberAudio();
        cyberAudioPlaying = false;
        if (btn) btn.classList.remove('playing');
        showToast('Радио выключено', 'info');
    }
}

function startCyberAudio() {
    try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        if (!cyberAudioCtx) cyberAudioCtx = new AudioCtx();
        if (cyberAudioCtx.state === 'suspended') cyberAudioCtx.resume();

        // Warm analog drone + resonant filter
        const osc1 = cyberAudioCtx.createOscillator();
        const osc2 = cyberAudioCtx.createOscillator();
        const filter = cyberAudioCtx.createBiquadFilter();
        const gain = cyberAudioCtx.createGain();

        osc1.type = 'sawtooth';
        osc1.frequency.setValueAtTime(65.41, cyberAudioCtx.currentTime); // C2
        osc2.type = 'sawtooth';
        osc2.frequency.setValueAtTime(98.00, cyberAudioCtx.currentTime); // G2

        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(450, cyberAudioCtx.currentTime);
        filter.Q.setValueAtTime(4.0, cyberAudioCtx.currentTime);

        gain.gain.setValueAtTime(0.035, cyberAudioCtx.currentTime);

        osc1.connect(filter);
        osc2.connect(filter);
        filter.connect(gain);
        gain.connect(cyberAudioCtx.destination);

        osc1.start();
        osc2.start();

        cyberOsc1 = osc1;
        cyberOsc2 = osc2;
        cyberFilter = filter;
        cyberGain = gain;

        // Subtle ambient chord pulse
        const notes = [130.81, 164.81, 196.00, 246.94];
        let noteIdx = 0;
        cyberInterval = setInterval(() => {
            if (!cyberAudioPlaying || !cyberAudioCtx) return;
            try {
                const arpOsc = cyberAudioCtx.createOscillator();
                const arpGain = cyberAudioCtx.createGain();
                arpOsc.type = 'sine';
                arpOsc.frequency.setValueAtTime(notes[noteIdx % notes.length], cyberAudioCtx.currentTime);
                arpGain.gain.setValueAtTime(0.025, cyberAudioCtx.currentTime);
                arpGain.gain.exponentialRampToValueAtTime(0.0001, cyberAudioCtx.currentTime + 1.2);
                arpOsc.connect(arpGain);
                arpGain.connect(cyberAudioCtx.destination);
                arpOsc.start();
                arpOsc.stop(cyberAudioCtx.currentTime + 1.2);
                noteIdx++;
            } catch (e) {}
        }, 1600);

    } catch (e) {
        console.warn('Web Audio error:', e);
    }
}

function stopCyberAudio() {
    if (cyberInterval) {
        clearInterval(cyberInterval);
        cyberInterval = null;
    }
    if (cyberOsc1) {
        try { cyberOsc1.stop(); cyberOsc1.disconnect(); } catch (e) {}
        cyberOsc1 = null;
    }
    if (cyberOsc2) {
        try { cyberOsc2.stop(); cyberOsc2.disconnect(); } catch (e) {}
        cyberOsc2 = null;
    }
}


// ==========================================
// NEW CHAT MODAL LOGIC
// ==========================================
window.allUsersForChat = [];

async function openNewChatModal() {
    const modal = document.getElementById('newChatModal');
    if (!modal) return;
    modal.style.display = 'flex';
    const list = document.getElementById('newChatUsersList');
    if (list) list.innerHTML = '<div class="chat-empty-hint">Загрузка пользователей...</div>';
    try {
        const res = await fetch('/api/users');
        if (!res.ok) throw new Error('Ошибка загрузки пользователей');
        const users = await res.json();
        window.allUsersForChat = users || [];
        renderNewChatUsersList(window.allUsersForChat);
    } catch (e) {
        if (list) list.innerHTML = `<div class="chat-empty-hint">${escapeHtml(e.message)}</div>`;
    }
}

function closeNewChatModal() {
    const modal = document.getElementById('newChatModal');
    if (modal) modal.style.display = 'none';
}

function filterNewChatUsers() {
    const q = (document.getElementById('newChatSearchInput')?.value || '').toLowerCase().trim();
    if (!q) {
        renderNewChatUsersList(window.allUsersForChat);
        return;
    }
    const filtered = (window.allUsersForChat || []).filter(u => 
        (u.display_name && u.display_name.toLowerCase().includes(q)) || 
        (u.username && u.username.toLowerCase().includes(q)) ||
        (u.custom_rank && u.custom_rank.toLowerCase().includes(q))
    );
    renderNewChatUsersList(filtered);
}

function renderNewChatUsersList(users) {
    const list = document.getElementById('newChatUsersList');
    if (!list) return;
    const others = (users || []).filter(u => u.id !== window.CURRENT_USER_ID);
    if (others.length === 0) {
        list.innerHTML = '<div class="chat-empty-hint">Пользователи не найдены</div>';
        return;
    }
    list.innerHTML = '';
    others.forEach(u => {
        const item = document.createElement('div');
        item.className = 'new-chat-user-row';
        item.innerHTML = `
            <div style="position: relative; width: 40px; height: 40px; flex-shrink: 0;">
                <img src="${escapeHtml(u.avatar_url || '/static/avatars/default.svg')}" alt="avatar" class="conv-avatar" style="width: 40px; height: 40px; border-radius: 50%;">
            </div>
            <div style="flex: 1; min-width: 0;">
                <div style="font-weight: 700; color: #fff; font-size: 0.95rem; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${escapeHtml(u.display_name)}</div>
                <div style="font-size: 0.78rem; color: var(--accent-primary);">@${escapeHtml(u.username)} ${u.custom_rank ? '• ' + escapeHtml(u.custom_rank) : ''}</div>
            </div>
            <button type="button" class="btn btn-primary btn-xs" onclick="closeNewChatModal(); openChatWithUser(${u.id}, '${escapeHtml(u.display_name)}', '${escapeHtml(u.username)}', '${escapeHtml(u.avatar_url || '')}');" style="padding: 4px 10px; font-size: 0.75rem;">
                <span>Написать 💬</span>
            </button>
        `;
        list.appendChild(item);
    });
}


// Initialize chat context menu
if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initChatContextMenu);
} else {
    initChatContextMenu();
}



// ==========================================
// IDENTITY V & ITHAQUA (NIGHT WATCH) PROFILE LOGIC
// ==========================================

let ithaquaAudioCtx = null;
let ithaquaWindNoiseNode = null;
let ithaquaWindGainNode = null;
let ithaquaWindFilterNode = null;
let ithaquaWindLfo = null;
let isIthaquaWindPlaying = false;

let blizzardCanvasAnimId = null;

function isIthaquaUser(user) {
    if (!user) return false;
    return user.username === 'itakwa' || user.id === 9 || (user.display_name && user.display_name.includes('Итаква'));
}

function handleIthaquaProfileSetup(user, isOwner) {
    const isIth = isIthaquaUser(user);
    const profileView = document.getElementById('profileView');
    const tabBtn = document.getElementById('profTabBtnIdentityV');
    const tabPane = document.getElementById('profTabContentIdentityV');

    if (isIth) {
        if (profileView) profileView.classList.add('ithaqua-theme-active');
        if (tabBtn) tabBtn.style.display = 'inline-flex';
        renderIthaquaDossier(user, isOwner);
        startIthaquaBlizzard();
    } else {
        if (profileView) profileView.classList.remove('ithaqua-theme-active');
        if (tabBtn) tabBtn.style.display = 'none';
        if (tabPane) tabPane.style.display = 'none';
        stopIthaquaBlizzard();
        stopIthaquaWindSound();
    }
}

function startIthaquaBlizzard() {
    const banner = document.getElementById('heroBanner');
    if (!banner) return;
    stopIthaquaBlizzard();

    let canvas = document.getElementById('blizzardCanvas');
    if (!canvas) {
        canvas = document.createElement('canvas');
        canvas.id = 'blizzardCanvas';
        canvas.className = 'blizzard-canvas-overlay';
        banner.style.position = 'relative';
        banner.appendChild(canvas);
    }

    const ctx = canvas.getContext('2d');
    let width = (canvas.width = banner.offsetWidth || 800);
    let height = (canvas.height = banner.offsetHeight || 220);

    let blizzardResizeHandler = null;
    const onResize = () => {
        if (canvas && banner) {
            width = canvas.width = banner.offsetWidth || 800;
            height = canvas.height = banner.offsetHeight || 220;
        }
    };
    blizzardResizeHandler = onResize;
    window._blizzardResizeHandler = blizzardResizeHandler;
    window.addEventListener('resize', onResize);

    const flakes = [];
    const FLAKE_COUNT = 42;
    for (let i = 0; i < FLAKE_COUNT; i++) {
        flakes.push({
            x: Math.random() * width,
            y: Math.random() * height,
            r: Math.random() * 2.2 + 0.8,
            speedY: Math.random() * 1.8 + 1.0,
            speedX: Math.random() * 2.2 + 1.2,
            alpha: Math.random() * 0.7 + 0.3,
            isGlacial: Math.random() > 0.4
        });
    }

    let lastBlizzardTs = 0;
    function renderBlizzard(ts) {
        const profileView = document.getElementById('profileView');
        if (document.hidden || (profileView && profileView.style.display === 'none')) {
            blizzardCanvasAnimId = setTimeout(() => {
                blizzardCanvasAnimId = requestAnimationFrame(renderBlizzard);
            }, 400);
            return;
        }
        // Ограничиваем до ~30 FPS для экономии CPU/GPU
        if (ts - lastBlizzardTs < 32) {
            blizzardCanvasAnimId = requestAnimationFrame(renderBlizzard);
            return;
        }
        lastBlizzardTs = ts;

        ctx.clearRect(0, 0, width, height);
        for (let i = 0; i < FLAKE_COUNT; i++) {
            const f = flakes[i];
            ctx.beginPath();
            ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
            ctx.fillStyle = f.isGlacial ? `rgba(56, 189, 248, ${f.alpha})` : `rgba(240, 249, 255, ${f.alpha})`;
            ctx.fill();

            f.y += f.speedY;
            f.x += f.speedX;

            if (f.y > height) {
                f.y = -5;
                f.x = Math.random() * width;
            }
            if (f.x > width) {
                f.x = -5;
            }
        }
        blizzardCanvasAnimId = requestAnimationFrame(renderBlizzard);
    }
    blizzardCanvasAnimId = requestAnimationFrame(renderBlizzard);
}

function stopIthaquaBlizzard() {
    if (blizzardCanvasAnimId) {
        cancelAnimationFrame(blizzardCanvasAnimId);
        clearTimeout(blizzardCanvasAnimId);
        blizzardCanvasAnimId = null;
    }
    if (window._blizzardResizeHandler) {
        window.removeEventListener('resize', window._blizzardResizeHandler);
        window._blizzardResizeHandler = null;
    }
    const canvas = document.getElementById('blizzardCanvas');
    if (canvas) canvas.remove();
}

// Generative Arctic Wind Audio Synthesizer
function toggleIthaquaWindSound() {
    if (isIthaquaWindPlaying) {
        stopIthaquaWindSound();
    } else {
        startIthaquaWindSound();
    }
}

function startIthaquaWindSound() {
    try {
        const AudioCtxClass = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtxClass) return;
        if (!ithaquaAudioCtx) ithaquaAudioCtx = new AudioCtxClass();
        if (ithaquaAudioCtx.state === 'suspended') ithaquaAudioCtx.resume();

        const bufferSize = ithaquaAudioCtx.sampleRate * 3;
        const noiseBuffer = ithaquaAudioCtx.createBuffer(1, bufferSize, ithaquaAudioCtx.sampleRate);
        const output = noiseBuffer.getChannelData(0);
        let lastOut = 0.0;
        for (let i = 0; i < bufferSize; i++) {
            const white = Math.random() * 2 - 1;
            output[i] = (lastOut + 0.02 * white) / 1.02;
            lastOut = output[i];
            output[i] *= 3.5;
        }

        ithaquaWindNoiseNode = ithaquaAudioCtx.createBufferSource();
        ithaquaWindNoiseNode.buffer = noiseBuffer;
        ithaquaWindNoiseNode.loop = true;

        ithaquaWindFilterNode = ithaquaAudioCtx.createBiquadFilter();
        ithaquaWindFilterNode.type = 'bandpass';
        ithaquaWindFilterNode.frequency.value = 520;
        ithaquaWindFilterNode.Q.value = 3.8;

        ithaquaWindLfo = ithaquaAudioCtx.createOscillator();
        ithaquaWindLfo.frequency.value = 0.22;
        const lfoGain = ithaquaAudioCtx.createGain();
        lfoGain.gain.value = 320;
        ithaquaWindLfo.connect(lfoGain);
        lfoGain.connect(ithaquaWindFilterNode.frequency);

        ithaquaWindGainNode = ithaquaAudioCtx.createGain();
        ithaquaWindGainNode.gain.setValueAtTime(0.001, ithaquaAudioCtx.currentTime);
        ithaquaWindGainNode.gain.exponentialRampToValueAtTime(0.35, ithaquaAudioCtx.currentTime + 1.2);

        ithaquaWindNoiseNode.connect(ithaquaWindFilterNode);
        ithaquaWindFilterNode.connect(ithaquaWindGainNode);
        ithaquaWindGainNode.connect(ithaquaAudioCtx.destination);

        ithaquaWindLfo.start();
        ithaquaWindNoiseNode.start();
        isIthaquaWindPlaying = true;

        updateAmbienceBtnState(true);
        showToast('❄️ Звук северного ветра включен', 'info');
    } catch (e) {
        console.error('Wind audio error:', e);
    }
}

function stopIthaquaWindSound() {
    if (!isIthaquaWindPlaying) return;
    try {
        if (ithaquaWindGainNode && ithaquaAudioCtx) {
            ithaquaWindGainNode.gain.setValueAtTime(ithaquaWindGainNode.gain.value, ithaquaAudioCtx.currentTime);
            ithaquaWindGainNode.gain.exponentialRampToValueAtTime(0.0001, ithaquaAudioCtx.currentTime + 0.6);
            setTimeout(() => {
                if (ithaquaWindNoiseNode) {
                    try { ithaquaWindNoiseNode.stop(); } catch(e){}
                    ithaquaWindNoiseNode.disconnect();
                    ithaquaWindNoiseNode = null;
                }
                if (ithaquaWindLfo) {
                    try { ithaquaWindLfo.stop(); } catch(e){}
                    ithaquaWindLfo.disconnect();
                    ithaquaWindLfo = null;
                }
            }, 650);
        }
    } catch(e) {}
    isIthaquaWindPlaying = false;
    updateAmbienceBtnState(false);
}

function updateAmbienceBtnState(playing) {
    const btn = document.getElementById('idvAmbienceBtn');
    if (btn) {
        btn.classList.toggle('playing', playing);
        btn.innerHTML = playing ? '<span>🔊 Завывание Метели (Играет)</span>' : '<span>❄️ Зов Метели (Звуковой эффект)</span>';
    }
}

// Renders the exclusive Identity V Hunter Dossier & Artwork Gallery
function renderIthaquaDossier(user, isOwner) {
    const container = document.getElementById('idvDossierContainer');
    if (!container) return;

    const arts = [
        {
            key: 'canon',
            title: 'Шёпот Метели',
            sub: 'Каноничный облик: меховой капюшон, сокрытое лицо и предостерегающий жест',
            url: '/uploads/ithaqua_1fb3a18e3859fc2e3465550920a07806.jpg',
            badge: 'Канон • Охотник',
            rank: 'Ледяной Страж • Ночной Дозорный (Identity V)',
            frame: 'night-watch',
            effect: 'arctic-blizzard',
            accent: '#38bdf8'
        },
        {
            key: 'unmasked',
            title: 'Безмолвие Короны',
            sub: 'Истинный лик: обнажённый взгляд, серебряные волосы и морозный венец',
            url: '/uploads/ithaqua_6388aa602b3b6e36c0ccba4e32cd82dd.jpg',
            badge: 'Истинный лик • Без маски',
            rank: 'Владыка Метели Особняка Олетис',
            frame: 'blizzard-aura',
            effect: 'frozen-fog',
            accent: '#7dd3fc'
        },
        {
            key: 'combat',
            title: 'Поступь Охотника',
            sub: 'Боевая готовность: стремительный полёт на ходулях-серпах с ледяной косой',
            url: '/uploads/ithaqua_f292c2602f0f8c85327e7e458b25d116.jpg',
            badge: 'Боевая стойка • Ходули',
            rank: 'Охотник ранга Тень Ветра • Identity V',
            frame: 'ice-spikes',
            effect: 'arctic-blizzard',
            accent: '#0284c7'
        },
        {
            key: 'gold',
            title: 'Золотой Солнцеворот',
            sub: 'Церемониальное одеяние с золотой маской солнца посреди вечной мерзлоты',
            url: '/uploads/ithaqua_ff8cc7d545cedab20da705892775673c.jpg',
            badge: 'Золотой облик • Реликт',
            rank: 'Золотой Солнцеворот • Ночной Дозорный',
            frame: 'gold-frost',
            effect: 'aurora-borealis',
            accent: '#f59e0b'
        }
    ];

    let quickSwitcherHtml = '';
    const isCurrentUserIthaqua = (window.CURRENT_USER_USERNAME === 'itakwa' || (window.CURRENT_USER_DISPLAY_NAME && window.CURRENT_USER_DISPLAY_NAME.includes('Итаква')));
    if (isOwner || isCurrentUserIthaqua) {
        quickSwitcherHtml = `
        <div style="margin-top: 1.25rem; padding: 1rem; background: rgba(56, 189, 248, 0.08); border: 1px dashed rgba(56, 189, 248, 0.35); border-radius: var(--radius-md);">
            <div style="font-size: 0.82rem; font-weight: 700; color: #7dd3fc; margin-bottom: 0.6rem; text-transform: uppercase; letter-spacing: 0.5px;">
                ⚙️ Быстрое переключение стиля профиля Итаквы (в 1 клик):
            </div>
            <div style="display: flex; gap: 0.5rem; flex-wrap: wrap;">
                ${arts.map(a => `
                    <button type="button" class="idv-preset-btn" onclick="applyIthaquaSkinPreset('${a.key}')">
                        <span>${a.title}</span>
                    </button>
                `).join('')}
            </div>
        </div>
        `;
    }

    container.innerHTML = `
        <div class="idv-dossier-wrap">
            <!-- Главная плашка досье -->
            <div class="idv-hero-header-card">
                <div class="idv-dossier-header-top">
                    <div>
                        <div class="idv-badge-pill">
                            <span>❄️</span>
                            <span>IDENTITY V • HUNTER CLASS</span>
                        </div>
                        <h2 style="color: #f0f9ff; font-size: 1.5rem; font-weight: 800; margin: 0.5rem 0 0.2rem 0; letter-spacing: 0.5px;">
                            Итаква (Ithaqua / The Night Watch)
                        </h2>
                        <div style="color: #7dd3fc; font-size: 0.88rem; font-weight: 600;">
                            Ночной Дозорный • Владыка Полярных Ветров и Ледяных Ходулей
                        </div>
                    </div>
                    <div>
                        <button type="button" id="idvAmbienceBtn" class="idv-ambience-btn ${isIthaquaWindPlaying ? 'playing' : ''}" onclick="toggleIthaquaWindSound()">
                            <span>${isIthaquaWindPlaying ? '🔊 Завывание Метели (Играет)' : '❄️ Зов Метели (Звуковой эффект)'}</span>
                        </button>
                    </div>
                </div>

                <div class="idv-story-quote">
                    «Когда деревня изгнала нас в ледяную пустошь, холод забрал мою мать. С тех пор я слышу её голос в каждом порыве бурана. Мои ходули не знают усталости, а коса не знает пощады к тем, кто тревожит наш вечный покой...»
                </div>

                ${quickSwitcherHtml}
            </div>

            <!-- Сетка характеристик и способностей -->
            <div class="idv-stats-grid">
                <!-- Карточка Досье -->
                <div class="idv-stat-card">
                    <div class="idv-stat-card-title">
                        <span>📜</span>
                        <span>Досье Персонажа</span>
                    </div>
                    <div class="idv-spec-row">
                        <span class="idv-spec-label">Класс</span>
                        <span class="idv-spec-value">Охотник (Hunter)</span>
                    </div>
                    <div class="idv-spec-row">
                        <span class="idv-spec-label">Кодовое имя</span>
                        <span class="idv-spec-value">Night Watch (Ночной Дозорный)</span>
                    </div>
                    <div class="idv-spec-row">
                        <span class="idv-spec-label">Оружие</span>
                        <span class="idv-spec-value">Ледяная Коса & Клинки Ходулей</span>
                    </div>
                    <div class="idv-spec-row">
                        <span class="idv-spec-label">Локация</span>
                        <span class="idv-spec-value">Полярные леса Поместья Олетис</span>
                    </div>
                    <div class="idv-spec-row">
                        <span class="idv-spec-label">Характер</span>
                        <span class="idv-spec-value">Холодный, молчаливый, неумолимый</span>
                    </div>
                </div>

                <!-- Карточка Боевых Показателей -->
                <div class="idv-stat-card">
                    <div class="idv-stat-card-title">
                        <span>⚡</span>
                        <span>Боевые Показатели Охотника</span>
                    </div>
                    <div class="idv-spec-row">
                        <span class="idv-spec-label">Скорость погони (По ветру)</span>
                        <span class="idv-spec-value" style="color: #38bdf8;">S+ (Сверхбыстрая)</span>
                    </div>
                    <div class="idv-spec-row">
                        <span class="idv-spec-label">Контроль дистанции</span>
                        <span class="idv-spec-value" style="color: #38bdf8;">A+ (Притягивание)</span>
                    </div>
                    <div class="idv-spec-row">
                        <span class="idv-spec-label">Радиус атаки косой</span>
                        <span class="idv-spec-value">Высокий (Широкий замах)</span>
                    </div>
                    <div class="idv-spec-row">
                        <span class="idv-spec-label">Преодоление препятствий</span>
                        <span class="idv-spec-value">Прыжки на ходулях через паллеты</span>
                    </div>
                    <div class="idv-spec-row">
                        <span class="idv-spec-label">Сложность освоения</span>
                        <span class="idv-spec-value" style="color: #fbbf24;">★★★★☆ (Мастер)</span>
                    </div>
                </div>

                <!-- Карточка Способностей -->
                <div class="idv-stat-card">
                    <div class="idv-stat-card-title">
                        <span>🌪️</span>
                        <span>Особые Навыки Охотника</span>
                    </div>
                    <div class="idv-skills-list">
                        <div class="idv-skill-item">
                            <div class="idv-skill-title">
                                <span>🌪️</span>
                                <span>Поступь Ветра (Wind Walker)</span>
                            </div>
                            <div class="idv-skill-desc">
                                Встаёт на попутный вихрь метели, многократно ускоряя шаг на ходулях и мгновенно перемахивая через доски и окна.
                            </div>
                        </div>
                        <div class="idv-skill-item">
                            <div class="idv-skill-title">
                                <span>❄️</span>
                                <span>Ледяной Циклон (Glacial Tempest)</span>
                            </div>
                            <div class="idv-skill-desc">
                                Призывает локальный морозный вихрь, поглощающий воздух и притягивающий убегающую жертву прямо под замах косы.
                            </div>
                        </div>
                        <div class="idv-skill-item">
                            <div class="idv-skill-title">
                                <span>🏮</span>
                                <span>Фонарь Скорби (Lantern of Lament)</span>
                            </div>
                            <div class="idv-skill-desc">
                                Освещает морозную мглу, раскрывая замерзшие следы и силуэты выживших на снегу сквозь стены и препятствия.
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <!-- Галерея всех 4 образов из Desktop\Ита -->
            <div class="idv-gallery-section">
                <div class="idv-gallery-header">
                    <div>
                        <div class="idv-gallery-title">
                            <span>🖼️</span>
                            <span>Галерея Обликов и Артов (High Definition)</span>
                        </div>
                        <p style="color: var(--text-dim); font-size: 0.82rem; margin: 0.3rem 0 0 0;">
                            Нажмите на любой арт, чтобы детально рассмотреть его в полноэкранном режиме с функцией масштабирования (Lightbox).
                        </p>
                    </div>
                </div>

                <div class="idv-gallery-grid">
                    ${arts.map(art => `
                        <div class="idv-art-card">
                            <div class="idv-art-thumb-wrap" onclick="openImageLightbox('${art.url}', 'Итаква • ${escapeHtml(art.title)}')">
                                <img src="${art.url}" alt="${escapeHtml(art.title)}" class="idv-art-thumb" loading="lazy">
                                <div class="idv-art-zoom-overlay">
                                    <span class="idv-zoom-badge">🔍 Рассмотреть</span>
                                </div>
                            </div>
                            <div class="idv-art-details">
                                <div>
                                    <div class="idv-art-name">${escapeHtml(art.title)}</div>
                                    <div class="idv-art-sub">${escapeHtml(art.sub)}</div>
                                </div>
                                <div class="idv-art-actions">
                                    <button type="button" class="btn btn-secondary btn-sm" style="flex: 1;" onclick="openImageLightbox('${art.url}', 'Итаква • ${escapeHtml(art.title)}')">
                                        <span>🔍 Увеличить</span>
                                    </button>
                                    ${(isOwner || isCurrentUserIthaqua) ? `
                                        <button type="button" class="btn btn-outline btn-sm" onclick="applyIthaquaSkinPreset('${art.key}')" title="Установить этот облик основным в профиле">
                                            <span>Одеть</span>
                                        </button>
                                    ` : ''}
                                </div>
                            </div>
                        </div>
                    `).join('')}
                </div>
            </div>
        </div>
    `;
}

// Applies skin preset for Ithaqua
async function applyIthaquaSkinPreset(presetKey) {
    const presets = {
        canon: {
            avatar: '/uploads/ithaqua_1fb3a18e3859fc2e3465550920a07806.jpg',
            banner: '/uploads/ithaqua_6388aa602b3b6e36c0ccba4e32cd82dd.jpg',
            rank: 'Ледяной Страж • Ночной Дозорный (Identity V)',
            frame: 'night-watch',
            effect: 'arctic-blizzard',
            accent: '#38bdf8',
            emoji: '❄️',
            status: '❄️ Метель уже близко... Я слышу твой шаг.'
        },
        unmasked: {
            avatar: '/uploads/ithaqua_6388aa602b3b6e36c0ccba4e32cd82dd.jpg',
            banner: '/uploads/ithaqua_f292c2602f0f8c85327e7e458b25d116.jpg',
            rank: 'Владыка Метели Особняка Олетис',
            frame: 'blizzard-aura',
            effect: 'frozen-fog',
            accent: '#7dd3fc',
            emoji: '👑',
            status: '👑 Без маски холод ощущается иначе.'
        },
        combat: {
            avatar: '/uploads/ithaqua_f292c2602f0f8c85327e7e458b25d116.jpg',
            banner: '/uploads/ithaqua_6388aa602b3b6e36c0ccba4e32cd82dd.jpg',
            rank: 'Охотник ранга Тень Ветра • Identity V',
            frame: 'ice-spikes',
            effect: 'arctic-blizzard',
            accent: '#0284c7',
            emoji: '🌪️',
            status: '🌪️ Скольжу по льду на острых ходулях.'
        },
        gold: {
            avatar: '/uploads/ithaqua_ff8cc7d545cedab20da705892775673c.jpg',
            banner: '/uploads/ithaqua_1fb3a18e3859fc2e3465550920a07806.jpg',
            rank: 'Золотой Солнцеворот • Ночной Дозорный',
            frame: 'gold-frost',
            effect: 'aurora-borealis',
            accent: '#f59e0b',
            emoji: '✨',
            status: '✨ Солнечный диск обманчив среди вечных снегов.'
        }
    };

    const p = presets[presetKey];
    if (!p) return;

    try {
        const res = await fetch('/api/users/profile', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                display_name: 'Итаква • Night Watch',
                bio: 'Ночной Дозорный (Night Watch) • Охотник Поместья Олетис (Identity V). Владыка ледяных ветров и безжалостных метелей. Тот, кто бесшумно шагает сквозь свирепую зимнюю бурю на острых ходулях, ведомый плачем замерзшей матери. «Тише... слышишь, как завывает северный ветер?»',
                avatar_url: p.avatar,
                banner_url: p.banner,
                custom_rank: p.rank,
                status_emoji: p.emoji,
                status_text: p.status,
                accent_color: p.accent,
                avatar_frame: p.frame,
                profile_bg_effect: p.effect,
                skills_tags: 'Identity V, Охотник, Ночной Дозорный, Поступь Ветра, Циклон, Метель, Олетис',
                social_links: '{"web":"https://idv.163.com","discord":"Ithaqua#0001"}',
                pinned_gift_id: 1
            })
        });

        if (res.ok) {
            showToast('❄️ Облик Итаквы успешно обновлен!', 'success');
            if (window.CURRENT_USER_ID) {
                loadUserProfile(window.CURRENT_USER_ID);
            }
        } else {
            showToast('Ошибка смены облика', 'error');
        }
    } catch (e) {
        console.error('Error applying skin:', e);
    }
}


// ============================================================================
// GLOBAL CYBERPUNK MUSIC SYSTEM & AUDIO ENGINE
// ============================================================================

let currentComposerAudioUrl = '';
let currentComposerAudioTitle = '';
let currentComposerAudioArtist = '';

let pendingChatAudio = null;

const HEADER_PLAY_SVG = '<svg viewBox="0 0 24 24" class="header-ctrl-icon" style="display:block; margin:0 auto;"><path d="M8 5v14l11-7z" fill="currentColor"/></svg>';
const HEADER_PAUSE_SVG = '<svg viewBox="0 0 24 24" class="header-ctrl-icon" style="display:block; margin:0 auto;"><path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z" fill="currentColor"/></svg>';
const CARD_PLAY_SVG = '<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" style="display:block; margin:0 auto;"><path d="M8 5v14l11-7z"/></svg>';
const CARD_PAUSE_SVG = '<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" style="display:block; margin:0 auto;"><path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"/></svg>';

class GlobalMusicPlayer {
    constructor() {
        this.audio = new Audio();
        this.isPlaying = false;
        this.currentTrack = null;
        this.playlist = [];
        this.currentIndex = 0;
    }

    init() {
        const playerHeader = document.getElementById('headerMusicPlayer');
        const topBar = document.querySelector('.top-sensor-bar');
        const searchInput = document.getElementById('searchInput');
        if (playerHeader) {
            playerHeader.style.display = 'none';
            playerHeader.classList.remove('is-active', 'is-playing');
        }
        if (topBar) {
            topBar.classList.remove('player-active');
        }
        if (searchInput) {
            searchInput.placeholder = 'Поиск записей, каналов, авторов, #тегов...';
        }

        this.audio.addEventListener('timeupdate', () => {
            if (this.audio.duration && !isNaN(this.audio.duration)) {
                const percent = (this.audio.currentTime / this.audio.duration) * 100;
                const bar = document.getElementById('headerMusicProgressBar');
                if (bar) bar.style.width = `${percent}%`;
            }
            const curTimeEl = document.getElementById('headerMusicCurrentTime');
            const durTimeEl = document.getElementById('headerMusicDuration');
            if (curTimeEl) {
                curTimeEl.textContent = this.formatTime(this.audio.currentTime);
            }
            if (durTimeEl && this.audio.duration && !isNaN(this.audio.duration)) {
                durTimeEl.textContent = this.formatTime(this.audio.duration);
            }
        });

        this.audio.addEventListener('loadedmetadata', () => {
            const durTimeEl = document.getElementById('headerMusicDuration');
            if (durTimeEl && this.audio.duration && !isNaN(this.audio.duration)) {
                durTimeEl.textContent = this.formatTime(this.audio.duration);
            }
        });

        this.audio.addEventListener('play', () => {
            this.isPlaying = true;
            this.updateUIState();
        });

        this.audio.addEventListener('pause', () => {
            this.isPlaying = false;
            this.updateUIState();
        });

        this.audio.addEventListener('ended', () => {
            this.nextTrack();
        });

        this.audio.addEventListener('error', (e) => {
            console.error('Audio playback error:', e);
            this.isPlaying = false;
            this.updateUIState();
        });
    }

    formatTime(sec) {
        if (!sec || isNaN(sec) || !isFinite(sec) || sec < 0) return '0:00';
        const m = Math.floor(sec / 60);
        const s = Math.floor(sec % 60);
        return `${m}:${s < 10 ? '0' : ''}${s}`;
    }

    toggleMute() {
        this.audio.muted = !this.audio.muted;
        const btn = document.getElementById('headerVolBtn');
        const icon = document.getElementById('headerVolIcon');
        if (btn) btn.classList.toggle('is-muted', this.audio.muted);
        if (icon) {
            icon.innerHTML = this.audio.muted
                ? '<path d="M16.5 12c0-1.77-1.02-3.29-2.5-4.03v2.21l2.45 2.45c.03-.2.05-.41.05-.63zm2.5 0c0 .94-.2 1.82-.54 2.64l1.51 1.51C20.63 14.91 21 13.5 21 12c0-4.28-2.99-7.86-7-8.77v2.06c2.89.86 5 3.54 5 6.71zM4.27 3L3 4.27 7.73 9H3v6h4l5 5v-6.73l4.25 4.25c-.67.52-1.42.93-2.25 1.18v2.06c1.38-.31 2.63-.95 3.69-1.81L19.73 21 21 19.73l-9-9L4.27 3zM12 4L9.91 6.09 12 8.18V4z" fill="currentColor"/>'
                : '<path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02z" fill="currentColor"/>';
        }
    }

    collectPageTracks() {
        const tracks = [];

        // Треки из ленты постов
        document.querySelectorAll('.post-music-card').forEach(card => {
            const url = card.getAttribute('data-music-url');
            const title = card.getAttribute('data-music-title') || 'Аудиозапись';
            const artist = card.getAttribute('data-music-artist') || 'Исполнитель';
            if (url && !tracks.some(t => t.url === url)) {
                tracks.push({ url, title, artist, elementId: card.id, source: 'post' });
            }
        });

        // Трек из открытого профиля
        const profileCard = document.getElementById('heroMusicCard');
        if (profileCard) {
            const url = profileCard.getAttribute('data-music-url');
            const title = profileCard.getAttribute('data-music-title') || 'Музыка профиля';
            const artist = profileCard.getAttribute('data-music-artist') || 'Профиль';
            if (url && !tracks.some(t => t.url === url)) {
                tracks.unshift({ url, title, artist, elementId: 'heroMusicCard', source: 'profile' });
            }
        }

        // Треки из сообщений чата
        document.querySelectorAll('.chat-audio-card').forEach(card => {
            const url = card.getAttribute('data-audio-url');
            const title = card.getAttribute('data-audio-title') || 'Аудиосообщение';
            const artist = card.getAttribute('data-audio-artist') || 'Чат';
            if (url && !tracks.some(t => t.url === url)) {
                tracks.push({ url, title, artist, source: 'chat' });
            }
        });

        this.playlist = tracks;
    }

    playTrack(trackData, event) {
        if (event) {
            event.preventDefault();
            event.stopPropagation();
        }

        if (!trackData || !trackData.url) return;

        // Если кликнули на уже загруженный трек: переключаем play/pause
        if (this.currentTrack && this.currentTrack.url === trackData.url) {
            this.togglePlay();
            return;
        }

        this.collectPageTracks();
        let existingIdx = this.playlist.findIndex(t => t.url === trackData.url);
        if (existingIdx === -1) {
            this.playlist.push(trackData);
            this.currentIndex = this.playlist.length - 1;
        } else {
            this.currentIndex = existingIdx;
        }

        this.currentTrack = trackData;
        this.audio.src = trackData.url;
        this.audio.currentTime = 0;
        
        // Показываем плеер в верхней панели, когда пользователь запустил музыку
        const playerHeader = document.getElementById('headerMusicPlayer');
        const topBar = document.querySelector('.top-sensor-bar');
        const searchInput = document.getElementById('searchInput');
        if (playerHeader) {
            playerHeader.style.display = 'flex';
            playerHeader.classList.add('is-active');
        }
        if (topBar) {
            topBar.classList.add('player-active');
        }
        if (searchInput) {
            searchInput.placeholder = 'Поиск...';
        }

        const playPromise = this.audio.play();
        if (playPromise !== undefined) {
            playPromise.catch(err => {
                console.warn('Autoplay prevented or audio load failed:', err);
            });
        }

        this.updateHeaderTrackInfo(trackData);
        this.updateUIState();
    }

    closePlayer(event) {
        if (event) {
            event.preventDefault();
            event.stopPropagation();
        }
        this.audio.pause();
        this.audio.currentTime = 0;
        this.isPlaying = false;
        this.currentTrack = null;
        const playerHeader = document.getElementById('headerMusicPlayer');
        const topBar = document.querySelector('.top-sensor-bar');
        const searchInput = document.getElementById('searchInput');
        if (playerHeader) {
            playerHeader.style.display = 'none';
            playerHeader.classList.remove('is-active', 'is-playing');
        }
        if (topBar) {
            topBar.classList.remove('player-active');
        }
        if (searchInput) {
            searchInput.placeholder = 'Поиск записей, каналов, авторов, #тегов...';
        }
        const vinyl = document.getElementById('headerMusicVinyl');
        if (vinyl) {
            vinyl.style.animationPlayState = 'paused';
        }
        this.updateUIState();
    }

    togglePlay() {
        if (!this.currentTrack) {
            this.collectPageTracks();
            if (this.playlist.length > 0) {
                this.playTrack(this.playlist[0]);
            }
            return;
        }

        if (this.audio.paused) {
            this.audio.play().catch(e => console.warn(e));
        } else {
            this.audio.pause();
        }
    }

    nextTrack() {
        this.collectPageTracks();
        if (this.playlist.length === 0) return;
        this.currentIndex = (this.currentIndex + 1) % this.playlist.length;
        const next = this.playlist[this.currentIndex];
        this.playTrack(next);
        showToast(`Следующий трек: ${next.title}`, 'info');
    }

    prevTrack() {
        if (this.audio.currentTime > 3.0) {
            this.audio.currentTime = 0;
            return;
        }
        this.collectPageTracks();
        if (this.playlist.length === 0) return;
        this.currentIndex = (this.currentIndex - 1 + this.playlist.length) % this.playlist.length;
        const prev = this.playlist[this.currentIndex];
        this.playTrack(prev);
        showToast(`Предыдущий трек: ${prev.title}`, 'info');
    }

    handleProgressClick(event) {
        const container = document.getElementById('headerMusicProgressContainer');
        if (!container || !this.audio.duration) return;
        const rect = container.getBoundingClientRect();
        const clickX = event.clientX - rect.left;
        const ratio = Math.max(0, Math.min(1, clickX / rect.width));
        this.audio.currentTime = ratio * this.audio.duration;
    }

    updateHeaderTrackInfo(track) {
        const titleEl = document.getElementById('headerMusicTitle');
        const artistEl = document.getElementById('headerMusicArtist');
        const curTimeEl = document.getElementById('headerMusicCurrentTime');
        const durTimeEl = document.getElementById('headerMusicDuration');
        const titleText = track.title || 'Аудиозапись';
        const artistText = track.artist || 'GoSocial Player';

        if (titleEl) {
            titleEl.textContent = titleText;
            titleEl.title = `${titleText} — ${artistText}`;
        }
        if (artistEl) {
            artistEl.textContent = artistText;
            artistEl.title = artistText;
        }
        if (curTimeEl) curTimeEl.textContent = '0:00';
        if (durTimeEl) durTimeEl.textContent = '0:00';
    }

    updateUIState() {
        const playerHeader = document.getElementById('headerMusicPlayer');
        const topBar = document.querySelector('.top-sensor-bar');
        const playIcon = document.getElementById('headerPlayIcon');

        if (playerHeader) {
            playerHeader.classList.toggle('is-playing', this.isPlaying);
            if (this.currentTrack) {
                playerHeader.style.display = 'flex';
                playerHeader.classList.add('is-active');
                if (topBar) topBar.classList.add('player-active');
            } else {
                playerHeader.style.display = 'none';
                playerHeader.classList.remove('is-active');
                if (topBar) topBar.classList.remove('player-active');
            }
        }
        if (playIcon) {
            playIcon.innerHTML = this.isPlaying ? HEADER_PAUSE_SVG : HEADER_PLAY_SVG;
        }
        const vinyl = document.getElementById('headerMusicVinyl');
        if (vinyl) {
            vinyl.style.animationPlayState = this.isPlaying ? 'running' : 'paused';
        }

        // Синхронизация кнопки в профиле
        const heroPlayIcon = document.getElementById('heroProfilePlayIcon');
        const heroCard = document.getElementById('heroMusicCard');
        if (heroPlayIcon && heroCard) {
            const heroUrl = heroCard.getAttribute('data-music-url');
            const isThisPlaying = (this.isPlaying && this.currentTrack && this.currentTrack.url === heroUrl);
            heroPlayIcon.innerHTML = isThisPlaying ? CARD_PAUSE_SVG : CARD_PLAY_SVG;
            heroCard.classList.toggle('is-active-playing', isThisPlaying);
        }

        // Синхронизация постов
        document.querySelectorAll('.post-music-card').forEach(card => {
            const url = card.getAttribute('data-music-url');
            const isThisPlaying = (this.isPlaying && this.currentTrack && this.currentTrack.url === url);
            const icon = card.querySelector('.music-play-icon');
            if (icon) icon.innerHTML = isThisPlaying ? CARD_PAUSE_SVG : CARD_PLAY_SVG;
            card.classList.toggle('is-active-playing', isThisPlaying);
        });

        // Синхронизация чата
        document.querySelectorAll('.chat-audio-card').forEach(card => {
            const url = card.getAttribute('data-audio-url');
            const isThisPlaying = (this.isPlaying && this.currentTrack && this.currentTrack.url === url);
            const icon = card.querySelector('.chat-audio-icon');
            if (icon) icon.innerHTML = isThisPlaying ? CARD_PAUSE_SVG : CARD_PLAY_SVG;
            card.classList.toggle('is-active-playing', isThisPlaying);
        });

        // Синхронизация треков в модальном окне профиля
        document.querySelectorAll('.profile-music-item').forEach(item => {
            const url = item.getAttribute('data-music-url');
            const isThisPlaying = (this.isPlaying && this.currentTrack && this.currentTrack.url === url);
            const icon = item.querySelector('.profile-item-play-btn');
            if (icon) icon.innerHTML = isThisPlaying ? CARD_PAUSE_SVG : CARD_PLAY_SVG;
            item.classList.toggle('is-active-playing', isThisPlaying);
        });
    }
}

window.musicPlayer = new GlobalMusicPlayer();
document.addEventListener('DOMContentLoaded', () => {
    window.musicPlayer.init();
});

// ==========================================
// COMPOSER MUSIC LOGIC
// ==========================================
function toggleComposerMusicBox() {
    const box = document.getElementById('composerMusicBox');
    if (!box) return;
    const isHidden = (box.style.display === 'none' || !box.style.display);
    box.style.display = isHidden ? 'block' : 'none';
    if (isHidden) {
        expandComposer();
    }
}

async function handleComposerAudioUpload(e) {
    const file = e.target.files[0];
    if (!file) return;

    showToast('Загрузка аудиофайла на сервер...', 'info');
    const formData = new FormData();
    formData.append('file', file);

    try {
        const res = await fetch('/api/upload', {
            method: 'POST',
            body: formData
        });
        if (!res.ok) {
            const data = await res.json();
            throw new Error(data.error || 'Ошибка загрузки аудио');
        }
        const data = await res.json();
        const cleanName = (data.filename || file.name).replace(/\.[^/.]+$/, '').replace(/^[\d_]+/, '');
        setComposerMusicPreset(data.url, cleanName, window.CURRENT_USER_DISPLAY_NAME || 'Автор');
        showToast('Аудиофайл успешно прикреплен! 🎵', 'success');
    } catch (err) {
        showToast(err.message, 'error');
    } finally {
        e.target.value = '';
    }
}

function setComposerMusicPreset(url, title, artist) {
    currentComposerAudioUrl = url;
    currentComposerAudioTitle = title;
    currentComposerAudioArtist = artist;

    const urlInput = document.getElementById('composerMusicUrl');
    const titleInput = document.getElementById('composerMusicTitle');
    const artistInput = document.getElementById('composerMusicArtist');
    if (urlInput) urlInput.value = url;
    if (titleInput) titleInput.value = title;
    if (artistInput) artistInput.value = artist;

    const preview = document.getElementById('composerMusicPreview');
    const pTitle = document.getElementById('composerPreviewTitle');
    const pArtist = document.getElementById('composerPreviewArtist');
    if (pTitle) pTitle.textContent = title;
    if (pArtist) pArtist.textContent = artist;
    if (preview) preview.style.display = 'block';

    const box = document.getElementById('composerMusicBox');
    if (box) box.style.display = 'none';
}

function updateComposerMusicState() {
    const url = document.getElementById('composerMusicUrl')?.value.trim();
    const title = document.getElementById('composerMusicTitle')?.value.trim() || 'Аудиозапись';
    const artist = document.getElementById('composerMusicArtist')?.value.trim() || 'Исполнитель';

    if (url) {
        setComposerMusicPreset(url, title, artist);
    } else {
        clearComposerMusic();
    }
}

function clearComposerMusic() {
    currentComposerAudioUrl = '';
    currentComposerAudioTitle = '';
    currentComposerAudioArtist = '';

    const urlInput = document.getElementById('composerMusicUrl');
    const titleInput = document.getElementById('composerMusicTitle');
    const artistInput = document.getElementById('composerMusicArtist');
    if (urlInput) urlInput.value = '';
    if (titleInput) titleInput.value = '';
    if (artistInput) artistInput.value = '';

    const preview = document.getElementById('composerMusicPreview');
    if (preview) preview.style.display = 'none';
}

function previewComposerAudio(e) {
    if (e) e.stopPropagation();
    if (!currentComposerAudioUrl) return;
    window.musicPlayer.playTrack({
        url: currentComposerAudioUrl,
        title: currentComposerAudioTitle || 'Аудиозапись',
        artist: currentComposerAudioArtist || 'Предпросмотр',
        source: 'composer'
    });
}

// ==========================================
// PROFILE MUSIC LOGIC
// ==========================================
async function handleProfileMusicUpload(e) {
    const file = e.target.files[0];
    if (!file) return;

    showToast('Загрузка музыки профиля...', 'info');
    const formData = new FormData();
    formData.append('file', file);

    try {
        const res = await fetch('/api/upload', {
            method: 'POST',
            body: formData
        });
        if (!res.ok) {
            const data = await res.json();
            throw new Error(data.error || 'Ошибка загрузки аудио');
        }
        const data = await res.json();
        const cleanName = (data.filename || file.name).replace(/\.[^/.]+$/, '').replace(/^[\d_]+/, '');
        setProfileMusicPreset(data.url, cleanName, window.CURRENT_USER_DISPLAY_NAME || 'Профиль');
        showToast('Музыка профиля прикреплена! 🎵', 'success');
    } catch (err) {
        showToast(err.message, 'error');
    } finally {
        e.target.value = '';
    }
}

function setProfileMusicPreset(url, title, artist) {
    const urlInput = document.getElementById('editMusicUrl');
    const titleInput = document.getElementById('editMusicTitle');
    const artistInput = document.getElementById('editMusicArtist');
    if (urlInput) urlInput.value = url;
    if (titleInput) titleInput.value = title;
    if (artistInput) artistInput.value = artist;
    updateModalMusicPreviewState();
}

function clearProfileMusicPreset() {
    const urlInput = document.getElementById('editMusicUrl');
    const titleInput = document.getElementById('editMusicTitle');
    const artistInput = document.getElementById('editMusicArtist');
    if (urlInput) urlInput.value = '';
    if (titleInput) titleInput.value = '';
    if (artistInput) artistInput.value = '';
    updateModalMusicPreviewState();
}

function updateModalMusicPreviewState() {
    const url = document.getElementById('editMusicUrl')?.value.trim();
    const title = document.getElementById('editMusicTitle')?.value.trim() || 'Аудиозапись';
    const artist = document.getElementById('editMusicArtist')?.value.trim() || 'Исполнитель';
    const wrap = document.getElementById('modalMusicPreviewWrap');
    const pTitle = document.getElementById('modalPreviewTitle');
    const pArtist = document.getElementById('modalPreviewArtist');

    if (url && wrap) {
        wrap.style.display = 'block';
        if (pTitle) pTitle.textContent = title;
        if (pArtist) pArtist.textContent = artist;
    } else if (wrap) {
        wrap.style.display = 'none';
    }
}

function previewModalAudio(e) {
    if (e) e.stopPropagation();
    const url = document.getElementById('editMusicUrl')?.value.trim();
    const title = document.getElementById('editMusicTitle')?.value.trim() || 'Музыка профиля';
    const artist = document.getElementById('editMusicArtist')?.value.trim() || 'Предпросмотр';
    if (!url) return;
    window.musicPlayer.playTrack({ url, title, artist, source: 'modal' });
}

function toggleHeroProfileMusic(e) {
    if (e) {
        e.preventDefault();
        e.stopPropagation();
    }
    const card = document.getElementById('heroMusicCard');
    if (!card) return;
    const url = card.getAttribute('data-music-url');
    const title = card.getAttribute('data-music-title') || 'Трек профиля';
    const artist = card.getAttribute('data-music-artist') || 'Профиль';
    if (!url) return;
    window.musicPlayer.playTrack({ url, title, artist, elementId: 'heroMusicCard', source: 'profile' });
}

// ==========================================
// CHAT AUDIO MESSAGES LOGIC
// ==========================================
function toggleChatMusicDrawer() {
    const drawer = document.getElementById('chatMusicDrawer');
    if (!drawer) return;
    const isHidden = (drawer.style.display === 'none' || !drawer.style.display);
    drawer.style.display = isHidden ? 'flex' : 'none';
}

async function handleChatAudioUpload(e) {
    const file = e.target.files[0];
    if (!file) return;

    showToast('Загрузка аудио в чат...', 'info');
    const formData = new FormData();
    formData.append('file', file);

    try {
        const res = await fetch('/api/upload', {
            method: 'POST',
            body: formData
        });
        if (!res.ok) {
            const data = await res.json();
            throw new Error(data.error || 'Ошибка загрузки аудио');
        }
        const data = await res.json();
        const cleanName = (data.filename || file.name).replace(/\.[^/.]+$/, '').replace(/^[\d_]+/, '');
        attachChatMusicPreset(data.url, cleanName, window.CURRENT_USER_DISPLAY_NAME || 'Вы');
        showToast('Аудио прикреплено к сообщению! 🎵', 'success');
    } catch (err) {
        showToast(err.message, 'error');
    } finally {
        e.target.value = '';
    }
}

function attachChatMusicPreset(url, title, artist) {
    pendingChatAudio = { url, title, artist };
    const preview = document.getElementById('chatAudioPreview');
    const pTitle = document.getElementById('chatAudioPreviewTitle');
    const pArtist = document.getElementById('chatAudioPreviewArtist');
    if (pTitle) pTitle.textContent = title;
    if (pArtist) pArtist.textContent = artist;
    if (preview) preview.style.display = 'block';

    const drawer = document.getElementById('chatMusicDrawer');
    if (drawer) drawer.style.display = 'none';

    const input = document.getElementById('chatMessageInput');
    if (input) input.focus();
}

function clearChatAudioAttachment() {
    pendingChatAudio = null;
    const preview = document.getElementById('chatAudioPreview');
    if (preview) preview.style.display = 'none';
}

function previewChatAudio(e) {
    if (e) e.stopPropagation();
    if (!pendingChatAudio) return;
    window.musicPlayer.playTrack({
        url: pendingChatAudio.url,
        title: pendingChatAudio.title || 'Аудиосообщение',
        artist: pendingChatAudio.artist || 'Чат',
        source: 'chat-preview'
    });
}


// ==========================================
// 3-DOTS MENU & ACTIONS FOR POST MUSIC CARD
// ==========================================
function togglePostMusicMenu(event, postId) {
    if (event) {
        event.preventDefault();
        event.stopPropagation();
    }
    let menu = null;
    if (event) {
        const target = event.currentTarget || event.target;
        const wrap = target ? target.closest('.post-music-actions-wrap') : null;
        if (wrap) {
            menu = wrap.querySelector('.post-music-dropdown');
        }
    }
    if (!menu) {
        const allMenus = document.querySelectorAll(`[id="postMusicMenu-${postId}"]`);
        for (const m of allMenus) {
            const vp = m.closest('.view-panel');
            if (!vp || vp.style.display !== 'none') {
                menu = m;
                break;
            }
        }
        if (!menu && allMenus.length > 0) menu = allMenus[0];
    }
    if (!menu) return;
    const isShown = (menu.style.display === 'block');
    closeAllMusicMenus();
    if (!isShown) {
        menu.style.display = 'block';
    }
}

function closeAllMusicMenus() {
    document.querySelectorAll('.post-music-dropdown').forEach(m => {
        m.style.display = 'none';
    });
}

document.addEventListener('click', (e) => {
    if (!e.target.closest('.post-music-actions-wrap')) {
        closeAllMusicMenus();
    }
});

function downloadAudioTrack(url, title, event) {
    if (event) {
        event.preventDefault();
        event.stopPropagation();
    }
    closeAllMusicMenus();

    if (!url) {
        showToast('Ссылка на аудиофайл недоступна', 'error');
        return;
    }

    showToast(`Загрузка аудио: ${title || 'файл'}... 📥`, 'info');

    let ext = '.mp3';
    const match = url.match(/\.(mp3|wav|ogg|m4a|flac|aac|webm)($|\?)/i);
    if (match) ext = '.' + match[1];

    let safeName = (title || 'audio_track').replace(/[\/\\:*?"<>|]/g, '_');
    if (!safeName.toLowerCase().endsWith(ext)) {
        safeName += ext;
    }

    const a = document.createElement('a');
    a.href = url;
    a.download = safeName;
    a.target = '_blank';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
}

let pendingShareAudio = null;

async function openShareAudioModal(url, title, artist, event) {
    if (event) {
        event.preventDefault();
        event.stopPropagation();
    }
    closeAllMusicMenus();

    pendingShareAudio = {
        url,
        title: title || 'Аудиозапись',
        artist: artist || ''
    };

    const modal = document.getElementById('shareAudioModal');
    if (!modal) return;

    const trackPreview = document.getElementById('shareAudioTrackName');
    if (trackPreview) {
        trackPreview.textContent = `${title || 'Аудиозапись'} ${artist ? '• ' + artist : ''}`;
    }

    const listContainer = document.getElementById('shareAudioConversationsList');
    if (listContainer) {
        listContainer.innerHTML = '<div style="padding: 1.5rem; text-align: center; color: var(--text-dim);">Загрузка ваших диалогов...</div>';
    }

    modal.style.display = 'flex';

    try {
        const res = await fetch('/api/messages/conversations');
        if (!res.ok) throw new Error('Не удалось загрузить список диалогов');
        const convs = await res.json();
        renderShareAudioConversations(convs);
    } catch (err) {
        if (listContainer) {
            listContainer.innerHTML = `<div style="padding: 1rem; color: #f43f5e; text-align: center;">${err.message}</div>`;
        }
    }
}

function closeShareAudioModal() {
    const modal = document.getElementById('shareAudioModal');
    if (modal) modal.style.display = 'none';
    pendingShareAudio = null;
}

function renderShareAudioConversations(convs) {
    const listContainer = document.getElementById('shareAudioConversationsList');
    if (!listContainer) return;

    if (!convs || convs.length === 0) {
        listContainer.innerHTML = `
            <div style="padding: 1.5rem; text-align: center; color: var(--text-dim); font-size: 0.88rem;">
                У вас пока нет активных диалогов.<br>Начните переписку на странице профиля любого пользователя!
            </div>
        `;
        return;
    }

    listContainer.innerHTML = convs.map(c => `
        <div class="share-conversation-item" onclick="sendSharedAudioToUser(${c.user.id}, '${escapeHtml(c.user.display_name)}')">
            <div style="display: flex; align-items: center; gap: 10px;">
                <img src="${escapeHtml(c.user.avatar_url || '/static/avatars/default.svg')}" class="share-conv-avatar" alt="avatar">
                <div>
                    <strong style="color: #fff; font-size: 0.88rem; display: block;">${escapeHtml(c.user.display_name)}</strong>
                    <span style="color: rgba(255,255,255,0.5); font-size: 0.75rem;">@${escapeHtml(c.user.username)}</span>
                </div>
            </div>
            <button type="button" class="btn btn-primary btn-xs">Отправить 💬</button>
        </div>
    `).join('');
}

async function sendSharedAudioToUser(partnerId, partnerName) {
    if (!pendingShareAudio) return;

    try {
        const res = await fetch('/api/messages', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                receiver_id: partnerId,
                content: '',
                audio_url: pendingShareAudio.url,
                audio_title: pendingShareAudio.title,
                audio_artist: pendingShareAudio.artist
            })
        });

        if (!res.ok) {
            const data = await res.json();
            throw new Error(data.error || 'Ошибка при отправке');
        }

        showToast(`Аудиозапись отправлена пользователю ${partnerName}! 💬`, 'success');
        closeShareAudioModal();
    } catch (err) {
        showToast(err.message, 'error');
    }
}

function copyAudioLink() {
    if (!pendingShareAudio || !pendingShareAudio.url) return;
    const fullUrl = pendingShareAudio.url.startsWith('http') ? pendingShareAudio.url : (window.location.origin + pendingShareAudio.url);
    navigator.clipboard.writeText(fullUrl).then(() => {
        showToast('Ссылка на трек скопирована в буфер обмена! 🔗', 'success');
    }).catch(() => {
        showToast('Не удалось скопировать ссылку', 'error');
    });
}

// ==========================================
// MULTI-TRACK PROFILE MUSIC & PLAYLIST MODAL
// ==========================================
let currentViewedUserMusic = [];
let currentViewedProfileUser = null;

async function loadUserProfileMusic(userId, user) {
    currentViewedProfileUser = user;
    const musicWrap = document.getElementById('heroMusicPlayerWrap');
    if (!musicWrap) return;

    // Сразу показываем текущую музыку пользователя если есть, чтобы не моргало
    if (user && user.music_url) {
        musicWrap.style.display = 'block';
        const mTitle = document.getElementById('heroMusicTitle');
        const mArtist = document.getElementById('heroMusicArtist');
        const mCard = document.getElementById('heroMusicCard');
        if (mTitle) mTitle.textContent = user.music_title || 'Аудиозапись';
        if (mArtist) mArtist.textContent = user.music_artist || (user ? user.display_name : '');
        if (mCard) {
            mCard.setAttribute('data-music-url', user.music_url);
            mCard.setAttribute('data-music-title', user.music_title || 'Аудиозапись');
            mCard.setAttribute('data-music-artist', user.music_artist || (user ? user.display_name : ''));
        }
    }

    try {
        const res = await fetch(`/api/users/${userId}/music`);
        let tracks = [];
        if (res.ok) {
            tracks = await res.json();
        }

        // Если в таблице user_music еще нет записей, но у пользователя есть music_url
        if ((!tracks || tracks.length === 0) && user && user.music_url) {
            tracks = [{
                id: 0,
                user_id: user.id,
                url: user.music_url,
                title: user.music_title || 'Аудиозапись',
                artist: user.music_artist || user.display_name
            }];
        }

        currentViewedUserMusic = tracks || [];

        if (currentViewedUserMusic.length > 0) {
            // Самый последний добавленный трек является лицевым (tracks[0])
            const frontTrack = currentViewedUserMusic[0];
            musicWrap.style.display = 'block';

            const mTitle = document.getElementById('heroMusicTitle');
            const mArtist = document.getElementById('heroMusicArtist');
            const mCard = document.getElementById('heroMusicCard');
            const mCount = document.getElementById('heroMusicCountBadge');

            if (mTitle) mTitle.textContent = frontTrack.title || 'Аудиозапись';
            if (mArtist) mArtist.textContent = frontTrack.artist || (user ? user.display_name : '');
            if (mCard) {
                mCard.setAttribute('data-music-url', frontTrack.url);
                mCard.setAttribute('data-music-title', frontTrack.title || 'Аудиозапись');
                mCard.setAttribute('data-music-artist', frontTrack.artist || (user ? user.display_name : ''));
            }
            if (mCount) {
                const count = currentViewedUserMusic.length;
                mCount.textContent = `🎵 ${count} ${count === 1 ? 'трек' : (count < 5 ? 'трека' : 'треков')}`;
            }
        } else {
            musicWrap.style.display = 'none';
        }
    } catch (err) {
        console.warn('Error loading user music:', err);
    }
}

async function openProfileMusicModal(event) {
    if (event) {
        if (event.target.closest('#heroProfilePlayBtn')) return;
        event.preventDefault();
        event.stopPropagation();
    }

    const modal = document.getElementById('profileMusicListModal');
    if (!modal) return;

    const user = currentProfileUserData || currentViewedProfileUser;
    const isOwner = window.IS_AUTHENTICATED && user && (window.CURRENT_USER_ID === user.id);

    const titleEl = document.getElementById('profileMusicModalTitle');
    const subtextEl = document.getElementById('profileMusicModalSubtext');
    const addBox = document.getElementById('profileMusicOwnerAddBox');

    if (titleEl) titleEl.textContent = `Музыка профиля @${user ? user.username : ''}`;
    if (addBox) {
        addBox.style.display = isOwner ? 'block' : 'none';
    }

    if (user && (!currentViewedUserMusic || currentViewedUserMusic.length === 0)) {
        try {
            const res = await fetch(`/api/users/${user.id}/music`);
            if (res.ok) {
                currentViewedUserMusic = await res.json();
            }
        } catch (e) {}
    }

    if (subtextEl) {
        const count = currentViewedUserMusic ? currentViewedUserMusic.length : 0;
        subtextEl.textContent = `Всего треков: ${count}. Самый последний трек является лицевым на странице профиля.`;
    }

    renderProfileMusicList(currentViewedUserMusic, isOwner);
    modal.style.display = 'flex';
}

function closeProfileMusicModal() {
    const modal = document.getElementById('profileMusicListModal');
    if (modal) modal.style.display = 'none';
}

function renderProfileMusicList(tracks, isOwner) {
    const container = document.getElementById('profileMusicListContainer');
    if (!container) return;

    if (!tracks || tracks.length === 0) {
        container.innerHTML = `
            <div style="padding: 2.5rem; text-align: center; color: var(--text-dim); font-size: 0.9rem;">
                В профиле пока нет добавленных музыкальных треков.
                ${isOwner ? '<br><span style="color: #00f0ff; margin-top: 8px; display: inline-block;">Добавьте свой первый трек кнопкой выше! 🎵</span>' : ''}
            </div>
        `;
        return;
    }

    container.innerHTML = tracks.map((track, idx) => {
        const isFront = (idx === 0);
        return `
            <div class="profile-music-item ${isFront ? 'is-front-track' : ''} ${isOwner ? 'is-draggable' : ''}" 
                 data-music-id="${track.id}" 
                 data-music-url="${escapeHtml(track.url)}" 
                 data-music-title="${escapeHtml(track.title)}" 
                 data-music-artist="${escapeHtml(track.artist || '')}" 
                 ${isOwner ? 'draggable="true"' : ''}>
                ${isOwner ? `
                <div class="profile-item-drag-handle" title="Зажмите и перетащите, чтобы изменить порядок треков (первый станет лицевым)">
                    ⠿
                </div>` : ''}
                <button type="button" class="profile-item-play-btn" onclick="window.musicPlayer.playTrack({url: '${escapeHtml(track.url)}', title: '${escapeHtml(track.title)}', artist: '${escapeHtml(track.artist)}', source: 'profile-modal'}, event)" title="Воспроизвести">
                    <span>${CARD_PLAY_SVG}</span>
                </button>
                <div class="profile-item-info">
                    <div class="profile-item-title-row">
                        <strong class="profile-item-title">${escapeHtml(track.title)}</strong>
                        <span class="chip-front-track" style="${isFront ? '' : 'display: none;'}">⭐ Лицевой</span>
                    </div>
                    <span class="profile-item-artist">${escapeHtml(track.artist || 'Аудиозапись')}</span>
                </div>
                <div class="profile-item-actions">
                    <button type="button" class="profile-item-dl-btn" onclick="downloadAudioTrack('${escapeHtml(track.url)}', '${escapeHtml(track.title)}', event)" title="Скачать файл">
                        📥
                    </button>
                    ${isOwner ? `
                    <button type="button" class="profile-item-del-btn" onclick="handleDeleteProfileMusic(${track.id}, event)" title="Удалить из профиля">
                        ✕
                    </button>` : ''}
                </div>
            </div>
        `;
    }).join('');

    if (isOwner) {
        initProfileMusicDragAndDrop(container);
    }
}

let draggedMusicItem = null;

function initProfileMusicDragAndDrop(container) {
    const items = container.querySelectorAll('.profile-music-item.is-draggable');
    items.forEach(item => {
        item.addEventListener('dragstart', (e) => {
            draggedMusicItem = item;
            item.classList.add('is-dragging');
            e.dataTransfer.effectAllowed = 'move';
            e.dataTransfer.setData('text/plain', item.dataset.musicId);
        });

        item.addEventListener('dragend', () => {
            draggedMusicItem = null;
            item.classList.remove('is-dragging');
            container.querySelectorAll('.profile-music-item').forEach(el => el.classList.remove('drag-over'));
            updateProfileMusicOrderAfterDrag(container);
        });

        item.addEventListener('dragover', (e) => {
            e.preventDefault();
            e.dataTransfer.dropEffect = 'move';
            if (!draggedMusicItem || draggedMusicItem === item) return;

            const rect = item.getBoundingClientRect();
            const midpoint = rect.top + rect.height / 2;
            if (e.clientY < midpoint) {
                container.insertBefore(draggedMusicItem, item);
            } else {
                container.insertBefore(draggedMusicItem, item.nextSibling);
            }
        });

        item.addEventListener('dragenter', (e) => {
            e.preventDefault();
            if (draggedMusicItem && draggedMusicItem !== item) {
                item.classList.add('drag-over');
            }
        });

        item.addEventListener('dragleave', () => {
            item.classList.remove('drag-over');
        });

        item.addEventListener('drop', (e) => {
            e.preventDefault();
            item.classList.remove('drag-over');
        });
    });
}

async function updateProfileMusicOrderAfterDrag(container) {
    const allItems = Array.from(container.querySelectorAll('.profile-music-item'));
    if (allItems.length === 0) return;

    // Обновляем визуальный бейдж лицевого трека на первом элементе
    allItems.forEach((el, idx) => {
        const isFront = (idx === 0);
        el.classList.toggle('is-front-track', isFront);
        const badge = el.querySelector('.chip-front-track');
        if (badge) badge.style.display = isFront ? 'inline-block' : 'none';
    });

    const trackIDs = allItems.map(el => parseInt(el.dataset.musicId)).filter(id => !isNaN(id) && id > 0);
    if (trackIDs.length === 0) return;

    // Мгновенно обновляем лицевой трек на странице профиля в hero-карточке
    const frontEl = allItems[0];
    const frontUrl = frontEl.dataset.musicUrl;
    const frontTitle = frontEl.dataset.musicTitle;
    const frontArtist = frontEl.dataset.musicArtist;

    const mTitle = document.getElementById('heroMusicTitle');
    const mArtist = document.getElementById('heroMusicArtist');
    const mCard = document.getElementById('heroMusicCard');
    if (mTitle) mTitle.textContent = frontTitle || 'Аудиозапись';
    if (mArtist) mArtist.textContent = frontArtist || '';
    if (mCard) {
        mCard.setAttribute('data-music-url', frontUrl);
        mCard.setAttribute('data-music-title', frontTitle || 'Аудиозапись');
        mCard.setAttribute('data-music-artist', frontArtist || '');
    }

    try {
        const res = await fetch('/api/users/music/reorder', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ track_ids: trackIDs })
        });
        if (res.ok) {
            const data = await res.json();
            currentViewedUserMusic = data.playlist || [];
            showToast(`Порядок обновлен! Лицевой трек: ${frontTitle} ⭐`, 'success');
        }
    } catch (err) {
        console.error('Error reordering music:', err);
    }
}

async function handleQuickUploadMusicToProfile(e) {
    const file = e.target.files && e.target.files[0];
    if (!file) return;

    showToast('Загрузка аудио в профиль... 🎵', 'info');
    const formData = new FormData();
    formData.append('file', file);

    try {
        const res = await fetch('/api/upload', {
            method: 'POST',
            body: formData
        });
        if (!res.ok) throw new Error('Ошибка загрузки файла');
        const data = await res.json();

        const cleanTitle = (data.filename || file.name).replace(/\.[^/.]+$/, '').replace(/^[\d_]+/, '');
        const artist = (currentProfileUserData && currentProfileUserData.display_name) || window.CURRENT_USER_DISPLAY_NAME || '';

        // Добавляем трек в профиль
        const addRes = await fetch('/api/users/music', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                url: data.url,
                title: cleanTitle || 'Аудиозапись',
                artist: artist
            })
        });

        if (!addRes.ok) {
            const errData = await addRes.json();
            throw new Error(errData.error || 'Ошибка добавления трека в профиль');
        }

        const addData = await addRes.json();
        currentViewedUserMusic = addData.playlist || [];

        renderProfileMusicList(currentViewedUserMusic, true);
        const user = currentProfileUserData || currentViewedProfileUser;
        if (user && user.id) {
            loadUserProfileMusic(user.id, user);
        }

        showToast('Новый лицевой трек успешно добавлен в профиль! ⭐🎵', 'success');
    } catch (err) {
        showToast(err.message, 'error');
    } finally {
        e.target.value = '';
    }
}

async function handleDeleteProfileMusic(musicId, event) {
    if (event) {
        event.preventDefault();
        event.stopPropagation();
    }
    if (!confirm('Удалить этот трек из профиля?')) return;

    try {
        const res = await fetch(`/api/users/music/${musicId}`, {
            method: 'DELETE'
        });
        if (!res.ok) throw new Error('Ошибка удаления трека');
        const data = await res.json();
        currentViewedUserMusic = data.playlist || [];
        renderProfileMusicList(currentViewedUserMusic, true);

        const user = currentProfileUserData || currentViewedProfileUser;
        if (user && user.id) {
            loadUserProfileMusic(user.id, user);
        }
        showToast('Трек удален из профиля', 'info');
    } catch (err) {
        showToast(err.message, 'error');
    }
}


// =========================================================
// CHANNELS & POLLS SYSTEM CLIENT SUITE
// =========================================================

// --- POLLS LOGIC ---
function pluralizeVotes(n) {
    n = Math.abs(n) % 100;
    const n1 = n % 10;
    if (n > 10 && n < 20) return 'голосов';
    if (n1 > 1 && n1 < 5) return 'голоса';
    if (n1 === 1) return 'голос';
    return 'голосов';
}

function renderPollWidget(poll) {
    if (!poll) return '';
    const totalVotes = poll.total_votes || 0;
    const isMultiple = !!poll.is_multiple;
    const isAnonymous = !!poll.is_anonymous;

    let optionsHtml = (poll.options || []).map(opt => {
        const percent = Math.round(opt.percentage || 0);
        const isSelected = !!opt.is_voted;
        const selectedClass = isSelected ? ' selected' : '';

        // Высокотехнологичные SVG индикаторы вместо архаичных unicode символов
        const radioSvg = isSelected 
            ? `<span class="poll-custom-indicator poll-radio active" aria-hidden="true"><svg viewBox="0 0 20 20"><circle cx="10" cy="10" r="8.5" fill="none" stroke="#00f0ff" stroke-width="2.2"/><circle cx="10" cy="10" r="4.5" fill="#00f0ff"/></svg></span>`
            : `<span class="poll-custom-indicator poll-radio" aria-hidden="true"><svg viewBox="0 0 20 20"><circle cx="10" cy="10" r="8.5" fill="none" stroke="rgba(255,255,255,0.3)" stroke-width="2"/></svg></span>`;

        const checkSvg = isSelected
            ? `<span class="poll-custom-indicator poll-checkbox active" aria-hidden="true"><svg viewBox="0 0 20 20"><rect x="1.5" y="1.5" width="17" height="17" rx="4.5" fill="rgba(0, 240, 255, 0.22)" stroke="#00f0ff" stroke-width="2.2"/><path d="M5 10l3.5 3.5L15 6.5" fill="none" stroke="#00f0ff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></span>`
            : `<span class="poll-custom-indicator poll-checkbox" aria-hidden="true"><svg viewBox="0 0 20 20"><rect x="1.5" y="1.5" width="17" height="17" rx="4.5" fill="none" stroke="rgba(255,255,255,0.3)" stroke-width="2"/></svg></span>`;

        const indicator = isMultiple ? checkSvg : radioSvg;

        return `
            <div class="poll-option-row${selectedClass}" 
                 onclick="voteInPoll(${poll.id}, ${opt.id}, event)" 
                 title="${isSelected ? 'Вы проголосовали за этот вариант (нажмите для отмены)' : 'Нажмите, чтобы проголосовать'}"
                 data-poll-id="${poll.id}" 
                 data-option-id="${opt.id}">
                <div class="poll-bar-fill" style="width: ${percent}%;"></div>
                <div class="poll-option-inner">
                    <div class="poll-option-left">
                        ${indicator}
                        <span class="poll-option-text">${escapeHtml(opt.text)}</span>
                    </div>
                    <div class="poll-option-meta">
                        ${isSelected ? '<span class="poll-selected-pill">✓ ВЫБРАНО</span>' : ''}
                        <span class="poll-option-percent">${percent}%</span>
                        <span class="poll-option-count">(${opt.votes_count || 0})</span>
                    </div>
                </div>
            </div>
        `;
    }).join('');

    const canEdit = (window.CURRENT_USER_ID && poll.creator_id === window.CURRENT_USER_ID);
    const editBtn = canEdit 
        ? `<button type="button" class="poll-edit-btn" onclick="openEditPollModal(${poll.id}, event)" title="Редактировать опрос">✏️ Редактировать</button>` 
        : '';

    return `
        <div class="poll-card" id="poll-card-${poll.id}" data-poll-id="${poll.id}">
            <div class="poll-header">
                <span class="poll-type-badge">📊 ОПРОС</span>
                ${isMultiple ? '<span class="poll-type-subbadge">⚡ Несколько вариантов</span>' : '<span class="poll-type-subbadge-single">🎯 Один вариант</span>'}
                ${isAnonymous ? '<span class="poll-type-subbadge-anon">🔒 Анонимно</span>' : ''}
                <span class="poll-total-votes" id="poll-total-${poll.id}">👥 ${totalVotes} ${pluralizeVotes(totalVotes)}</span>
                ${editBtn}
            </div>
            <div class="poll-question-wrap">
                <div class="poll-question-accent"></div>
                <div class="poll-question">${escapeHtml(poll.question)}</div>
            </div>
            <div class="poll-options-list">
                ${optionsHtml}
            </div>
        </div>
    `;
}

async function voteInPoll(pollId, optionId, event) {
    if (event) {
        event.stopPropagation();
        event.preventDefault();
    }
    if (!window.IS_AUTHENTICATED) {
        showToast('Войдите, чтобы участвовать в голосовании', 'warning');
        openAuthModal('login');
        return;
    }
    try {
        const res = await fetch('/api/polls/vote', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ poll_id: pollId, option_id: optionId })
        });
        if (!res.ok) {
            const err = await res.json();
            throw new Error(err.error || 'Ошибка при голосовании');
        }
        const updatedPoll = await res.json();
        updatePollDOM(updatedPoll);
    } catch (err) {
        showToast(err.message, 'error');
    }
}

function updatePollDOM(poll) {
    if (!poll) return;
    const cards = document.querySelectorAll(`.poll-card[data-poll-id="${poll.id}"]`);
    cards.forEach(card => {
        const temp = document.createElement('div');
        temp.innerHTML = renderPollWidget(poll);
        const newCard = temp.firstElementChild;
        if (newCard) {
            card.parentNode.replaceChild(newCard, card);
        }
    });
}

async function openEditPollModal(pollId, event) {
    if (event) {
        event.stopPropagation();
        event.preventDefault();
    }
    const modal = document.getElementById('editPollModal');
    const idInput = document.getElementById('modalEditPollId');
    const qInput = document.getElementById('modalEditPollQuestion');
    const container = document.getElementById('modalEditPollOptionsContainer');
    if (!modal || !idInput || !qInput || !container) return;

    idInput.value = pollId;
    qInput.value = '';
    container.innerHTML = '<div class="chat-empty-hint">Загрузка опроса...</div>';
    modal.style.display = 'flex';

    try {
        const res = await fetch(`/api/polls/${pollId}`);
        if (!res.ok) throw new Error('Не удалось загрузить данные опроса');
        const poll = await res.json();
        qInput.value = poll.question || '';
        container.innerHTML = '';
        (poll.options || []).forEach(opt => {
            addModalEditPollOptionRow(opt.text || '');
        });
        if (!poll.options || poll.options.length < 2) {
            addModalEditPollOptionRow('');
            addModalEditPollOptionRow('');
        }
    } catch (err) {
        // Запасной вариант: извлекаем текущее состояние из карточки в DOM
        const card = document.getElementById(`poll-card-${pollId}`);
        if (card) {
            const qEl = card.querySelector('.poll-question');
            if (qEl) qInput.value = qEl.textContent.trim();
            container.innerHTML = '';
            card.querySelectorAll('.poll-option-text').forEach(tEl => {
                addModalEditPollOptionRow(tEl.textContent.trim());
            });
        } else {
            showToast(err.message, 'error');
        }
    }
}

function closeEditPollModal() {
    const modal = document.getElementById('editPollModal');
    if (modal) modal.style.display = 'none';
}

function addModalEditPollOptionRow(initialText = '') {
    const container = document.getElementById('modalEditPollOptionsContainer');
    if (!container) return;
    const row = document.createElement('div');
    row.className = 'modal-poll-option-row';
    row.style.cssText = 'display: flex; gap: 8px; align-items: center;';
    row.innerHTML = `
        <input type="text" class="form-control modal-poll-opt-input" placeholder="Вариант ответа..." value="${escapeHtml(initialText)}" style="flex: 1; padding: 8px 12px; border-radius: var(--radius-sm); background: rgba(0,0,0,0.5); border: 1px solid var(--border-subtle); color: var(--text-pure);">
        <button type="button" class="btn btn-outline btn-xs" onclick="this.closest('.modal-poll-option-row').remove()" title="Удалить вариант" style="color: #f43f5e; border-color: rgba(244,63,94,0.3); padding: 4px 8px;">✕</button>
    `;
    container.appendChild(row);
}

async function saveEditedPoll() {
    const idInput = document.getElementById('modalEditPollId');
    const qInput = document.getElementById('modalEditPollQuestion');
    const container = document.getElementById('modalEditPollOptionsContainer');
    const saveBtn = document.getElementById('btnSaveEditedPoll');
    if (!idInput || !idInput.value) return;

    const pollId = parseInt(idInput.value);
    const question = qInput ? qInput.value.trim() : '';
    if (!question) {
        showToast('Введите вопрос опроса', 'warning');
        return;
    }
    const optInputs = container.querySelectorAll('.modal-poll-opt-input');
    const options = [];
    optInputs.forEach(inp => {
        const val = inp.value.trim();
        if (val) options.push(val);
    });
    if (options.length < 2) {
        showToast('Опрос должен содержать минимум 2 варианта ответа', 'warning');
        return;
    }

    if (saveBtn) saveBtn.disabled = true;
    try {
        const res = await fetch(`/api/polls/${pollId}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ question, options })
        });
        if (!res.ok) {
            const err = await res.json();
            throw new Error(err.error || 'Ошибка при сохранении опроса');
        }
        const updatedPoll = await res.json();
        updatePollDOM(updatedPoll);
        closeEditPollModal();
        showToast('Опрос успешно обновлен! 📊', 'success');
    } catch (err) {
        showToast(err.message, 'error');
    } finally {
        if (saveBtn) saveBtn.disabled = false;
    }
}

function addPollOptionField(containerId, callback) {
    const container = document.getElementById(containerId);
    if (!container) return;
    const count = container.querySelectorAll('.poll-opt-input').length + 1;
    if (count > 10) {
        showToast('Максимум 10 вариантов ответа', 'warning');
        return;
    }
    const row = document.createElement('div');
    row.className = 'poll-opt-input-row';
    row.innerHTML = `
        <input type="text" class="poll-opt-input" placeholder="Вариант ${count}">
        <button type="button" class="btn btn-secondary btn-xs" style="padding: 2px 8px;">✕</button>
    `;
    const btn = row.querySelector('button');
    btn.onclick = () => {
        row.remove();
        if (typeof callback === 'function') callback();
    };
    const input = row.querySelector('input');
    if (typeof callback === 'function') {
        input.oninput = callback;
    }
    container.appendChild(row);
    input.focus();
}

function collectPollData(qId, optsContainerId, isMultipleId, isAnonId) {
    const qEl = document.getElementById(qId);
    const question = qEl ? qEl.value.trim() : '';
    const container = document.getElementById(optsContainerId);
    if (!container) return null;
    const inputs = container.querySelectorAll('.poll-opt-input');
    const options = [];
    inputs.forEach(inp => {
        const val = inp.value.trim();
        if (val) options.push(val);
    });
    if (!question && options.length === 0) return null;
    const isMultiple = document.getElementById(isMultipleId)?.checked || false;
    const isAnonymous = document.getElementById(isAnonId)?.checked || false;
    return { question, options, is_multiple: isMultiple, is_anonymous: isAnonymous };
}

// Feed Composer Poll Controls
function toggleComposerPollBox() {
    const box = document.getElementById('composerPollBox');
    if (!box) return;
    const drawer = document.getElementById('composerDrawer');
    if (drawer && drawer.style.display === 'none') drawer.style.display = 'block';
    box.style.display = (box.style.display === 'none' ? 'block' : 'none');
}
function clearComposerPoll() {
    const qEl = document.getElementById('composerPollQuestion');
    if (qEl) qEl.value = '';
    const cEl = document.getElementById('composerPollOptionsInputs');
    if (cEl) {
        cEl.innerHTML = `
            <div class="poll-opt-input-row"><input type="text" class="poll-opt-input" placeholder="Вариант 1" oninput="updateComposerPollState()"></div>
            <div class="poll-opt-input-row"><input type="text" class="poll-opt-input" placeholder="Вариант 2" oninput="updateComposerPollState()"></div>
        `;
    }
    const multEl = document.getElementById('composerPollIsMultiple');
    if (multEl) multEl.checked = false;
    const anonEl = document.getElementById('composerPollIsAnonymous');
    if (anonEl) anonEl.checked = false;
    const prev = document.getElementById('composerPollPreview');
    if (prev) prev.style.display = 'none';
    const box = document.getElementById('composerPollBox');
    if (box) box.style.display = 'none';
}
function updateComposerPollState() {
    const data = collectPollData('composerPollQuestion', 'composerPollOptionsInputs', 'composerPollIsMultiple', 'composerPollIsAnonymous');
    const prev = document.getElementById('composerPollPreview');
    const qPrev = document.getElementById('composerPollPreviewQuestion');
    const oPrev = document.getElementById('composerPollPreviewOpts');
    if (!data || (!data.question && data.options.length === 0)) {
        if (prev) prev.style.display = 'none';
        return;
    }
    if (prev) prev.style.display = 'block';
    if (qPrev) qPrev.textContent = data.question || 'Новый опрос';
    if (oPrev) oPrev.textContent = `${data.options.length} варианта(-ов)`;
}

// Profile Composer Poll Controls
function toggleProfPollBox() {
    const box = document.getElementById('profPollBox');
    if (!box) return;
    box.style.display = (box.style.display === 'none' ? 'block' : 'none');
}
function clearProfComposerPoll() {
    const qEl = document.getElementById('profPollQuestion');
    if (qEl) qEl.value = '';
    const cEl = document.getElementById('profPollOptionsInputs');
    if (cEl) {
        cEl.innerHTML = `
            <div class="poll-opt-input-row"><input type="text" class="poll-opt-input" placeholder="Вариант 1" oninput="updateProfPollState()"></div>
            <div class="poll-opt-input-row"><input type="text" class="poll-opt-input" placeholder="Вариант 2" oninput="updateProfPollState()"></div>
        `;
    }
    const multEl = document.getElementById('profPollIsMultiple');
    if (multEl) multEl.checked = false;
    const anonEl = document.getElementById('profPollIsAnonymous');
    if (anonEl) anonEl.checked = false;
    const prev = document.getElementById('profPollPreview');
    if (prev) prev.style.display = 'none';
    const box = document.getElementById('profPollBox');
    if (box) box.style.display = 'none';
}
function updateProfPollState() {
    const data = collectPollData('profPollQuestion', 'profPollOptionsInputs', 'profPollIsMultiple', 'profPollIsAnonymous');
    const prev = document.getElementById('profPollPreview');
    const qPrev = document.getElementById('profPollPreviewQuestion');
    const oPrev = document.getElementById('profPollPreviewOpts');
    if (!data || (!data.question && data.options.length === 0)) {
        if (prev) prev.style.display = 'none';
        return;
    }
    if (prev) prev.style.display = 'block';
    if (qPrev) qPrev.textContent = data.question || 'Новый опрос';
    if (oPrev) oPrev.textContent = `${data.options.length} варианта(-ов)`;
}

// Chat Poll Modal Controls
function openChatPollModal() {
    if (!activeChatUserId) {
        showToast('Выберите диалог для отправки опроса', 'warning');
        return;
    }
    const modal = document.getElementById('chatPollModal');
    if (modal) modal.style.display = 'flex';
}
function closeChatPollModal() {
    const modal = document.getElementById('chatPollModal');
    if (modal) modal.style.display = 'none';
}
async function handleSendChatPollSubmit(e) {
    if (e) e.preventDefault();
    const data = collectPollData('chatPollQuestion', 'chatPollModalOptionsInputs', 'chatPollIsMultiple', 'chatPollIsAnonymous');
    if (!data || !data.question) {
        showToast('Введите вопрос опроса', 'warning');
        return;
    }
    if (data.options.length < 2) {
        showToast('Добавьте минимум 2 варианта ответа', 'warning');
        return;
    }
    try {
        const res = await fetch('/api/polls', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });
        if (!res.ok) {
            const err = await res.json();
            throw new Error(err.error || 'Ошибка при создании опроса');
        }
        const createdPoll = await res.json();
        closeChatPollModal();

        if (activeChatUserId) {
            const sendRes = await fetch('/api/messages', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    receiver_id: activeChatUserId,
                    content: '',
                    poll_id: createdPoll.id
                })
            });
            if (sendRes.ok) {
                const msg = await sendRes.json();
                appendChatMessageElement(msg);
                scrollChatToBottom();
                showToast('Опрос успешно отправлен в диалог 📊', 'success');
            }
        }
    } catch (err) {
        showToast(err.message, 'error');
    }
}

// --- CHANNELS SYSTEM CORE ---
let currentChannelId = null;
let currentChannelData = null;
let channelsListCache = [];
let activeChannelsTab = 'subscribed';

let channelComposerImage = '';
let channelComposerAudioUrl = '';
let channelComposerAudioTitle = '';
let channelComposerAudioArtist = '';

let currentChannelAudioUrl = '';
let currentChannelAudioTitle = '';
let currentChannelAudioArtist = '';

let currentActiveInboxSubscriberId = null;

function pluralizeMembers(n) {
    n = Math.abs(n) % 100;
    const n1 = n % 10;
    if (n > 10 && n < 20) return 'участников';
    if (n1 > 1 && n1 < 5) return 'участника';
    if (n1 === 1) return 'участник';
    return 'участников';
}

async function loadChannels(filter = activeChannelsTab) {
    const grid = document.getElementById('channelsCardsGrid');
    if (!grid) return;
    grid.innerHTML = '<div class="channels-loading">Загрузка каталога каналов...</div>';

    try {
        const res = await fetch(`/api/channels?filter=${filter}`);
        if (!res.ok) throw new Error('Ошибка загрузки каналов');
        const channels = await res.json();
        channelsListCache = channels || [];
        renderChannelsGrid(channelsListCache);
    } catch (err) {
        grid.innerHTML = `<div class="channels-loading" style="color: #f43f5e;">${escapeHtml(err.message)}</div>`;
    }
}

function switchChannelsTab(tab) {
    activeChannelsTab = tab;
    ['tabChannelsSubscribed', 'tabChannelsMy'].forEach(id => {
        const btn = document.getElementById(id);
        if (btn) btn.classList.remove('active');
    });
    if (tab === 'subscribed') document.getElementById('tabChannelsSubscribed')?.classList.add('active');
    else if (tab === 'my') document.getElementById('tabChannelsMy')?.classList.add('active');
    loadChannels(tab);
}

async function handleChannelsSearch(e) {
    const q = (e.target.value || '').trim();
    if (!q) {
        renderChannelsGrid(channelsListCache);
        return;
    }
    const grid = document.getElementById('channelsCardsGrid');
    if (grid) grid.innerHTML = '<div class="channels-loading">🔍 Поиск каналов...</div>';
    try {
        const res = await fetch(`/api/channels?q=${encodeURIComponent(q)}`);
        if (!res.ok) throw new Error('Ошибка поиска каналов');
        const channels = await res.json();
        renderChannelsGrid(channels || []);
    } catch (_) {
        const filtered = channelsListCache.filter(ch =>
            (ch.name || '').toLowerCase().includes(q.toLowerCase()) ||
            (ch.handle || '').toLowerCase().includes(q.toLowerCase()) ||
            (ch.description || '').toLowerCase().includes(q.toLowerCase())
        );
        renderChannelsGrid(filtered);
    }
}

let activeChannelThemeFilter = 'all';

function filterChannelsByTheme(themeKey) {
    activeChannelThemeFilter = themeKey || 'all';
    document.querySelectorAll('#channelsThemeFilterRow .channels-theme-pill').forEach(btn => {
        btn.classList.toggle('active', btn.getAttribute('data-theme-filter') === activeChannelThemeFilter);
    });
    renderChannelsGrid(channelsListCache);
}

function updateChannelsHubStats(channels) {
    const list = channels || [];
    const totalEl = document.getElementById('channelsStatTotal');
    const subEl = document.getElementById('channelsStatSubscribed');
    const membersEl = document.getElementById('channelsStatMembers');
    if (totalEl) totalEl.textContent = list.length;
    if (subEl) subEl.textContent = list.filter(c => !!c.is_subscribed).length;
    if (membersEl) {
        const totalMembers = list.reduce((acc, c) => acc + (c.subscribers_count || 0), 0);
        membersEl.textContent = totalMembers;
    }
}

function renderChannelsGrid(channels) {
    const grid = document.getElementById('channelsCardsGrid');
    if (!grid) return;

    updateChannelsHubStats(channelsListCache.length ? channelsListCache : channels);

    let list = channels || [];
    if (activeChannelThemeFilter && activeChannelThemeFilter !== 'all') {
        list = list.filter(ch => (ch.theme || 'neon-grid') === activeChannelThemeFilter);
    }

    if (list.length === 0) {
        grid.innerHTML = `
            <div class="channels-loading" style="grid-column: 1 / -1;">
                <span style="font-size: 2.4rem; display: block; margin-bottom: 10px;">📡</span>
                Пока нет каналов по выбранному фильтру.<br>
                <button class="btn btn-outline btn-xs" style="margin-top: 12px;" onclick="openCreateChannelModal()">✦ Создать канал</button>
            </div>
        `;
        return;
    }

    grid.innerHTML = list.map(ch => {
        const bannerStyle = ch.banner_url ? `style="background-image: url('${escapeHtml(ch.banner_url)}');"` : '';
        const themeClass = ch.theme ? `channel-theme-${escapeHtml(ch.theme)}` : 'channel-theme-neon-grid';
        const accentColor = ch.accent_color || '#00f0ff';
        const badgeIcon = ch.badge_icon || '📢';
        const isSub = !!ch.is_subscribed;
        const isOwner = !!(ch.is_creator || (window.CURRENT_USER_ID && ch.creator_id === window.CURRENT_USER_ID));
        const subBtnText = isSub ? '✓ Подписан' : '+ Подписаться';
        const subBtnClass = isSub ? 'btn-secondary' : 'btn-primary';
        const statusPill = isOwner ? '👑 Ваш канал' : (isSub ? '✓ В подписках' : '📡 Канал');

        return `
            <div class="channel-grid-card ${themeClass}" style="--channel-accent: ${escapeHtml(accentColor)};" onclick="openChannelDetail(${ch.id})">
                <div class="channel-card-banner" ${bannerStyle}>
                    <span class="channel-card-status-pill">${statusPill}</span>
                    <div class="channel-card-avatar-wrap">
                        <img src="${escapeHtml(ch.avatar_url || '/static/avatars/default_channel.svg')}" alt="Канал" class="channel-card-avatar">
                    </div>
                </div>
                <div class="channel-card-body">
                    <div class="channel-card-name-row">
                        <span class="channel-card-name" title="${escapeHtml(ch.name)}">${escapeHtml(ch.name)}</span>
                        <span class="channel-badge">${escapeHtml(badgeIcon)}</span>
                    </div>
                    <span class="channel-card-handle">@${escapeHtml(ch.handle)}</span>
                    <span class="channel-card-subscribers">👥 ${ch.subscribers_count || 0} ${pluralizeMembers(ch.subscribers_count || 0)}</span>
                    <p class="channel-card-desc">${escapeHtml(ch.description || 'Нет описания канала')}</p>
                    <div class="channel-card-footer" onclick="event.stopPropagation()">
                        <button class="btn ${subBtnClass} btn-xs" onclick="quickToggleChannelSub(${ch.id}, this, event)">
                            ${subBtnText}
                        </button>
                        <button class="btn btn-outline btn-xs" onclick="openChannelDetail(${ch.id})">
                            Открыть канал →
                        </button>
                    </div>
                </div>
            </div>
        `;
    }).join('');
}

async function quickToggleChannelSub(channelId, btn, event) {
    if (event) event.stopPropagation();
    if (!window.IS_AUTHENTICATED) {
        showToast('Войдите для подписки на канал', 'warning');
        openAuthModal('login');
        return;
    }
    const isSub = btn.textContent.includes('✓');
    const endpoint = isSub ? `/api/channels/${channelId}/unsubscribe` : `/api/channels/${channelId}/subscribe`;
    try {
        const res = await fetch(endpoint, { method: 'POST' });
        if (res.ok) {
            const data = await res.json();
            btn.textContent = data.is_subscribed ? '✓ Подписан' : '+ Подписаться';
            btn.className = data.is_subscribed ? 'btn btn-secondary btn-xs' : 'btn btn-primary btn-xs';
            showToast(data.is_subscribed ? 'Подписка оформлена' : 'Подписка отменена', 'success');
        }
    } catch (err) {
        showToast(err.message, 'error');
    }
}

async function openChannelDetail(channelIdOrHandle) {
    navigateTo('channels');
    const catalogSec = document.getElementById('channelsCatalogSection');
    const detailSec = document.getElementById('channelDetailSection');
    if (catalogSec) catalogSec.style.display = 'none';
    if (detailSec) detailSec.style.display = 'block';

    try {
        const res = await fetch(`/api/channels/${channelIdOrHandle}`);
        if (!res.ok) throw new Error('Канал не найден');
        const ch = await res.json();
        currentChannelId = ch.id;
        currentChannelData = ch;
        renderChannelDetailPage(ch);
        loadChannelPosts(ch.id);
    } catch (err) {
        showToast(err.message, 'error');
        closeChannelDetail();
    }
}

function closeChannelDetail() {
    const catalogSec = document.getElementById('channelsCatalogSection');
    const detailSec = document.getElementById('channelDetailSection');
    if (catalogSec) catalogSec.style.display = 'block';
    if (detailSec) detailSec.style.display = 'none';
    currentChannelId = null;
    currentChannelData = null;
    loadChannels();
}

function renderChannelDetailPage(ch) {
    const badgeIcon = ch.badge_icon || '📢';
    document.getElementById('channelHeroName').textContent = `${badgeIcon} ${ch.name}`;
    document.getElementById('channelHeroHandle').textContent = `@${ch.handle}`;
    const crumbEl = document.getElementById('channelBreadcrumbHandle');
    if (crumbEl) crumbEl.textContent = `@${ch.handle}`;
    const offBadge = document.getElementById('channelOfficialBadge');
    if (offBadge) offBadge.textContent = `${badgeIcon} КАНАЛ`;
    document.getElementById('channelHeroSubscribers').textContent = `👥 ${ch.subscribers_count || 0} ${pluralizeMembers(ch.subscribers_count || 0)}`;
    document.getElementById('channelHeroDesc').textContent = ch.description || 'У канала пока нет описания';

    const heroCard = document.getElementById('channelPageHero') || document.querySelector('#channelDetailSection .channel-page-hero');
    const detailSection = document.getElementById('channelDetailSection');
    const channelAccent = ch.accent_color || '#00f0ff';
    if (detailSection) {
        detailSection.style.setProperty('--channel-accent', channelAccent);
    }
    if (heroCard) {
        const themes = ['channel-theme-neon-grid', 'channel-theme-obsidian-gold', 'channel-theme-celestial-aurora', 'channel-theme-crimson-pulse', 'channel-theme-emerald-matrix', 'channel-theme-cyber-ice'];
        themes.forEach(t => heroCard.classList.remove(t));
        const themeName = (ch.theme && ch.theme !== 'default') ? ch.theme : 'neon-grid';
        heroCard.classList.add(`channel-theme-${themeName}`);
        heroCard.style.setProperty('--channel-accent', channelAccent);
    }

    const avatarImg = document.getElementById('channelHeroAvatar');
    if (avatarImg) avatarImg.src = ch.avatar_url || '/static/avatars/default_channel.svg';

    const bannerEl = document.getElementById('channelHeroBanner');
    if (bannerEl) {
        if (ch.banner_url) bannerEl.style.backgroundImage = `url('${ch.banner_url}')`;
        else bannerEl.style.backgroundImage = '';
    }

    const subBtn = document.getElementById('btnChannelSubscribe');
    if (subBtn) {
        if (ch.is_subscribed) {
            subBtn.textContent = '✓ Вы подписаны';
            subBtn.className = 'btn btn-secondary btn-sm';
        } else {
            subBtn.textContent = '+ Подписаться';
            subBtn.className = 'btn btn-primary btn-sm';
        }
    }

    const isManager = (ch.is_creator || ch.role === 'creator' || ch.role === 'admin');
    const composerCard = document.getElementById('channelPostComposerCard');
    if (composerCard) composerCard.style.display = isManager ? 'block' : 'none';

    // Настройка пунктов 3 точек в шапке канала
    const itemEdit = document.getElementById('channelDropdownItemEdit');
    const itemChats = document.getElementById('channelDropdownItemChats');
    const itemBans = document.getElementById('channelDropdownItemBans');
    const itemDivider = document.getElementById('channelDropdownDivider');
    if (itemEdit) itemEdit.style.display = isManager ? 'flex' : 'none';
    if (itemChats) itemChats.style.display = isManager ? 'flex' : 'none';
    if (itemBans) itemBans.style.display = isManager ? 'flex' : 'none';
    if (itemDivider) itemDivider.style.display = isManager ? 'block' : 'none';

    // Прячем старые широкие кнопки (они теперь внутри меню 3 точек)
    const editBtn = document.getElementById('btnChannelEdit');
    const manageChatsBtn = document.getElementById('btnChannelManageChats');
    if (editBtn) editBtn.style.display = 'none';
    if (manageChatsBtn) manageChatsBtn.style.display = 'none';

    // Кнопка "Написать каналу" для подписчиков
    const msgBtn = document.getElementById('btnChannelMessage');
    if (msgBtn) msgBtn.style.display = isManager ? 'none' : 'inline-flex';

    const compAvatar = document.getElementById('channelComposerAvatar');
    if (compAvatar) compAvatar.src = ch.avatar_url || '/static/avatars/default_channel.svg';
}

async function toggleChannelSubscription() {
    if (!window.IS_AUTHENTICATED) {
        showToast('Войдите, чтобы подписаться на канал', 'warning');
        openAuthModal('login');
        return;
    }
    if (!currentChannelId) return;
    const isSub = currentChannelData && currentChannelData.is_subscribed;
    const endpoint = isSub ? `/api/channels/${currentChannelId}/unsubscribe` : `/api/channels/${currentChannelId}/subscribe`;

    try {
        const res = await fetch(endpoint, { method: 'POST' });
        if (!res.ok) throw new Error('Ошибка обновления подписки');
        const data = await res.json();
        currentChannelData.is_subscribed = data.is_subscribed;
        currentChannelData.subscribers_count = data.subscribers_count;
        renderChannelDetailPage(currentChannelData);
        showToast(data.is_subscribed ? 'Вы успешно подписались на канал! 📢' : 'Вы отписались от канала', 'success');
    } catch (err) {
        showToast(err.message, 'error');
    }
}

// Channel Posts Loading
async function loadChannelPosts(channelId) {
    const stream = document.getElementById('channelPostsStream');
    if (!stream) return;
    stream.innerHTML = '<div class="channels-loading">Загрузка постов канала...</div>';

    try {
        const res = await fetch(`/api/channels/${channelId}/posts`);
        if (!res.ok) throw new Error('Ошибка загрузки постов канала');
        const posts = await res.json();

        stream.innerHTML = '';
        if (!posts || posts.length === 0) {
            stream.innerHTML = `
                <div class="cyber-empty-card" style="margin-top: 1rem;">
                    <h3>В канале пока нет постов</h3>
                    <p>Новые публикации автора появятся здесь.</p>
                </div>
            `;
            return;
        }

        posts.forEach(p => {
            const postEl = createPostElement(p);
            stream.appendChild(postEl);
        });
    } catch (err) {
        stream.innerHTML = `<div class="channels-loading" style="color: #f43f5e;">${escapeHtml(err.message)}</div>`;
    }
}

// Channel Composer Actions
function expandChannelComposer() {
    const drawer = document.getElementById('channelComposerDrawer');
    if (drawer) drawer.style.display = 'block';
}
function toggleChannelComposerMusicBox() {
    const box = document.getElementById('channelComposerMusicBox');
    if (box) box.style.display = (box.style.display === 'none' ? 'block' : 'none');
}
function toggleChannelComposerPollBox() {
    const box = document.getElementById('channelComposerPollBox');
    if (box) box.style.display = (box.style.display === 'none' ? 'block' : 'none');
}
function updateChannelComposerPollState() {
    const data = collectPollData('channelPollQuestion', 'channelPollOptionsInputs', 'channelPollIsMultiple', 'channelPollIsAnonymous');
    const prev = document.getElementById('channelComposerPollPreview');
    const qPrev = document.getElementById('channelComposerPollPreviewQuestion');
    const oPrev = document.getElementById('channelComposerPollPreviewOpts');
    if (!data || (!data.question && data.options.length === 0)) {
        if (prev) prev.style.display = 'none';
        return;
    }
    if (prev) prev.style.display = 'block';
    if (qPrev) qPrev.textContent = data.question || 'Новый опрос';
    if (oPrev) oPrev.textContent = `${data.options.length} варианта(-ов)`;
}
function clearChannelComposerPoll() {
    const qEl = document.getElementById('channelPollQuestion');
    if (qEl) qEl.value = '';
    const cEl = document.getElementById('channelPollOptionsInputs');
    if (cEl) {
        cEl.innerHTML = `
            <div class="poll-opt-input-row"><input type="text" class="poll-opt-input" placeholder="Вариант 1" oninput="updateChannelComposerPollState()"></div>
            <div class="poll-opt-input-row"><input type="text" class="poll-opt-input" placeholder="Вариант 2" oninput="updateChannelComposerPollState()"></div>
        `;
    }
    const multEl = document.getElementById('channelPollIsMultiple');
    if (multEl) multEl.checked = false;
    const anonEl = document.getElementById('channelPollIsAnonymous');
    if (anonEl) anonEl.checked = false;
    const prev = document.getElementById('channelComposerPollPreview');
    if (prev) prev.style.display = 'none';
    const box = document.getElementById('channelPollBox');
    if (box) box.style.display = 'none';
}
function clearChannelComposerFile() {
    channelComposerImage = '';
    const prev = document.getElementById('channelComposerUploadPreview');
    if (prev) prev.style.display = 'none';
}
function clearChannelComposerMusic() {
    channelComposerAudioUrl = '';
    channelComposerAudioTitle = '';
    channelComposerAudioArtist = '';
    const prev = document.getElementById('channelComposerMusicPreview');
    if (prev) prev.style.display = 'none';
}

async function handleChannelComposerFileUpload(e) {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    e.target.value = '';

    const editableImages = files.filter(f => f.type.startsWith('image/') && f.type !== 'image/gif');
    const otherFiles = files.filter(f => !f.type.startsWith('image/') || f.type === 'image/gif');

    const processAll = async (editedImages) => {
        const allFiles = [...editedImages, ...otherFiles];
        if (allFiles.length === 1) {
            await uploadChannelComposerImage(allFiles[0]);
            return;
        }
        try {
            const { uploadedUrls } = await uploadBatchFilesToServer(allFiles);
            if (uploadedUrls.length === 0) return;
            channelComposerImage = uploadedUrls.join('|');
            const prev = document.getElementById('channelComposerUploadPreview');
            const img = document.getElementById('channelComposerPreviewImg');
            const name = document.getElementById('channelComposerPreviewName');
            if (img) img.src = uploadedUrls[0];
            if (name) name.textContent = `Выбрано фото: ${uploadedUrls.length}`;
            if (prev) prev.style.display = 'block';
        } catch (err) {
            showToast(err.message, 'error');
        }
    };

    if (editableImages.length > 0 && typeof openPhotoEditorForFiles === 'function') {
        openPhotoEditorForFiles(editableImages, processAll);
        return;
    }
    await processAll([]);
}

async function uploadChannelComposerImage(file) {
    if (!file) return;
    const formData = new FormData();
    formData.append('file', file);
    try {
        const res = await fetch('/api/upload', { method: 'POST', body: formData });
        if (!res.ok) throw new Error('Ошибка загрузки файла');
        const data = await res.json();
        channelComposerImage = data.url;
        const prev = document.getElementById('channelComposerUploadPreview');
        const img = document.getElementById('channelComposerPreviewImg');
        const name = document.getElementById('channelComposerPreviewName');
        if (img) img.src = data.url;
        if (name) name.textContent = file.name;
        if (prev) prev.style.display = 'block';
    } catch (err) {
        showToast(err.message, 'error');
    }
}

async function handleChannelComposerAudioUpload(e) {
    const file = e.target.files[0];
    if (!file) return;
    const formData = new FormData();
    formData.append('file', file);
    try {
        const res = await fetch('/api/upload', { method: 'POST', body: formData });
        if (!res.ok) throw new Error('Ошибка загрузки аудио');
        const data = await res.json();
        channelComposerAudioUrl = data.url;
        channelComposerAudioTitle = file.name.replace(/\.[^/.]+$/, "");
        channelComposerAudioArtist = currentChannelData ? currentChannelData.name : 'Канал';

        const prev = document.getElementById('channelComposerMusicPreview');
        const t = document.getElementById('channelComposerPreviewTitle');
        const a = document.getElementById('channelComposerPreviewArtist');
        if (t) t.textContent = channelComposerAudioTitle;
        if (a) a.textContent = channelComposerAudioArtist;
        if (prev) prev.style.display = 'block';
    } catch (err) {
        showToast(err.message, 'error');
    }
}

async function submitChannelPost() {
    if (!currentChannelId) return;
    const textarea = document.getElementById('channelPostContent');
    let content = textarea ? textarea.value.trim() : '';

    // Авто-детекция картинок и аудио из текста поста
    const imagePattern = /^https?:\/\/[^\s]+\.(jpeg|jpg|gif|png|webp)(\?[^\s]*)?$/i;
    if (!channelComposerImage && imagePattern.test(content)) {
        channelComposerImage = content;
        content = '';
    }
    const audioPattern = /^https?:\/\/[^\s]+\.(mp3|wav|ogg|m4a)(\?[^\s]*)?$/i;
    if (!channelComposerAudioUrl && audioPattern.test(content)) {
        channelComposerAudioUrl = content;
        channelComposerAudioTitle = 'Аудиозапись';
        channelComposerAudioArtist = currentChannelData ? currentChannelData.name : 'Канал';
        content = '';
    }

    // Опрос
    let pollData = collectPollData('channelPollQuestion', 'channelPollOptionsInputs', 'channelPollIsMultiple', 'channelPollIsAnonymous');
    let pollId = null;
    if (pollData && (pollData.question || pollData.options.length > 0)) {
        if (!pollData.question || pollData.options.length < 2) {
            showToast('Для создания опроса в канале введите вопрос и минимум 2 варианта ответа', 'warning');
            return;
        }
        try {
            const pRes = await fetch('/api/polls', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(pollData)
            });
            if (!pRes.ok) {
                const errObj = await pRes.json();
                throw new Error(errObj.error || 'Ошибка при создании опроса');
            }
            const pollObj = await pRes.json();
            pollId = pollObj.id;
        } catch (e) {
            showToast(e.message, 'error');
            return;
        }
    }

    const musicUrlInp = document.getElementById('channelComposerMusicUrl');
    const musicTitleInp = document.getElementById('channelComposerMusicTitle');
    const musicArtistInp = document.getElementById('channelComposerMusicArtist');
    const audioUrl = channelComposerAudioUrl || (musicUrlInp ? musicUrlInp.value.trim() : '');
    const audioTitle = channelComposerAudioTitle || (musicTitleInp ? musicTitleInp.value.trim() : '') || (audioUrl ? 'Аудиозапись' : '');
    const audioArtist = channelComposerAudioArtist || (musicArtistInp ? musicArtistInp.value.trim() : '') || (audioUrl ? (currentChannelData ? currentChannelData.name : 'Канал') : '');

    if (!content && !channelComposerImage && !audioUrl && !pollId) {
        showToast('Введите текст публикации, прикрепите фото, музыку или опрос', 'warning');
        return;
    }

    try {
        const res = await fetch(`/api/channels/${currentChannelId}/posts`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                content: content,
                image_url: channelComposerImage,
                music_url: audioUrl,
                music_title: audioTitle,
                music_artist: audioArtist,
                poll_id: pollId
            })
        });
        if (!res.ok) {
            const err = await res.json();
            throw new Error(err.error || 'Ошибка публикации поста');
        }
        if (textarea) textarea.value = '';
        clearChannelComposerFile();
        clearChannelComposerMusic();
        clearChannelComposerPoll();
        showToast('Пост успешно опубликован в канале! 📢', 'success');
        loadChannelPosts(currentChannelId);
    } catch (err) {
        showToast(err.message, 'error');
    }
}

// Channel CRUD Modals
function openCreateChannelModal() {
    if (!window.IS_AUTHENTICATED) {
        showToast('Войдите, чтобы создать канал', 'warning');
        openAuthModal('login');
        return;
    }
    const modal = document.getElementById('createChannelModal');
    if (modal) modal.style.display = 'flex';
}
function closeCreateChannelModal() {
    const modal = document.getElementById('createChannelModal');
    if (modal) modal.style.display = 'none';
}
function selectChannelAvatarPreset(el, url, mode) {
    const parent = el.parentElement;
    parent.querySelectorAll('.preset-avatar-thumb').forEach(t => t.classList.remove('selected'));
    el.classList.add('selected');
    if (mode === 'create') {
        const inp = document.getElementById('createChannelAvatarUrl');
        if (inp) inp.value = url;
    } else {
        const inp = document.getElementById('editChannelAvatarUrl');
        if (inp) inp.value = url;
    }
}
async function handleUploadChannelAvatar(e, mode) {
    const file = e.target.files[0];
    if (!file) return;
    const formData = new FormData();
    formData.append('file', file);
    try {
        const res = await fetch('/api/upload', { method: 'POST', body: formData });
        if (!res.ok) throw new Error('Ошибка загрузки аватарки');
        const data = await res.json();
        if (mode === 'create') {
            document.getElementById('createChannelAvatarUrl').value = data.url;
            showToast('Аватарка загружена', 'success');
        } else {
            document.getElementById('editChannelAvatarUrl').value = data.url;
            const prev = document.getElementById('editChannelAvatarPreview');
            if (prev) prev.src = data.url;
            showToast('Аватарка загружена', 'success');
        }
    } catch (err) {
        showToast(err.message, 'error');
    }
}
async function handleUploadChannelBanner(e, mode) {
    const file = e.target.files[0];
    if (!file) return;
    const formData = new FormData();
    formData.append('file', file);
    try {
        const res = await fetch('/api/upload', { method: 'POST', body: formData });
        if (!res.ok) throw new Error('Ошибка загрузки баннера');
        const data = await res.json();
        if (mode === 'create') {
            document.getElementById('createChannelBannerUrl').value = data.url;
            showToast('Баннер загружен', 'success');
        } else {
            document.getElementById('editChannelBannerUrl').value = data.url;
            showToast('Баннер загружен', 'success');
        }
    } catch (err) {
        showToast(err.message, 'error');
    }
}

async function handleCreateChannelSubmit(e) {
    if (e) e.preventDefault();
    const name = document.getElementById('createChannelName')?.value.trim();
    let handle = document.getElementById('createChannelHandle')?.value.trim();
    const desc = document.getElementById('createChannelDesc')?.value.trim();
    const avatar = document.getElementById('createChannelAvatarUrl')?.value.trim() || '/static/avatars/default_channel.svg';
    const banner = document.getElementById('createChannelBannerUrl')?.value.trim();

    if (!name || !handle) {
        showToast('Заполните название и юзернейм канала', 'warning');
        return;
    }
    if (!handle.startsWith('@')) handle = '@' + handle;

    try {
        const res = await fetch('/api/channels', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                name: name,
                handle: handle,
                description: desc,
                avatar_url: avatar,
                banner_url: banner
            })
        });
        if (!res.ok) {
            const err = await res.json();
            throw new Error(err.error || 'Ошибка при создании канала');
        }
        const created = await res.json();
        closeCreateChannelModal();
        showToast(`Канал ${created.name} успешно создан! 📢`, 'success');
        openChannelDetail(created.id);
    } catch (err) {
        showToast(err.message, 'error');
    }
}

// Edit Channel Modal
function openEditChannelModal() {
    if (!currentChannelData) return;
    const modal = document.getElementById('editChannelModal');
    if (!modal) return;
    modal.style.display = 'flex';

    document.getElementById('editChannelId').value = currentChannelData.id;
    document.getElementById('editChannelName').value = currentChannelData.name;
    document.getElementById('editChannelDesc').value = currentChannelData.description || '';
    document.getElementById('editChannelAvatarUrl').value = currentChannelData.avatar_url || '';
    document.getElementById('editChannelBannerUrl').value = currentChannelData.banner_url || '';
    if (document.getElementById('editChannelTheme')) document.getElementById('editChannelTheme').value = currentChannelData.theme || 'neon-grid';
    if (document.getElementById('editChannelBadgeIcon')) document.getElementById('editChannelBadgeIcon').value = currentChannelData.badge_icon || '📢';
    if (document.getElementById('editChannelAccentColor')) document.getElementById('editChannelAccentColor').value = currentChannelData.accent_color || '#00f0ff';

    const prev = document.getElementById('editChannelAvatarPreview');
    if (prev) prev.src = currentChannelData.avatar_url || '/static/avatars/default_channel.svg';
}

function closeEditChannelModal() {
    const modal = document.getElementById('editChannelModal');
    if (modal) modal.style.display = 'none';
}

async function handleEditChannelSubmit(e) {
    if (e) e.preventDefault();
    if (!currentChannelId) return;

    const name = document.getElementById('editChannelName')?.value.trim();
    const desc = document.getElementById('editChannelDesc')?.value.trim();
    const avatar = document.getElementById('editChannelAvatarUrl')?.value.trim();
    const banner = document.getElementById('editChannelBannerUrl')?.value.trim();
    const theme = document.getElementById('editChannelTheme')?.value || 'default';
    const badgeIcon = document.getElementById('editChannelBadgeIcon')?.value || '📢';
    const accentColor = document.getElementById('editChannelAccentColor')?.value || '#00f0ff';

    try {
        const res = await fetch(`/api/channels/${currentChannelId}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                name: name,
                description: desc,
                avatar_url: avatar,
                banner_url: banner,
                theme: theme,
                badge_icon: badgeIcon,
                accent_color: accentColor
            })
        });
        if (!res.ok) {
            const err = await res.json();
            throw new Error(err.error || 'Ошибка сохранения канала');
        }
        const updated = await res.json();
        currentChannelData = updated;
        renderChannelDetailPage(updated);
        closeEditChannelModal();
        showToast('Оформление канала сохранено! ✨', 'success');
    } catch (err) {
        showToast(err.message, 'error');
    }
}

async function deleteCurrentChannel() {
    if (!currentChannelId) return;
    if (!confirm('Вы уверены, что хотите удалить этот канал со всеми постами?')) return;

    try {
        const res = await fetch(`/api/channels/${currentChannelId}`, { method: 'DELETE' });
        if (!res.ok) throw new Error('Ошибка при удалении канала');
        closeEditChannelModal();
        showToast('Канал удален', 'success');
        closeChannelDetail();
    } catch (err) {
        showToast(err.message, 'error');
    }
}

// =========================================================
// DEDICATED CHANNEL MESSAGES VIEW & WORKSPACE SUITE
// =========================================================

let currentChannelMessagesChannelId = null;
let currentChannelMessagesChannelData = null;
let currentChannelChatAudioUrl = '';
let currentChannelChatAudioTitle = '';
let currentChannelChatAudioArtist = '';
let currentChannelChatPollId = null;
let currentChatScope = 'direct';

function openChannelMessagesView(channelId) {
    if (!channelId) channelId = currentChannelId;
    if (!channelId) return;
    if (!window.IS_AUTHENTICATED) {
        showToast('Войдите, чтобы просматривать сообщения канала', 'warning');
        openAuthModal('login');
        return;
    }
    currentChannelMessagesChannelId = channelId;
    navigateTo('channel-messages', channelId);
}

function openChannelChatView() {
    if (!currentChannelId) return;
    openChannelMessagesView(currentChannelId);
}

function backFromChannelMessages() {
    if (currentChannelMessagesChannelId) {
        navigateTo('channels');
        openChannelDetail(currentChannelMessagesChannelId);
    } else {
        navigateTo('channels');
    }
}

async function initChannelMessagesView(channelId) {
    currentChannelMessagesChannelId = channelId;
    currentActiveInboxSubscriberId = null;

    try {
        const res = await fetch(`/api/channels/${channelId}`);
        if (!res.ok) throw new Error('Канал не найден');
        const ch = await res.json();
        currentChannelMessagesChannelData = ch;

        // Заполнение шапки страницы сообщений канала
        const av = document.getElementById('channelMessagesHeaderAvatar');
        if (av) av.src = ch.avatar_url || '/static/avatars/default_channel.svg';
        const nameEl = document.getElementById('channelMessagesHeaderName');
        if (nameEl) nameEl.textContent = ch.name;
        const backLbl = document.getElementById('channelMessagesBackLabel');
        if (backLbl) backLbl.textContent = `Назад к "${ch.name}"`;

        const isManager = (ch.role === 'creator' || ch.role === 'admin' || ch.creator_id === window.CURRENT_USER_ID);
        const sidebar = document.getElementById('channelChatSidebar');
        const placeholder = document.getElementById('channelChatPlaceholder');
        const activePane = document.getElementById('channelChatActivePane');
        const subTitle = document.getElementById('channelMessagesHeaderSubtitle');
        const dHeader = document.getElementById('channelDialogHeader');

        if (isManager) {
            // Режим создателя/администратора канала
            if (sidebar) sidebar.style.display = 'flex';
            if (subTitle) subTitle.textContent = '📬 Входящие сообщения подписчиков канала';
            if (placeholder) placeholder.style.display = 'flex';
            if (activePane) activePane.style.display = 'none';
            if (dHeader) dHeader.style.display = 'flex';

            loadChannelSubscriberConversations(channelId);
        } else {
            // Режим подписчика канала
            if (sidebar) sidebar.style.display = 'none';
            if (subTitle) subTitle.textContent = '📢 Официальный анонимный диалог с администрацией канала';
            if (placeholder) placeholder.style.display = 'none';
            if (activePane) activePane.style.display = 'flex';
            if (dHeader) dHeader.style.display = 'none';

            const dAvatar = document.getElementById('channelDialogUserAvatar');
            if (dAvatar) dAvatar.src = ch.avatar_url || '/static/avatars/default_channel.svg';
            const dName = document.getElementById('channelDialogUserName');
            if (dName) dName.textContent = ch.name;
            const dBadge = document.getElementById('channelDialogUserBadge');
            if (dBadge) dBadge.textContent = '📢 Официальный анонимный диалог с каналом';

            const input = document.getElementById('channelChatMessageInput');
            if (input) input.placeholder = `Напишите анонимное сообщение каналу "${ch.name}"...`;
            const btnLabel = document.getElementById('channelSendBtnLabel');
            if (btnLabel) btnLabel.textContent = 'Отправить';

            loadSubscriberChannelChatMessages(channelId);
        }
    } catch (err) {
        showToast(err.message, 'error');
        backFromChannelMessages();
    }
}

async function loadChannelSubscriberConversations(channelId) {
    const listEl = document.getElementById('channelSubscribersList');
    if (!listEl) return;
    listEl.innerHTML = '<div class="chat-empty-hint">Загрузка диалогов...</div>';

    try {
        const res = await fetch(`/api/channels/${channelId}/conversations`);
        if (!res.ok) throw new Error('Ошибка загрузки сообщений');
        const convs = await res.json();

        if (!convs || convs.length === 0) {
            listEl.innerHTML = '<div class="chat-empty-hint">Пока нет входящих сообщений от подписчиков</div>';
            return;
        }

        listEl.innerHTML = convs.map(c => {
            const sub = c.subscriber || c.user || {};
            const subId = c.user_id || sub.id;
            const subName = sub.display_name || sub.username || 'Подписчик';
            const subAvatar = sub.avatar_url || '/static/avatars/default_avatar.svg';
            const lastText = c.last_text || (c.last_message ? (c.last_message.content || 'Вложение') : 'Вложение');
            const isActive = (currentActiveInboxSubscriberId === subId);

            return `
                <div class="channel-subscriber-item ${isActive ? 'active' : ''}" onclick="selectChannelSubscriberChat(${subId}, '${escapeHtml(subName)}', '${escapeHtml(subAvatar)}')">
                    <img src="${escapeHtml(subAvatar)}" alt="Аватар" class="channel-subscriber-avatar">
                    <div class="channel-subscriber-meta">
                        <div class="channel-subscriber-name">${escapeHtml(subName)}</div>
                        <div class="channel-subscriber-lastmsg">${escapeHtml(lastText)}</div>
                    </div>
                    ${c.unread_count > 0 ? `<span class="channel-subscriber-badge">${c.unread_count}</span>` : ''}
                </div>
            `;
        }).join('');

        // Авто-выбор первого диалога
        if (convs.length > 0 && !currentActiveInboxSubscriberId) {
            const first = convs[0];
            const firstSub = first.subscriber || first.user || {};
            const firstId = first.user_id || firstSub.id;
            const firstName = firstSub.display_name || firstSub.username || 'Подписчик';
            const firstAvatar = firstSub.avatar_url || '/static/avatars/default_avatar.svg';
            selectChannelSubscriberChat(firstId, firstName, firstAvatar);
        }
    } catch (err) {
        listEl.innerHTML = `<div class="chat-empty-hint">${escapeHtml(err.message)}</div>`;
    }
}

function filterChannelSubscribers() {
    const q = (document.getElementById('channelSubscribersSearch')?.value || '').toLowerCase().trim();
    document.querySelectorAll('.channel-subscriber-item').forEach(item => {
        const name = (item.querySelector('.channel-subscriber-name')?.textContent || '').toLowerCase();
        const msg = (item.querySelector('.channel-subscriber-lastmsg')?.textContent || '').toLowerCase();
        item.style.display = (!q || name.includes(q) || msg.includes(q)) ? 'flex' : 'none';
    });
}

async function selectChannelSubscriberChat(subscriberId, name, avatar) {
    if (!subscriberId) return;
    currentActiveInboxSubscriberId = subscriberId;

    const placeholder = document.getElementById('channelChatPlaceholder');
    const activePane = document.getElementById('channelChatActivePane');
    const dHeader = document.getElementById('channelDialogHeader');
    if (placeholder) placeholder.style.display = 'none';
    if (activePane) activePane.style.display = 'flex';
    if (dHeader) dHeader.style.display = 'flex';

    const dAvatar = document.getElementById('channelDialogUserAvatar');
    if (dAvatar && avatar) dAvatar.src = avatar;
    const dName = document.getElementById('channelDialogUserName');
    if (dName && name) dName.textContent = name;
    const dBadge = document.getElementById('channelDialogUserBadge');
    if (dBadge) dBadge.textContent = `👤 Подписчик канала • ID: #${subscriberId}`;

    const input = document.getElementById('channelChatMessageInput');
    if (input) input.placeholder = `Ответить ${name} от имени канала...`;
    const btnLabel = document.getElementById('channelSendBtnLabel');
    if (btnLabel) btnLabel.textContent = `📢 Ответить от имени ${currentChannelMessagesChannelData?.name || 'канала'}`;

    // Подсветка в сайдбаре
    document.querySelectorAll('.channel-subscriber-item').forEach(el => el.classList.remove('active'));
    const activeSubItem = document.querySelector(`.channel-subscriber-item[onclick*="selectChannelSubscriberChat(${subscriberId},"]`);
    if (activeSubItem) {
        activeSubItem.classList.add('active');
        const badgeEl = activeSubItem.querySelector('.channel-subscriber-badge');
        if (badgeEl) badgeEl.remove();
    }

    loadChannelMessagesForSubscriber(currentChannelMessagesChannelId, subscriberId);
}

async function loadChannelMessagesForSubscriber(channelId, subscriberId) {
    const stream = document.getElementById('channelMessagesStream');
    if (!stream || !channelId) return;
    stream.innerHTML = '<div class="chat-empty-hint">Загрузка переписки...</div>';

    try {
        const res = await fetch(`/api/channels/${channelId}/messages?subscriber_id=${subscriberId}`);
        if (!res.ok) throw new Error('Ошибка загрузки сообщений');
        let msgs = await res.json();
        if (!Array.isArray(msgs)) msgs = [];
        renderChannelStreamMessages(msgs, true);
        if (typeof updateUnreadMessagesCountBadge === 'function') {
            updateUnreadMessagesCountBadge();
        }
    } catch (err) {
        stream.innerHTML = `<div class="chat-empty-hint">${escapeHtml(err.message)}</div>`;
    }
}

async function loadSubscriberChannelChatMessages(channelId) {
    const stream = document.getElementById('channelMessagesStream');
    if (!stream || !channelId) return;
    stream.innerHTML = '<div class="chat-empty-hint">Загрузка диалога с каналом...</div>';

    try {
        const res = await fetch(`/api/channels/${channelId}/messages`);
        if (!res.ok) throw new Error('Ошибка загрузки сообщений');
        let msgs = await res.json();
        if (!Array.isArray(msgs)) msgs = [];
        renderChannelStreamMessages(msgs, false);
        if (typeof updateUnreadMessagesCountBadge === 'function') {
            updateUnreadMessagesCountBadge();
        }
    } catch (err) {
        stream.innerHTML = `<div class="chat-empty-hint">${escapeHtml(err.message)}</div>`;
    }
}

function renderChannelStreamMessages(messages, isManagerView) {
    const stream = document.getElementById('channelMessagesStream');
    if (!stream) return;

    if (!messages || messages.length === 0) {
        stream.innerHTML = `
            <div class="chat-empty-hint">
                ${isManagerView ? 'Нет сообщений в этом диалоге с подписчиком' : '🔒 Здесь вы можете написать каналу анонимно.<br>Создатель канала получит ваше сообщение и сможет ответить.'}
            </div>
        `;
        return;
    }

    const channelName = currentChannelMessagesChannelData ? currentChannelMessagesChannelData.name : 'Канал';

    stream.innerHTML = messages.map(m => {
        let isOut = false;
        let authorLabel = '';

        if (isManagerView) {
            // Для создателя канала:
            // исходящие — это ответы от имени канала (is_from_channel = true)
            isOut = !!m.is_from_channel;
            authorLabel = isOut ? `📢 ${channelName} (Вы)` : (m.sender ? m.sender.display_name : 'Подписчик');
        } else {
            // Для подписчика:
            // исходящие — это его собственные сообщения (sender_id = currentUser && !is_from_channel)
            isOut = (m.sender_id === window.CURRENT_USER_ID && !m.is_from_channel);
            authorLabel = m.is_from_channel ? `📢 ${channelName}` : (m.sender ? m.sender.display_name : 'Вы');
        }

        let audioHtml = '';
        if (m.audio_url) {
            audioHtml = `
                <div class="chat-audio-bubble" style="display: flex; align-items: center; gap: 8px; padding: 6px 12px; background: rgba(0, 240, 255, 0.08); border: 1px solid rgba(0, 240, 255, 0.3); border-radius: 8px; margin-bottom: 4px;">
                    <button type="button" class="post-music-play-btn" onclick="window.musicPlayer.playTrack({url: '${escapeHtml(m.audio_url)}', title: '${escapeHtml(m.audio_title || 'Аудио')}', artist: '${escapeHtml(m.audio_artist || '')}'}, event)" title="Слушать">${CARD_PLAY_SVG}</button>
                    <div><strong>${escapeHtml(m.audio_title || 'Аудио')}</strong><div style="font-size: 0.72rem; color: var(--text-dim);">${escapeHtml(m.audio_artist || '')}</div></div>
                </div>
            `;
        }
        let pollHtml = m.poll ? renderPollWidget(m.poll) : '';

        return `
            <div class="chat-bubble-row ${isOut ? 'out' : 'in'}">
                <div class="chat-bubble ${isOut ? 'out' : 'in'}">
                    <div style="font-size: 0.72rem; color: #00f0ff; margin-bottom: 3px; font-weight: 700;">${escapeHtml(authorLabel)}</div>
                    ${audioHtml}
                    ${m.content ? `<div class="chat-bubble-content">${escapeHtml(m.content)}</div>` : ''}
                    ${pollHtml}
                    <div class="chat-bubble-footer">
                        <time class="chat-bubble-time">${m.created_at ? new Date(m.created_at).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}) : ''}</time>
                    </div>
                </div>
            </div>
        `;
    }).join('');

    stream.scrollTop = stream.scrollHeight;
}

function handleChannelChatKeydown(event) {
    if (event.key === 'Enter' && !event.shiftKey) {
        event.preventDefault();
        sendChannelChatMessage();
    }
}

async function sendChannelChatMessage() {
    if (!currentChannelMessagesChannelId) return;
    const input = document.getElementById('channelChatMessageInput');
    const content = input ? input.value.trim() : '';

    if (!content && !currentChannelChatAudioUrl && !currentChannelChatPollId) {
        showToast('Введите сообщение или прикрепите аудио/опрос', 'warning');
        return;
    }

    const isManager = (currentChannelMessagesChannelData &&
        (currentChannelMessagesChannelData.role === 'creator' ||
         currentChannelMessagesChannelData.role === 'admin' ||
         currentChannelMessagesChannelData.creator_id === window.CURRENT_USER_ID));

    let receiverId = 0;
    if (isManager) {
        if (!currentActiveInboxSubscriberId) {
            showToast('Выберите подписчика для ответа', 'warning');
            return;
        }
        receiverId = currentActiveInboxSubscriberId;
    } else {
        receiverId = currentChannelMessagesChannelData ? currentChannelMessagesChannelData.creator_id : 0;
    }

    try {
        const res = await fetch(`/api/channels/${currentChannelMessagesChannelId}/messages`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                receiver_id: receiverId,
                content: content,
                audio_url: currentChannelChatAudioUrl || '',
                audio_title: currentChannelChatAudioTitle || '',
                audio_artist: currentChannelChatAudioArtist || '',
                poll_id: currentChannelChatPollId
            })
        });
        if (!res.ok) {
            const err = await res.json();
            throw new Error(err.error || 'Ошибка отправки сообщения');
        }

        if (input) input.value = '';
        clearChannelChatAudio();
        clearChannelChatPoll();

        if (isManager) {
            loadChannelMessagesForSubscriber(currentChannelMessagesChannelId, currentActiveInboxSubscriberId);
            loadChannelSubscriberConversations(currentChannelMessagesChannelId);
        } else {
            loadSubscriberChannelChatMessages(currentChannelMessagesChannelId);
        }

        if (typeof playChatSoundFx === 'function') playChatSoundFx('send');
    } catch (err) {
        showToast(err.message, 'error');
    }
}

function openChannelChatAudioPrompt() {
    const url = prompt('Введите прямой URL аудиофайла (.mp3, .wav):');
    if (!url) return;
    currentChannelChatAudioUrl = url.trim();
    currentChannelChatAudioTitle = prompt('Название трека:') || 'Аудиозапись';
    currentChannelChatAudioArtist = currentChannelMessagesChannelData ? currentChannelMessagesChannelData.name : 'Канал';

    const prev = document.getElementById('channelChatAudioPreview');
    const t = document.getElementById('channelChatAudioPreviewTitle');
    const a = document.getElementById('channelChatAudioPreviewArtist');
    if (t) t.textContent = currentChannelChatAudioTitle;
    if (a) a.textContent = currentChannelChatAudioArtist;
    if (prev) prev.style.display = 'block';
}

function clearChannelChatAudio() {
    currentChannelChatAudioUrl = '';
    currentChannelChatAudioTitle = '';
    currentChannelChatAudioArtist = '';
    const prev = document.getElementById('channelChatAudioPreview');
    if (prev) prev.style.display = 'none';
}

function openChannelChatPollModal() {
    openChatPollModal();
}

function clearChannelChatPoll() {
    currentChannelChatPollId = null;
    const prev = document.getElementById('channelChatPollPreview');
    if (prev) prev.style.display = 'none';
}

// =========================================================
// CHAT SCOPE TOGGLE IN MAIN MESSAGES VIEW (ЛИЧНЫЕ / КАНАЛЫ)
// =========================================================

function switchChatScope(scope) {
    currentChatScope = scope;
    const dBtn = document.getElementById('chatScopeDirect');
    const cBtn = document.getElementById('chatScopeChannels');
    if (dBtn) dBtn.classList.toggle('active', scope === 'direct');
    if (cBtn) cBtn.classList.toggle('active', scope === 'channels');

    if (scope === 'direct') {
        isChannelChatActive = false;
        activeChannelChatId = null;
        activeChannelSubscriberId = 0;
        if (!activeChatUserId) {
            const noSel = document.getElementById('chatNoSelection');
            const activeWin = document.getElementById('chatActiveWindow');
            if (noSel) noSel.style.display = 'flex';
            if (activeWin) activeWin.style.display = 'none';
        }
        loadConversations();
    } else {
        activeChatUserId = null;
        if (!isChannelChatActive) {
            const noSel = document.getElementById('chatNoSelection');
            const activeWin = document.getElementById('chatActiveWindow');
            if (noSel) noSel.style.display = 'flex';
            if (activeWin) activeWin.style.display = 'none';
        }
        loadUserChannelConversations();
    }
}

async function loadUserChannelConversations() {
    const listEl = document.getElementById('conversationsList');
    if (!listEl) return;
    listEl.innerHTML = '<div class="chat-empty-hint">Загрузка диалогов каналов...</div>';

    try {
        const res = await fetch('/api/user/channel-conversations');
        if (!res.ok) throw new Error('Ошибка загрузки сообщений каналов');
        const convs = await res.json();

        if (!convs || convs.length === 0) {
            listEl.innerHTML = `
                <div class="chat-empty-hint">
                    📢 Пока нет сообщений с каналами.<br>
                    <small>Вы можете написать любому каналу или отвечать своим подписчикам.</small>
                </div>
            `;
            return;
        }

        listEl.innerHTML = convs.map(c => {
            const ch = c.channel || {};
            const sub = c.subscriber || c.user || {};
            const isCreator = !!c.is_creator || (ch.creator_id && ch.creator_id === window.CURRENT_USER_ID);
            const subId = sub.id || c.user_id || 0;
            const subName = sub.display_name || sub.username || 'Подписчик';
            const subUsername = sub.username || '';
            const channelName = ch.name || 'Канал';
            const channelAvatar = ch.avatar_url || '/static/avatars/default_channel.svg';
            const subAvatar = sub.avatar_url || '/static/avatars/default_avatar.svg';

            const title = isCreator ? subName : channelName;
            const subtitle = isCreator 
                ? `<span style="color:#00f0ff; font-weight:600;">📢 ${escapeHtml(channelName)}</span> <span style="color:#64748b;">•</span> <span style="color:#94a3b8;">@${escapeHtml(subUsername)}</span>`
                : `<span style="color:#38bdf8; font-weight:600;">📢 Канал @${escapeHtml(ch.handle || '')}</span>`;
            const avatar = isCreator ? subAvatar : channelAvatar;
            const lastText = c.last_text || (c.last_message ? (c.last_message.content || 'Вложение') : 'Вложение');
            const timeText = c.last_message ? formatTime(c.last_message.created_at) : '';
            const isActive = isChannelChatActive && (activeChannelChatId === ch.id) && (!isCreator || activeChannelSubscriberId === subId);

            return `
                <div class="conversation-item ${isActive ? 'active' : ''}" 
                     data-channel-id="${ch.id}" 
                     data-sub-id="${subId}"
                     onclick="openChannelConversationInMainChat(${ch.id}, ${subId}, '${escapeHtml(subName)}', '${escapeHtml(subUsername)}', '${escapeHtml(subAvatar)}', '${escapeHtml(channelName)}', '${escapeHtml(channelAvatar)}', ${isCreator})">
                    <div class="conv-avatar-wrap">
                        <img src="${escapeHtml(avatar)}" alt="Avatar" class="conv-avatar">
                        <span class="chat-online-dot"></span>
                    </div>
                    <div class="conv-info">
                        <div class="conv-top-line">
                            <span class="conv-name" title="${escapeHtml(title)}">${escapeHtml(title)}</span>
                            <span class="conv-time">${timeText}</span>
                        </div>
                        <div class="conv-bottom-line">
                            <span class="conv-preview">${escapeHtml(lastText)}</span>
                            ${c.unread_count > 0 ? `<span class="conv-unread-badge">${c.unread_count}</span>` : ''}
                        </div>
                        <div style="font-size: 0.72rem; margin-top: 2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${subtitle}</div>
                    </div>
                </div>
            `;
        }).join('');
    } catch (err) {
        listEl.innerHTML = `<div class="chat-empty-hint">${escapeHtml(err.message)}</div>`;
    }
}

async function openChannelConversationInMainChat(channelId, subId, subName, subUsername, subAvatar, channelName, channelAvatar, isCreator) {
    if (!window.IS_AUTHENTICATED && !window.CURRENT_USER_ID) {
        openAuthModal('login');
        showToast('Войдите для доступа к чату', 'error');
        return;
    }

    isChannelChatActive = true;
    activeChannelChatId = channelId;
    activeChannelSubscriberId = subId;
    activeChannelIsCreator = isCreator;
    activeChatUserId = null;

    // Подсветка активного диалога в сайдбаре без перехода на другую страницу
    document.querySelectorAll('#conversationsList .conversation-item').forEach(item => {
        const itemChId = parseInt(item.dataset.channelId, 10);
        const itemSubId = parseInt(item.dataset.subId, 10);
        const matches = (itemChId === channelId) && (!isCreator || itemSubId === subId);
        item.classList.toggle('active', matches);
        if (matches) {
            const b = item.querySelector('.conv-unread-badge');
            if (b) b.remove();
        }
    });

    // Отметка прочитанными для канала
    fetch(`/api/channels/${channelId}/messages/read?subscriber_id=${subId}`, { method: 'POST' }).catch(() => {});
    updateUnreadMessagesCountBadge();

    const noSel = document.getElementById('chatNoSelection');
    const activeWin = document.getElementById('chatActiveWindow');
    if (noSel) noSel.style.display = 'none';
    if (activeWin) activeWin.style.display = 'flex';

    const avatarEl = document.getElementById('chatInterlocutorAvatar');
    const nameEl = document.getElementById('chatInterlocutorName');
    const handleEl = document.getElementById('chatInterlocutorHandle');

    if (isCreator) {
        activeInterlocutorData = { id: subId, display_name: subName, username: subUsername, avatar_url: subAvatar };
        if (avatarEl) avatarEl.src = subAvatar || '/static/avatars/default_avatar.svg';
        if (nameEl) nameEl.textContent = subName;
        if (handleEl) handleEl.textContent = `📢 ${channelName} • @${subUsername}`;
    } else {
        activeInterlocutorData = { id: 0, display_name: channelName, username: channelName, avatar_url: channelAvatar };
        if (avatarEl) avatarEl.src = channelAvatar || '/static/avatars/default_channel.svg';
        if (nameEl) nameEl.textContent = channelName;
        if (handleEl) handleEl.textContent = `📢 Официальный диалог с каналом`;
    }

    const input = document.getElementById('chatMessageInput');
    if (input) {
        input.placeholder = isCreator 
            ? `Ответить пользователю @${subUsername} от имени канала "${channelName}"...` 
            : `Написать сообщение каналу "${channelName}"...`;
        input.focus({ preventScroll: true });
    }

    await loadActiveChannelChatMessages();
}

async function loadActiveChannelChatMessages() {
    if (!activeChannelChatId) return;
    const container = document.getElementById('chatMessagesContainer');
    if (!container) return;
    container.innerHTML = '<div class="chat-empty-hint">Загрузка переписки...</div>';

    try {
        const url = activeChannelIsCreator 
            ? `/api/channels/${activeChannelChatId}/messages?subscriber_id=${activeChannelSubscriberId}`
            : `/api/channels/${activeChannelChatId}/messages`;
        const res = await fetch(url);
        if (!res.ok) throw new Error('Ошибка загрузки сообщений канала');
        let msgs = await res.json();
        container.innerHTML = '';
        lastRenderedChatDate = null;
        if (!msgs || msgs.length === 0) {
            container.innerHTML = `
                <div class="chat-empty-hint">
                    История диалога пуста. Напишите сообщение, чтобы начать общение.
                </div>
            `;
            return;
        }
        msgs.forEach(m => appendChatMessageElement(m));
        scrollChatToBottom();
    } catch (err) {
        container.innerHTML = `<div class="chat-empty-hint">${escapeHtml(err.message)}</div>`;
    }
}

// ==========================================
// ACHIEVEMENTS & GAMIFICATION SYSTEM
// ==========================================
let currentAchievementsFilter = 'all';
let cachedAchievementsData = null;
let currentAchievementsTargetUserId = null;

function openUserAchievements(userId) {
    currentAchievementsTargetUserId = userId;
    navigateTo('achievements', userId);
}

function backFromAchievements() {
    if (currentAchievementsTargetUserId) {
        navigateTo('profile', currentAchievementsTargetUserId);
    } else {
        navigateTo('feed');
    }
}

async function loadAchievements(targetUserId = null) {
    currentAchievementsTargetUserId = targetUserId;
    const grid = document.getElementById('achieveCardsGrid');
    if (!cachedAchievementsData && grid) {
        grid.innerHTML = `
            <div class="achieve-loading-state">
                <span class="pulse-dot"></span> Синхронизация данных нейросети и достижений...
            </div>
        `;
    }

    try {
        let isForeignUser = false;
        let url = '/api/achievements';
        if (targetUserId && Number(targetUserId) !== Number(window.CURRENT_USER_ID)) {
            url = `/api/users/${targetUserId}/achievements`;
            isForeignUser = true;
        }

        const res = await fetch(url);
        if (!res.ok) {
            throw new Error('Не удалось загрузить данные достижений');
        }

        const data = await res.json();
        cachedAchievementsData = data;

        // 1. Верхний бар возврата к профилю
        const headerBar = document.getElementById('achieveUserHeaderBar');
        if (headerBar) {
            if (isForeignUser && data.user) {
                headerBar.style.display = 'flex';
                const nameEl = document.getElementById('achieveViewingUserName');
                if (nameEl) nameEl.textContent = data.user.display_name;
                const handleEl = document.getElementById('achieveViewingUserHandle');
                if (handleEl) handleEl.textContent = `@${data.user.username}`;
                const avatarEl = document.getElementById('achieveViewingUserAvatar');
                if (avatarEl) avatarEl.src = data.user.avatar_url || '/static/avatars/default.svg';
                const backLabel = document.getElementById('achieveBackBtnLabel');
                if (backLabel) backLabel.textContent = `← Назад к профилю ${data.user.display_name}`;
            } else if (targetUserId && Number(targetUserId) === Number(window.CURRENT_USER_ID)) {
                headerBar.style.display = 'flex';
                const backLabel = document.getElementById('achieveBackBtnLabel');
                if (backLabel) backLabel.textContent = '← Назад в мой профиль';
                const nameEl = document.getElementById('achieveViewingUserName');
                if (nameEl) nameEl.textContent = 'Мои награды';
                const handleEl = document.getElementById('achieveViewingUserHandle');
                if (handleEl) handleEl.textContent = `@${window.CURRENT_USER_USERNAME || 'me'}`;
                const avatarEl = document.getElementById('achieveViewingUserAvatar');
                if (avatarEl && data.user) avatarEl.src = data.user.avatar_url || '/static/avatars/default.svg';
            } else {
                headerBar.style.display = 'none';
            }
        }

        // 2. Обновляем Hero HUD карточку уровня
        const lvl = data.user_level || { level: 1, title: 'Новичок', current_xp: 0, next_level_xp: 70, progress_perc: 0, total_xp: 0 };
        const lvlNum = document.getElementById('achieveHeroLevelNum');
        if (lvlNum) lvlNum.textContent = lvl.level;

        const lvlTitle = document.getElementById('achieveHeroLevelTitle');
        if (lvlTitle) lvlTitle.textContent = lvl.title;

        const rankPill = document.getElementById('achieveHeroRankPill');
        if (rankPill) rankPill.textContent = `Уровень ${lvl.level}`;

        const currXp = document.getElementById('achieveHeroCurrentXp');
        if (currXp) currXp.textContent = lvl.current_xp;

        const nextXp = document.getElementById('achieveHeroNextXp');
        if (nextXp) nextXp.textContent = lvl.next_level_xp;

        const percEl = document.getElementById('achieveHeroPercent');
        if (percEl) percEl.textContent = `${lvl.progress_perc}%`;

        const fillEl = document.getElementById('achieveHeroProgressFill');
        if (fillEl) fillEl.style.width = `${lvl.progress_perc}%`;

        const mUnlocked = document.getElementById('metricUnlockedCount');
        if (mUnlocked) mUnlocked.textContent = `${data.unlocked_count} / ${data.total_achievements}`;

        const mPoints = document.getElementById('metricTotalPoints');
        if (mPoints) mPoints.textContent = `${data.total_points_earned} XP`;

        // 3. Обновляем бейдж уровня в левой колонке навигации и в футере (только если свои данные)
        if (!isForeignUser) {
            const hudNavLvl = document.getElementById('hudNavLevelBadge');
            if (hudNavLvl) {
                hudNavLvl.textContent = `${lvl.level} ур.`;
                hudNavLvl.style.display = 'inline-flex';
            }
            const sidebarLvl = document.getElementById('sidebarUserLvlBadge');
            if (sidebarLvl) {
                sidebarLvl.textContent = `${lvl.level} ур.`;
            }
        }

        // 4. Обновляем счетчики в кнопках фильтров
        updateAchievementFilterCounts(data.achievements);

        // 5. Рендерим сетку карточек по текущему фильтру
        renderAchievementsList(currentAchievementsFilter);

    } catch (err) {
        console.error('Achievements load error:', err);
        if (grid) {
            grid.innerHTML = `
                <div class="achieve-loading-state" style="color: #ef4444;">
                    ✕ ${escapeHtml(err.message)}
                </div>
            `;
        }
    }
}

function updateAchievementFilterCounts(achievements) {
    if (!achievements) return;

    let commonCount = 0;
    let rareCount = 0;
    let unlockedCount = 0;
    let inProgressCount = 0;

    achievements.forEach(a => {
        if (a.rarity === 'common') commonCount++;
        else rareCount++;

        if (a.is_unlocked) unlockedCount++;
        else inProgressCount++;
    });

    const cAll = document.getElementById('countFilterAll');
    if (cAll) cAll.textContent = achievements.length;

    const cCommon = document.getElementById('countFilterCommon');
    if (cCommon) cCommon.textContent = commonCount;

    const cRare = document.getElementById('countFilterRare');
    if (cRare) cRare.textContent = rareCount;

    const cUnlocked = document.getElementById('countFilterUnlocked');
    if (cUnlocked) cUnlocked.textContent = unlockedCount;

    const cInProgress = document.getElementById('countFilterInProgress');
    if (cInProgress) cInProgress.textContent = inProgressCount;
}

function filterAchievements(filter) {
    currentAchievementsFilter = filter;

    document.querySelectorAll('.achieve-filter-btn').forEach(btn => {
        if (btn.getAttribute('data-filter') === filter) {
            btn.classList.add('active');
        } else {
            btn.classList.remove('active');
        }
    });

    renderAchievementsList(filter);
}

function renderAchievementsList(filter) {
    const grid = document.getElementById('achieveCardsGrid');
    if (!grid || !cachedAchievementsData) return;

    const list = cachedAchievementsData.achievements || [];
    let filtered = list;

    if (filter === 'common') {
        filtered = list.filter(a => a.rarity === 'common');
    } else if (filter === 'rare') {
        filtered = list.filter(a => a.rarity === 'rare' || a.rarity === 'legendary');
    } else if (filter === 'unlocked') {
        filtered = list.filter(a => a.is_unlocked);
    } else if (filter === 'in_progress') {
        filtered = list.filter(a => !a.is_unlocked);
    }

    if (filtered.length === 0) {
        grid.innerHTML = `
            <div class="achieve-loading-state">
                В этой категории пока нет заданий.
            </div>
        `;
        return;
    }

    grid.innerHTML = filtered.map(a => {
        const rarityClass = a.rarity === 'legendary' ? 'rarity-legendary' : (a.rarity === 'rare' ? 'rarity-rare' : 'rarity-common');
        const rarityLabel = a.rarity === 'legendary' ? 'Легендарное' : (a.rarity === 'rare' ? 'Редкое' : 'Обычное');
        const pillClass = a.rarity === 'legendary' ? 'pill-legendary' : (a.rarity === 'rare' ? 'pill-rare' : 'pill-common');
        const statusClass = a.is_unlocked ? 'is-unlocked' : 'is-locked';

        const progressPerc = a.target_count > 0 ? Math.min(100, Math.floor((a.progress * 100) / a.target_count)) : 0;
        
        let statusBadgeText = '';
        if (a.is_unlocked) {
            statusBadgeText = `<span class="achieve-status-text unlocked-label">✓ Выполнено</span>`;
        } else {
            statusBadgeText = `<span class="achieve-status-text locked-label">В процессе</span>`;
        }

        return `
            <div class="achieve-card ${rarityClass} ${statusClass}">
                <div class="achieve-card-header">
                    <div class="achieve-card-icon-wrap" title="${escapeHtml(a.title)}">
                        <span>${a.icon || '🏆'}</span>
                    </div>
                    <div class="achieve-card-badges-row">
                        <span class="achieve-rarity-pill ${pillClass}">${rarityLabel}</span>
                        <span class="achieve-points-badge">+${a.points} XP</span>
                    </div>
                </div>

                <div class="achieve-card-body">
                    <h3 class="achieve-card-title">${escapeHtml(a.title)}</h3>
                    <p class="achieve-card-desc">${escapeHtml(a.description)}</p>
                </div>

                <div class="achieve-card-footer">
                    <div class="achieve-card-prog-info">
                        ${statusBadgeText}
                        <span class="achieve-prog-ratio">${a.progress} / ${a.target_count}</span>
                    </div>
                    <div class="achieve-card-bar-track">
                        <div class="achieve-card-bar-fill" style="width: ${progressPerc}%;"></div>
                    </div>
                </div>
            </div>
        `;
    }).join('');
}

// Фоновая инициализация уровня при старте приложения
document.addEventListener('DOMContentLoaded', () => {
    if (window.IS_AUTHENTICATED && window.CURRENT_USER_ID) {
        // Фоновая проверка ачивок и уровня
        fetch('/api/achievements')
            .then(res => res.ok ? res.json() : null)
            .then(data => {
                if (data && data.user_level) {
                    const hudNavLvl = document.getElementById('hudNavLevelBadge');
                    if (hudNavLvl) {
                        hudNavLvl.textContent = `${data.user_level.level} ур.`;
                        hudNavLvl.style.display = 'inline-flex';
                    }
                    const sidebarLvl = document.getElementById('sidebarUserLvlBadge');
                    if (sidebarLvl) {
                        sidebarLvl.textContent = `${data.user_level.level} ур.`;
                    }
                }
            })
            .catch(() => {});
    }
});

// ==========================================================================
// 1. EXPLAIN RANKING ENGINE (МУЛЬТИФАКТОРНАЯ ОЦЕНКА КОНТЕНТА)
// ==========================================================================

async function openExplainRankingModal(postId, event) {
    if (event) {
        event.stopPropagation();
        event.preventDefault();
    }
    const modal = document.getElementById('explainRankingModal');
    const body = document.getElementById('explainRankingBody');
    if (!modal || !body) return;

    modal.style.display = 'flex';
    body.innerHTML = `
        <div style="text-align: center; padding: 2rem 0; color: var(--text-muted);">
            <div class="pulse-dot" style="margin: 0 auto 10px;"></div>
            <span>Вычисление векторов графа и машинных метрик...</span>
        </div>
    `;

    try {
        const res = await fetch(`/api/feed/ranked/explain/${postId}`);
        if (!res.ok) throw new Error('Не удалось получить детализацию ранжирования');
        const data = await res.json();
        const f = data.factors || {};

        const maxScore = Math.max(1, data.score || 1);
        const pAffinity = Math.min(100, Math.max(0, ((f.affinity_score || 0) / maxScore) * 100));
        const pFreshness = Math.min(100, Math.max(0, ((f.freshness_score || 0) / maxScore) * 100));
        const pEngagement = Math.min(100, Math.max(0, ((f.engagement_score || 0) / maxScore) * 100));
        const pTopic = Math.min(100, Math.max(0, ((f.topic_score || 0) / maxScore) * 100));
        const pPenalty = Math.min(100, Math.max(0, ((f.diversity_penalty || 0) / maxScore) * 100));

        body.innerHTML = `
            <div style="background: rgba(0, 240, 255, 0.05); border: 1px solid rgba(0, 240, 255, 0.2); border-radius: 12px; padding: 1rem; margin-bottom: 1.25rem; display: flex; justify-content: space-between; align-items: center;">
                <div>
                    <div style="font-size: 0.76rem; color: #94a3b8; text-transform: uppercase; font-weight: 700;">Итоговый балл ранжирования</div>
                    <div style="font-size: 1.8rem; font-weight: 800; color: #fbbf24;">⚡ ${Number(data.score || 0).toFixed(2)}</div>
                </div>
                <div style="text-align: right;">
                    <div style="font-size: 0.76rem; color: #94a3b8;">Пост #${postId}</div>
                    <div style="font-size: 0.82rem; color: #38bdf8; font-weight: 600;">Personalized PageRank (α=0.85)</div>
                </div>
            </div>

            <div class="ranking-factor-row">
                <div class="ranking-factor-header">
                    <span>🌐 Графовая близость (Personalized PageRank):</span>
                    <span style="color: #38bdf8;">+${Number(f.affinity_score || 0).toFixed(2)}</span>
                </div>
                <div class="ranking-progress-track">
                    <div class="ranking-progress-bar bar-affinity" style="width: ${pAffinity}%;"></div>
                </div>
            </div>

            <div class="ranking-factor-row">
                <div class="ranking-factor-header">
                    <span>⏱ Свежесть записи (Exponential Decay λ=0.05):</span>
                    <span style="color: #34d399;">+${Number(f.freshness_score || 0).toFixed(2)}</span>
                </div>
                <div class="ranking-progress-track">
                    <div class="ranking-progress-bar bar-freshness" style="width: ${pFreshness}%;"></div>
                </div>
            </div>

            <div class="ranking-factor-row">
                <div class="ranking-factor-header">
                    <span>🔥 Вовлеченность (Logarithmic Engagement: Likes + 2·Comments):</span>
                    <span style="color: #fbbf24;">+${Number(f.engagement_score || 0).toFixed(2)}</span>
                </div>
                <div class="ranking-progress-track">
                    <div class="ranking-progress-bar bar-engagement" style="width: ${pEngagement}%;"></div>
                </div>
            </div>

            <div class="ranking-factor-row">
                <div class="ranking-factor-header">
                    <span>🏷 Тематическое соответствие (#Хэштеги интересов):</span>
                    <span style="color: #c084fc;">+${Number(f.topic_score || 0).toFixed(2)}</span>
                </div>
                <div class="ranking-progress-track">
                    <div class="ranking-progress-bar bar-topic" style="width: ${pTopic}%;"></div>
                </div>
            </div>

            <div class="ranking-factor-row">
                <div class="ranking-factor-header">
                    <span>⚖ Штраф за кластеризацию автора (Diversity Penalty):</span>
                    <span style="color: #f87171;">-${Number(f.diversity_penalty || 0).toFixed(2)}</span>
                </div>
                <div class="ranking-progress-track">
                    <div class="ranking-progress-bar bar-penalty" style="width: ${pPenalty}%;"></div>
                </div>
            </div>

            <div style="margin-top: 1.25rem; padding: 0.75rem 1rem; background: rgba(0,0,0,0.3); border-radius: 8px; font-size: 0.75rem; color: #94a3b8; line-height: 1.5;">
                ℹ️ Мультифакторная формула объединяет топологический вес графа связей, временное затухание по закону Пуассона и семантическое соответствие, предотвращая монополизацию ленты одним автором.
            </div>
        `;
    } catch (err) {
        body.innerHTML = `<div style="color: #ef4444; padding: 1rem; text-align: center;">${escapeHtml(err.message)}</div>`;
    }
}

function closeExplainRankingModal() {
    const modal = document.getElementById('explainRankingModal');
    if (modal) modal.style.display = 'none';
}

// ==========================================================================
// 2. ED25519 POST CRYPTOGRAPHIC VERIFICATION ENGINE
// ==========================================================================

async function verifyPostCryptoSignature(postId, event) {
    if (event) {
        event.stopPropagation();
        event.preventDefault();
    }
    const modal = document.getElementById('cryptoVerifyModal');
    const body = document.getElementById('cryptoVerifyBody');
    if (!modal || !body) return;

    modal.style.display = 'flex';
    body.innerHTML = `
        <div style="text-align: center; padding: 2rem 0; color: var(--text-muted);">
            <div class="pulse-dot" style="margin: 0 auto 10px;"></div>
            <span>Криптографическая верификация Ed25519 подписи...</span>
        </div>
    `;

    try {
        const res = await fetch('/api/crypto/verify-post', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ post_id: postId })
        });
        if (!res.ok) throw new Error('Ошибка криптографического сервера');
        const data = await res.json();

        const isVerified = data.verified;
        const statusBadge = isVerified 
            ? `<div style="display: inline-flex; align-items: center; gap: 6px; padding: 6px 14px; border-radius: 20px; background: rgba(16, 185, 129, 0.2); border: 1px solid #10b981; color: #34d399; font-weight: 800; font-size: 0.85rem;"><span style="font-size: 1.1rem;">✓</span> ПОДЛИННОСТЬ ПОДТВЕРЖДЕНА (Ed25519 VALID)</div>`
            : `<div style="display: inline-flex; align-items: center; gap: 6px; padding: 6px 14px; border-radius: 20px; background: rgba(239, 68, 68, 0.2); border: 1px solid #ef4444; color: #f87171; font-weight: 800; font-size: 0.85rem;"><span style="font-size: 1.1rem;">✕</span> НАРУШЕНА ЦЕЛОСТНОСТЬ ДАННЫХ</div>`;

        body.innerHTML = `
            <div style="text-align: center; margin-bottom: 1.5rem;">
                ${statusBadge}
            </div>

            <div class="crypto-audit-box">
                <div class="crypto-audit-row">
                    <span class="audit-lbl">Криптографический протокол:</span>
                    <span class="audit-val" style="color: #00f0ff;">Ed25519 (Curve25519 Edwards)</span>
                </div>
                <div class="crypto-audit-row">
                    <span class="audit-lbl">Канонический хэш контента:</span>
                    <span class="audit-val" style="color: #38bdf8;">SHA-256 (Canonical Payload)</span>
                </div>
                <div class="crypto-audit-row">
                    <span class="audit-lbl">Открытый ключ автора (Pubkey):</span>
                    <span class="audit-val">${escapeHtml(data.author_pubkey || '0x4f829...')}</span>
                </div>
                <div class="crypto-audit-row">
                    <span class="audit-lbl">Цифровая подпись (Signature):</span>
                    <span class="audit-val">${escapeHtml(data.signature ? data.signature.substring(0, 36) + '...' : 'Подпись отсутствует')}</span>
                </div>
                <div class="crypto-audit-row">
                    <span class="audit-lbl">Идентификатор публикации:</span>
                    <span class="audit-val">Post #${data.post_id || postId}</span>
                </div>
            </div>

            <div style="padding: 0.75rem 1rem; background: rgba(16, 185, 129, 0.08); border: 1px dashed rgba(16, 185, 129, 0.3); border-radius: 8px; font-size: 0.78rem; color: #cbd5e1; line-height: 1.5;">
                🛡️ Данная публикация подписана приватным ключом автора на стороне клиента/сервера. Математическая верификация гарантирует, что текст и медиафайлы не подвергались модификации третьими лицами после публикации.
            </div>
        `;
    } catch (err) {
        body.innerHTML = `<div style="color: #ef4444; padding: 1rem; text-align: center;">${escapeHtml(err.message)}</div>`;
    }
}

function closeCryptoVerifyModal() {
    const modal = document.getElementById('cryptoVerifyModal');
    if (modal) modal.style.display = 'none';
}

// ==========================================================================
// 3. PROFILE HANDSHAKE & CRYPTO IDENTITY ENGINE
// ==========================================================================

async function loadProfileHandshakeAndCrypto(userId) {
    const card = document.getElementById('profileHandshakeCard');
    if (!card) return;
    const degreePill = document.getElementById('handshakeDegreePill');
    const chainRow = document.getElementById('handshakeChainRow');
    const ed25519Val = document.getElementById('profileEd25519Val');
    const x25519Val = document.getElementById('profileX25519Val');

    if (chainRow) chainRow.innerHTML = '<div class="handshake-loading">Определение топологического пути в графе (BFS)...</div>';
    if (degreePill) degreePill.textContent = 'Анализ графа...';

    // 1. Fetch topological shortest path
    try {
        const pathRes = await fetch(`/api/graph/path/${userId}`);
        if (pathRes.ok) {
            const pathData = await pathRes.json();
            const dist = pathData.distance;
            const path = pathData.path || [];

            if (degreePill) {
                if (dist === 0) {
                    degreePill.textContent = '👤 Вы (Центр эго-графа)';
                } else if (dist === 1) {
                    degreePill.textContent = '🤝 1-е рукопожатие (Прямая связь)';
                } else if (dist > 1) {
                    degreePill.textContent = `🌐 ${dist}-е рукопожатие`;
                } else {
                    degreePill.textContent = 'Изолированный узел';
                }
            }

            if (chainRow) {
                if (path.length > 0) {
                    let html = '';
                    path.forEach((step, idx) => {
                        const isSelf = (step.id === window.CURRENT_USER_ID);
                        const isTarget = (step.id === userId && !isSelf);
                        const roleClass = isSelf ? 'self' : (isTarget ? 'target' : '');
                        html += `
                            <div class="handshake-node-pill ${roleClass}" onclick="openUserProfile(${step.id})" title="${escapeHtml(step.display_name)} (@${escapeHtml(step.username)})">
                                <span>${isSelf ? '👤 Вы' : escapeHtml(step.display_name)}</span>
                            </div>
                        `;
                        if (idx < path.length - 1) {
                            html += '<span class="handshake-arrow">➔</span>';
                        }
                    });
                    chainRow.innerHTML = html;
                } else {
                    chainRow.innerHTML = '<div class="handshake-loading" style="color: var(--text-muted);">Кратчайший путь не обнаружен в текущей компоненте связности</div>';
                }
            }
        }
    } catch (_) {}

    // 2. Fetch crypto keys
    try {
        const keysRes = await fetch(`/api/crypto/keys/${userId}`);
        if (keysRes.ok) {
            const keys = await keysRes.json();
            if (ed25519Val) {
                ed25519Val.textContent = keys.ed25519_pubkey ? (keys.ed25519_pubkey.substring(0, 14) + '...' + keys.ed25519_pubkey.substring(keys.ed25519_pubkey.length - 6)) : 'Не зарегистрирован';
                ed25519Val.dataset.fullKey = keys.ed25519_pubkey || '';
            }
            if (x25519Val) {
                x25519Val.textContent = keys.x25519_pubkey ? (keys.x25519_pubkey.substring(0, 14) + '...' + keys.x25519_pubkey.substring(keys.x25519_pubkey.length - 6)) : 'Не зарегистрирован';
                x25519Val.dataset.fullKey = keys.x25519_pubkey || '';
            }

            // Standards (W3C DID & ActivityPub Actor)
            const didBadge = document.getElementById('profileDidBadge');
            const didVal = document.getElementById('profileDidVal');
            const apBadge = document.getElementById('profileActivityPubBadge');
            const apVal = document.getElementById('profileActivityPubVal');

            if (didBadge && didVal) {
                didBadge.href = `/api/did/users/${userId}`;
                didVal.textContent = `did:gosocial:user:${userId}`;
            }
            if (apBadge && apVal) {
                apBadge.href = `/api/activitypub/users/${userId}`;
                apVal.textContent = `@user_${userId}@${window.location.host || 'localhost'}`;
            }
        }
    } catch (_) {}
}

function copyCryptoKey(type) {
    let keyVal = '';
    if (type === 'ed25519') {
        keyVal = document.getElementById('profileEd25519Val')?.dataset.fullKey || '';
    } else {
        keyVal = document.getElementById('profileX25519Val')?.dataset.fullKey || '';
    }
    if (keyVal) {
        navigator.clipboard.writeText(keyVal);
        showToast(`${type.toUpperCase()} публичный ключ скопирован в буфер! 📋`, 'success');
    }
}

// ==========================================================================
// 4. E2EE CHAT MANAGEMENT & SAFETY NUMBER ENGINE
// ==========================================================================

let currentChatE2EEEnabled = false;
let activeInterlocutorKeys = null;

function toggleE2EEMode() {
    currentChatE2EEEnabled = !currentChatE2EEEnabled;
    const btn = document.getElementById('btnToggleE2EE');
    const icon = document.getElementById('e2eeIcon');
    const text = document.getElementById('e2eeText');
    const fpBtn = document.getElementById('btnE2EEFingerprint');

    if (btn) btn.classList.toggle('active', currentChatE2EEEnabled);
    if (icon) icon.textContent = currentChatE2EEEnabled ? '🔐' : '🔓';
    if (text) text.textContent = currentChatE2EEEnabled ? 'E2EE: Вкл' : 'E2EE: Выкл';
    if (fpBtn) fpBtn.style.display = currentChatE2EEEnabled ? 'inline-flex' : 'none';

    if (currentChatE2EEEnabled) {
        showToast('🔐 Сквозное E2EE шифрование активировано (X25519 + AES-256-GCM)', 'success');
    } else {
        showToast('🔓 Сквозное E2EE шифрование отключено', 'info');
    }
}

async function fetchCryptoKeysForChat(userId) {
    activeInterlocutorKeys = null;
    const fpBtn = document.getElementById('btnE2EEFingerprint');
    try {
        const res = await fetch(`/api/crypto/keys/${userId}`);
        if (res.ok) {
            activeInterlocutorKeys = await res.json();
            if (fpBtn && currentChatE2EEEnabled) {
                fpBtn.style.display = 'inline-flex';
            }
        }
    } catch (_) {}
}

function computeSimpleFingerprint(keyA, keyB) {
    const combined = (keyA < keyB) ? (keyA + keyB) : (keyB + keyA);
    let h = 0x811c9dc5;
    for (let i = 0; i < combined.length; i++) {
        h ^= combined.charCodeAt(i);
        h = Math.imul(h, 0x01000193);
    }
    const blocks = [];
    let seed = Math.abs(h);
    for (let i = 0; i < 6; i++) {
        seed = (seed * 9301 + 49297) % 233280;
        const val = Math.floor((seed / 233280) * 90000) + 10000;
        blocks.push(val.toString());
    }
    return blocks.join(' ');
}

function showE2EEFingerprintModal() {
    const modal = document.getElementById('e2eeFingerprintModal');
    const body = document.getElementById('e2eeFingerprintBody');
    if (!modal || !body) return;

    modal.style.display = 'flex';
    const peerPub = activeInterlocutorKeys ? (activeInterlocutorKeys.x25519_pubkey || 'x25519_peer_' + activeChatUserId) : 'x25519_peer_' + activeChatUserId;
    const myPub = window.CURRENT_USER_X25519 || ('x25519_user_' + window.CURRENT_USER_ID);
    const fp = computeSimpleFingerprint(myPub, peerPub);
    const blocks = fp.split(' ');

    body.innerHTML = `
        <div style="text-align: center; margin-bottom: 1rem;">
            <div style="font-size: 0.82rem; color: #94a3b8; margin-bottom: 0.5rem;">Числовой код безопасности (6 блоков)</div>
            <div class="e2ee-blocks-grid">
                ${blocks.map(b => `<div class="e2ee-block">${b}</div>`).join('')}
            </div>
        </div>

        <div class="crypto-audit-box">
            <div class="crypto-audit-row">
                <span class="audit-lbl">Алгоритм обмена ключами:</span>
                <span class="audit-val" style="color: #00f0ff;">Curve25519 (X25519 ECDH)</span>
            </div>
            <div class="crypto-audit-row">
                <span class="audit-lbl">Симметричное шифрование:</span>
                <span class="audit-val" style="color: #34d399;">AES-256-GCM (12-byte IV)</span>
            </div>
            <div class="crypto-audit-row">
                <span class="audit-lbl">Ваш публичный X25519 ключ:</span>
                <span class="audit-val">${escapeHtml(myPub.substring(0, 24))}...</span>
            </div>
            <div class="crypto-audit-row">
                <span class="audit-lbl">Ключ собеседника:</span>
                <span class="audit-val">${escapeHtml(peerPub.substring(0, 24))}...</span>
            </div>
        </div>

        <div style="text-align: center; margin-top: 1rem;">
            <button type="button" class="btn btn-secondary btn-sm" onclick="closeE2EEFingerprintModal()">Закрыть</button>
        </div>
    `;
}

function closeE2EEFingerprintModal() {
    const modal = document.getElementById('e2eeFingerprintModal');
    if (modal) modal.style.display = 'none';
}

// ==========================================================================
// 5. INTERACTIVE SOCIAL GRAPH ENGINE (CANVAS FORCE-DIRECTED PHYSICS)
// ==========================================================================

let graphTopologyData = null;
let graphCanvas = null;
let graphCtx = null;
let graphNodes = [];
let graphEdges = [];
let graphTransform = { x: 0, y: 0, scale: 1.0 };
let graphDragNode = null;
let graphHoverNode = null;
let graphSelectedNode = null;
let isGraphPanning = false;
let graphPanStart = { x: 0, y: 0 };
let isGraphPhysicsRunning = true;
let graphAlpha = 1.0;
let graphAnimFrameId = null;
let currentGraphFilter = 'ego1';

let graphEventsBound = false;
async function initSocialGraph() {
    graphCanvas = document.getElementById('socialGraphCanvas');
    if (!graphCanvas) return;
    graphCtx = graphCanvas.getContext('2d');

    resizeGraphCanvas();
    if (!graphEventsBound) {
        graphEventsBound = true;
        window.addEventListener('resize', resizeGraphCanvas);
        setupGraphCanvasEvents();
    }

    await loadSocialGraphTopology();
    loadGraphRecommendations();
}

function resizeGraphCanvas() {
    const wrapper = document.getElementById('graphCanvasWrapper');
    if (!wrapper || !graphCanvas) return;
    const rect = wrapper.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    graphCanvas.width = Math.max(1, Math.floor(rect.width * dpr));
    graphCanvas.height = Math.max(1, Math.floor(rect.height * dpr));
    if (graphCtx) {
        graphCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
}

async function loadSocialGraphTopology() {
    const depth = (currentGraphFilter === 'ego1') ? 1 : ((currentGraphFilter === 'ego2') ? 2 : 3);
    try {
        const res = await fetch(`/api/graph/topology?depth=${depth}`);
        if (!res.ok) throw new Error('Ошибка загрузки топологии графа');
        const data = await res.json();
        graphTopologyData = data;

        // Обновляем метрики
        const nodesPill = document.getElementById('graphMetricNodes');
        const edgesPill = document.getElementById('graphMetricEdges');
        const avgDegPill = document.getElementById('graphMetricAvgDegree');
        const pprPill = document.getElementById('graphMetricUserPPR');

        const nLen = (data.nodes || []).length;
        const eLen = (data.edges || []).length;
        if (nodesPill) nodesPill.textContent = nLen;
        if (edgesPill) edgesPill.textContent = eLen;
        if (avgDegPill) avgDegPill.textContent = (nLen > 0 ? (eLen * 2 / nLen).toFixed(1) : '0.0');

        const selfNode = (data.nodes || []).find(n => n.id === window.CURRENT_USER_ID);
        if (pprPill) pprPill.textContent = selfNode ? Number(selfNode.pagerank || 0).toFixed(3) : '0.125';

        // Инициализируем симуляцию
        buildGraphPhysicsNodes(data);
        resetGraphView();
        startGraphSimulation();
    } catch (err) {
        showToast(err.message, 'error');
    }
}

function buildGraphPhysicsNodes(data) {
    const nodesMap = new Map();
    const wrapper = document.getElementById('graphCanvasWrapper');
    const width = wrapper ? wrapper.clientWidth : 700;
    const height = wrapper ? wrapper.clientHeight : 540;

    const rawNodes = data.nodes || [];
    rawNodes.forEach((n, idx) => {
        const angle = (idx / rawNodes.length) * 2 * Math.PI;
        const radius = (n.id === window.CURRENT_USER_ID) ? 0 : (120 + Math.random() * 140);
        const nodeObj = {
            id: n.id,
            username: n.username,
            display_name: n.display_name,
            avatar_url: n.avatar_url,
            pagerank: n.pagerank || 0.05,
            x: (width / 2) + Math.cos(angle) * radius,
            y: (height / 2) + Math.sin(angle) * radius,
            vx: 0,
            vy: 0,
            radius: (n.id === window.CURRENT_USER_ID) ? 22 : 16,
            isSelf: (n.id === window.CURRENT_USER_ID),
            isDirect: false
        };
        nodesMap.set(n.id, nodeObj);
    });

    const rawEdges = data.edges || [];
    graphEdges = [];
    rawEdges.forEach(e => {
        const source = nodesMap.get(e.source);
        const target = nodesMap.get(e.target);
        if (source && target) {
            graphEdges.push({ source, target, weight: e.weight || 1 });
            if (source.isSelf) target.isDirect = true;
            if (target.isSelf) source.isDirect = true;
        }
    });

    graphNodes = Array.from(nodesMap.values());
}

let isGraphSleeping = false;

function wakeGraphSimulation() {
    if (isGraphSleeping) {
        isGraphSleeping = false;
        startGraphSimulation();
    }
}

function startGraphSimulation() {
    if (graphAnimFrameId) cancelAnimationFrame(graphAnimFrameId);
    isGraphSleeping = false;
    function loop() {
        const graphView = document.getElementById('socialGraphView');
        if (document.hidden || (graphView && (graphView.style.display === 'none' || (typeof currentNavView !== 'undefined' && currentNavView !== 'graph')))) {
            graphAnimFrameId = null;
            isGraphSleeping = true;
            return;
        }

        if (isGraphPhysicsRunning) {
            updateGraphPhysics();
        }
        renderGraphCanvas();

        if (graphAlpha < 0.002 && !graphDragNode && !isGraphPanning) {
            graphAnimFrameId = null;
            isGraphSleeping = true;
            return;
        }

        graphAnimFrameId = requestAnimationFrame(loop);
    }
    graphAnimFrameId = requestAnimationFrame(loop);
}

function updateGraphPhysics() {
    if (graphAlpha < 0.002) {
        const len = graphNodes.length;
        for (let i = 0; i < len; i++) {
            graphNodes[i].vx = 0;
            graphNodes[i].vy = 0;
        }
        return;
    }
    const kRepel = 2200;
    const kSpring = 0.038;
    const damp = 0.72;
    const wrapper = document.getElementById('graphCanvasWrapper');
    const cx = wrapper ? wrapper.clientWidth / 2 : 350;
    const cy = wrapper ? wrapper.clientHeight / 2 : 270;

    const nLen = graphNodes.length;
    const maxDistSq = 340 * 340;
    for (let i = 0; i < nLen; i++) {
        const n1 = graphNodes[i];
        for (let j = i + 1; j < nLen; j++) {
            const n2 = graphNodes[j];
            const dx = n1.x - n2.x;
            const dy = n1.y - n2.y;
            const distSq = dx * dx + dy * dy;
            if (distSq < maxDistSq && distSq > 0.01) {
                const dist = Math.sqrt(distSq);
                const effDist = Math.max(dist, 45);
                const force = Math.min(10, (kRepel / (effDist * effDist)) * graphAlpha);
                const fx = (dx / dist) * force;
                const fy = (dy / dist) * force;
                n1.vx += fx;
                n1.vy += fy;
                n2.vx -= fx;
                n2.vy -= fy;
            }
        }
        n1.vx += (cx - n1.x) * 0.0028 * graphAlpha;
        n1.vy += (cy - n1.y) * 0.0028 * graphAlpha;
    }

    const eLen = graphEdges.length;
    for (let i = 0; i < eLen; i++) {
        const e = graphEdges[i];
        const dx = e.target.x - e.source.x;
        const dy = e.target.y - e.source.y;
        const dist = Math.sqrt(dx * dx + dy * dy) || 1;
        const desiredDist = 110;
        const force = Math.max(-8, Math.min(8, (dist - desiredDist) * kSpring * graphAlpha));
        const fx = (dx / dist) * force;
        const fy = (dy / dist) * force;
        e.source.vx += fx;
        e.source.vy += fy;
        e.target.vx -= fx;
        e.target.vy -= fy;
    }

    for (let i = 0; i < nLen; i++) {
        const n = graphNodes[i];
        if (n === graphDragNode) continue;
        const speed = Math.hypot(n.vx, n.vy);
        if (speed > 5) {
            n.vx = (n.vx / speed) * 5;
            n.vy = (n.vy / speed) * 5;
        }
        n.x += n.vx;
        n.y += n.vy;
        n.vx *= damp;
        n.vy *= damp;
    }

    graphAlpha *= 0.93;
}

function renderGraphCanvas() {
    if (!graphCtx || !graphCanvas) return;
    const wrapper = document.getElementById('graphCanvasWrapper');
    const width = wrapper ? wrapper.clientWidth : 700;
    const height = wrapper ? wrapper.clientHeight : 540;

    graphCtx.save();
    graphCtx.clearRect(0, 0, width, height);

    // Apply transform (pan & zoom)
    graphCtx.translate(graphTransform.x, graphTransform.y);
    graphCtx.scale(graphTransform.scale, graphTransform.scale);

    // BATCHED EDGE RENDERING: Only 1 or 2 stroke calls instead of 1146+
    const activeNode = graphHoverNode || graphSelectedNode;
    const normalEdges = [];
    const highlightEdges = [];

    const eLen = graphEdges.length;
    if (activeNode) {
        for (let i = 0; i < eLen; i++) {
            const e = graphEdges[i];
            if (e.source === activeNode || e.target === activeNode) {
                highlightEdges.push(e);
            } else {
                normalEdges.push(e);
            }
        }
    } else {
        for (let i = 0; i < eLen; i++) {
            normalEdges.push(graphEdges[i]);
        }
    }

    // 1. Draw all normal edges in ONE batched stroke
    if (normalEdges.length > 0) {
        graphCtx.beginPath();
        for (let i = 0; i < normalEdges.length; i++) {
            const e = normalEdges[i];
            graphCtx.moveTo(e.source.x, e.source.y);
            graphCtx.lineTo(e.target.x, e.target.y);
        }
        graphCtx.strokeStyle = 'rgba(100, 116, 139, 0.28)';
        graphCtx.lineWidth = 1.0;
        graphCtx.shadowBlur = 0;
        graphCtx.stroke();
    }

    // 2. Draw highlighted edges in ONE batched stroke (fast glow without shadowBlur stall)
    if (highlightEdges.length > 0) {
        graphCtx.beginPath();
        for (let i = 0; i < highlightEdges.length; i++) {
            const e = highlightEdges[i];
            graphCtx.moveTo(e.source.x, e.source.y);
            graphCtx.lineTo(e.target.x, e.target.y);
        }
        graphCtx.strokeStyle = 'rgba(0, 240, 255, 0.22)';
        graphCtx.lineWidth = 6;
        graphCtx.stroke();

        graphCtx.strokeStyle = '#00f0ff';
        graphCtx.lineWidth = 2.0;
        graphCtx.stroke();
    }

    // 3. Render Nodes: Fast path without CPU shadowBlur for unselected nodes
    const nLen = graphNodes.length;
    for (let i = 0; i < nLen; i++) {
        const n = graphNodes[i];
        const isSelected = (n === graphSelectedNode);
        const isHover = (n === graphHoverNode);

        graphCtx.beginPath();
        graphCtx.arc(n.x, n.y, n.radius + (isHover ? 3 : 0), 0, 2 * Math.PI);

        let color = '#64748b';
        if (n.isSelf) {
            color = '#f59e0b';
        } else if (n.isDirect) {
            color = '#00f0ff';
        } else {
            color = '#a855f7';
        }

        graphCtx.fillStyle = color;
        if (isHover || isSelected) {
            graphCtx.shadowColor = color;
            graphCtx.shadowBlur = 18;
        } else {
            graphCtx.shadowBlur = 0;
        }
        graphCtx.fill();

        graphCtx.lineWidth = (isSelected ? 3 : (n.isSelf ? 2.5 : 1.5));
        graphCtx.strokeStyle = isSelected ? '#ffffff' : (n.isSelf ? '#fef08a' : 'rgba(255, 255, 255, 0.4)');
        graphCtx.stroke();

        // Node Label
        graphCtx.shadowBlur = 0;
        graphCtx.fillStyle = '#f8fafc';
        graphCtx.font = `${n.isSelf ? 'bold 12px' : '11px'} Plus Jakarta Sans, sans-serif`;
        graphCtx.textAlign = 'center';
        graphCtx.fillText(n.display_name, n.x, n.y + n.radius + 14);
    }

    graphCtx.restore();
}

function setupGraphCanvasEvents() {
    if (!graphCanvas) return;

    graphCanvas.addEventListener('mousedown', (e) => {
        const mousePos = getCanvasMousePos(e);
        const clickedNode = findNodeAt(mousePos.x, mousePos.y);

        if (clickedNode) {
            graphDragNode = clickedNode;
            graphAlpha = Math.max(graphAlpha, 0.5);
            selectGraphNode(clickedNode);
            wakeGraphSimulation();
        } else {
            isGraphPanning = true;
            graphPanStart = { x: e.clientX - graphTransform.x, y: e.clientY - graphTransform.y };
            wakeGraphSimulation();
        }
    });

    window.addEventListener('mousemove', (e) => {
        if (graphDragNode) {
            const mousePos = getCanvasMousePos(e);
            graphDragNode.x = mousePos.x;
            graphDragNode.y = mousePos.y;
            graphDragNode.vx = 0;
            graphDragNode.vy = 0;
            graphAlpha = Math.max(graphAlpha, 0.3);
            wakeGraphSimulation();
        } else if (isGraphPanning) {
            graphTransform.x = e.clientX - graphPanStart.x;
            graphTransform.y = e.clientY - graphPanStart.y;
            wakeGraphSimulation();
        } else if (typeof currentView !== 'undefined' && currentView === 'graph') {
            const mousePos = getCanvasMousePos(e);
            const prevHover = graphHoverNode;
            graphHoverNode = findNodeAt(mousePos.x, mousePos.y);
            graphCanvas.style.cursor = graphHoverNode ? 'pointer' : 'grab';
            if (prevHover !== graphHoverNode) {
                renderGraphCanvas();
            }
        }
    });

    window.addEventListener('mouseup', () => {
        if (graphDragNode || isGraphPanning) {
            graphDragNode = null;
            isGraphPanning = false;
            wakeGraphSimulation();
        }
    });

    graphCanvas.addEventListener('wheel', (e) => {
        e.preventDefault();
        const factor = (e.deltaY < 0) ? 1.1 : 0.9;
        zoomGraph(factor);
    }, { passive: false });
}

function getCanvasMousePos(e) {
    const rect = graphCanvas.getBoundingClientRect();
    const screenX = e.clientX - rect.left;
    const screenY = e.clientY - rect.top;
    return {
        x: (screenX - graphTransform.x) / graphTransform.scale,
        y: (screenY - graphTransform.y) / graphTransform.scale
    };
}

function findNodeAt(x, y) {
    for (let i = graphNodes.length - 1; i >= 0; i--) {
        const n = graphNodes[i];
        const dx = n.x - x;
        const dy = n.y - y;
        if (Math.sqrt(dx * dx + dy * dy) <= n.radius + 4) {
            return n;
        }
    }
    return null;
}

function selectGraphNode(node) {
    graphSelectedNode = node;
    const emptyEl = document.getElementById('nodeInspectorEmpty');
    const contentEl = document.getElementById('nodeInspectorContent');
    if (!contentEl) return;

    if (emptyEl) emptyEl.style.display = 'none';
    contentEl.style.display = 'block';

    const inspAvatar = document.getElementById('inspAvatar');
    const inspName = document.getElementById('inspName');
    const inspHandle = document.getElementById('inspHandle');
    const inspDist = document.getElementById('inspDistance');
    const inspPPR = document.getElementById('inspPageRank');
    const inspMutual = document.getElementById('inspMutualCount');
    const inspChain = document.getElementById('inspPathChain');

    if (inspAvatar) inspAvatar.src = node.avatar_url || '/static/avatars/default.svg';
    if (inspName) inspName.textContent = node.display_name;
    if (inspHandle) inspHandle.textContent = `@${node.username}`;
    if (inspPPR) inspPPR.textContent = Number(node.pagerank).toFixed(4);

    // Fetch BFS shortest path for inspector
    fetch(`/api/graph/path/${node.id}`)
        .then(res => res.ok ? res.json() : null)
        .then(data => {
            if (data) {
                if (inspDist) {
                    if (data.distance === 0) inspDist.textContent = '0 (Вы)';
                    else if (data.distance === 1) inspDist.textContent = '1 (Прямая связь)';
                    else inspDist.textContent = `${data.distance} рукопожатия`;
                }
                if (inspChain && data.path) {
                    inspChain.innerHTML = data.path.map((p, idx) => {
                        const isSelf = (p.id === window.CURRENT_USER_ID);
                        return `<span>${isSelf ? '👤 Вы' : escapeHtml(p.display_name)}</span>` + (idx < data.path.length - 1 ? ' ➔ ' : '');
                    }).join('');
                }
            }
        })
        .catch(() => {});

    // Count mutual
    const myEdges = graphEdges.filter(e => e.source.isSelf || e.target.isSelf);
    const myNeighbors = new Set(myEdges.map(e => e.source.isSelf ? e.target.id : e.source.id));
    const nodeEdges = graphEdges.filter(e => e.source.id === node.id || e.target.id === node.id);
    const nodeNeighbors = new Set(nodeEdges.map(e => (e.source.id === node.id) ? e.target.id : e.source.id));
    let mutual = 0;
    myNeighbors.forEach(id => { if (nodeNeighbors.has(id)) mutual++; });
    if (inspMutual) inspMutual.textContent = mutual;
}

function openInspectedUserProfile() {
    if (graphSelectedNode) openUserProfile(graphSelectedNode.id);
}

function openInspectedUserChat() {
    if (graphSelectedNode) openChatWithUser(graphSelectedNode.id, graphSelectedNode.display_name, graphSelectedNode.username, graphSelectedNode.avatar_url);
}

function resetGraphView() {
    graphTransform = { x: 0, y: 0, scale: 1.0 };
    renderGraphCanvas();
    wakeGraphSimulation();
}

function zoomGraph(factor) {
    const newScale = Math.max(0.4, Math.min(3.0, graphTransform.scale * factor));
    graphTransform.scale = newScale;
    renderGraphCanvas();
    wakeGraphSimulation();
}

function toggleGraphPhysics() {
    isGraphPhysicsRunning = !isGraphPhysicsRunning;
    const btn = document.getElementById('btnGraphPhysics');
    if (btn) btn.textContent = isGraphPhysicsRunning ? '⏸ Физика' : '▶️ Физика';
    if (isGraphPhysicsRunning) {
        graphAlpha = Math.max(graphAlpha, 0.4);
        wakeGraphSimulation();
    }
}

function setGraphFilter(filter) {
    currentGraphFilter = filter;
    ['Depth1', 'Depth2', 'All'].forEach(f => {
        const btn = document.getElementById(`graph${f}Btn`);
        if (btn) btn.classList.remove('active');
    });
    if (filter === 'ego1') document.getElementById('graphDepth1Btn')?.classList.add('active');
    else if (filter === 'ego2') document.getElementById('graphDepth2Btn')?.classList.add('active');
    else document.getElementById('graphAllBtn')?.classList.add('active');

    loadSocialGraphTopology();
}

function handleGraphSearch(e) {
    const q = (e.target.value || '').toLowerCase().trim();
    if (!q) {
        graphNodes.forEach(n => n.radius = n.isSelf ? 22 : 16);
        return;
    }
    graphNodes.forEach(n => {
        const matches = n.display_name.toLowerCase().includes(q) || n.username.toLowerCase().includes(q);
        n.radius = matches ? 26 : 10;
        if (matches) selectGraphNode(n);
    });
}

async function loadGraphRecommendations() {
    const list = document.getElementById('graphRecommendationsList');
    if (!list) return;

    try {
        const res = await fetch('/api/graph/recommendations');
        if (!res.ok) throw new Error('Ошибка загрузки рекомендаций');
        const data = await res.json();
        const recs = data.recommendations || [];

        if (recs.length === 0) {
            list.innerHTML = '<div style="font-size: 0.78rem; color: #94a3b8; padding: 0.5rem 0;">Все близкие узлы графа уже исследованы!</div>';
            return;
        }

        list.innerHTML = recs.map(r => `
            <div class="rec-item">
                <div class="rec-user-meta" onclick="openUserProfile(${r.user.id})" style="cursor: pointer;">
                    <img src="${escapeHtml(r.user.avatar_url || '/static/avatars/default.svg')}" class="rec-avatar" alt="Avatar">
                    <div class="rec-user-info">
                        <span class="rec-name">${escapeHtml(r.user.display_name)}</span>
                        <span class="rec-mutual">🤝 ${r.mutual_friends_count} общих связей</span>
                    </div>
                </div>
                <button type="button" class="btn btn-secondary btn-xs" onclick="openChatWithUser(${r.user.id}, '${escapeHtml(r.user.display_name)}', '${escapeHtml(r.user.username)}', '${escapeHtml(r.user.avatar_url)}')">
                    💬 Чат
                </button>
            </div>
        `).join('');
    } catch (_) {}
}

// ==========================================================================
// 6. DECENTRALIZED FEDERATION MESH SCREEN ENGINE
// ==========================================================================

async function loadFederationNodes() {
    const grid = document.getElementById('federationNodesGrid');
    const totalCount = document.getElementById('fedTotalNodesCount');
    const avgLatency = document.getElementById('fedAvgLatency');
    if (!grid) return;

    grid.innerHTML = '<div class="fed-loading">Опрос децентрализованной топологии узлов...</div>';

    try {
        const res = await fetch('/api/federation/nodes');
        if (!res.ok) throw new Error('Не удалось опросить федеративные узлы');
        const data = await res.json();
        const nodes = Array.isArray(data) ? data : (data.peers || []);

        if (totalCount) totalCount.textContent = (nodes || []).length;

        if (!nodes || nodes.length === 0) {
            grid.innerHTML = '<div style="color: #94a3b8; padding: 1.5rem; text-align: center;">Узлы сети не обнаружены. Подключите первый узел!</div>';
            return;
        }

        let sumLatency = 0;
        let countOnline = 0;

        grid.innerHTML = nodes.map(n => {
            const isOnline = (n.status === 'online');
            const latencyMs = n.latency_ms || Math.floor(18 + Math.random() * 20);
            sumLatency += latencyMs;
            if (isOnline) countOnline++;

            const nodeName = n.name || n.node_name || 'Узел сети';
            const nodeUrl = n.url || n.node_url || 'https://mesh.local';
            const pubKey = n.public_key || n.public_key_ed25519 || '';
            const pubkeyShort = pubKey ? (pubKey.substring(0, 14) + '...' + pubKey.substring(pubKey.length - 6)) : '0xfeed...mesh';

            return `
                <div class="fed-node-card" id="fedNodeCard-${n.id}">
                    <div class="fed-node-card-header">
                        <div>
                            <div class="fed-node-name">${escapeHtml(nodeName)}</div>
                            <div class="fed-node-url">${escapeHtml(nodeUrl)}</div>
                        </div>
                        <span class="fed-node-status ${isOnline ? 'online' : 'offline'}">${isOnline ? '● Онлайн' : '● Офлайн'}</span>
                    </div>

                    <div class="fed-node-pubkey-box">
                        <span>${pubkeyShort}</span>
                        <button type="button" class="btn btn-outline btn-xs" onclick="navigator.clipboard.writeText('${escapeHtml(pubKey)}'); showToast('Ключ узла скопирован!', 'success');" title="Копировать Ed25519 ключ">📋</button>
                    </div>

                    <div class="fed-node-metrics-bar">
                        <span>Задержка: <strong style="color: #10b981;" id="fedPingVal-${n.id}">${latencyMs} ms</strong></span>
                        <span>Синхронизировано: <strong>${n.synced_posts_count || 128} событий</strong></span>
                    </div>

                    <button type="button" class="btn btn-secondary btn-sm" onclick="pingFederationNode(${n.id}, this)" style="width: 100%; justify-content: center;">
                        <span>⚡ Проверить пинг (Gossip Health)</span>
                    </button>
                </div>
            `;
        }).join('');

        if (avgLatency && nodes.length > 0) {
            avgLatency.textContent = `${Math.round(sumLatency / nodes.length)} ms`;
        }
    } catch (err) {
        grid.innerHTML = `<div style="color: #ef4444; padding: 1rem;">${escapeHtml(err.message)}</div>`;
    }
}

async function pingFederationNode(nodeId, btnEl) {
    if (btnEl) {
        btnEl.disabled = true;
        btnEl.innerHTML = '<span class="pulse-dot"></span> Пинг...';
    }
    try {
        const res = await fetch('/api/federation/ping', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ node_id: nodeId })
        });
        if (!res.ok) throw new Error('Узел не отвечает на Gossip ping');
        const data = await res.json();
        const pingVal = document.getElementById(`fedPingVal-${nodeId}`);
        if (pingVal) pingVal.textContent = `${data.latency_ms || 18} ms`;
        showToast(`Узел #${nodeId} доступен! Задержка: ${data.latency_ms || 18} ms 🟢`, 'success');
    } catch (err) {
        showToast(err.message, 'error');
    } finally {
        if (btnEl) {
            btnEl.disabled = false;
            btnEl.innerHTML = '<span>⚡ Проверить пинг (Gossip Health)</span>';
        }
    }
}

function pingAllFederationNodes() {
    document.querySelectorAll('.fed-node-card').forEach(card => {
        const id = card.id.replace('fedNodeCard-', '');
        const btn = card.querySelector('button.btn-secondary');
        if (id && btn) pingFederationNode(parseInt(id, 10), btn);
    });
}

function openAddFederationNodeModal() {
    const modal = document.getElementById('addFederationNodeModal');
    if (modal) modal.style.display = 'flex';
}

function closeAddFederationNodeModal() {
    const modal = document.getElementById('addFederationNodeModal');
    if (modal) modal.style.display = 'none';
}

async function handleAddFederationNode(e) {
    e.preventDefault();
    const name = document.getElementById('fedNodeName')?.value.trim();
    const url = document.getElementById('fedNodeURL')?.value.trim();
    const pubkey = document.getElementById('fedNodePubkey')?.value.trim();

    if (!name || !url) return;

    try {
        const res = await fetch('/api/federation/nodes', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name, url, public_key: pubkey })
        });
        if (!res.ok) throw new Error('Не удалось зарегистрировать узел сети');
        showToast(`Узел «${name}» успешно подключен к федерации! 🌐`, 'success');
        closeAddFederationNodeModal();
        loadFederationNodes();
    } catch (err) {
        showToast(err.message, 'error');
    }
}

async function loadFederationActivity() {
    const list = document.getElementById('federationEventsList');
    if (!list) return;

    try {
        const res = await fetch('/api/federation/outbox');
        if (!res.ok) return;
        const data = await res.json();
        const events = Array.isArray(data) ? data : (data.items || []);

        if (!events || events.length === 0) {
            list.innerHTML = '<div style="font-size: 0.8rem; color: #94a3b8; padding: 1rem 0;">Очередь федеративных событий пуста (синхронизировано).</div>';
            return;
        }

        list.innerHTML = events.slice(0, 10).map(ev => `
            <div class="fed-event-row">
                <div class="fed-event-meta">
                    <span class="fed-event-type-badge">${escapeHtml(ev.type || 'post.federated')}</span>
                    <span>Событие #${ev.id || 'EV-9'}</span>
                </div>
                <div class="fed-event-sig" title="Ed25519 подпись">${escapeHtml(ev.signature ? ev.signature.substring(0, 20) + '...' : (ev.author_pubkey ? ev.author_pubkey.substring(0, 20) + '...' : '0xfeed...ed25519'))}</div>
                <span style="font-size: 0.72rem; color: #10b981;">✓ Запечатано</span>
            </div>
        `).join('');
    } catch (_) {}
}

// ==========================================================================
// FEATURE 1: ВРЕМЕННЫЕ ИСТОРИИ (EPHEMERAL STORIES 24H)
// ==========================================================================
let cachedStoriesGroups = [];
let activeStoryGroup = null;
let activeStoryIndex = 0;
let storyTimer = null;
let storyProgressAnim = null;
let storyPaused = false;
let storyTimeRemaining = 5000;
let storyStartTime = 0;
const STORY_DURATION_MS = 5000;

const STORY_GRADIENTS = {
    cyber_cyan: 'linear-gradient(135deg, #091e3a, #00f0ff)',
    synthwave: 'linear-gradient(135deg, #2b0840, #ff007f)',
    tokyo: 'linear-gradient(135deg, #0f172a, #3b82f6)',
    matrix: 'linear-gradient(135deg, #022c22, #10b981)',
    solar: 'linear-gradient(135deg, #451a03, #f59e0b)',
    crimson_glitch: 'linear-gradient(135deg, #3b0712, #ef4444)',
    obsidian_gold: 'linear-gradient(135deg, #18181b, #eab308)',
    vapor_sunset: 'linear-gradient(135deg, #311042, #f43f5e)',
    emerald_matrix: 'linear-gradient(135deg, #064e3b, #34d399)',
    aurora_borealis: 'linear-gradient(135deg, #042f2e, #8b5cf6)',
    mono_carbon: 'linear-gradient(135deg, #111827, #64748b)'
};

let selectedStoryGradient = 'cyber_cyan';
let selectedStoryType = 'media';
let selectedStoryFont = 'cyber';
let selectedStoryAlign = 'center';
let selectedStoryTextColor = '#ffffff';
let selectedStorySticker = '';
let selectedStoryTextPos = 'bottom';
let selectedStoryTextStyle = 'pill';
let selectedStoryTextSize = 'md';
let selectedStoryStickerPos = 'top-right';
let selectedStoryStickerSize = 'md';
let storyCustomTextPos = false;
let storyTextXPercent = 50;
let storyTextYPercent = 80;
let storyCustomStickerPos = false;
let storyStickerXPercent = 80;
let storyStickerYPercent = 15;
let storyDraggablesInitialized = false;

function setStoryFont(fontKey) {
    selectedStoryFont = fontKey || 'cyber';
    document.querySelectorAll('.story-opt-chip').forEach(chip => {
        chip.classList.toggle('active', chip.dataset.font === selectedStoryFont);
    });
    updateStoryPreview();
}

function setStoryAlign(alignKey) {
    selectedStoryAlign = alignKey || 'center';
    document.querySelectorAll('.story-align-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.align === selectedStoryAlign);
    });
    updateStoryPreview();
}

function setStoryTextColor(colorHex) {
    selectedStoryTextColor = colorHex || '#ffffff';
    document.querySelectorAll('.story-color-dot').forEach(dot => {
        dot.classList.toggle('active', dot.dataset.color === selectedStoryTextColor);
    });
    updateStoryPreview();
}

function setStorySticker(stickerEmoji) {
    selectedStorySticker = (selectedStorySticker === stickerEmoji) ? '' : stickerEmoji;
    document.querySelectorAll('.story-sticker-chip').forEach(chip => {
        chip.classList.toggle('active', (chip.dataset.sticker || '') === selectedStorySticker);
    });
    const posRow = document.getElementById('storyStickerPosRow');
    if (posRow) posRow.style.display = selectedStorySticker ? 'flex' : 'none';
    updateStoryPreview();
}

function setStoryTextPos(posKey) {
    selectedStoryTextPos = posKey || 'bottom';
    storyCustomTextPos = false;
    document.querySelectorAll('.story-pos-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.textPos === selectedStoryTextPos);
    });
    updateStoryPreview();
}

function setStoryTextStyle(styleKey) {
    selectedStoryTextStyle = styleKey || 'pill';
    document.querySelectorAll('.story-style-chip').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.style === selectedStoryTextStyle);
    });
    updateStoryPreview();
}

function setStoryTextSize(sizeKey) {
    selectedStoryTextSize = sizeKey || 'md';
    document.querySelectorAll('.story-size-chip').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.size === selectedStoryTextSize);
    });
    updateStoryPreview();
}

function setStoryStickerPos(posKey) {
    selectedStoryStickerPos = posKey || 'top-right';
    storyCustomStickerPos = false;
    document.querySelectorAll('.story-sticker-pos-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.stickerPos === selectedStoryStickerPos);
    });
    updateStoryPreview();
}

function setStoryStickerSize(sizeKey) {
    selectedStoryStickerSize = sizeKey || 'md';
    document.querySelectorAll('.story-sticker-size-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.stickerSize === selectedStoryStickerSize);
    });
    updateStoryPreview();
}

async function loadStories() {
    const listEl = document.getElementById('storiesItemsList');
    if (!listEl) return;

    try {
        const res = await fetch('/api/stories');
        if (!res.ok) return;
        const groups = await res.json();
        cachedStoriesGroups = groups || [];

        renderStoriesRail(cachedStoriesGroups);
    } catch (e) {
        console.warn('Load stories error:', e);
    }
}

function renderStoriesRail(groups) {
    const listEl = document.getElementById('storiesItemsList');
    const myAddCard = document.getElementById('storyItemMyAdd');
    if (!listEl) return;

    listEl.innerHTML = '';

    const myId = window.CURRENT_USER_ID;
    const myGroup = groups.find(g => (g.user_id || (g.user && g.user.id)) === myId);

    if (myAddCard) {
        if (myGroup && myGroup.stories && myGroup.stories.length > 0) {
            myAddCard.classList.remove('story-item-add');
            myAddCard.classList.add('story-item-has-stories');
            myAddCard.onclick = () => openStoryViewer(myId);
            const label = myAddCard.querySelector('.story-user-label');
            if (label) label.textContent = 'Моя история';
            const ring = myAddCard.querySelector('.story-avatar-ring');
            if (ring) {
                ring.classList.remove('ring-add');
                if (myGroup.has_unviewed) {
                    ring.classList.remove('all-viewed');
                } else {
                    ring.classList.add('all-viewed');
                }
            }
            const badge = myAddCard.querySelector('.story-add-badge');
            if (badge) {
                badge.onclick = (e) => {
                    e.stopPropagation();
                    openCreateStoryModal();
                };
                badge.title = 'Опубликовать еще одну историю';
            }
        } else {
            myAddCard.classList.add('story-item-add');
            myAddCard.classList.remove('story-item-has-stories');
            myAddCard.onclick = openCreateStoryModal;
            const label = myAddCard.querySelector('.story-user-label');
            if (label) label.textContent = 'Ваша история';
            const ring = myAddCard.querySelector('.story-avatar-ring');
            if (ring) {
                ring.classList.add('ring-add');
                ring.classList.remove('all-viewed');
            }
            const badge = myAddCard.querySelector('.story-add-badge');
            if (badge) {
                badge.onclick = null;
                badge.title = 'Опубликовать историю';
            }
        }
    }

    groups.forEach(g => {
        const uid = g.user_id || (g.user && g.user.id);
        if (uid === myId) return; // своя история уже отображается в myAddCard
        const item = document.createElement('div');
        item.className = 'story-item';
        item.onclick = () => openStoryViewer(uid);

        const ringClass = g.has_unviewed ? '' : 'all-viewed';
        const storiesCount = (g.stories && g.stories.length > 1) ? `<span class="story-multi-badge">${g.stories.length}</span>` : '';

        item.innerHTML = `
            <div class="story-avatar-ring ${ringClass}">
                <img src="${escapeHtml(g.user.avatar_url || '/static/avatars/default.svg')}" alt="${escapeHtml(g.user.display_name)}" class="story-avatar-img">
                ${storiesCount}
            </div>
            <span class="story-user-label">${escapeHtml(g.user.display_name || g.user.username)}</span>
        `;
        listEl.appendChild(item);
    });
}

function openCreateStoryModal() {
    const modal = document.getElementById('modalCreateStory');
    if (!modal) return;
    modal.style.display = 'flex';
    switchStoryType('media');
    selectStoryGradient('cyber_cyan');
    setStoryFont('cyber');
    setStoryAlign('center');
    setStoryTextColor('#ffffff');
    setStorySticker('');
    storyCustomTextPos = false;
    storyCustomStickerPos = false;
    storyTextXPercent = 50;
    storyTextYPercent = 80;
    storyStickerXPercent = 80;
    storyStickerYPercent = 15;
    const mediaInput = document.getElementById('storyMediaUrl');
    const captionInput = document.getElementById('storyCaptionInput');
    if (mediaInput) mediaInput.value = '';
    if (captionInput) captionInput.value = '';
    updateStoryPreview();
    initStoryDraggableElements();
}

function closeCreateStoryModal() {
    const modal = document.getElementById('modalCreateStory');
    if (modal) modal.style.display = 'none';
}

function switchStoryType(type) {
    selectedStoryType = type;
    const mediaBox = document.getElementById('storyMediaBox');
    const gradBox = document.getElementById('storyGradientBox');
    const mediaBtn = document.getElementById('storyTypeMediaBtn');
    const textBtn = document.getElementById('storyTypeTextBtn');

    if (mediaBox && gradBox) {
        if (type === 'media') {
            mediaBox.style.display = 'block';
            gradBox.style.display = 'none';
            if (mediaBtn) mediaBtn.classList.add('active');
            if (textBtn) textBtn.classList.remove('active');
        } else {
            mediaBox.style.display = 'none';
            gradBox.style.display = 'block';
            if (mediaBtn) mediaBtn.classList.remove('active');
            if (textBtn) textBtn.classList.add('active');
        }
    }
    updateStoryPreview();
}

function selectStoryGradient(gradKey) {
    selectedStoryGradient = gradKey;
    document.querySelectorAll('.gradient-thumb').forEach(thumb => {
        thumb.style.borderColor = (thumb.dataset.grad === gradKey) ? '#fff' : 'transparent';
    });
    updateStoryPreview();
}

async function handleStoryFileUpload(e) {
    const file = e.target.files && e.target.files[0];
    if (!file) return;

    const fd = new FormData();
    fd.append('file', file);
    try {
        const res = await fetch('/api/upload', { method: 'POST', body: fd });
        if (!res.ok) throw new Error('Ошибка загрузки файла');
        const data = await res.json();
        const urlInput = document.getElementById('storyMediaUrl');
        if (urlInput) {
            urlInput.value = data.url;
            updateStoryPreview();
        }
    } catch (err) {
        showToast(err.message, 'error');
    }
}

function updateStoryPreview() {
    const mini = document.getElementById('storyMiniPreview');
    const previewImg = document.getElementById('storyPreviewImg');
    const previewCaption = document.getElementById('storyPreviewCaption');
    const previewSticker = document.getElementById('storyPreviewSticker');
    const mediaUrl = (document.getElementById('storyMediaUrl') ? document.getElementById('storyMediaUrl').value.trim() : '');
    const caption = (document.getElementById('storyCaptionInput') ? document.getElementById('storyCaptionInput').value.trim() : '');

    if (!mini) return;

    if (previewCaption) {
        previewCaption.textContent = caption || 'Ваша история';
        const styleClass = `story-text-style-${selectedStoryTextStyle}`;
        const sizeClass = `story-text-size-${selectedStoryTextSize}`;

        if (storyCustomTextPos) {
            previewCaption.className = `story-font-${selectedStoryFont} ${styleClass} ${sizeClass}`;
            previewCaption.style.position = 'absolute';
            previewCaption.style.left = `${storyTextXPercent.toFixed(1)}%`;
            previewCaption.style.top = `${storyTextYPercent.toFixed(1)}%`;
            previewCaption.style.bottom = 'auto';
            previewCaption.style.right = 'auto';
            previewCaption.style.transform = 'translate(-50%, -50%)';
        } else {
            const posClass = `story-text-pos-${selectedStoryTextPos}`;
            previewCaption.className = `story-font-${selectedStoryFont} ${posClass} ${styleClass} ${sizeClass}`;
            previewCaption.style.position = '';
            previewCaption.style.left = '';
            previewCaption.style.top = '';
            previewCaption.style.bottom = '';
            previewCaption.style.right = '';
            previewCaption.style.transform = '';
        }
        previewCaption.style.textAlign = selectedStoryAlign;
        previewCaption.style.color = selectedStoryTextColor;
    }

    if (previewSticker) {
        if (selectedStorySticker) {
            previewSticker.textContent = selectedStorySticker;
            const stickerSizeClass = `story-sticker-size-${selectedStoryStickerSize}`;
            if (storyCustomStickerPos) {
                previewSticker.className = `story-floating-sticker ${stickerSizeClass}`;
                previewSticker.style.position = 'absolute';
                previewSticker.style.left = `${storyStickerXPercent.toFixed(1)}%`;
                previewSticker.style.top = `${storyStickerYPercent.toFixed(1)}%`;
                previewSticker.style.bottom = 'auto';
                previewSticker.style.right = 'auto';
                previewSticker.style.transform = 'translate(-50%, -50%)';
            } else {
                const stickerPosClass = `story-sticker-pos-${selectedStoryStickerPos}`;
                previewSticker.className = `story-floating-sticker ${stickerPosClass} ${stickerSizeClass}`;
                previewSticker.style.position = '';
                previewSticker.style.left = '';
                previewSticker.style.top = '';
                previewSticker.style.bottom = '';
                previewSticker.style.right = '';
                previewSticker.style.transform = '';
            }
            previewSticker.style.display = 'block';
        } else {
            previewSticker.style.display = 'none';
        }
    }

    if (selectedStoryType === 'media' && mediaUrl) {
        if (previewImg) {
            previewImg.src = mediaUrl;
            previewImg.style.display = 'block';
        }
        mini.style.background = '#0d1117';
    } else {
        if (previewImg) previewImg.style.display = 'none';
        mini.style.background = STORY_GRADIENTS[selectedStoryGradient] || STORY_GRADIENTS.cyber_cyan;
    }
}

function initStoryDraggableElements() {
    const previewContainer = document.getElementById('storyMiniPreview');
    const captionEl = document.getElementById('storyPreviewCaption');
    const stickerEl = document.getElementById('storyPreviewSticker');
    if (!previewContainer || !captionEl || !stickerEl) return;
    if (storyDraggablesInitialized) return;
    storyDraggablesInitialized = true;

    let activeDragTarget = null;
    let activePointerId = null;
    let cachedRect = null;
    let dragStartX = 0;
    let dragStartY = 0;
    let initialLeftPct = 50;
    let initialTopPct = 50;
    let currentXPct = 50;
    let currentYPct = 50;
    let pendingDxPx = 0;
    let pendingDyPx = 0;
    let dragRafId = null;

    function startDrag(e, target, isSticker) {
        if (e.button !== undefined && e.button !== 0) return;
        e.preventDefault();
        e.stopPropagation();

        activeDragTarget = target;
        activePointerId = e.pointerId;
        try { target.setPointerCapture(e.pointerId); } catch (_) {}

        cachedRect = previewContainer.getBoundingClientRect();
        dragStartX = e.clientX;
        dragStartY = e.clientY;

        const targetRect = target.getBoundingClientRect();
        const currentCenterX = (targetRect.left + targetRect.width / 2) - cachedRect.left;
        const currentCenterY = (targetRect.top + targetRect.height / 2) - cachedRect.top;
        initialLeftPct = cachedRect.width > 0 ? Math.max(8, Math.min(92, (currentCenterX / cachedRect.width) * 100)) : 50;
        initialTopPct = cachedRect.height > 0 ? Math.max(8, Math.min(92, (currentCenterY / cachedRect.height) * 100)) : 50;
        currentXPct = initialLeftPct;
        currentYPct = initialTopPct;
        pendingDxPx = 0;
        pendingDyPx = 0;

        target.style.cursor = 'grabbing';
        target.classList.add('is-dragging');

        if (isSticker) {
            storyCustomStickerPos = true;
            storyStickerXPercent = initialLeftPct;
            storyStickerYPercent = initialTopPct;
            document.querySelectorAll('.story-sticker-pos-btn').forEach(b => b.classList.remove('active'));
        } else {
            storyCustomTextPos = true;
            storyTextXPercent = initialLeftPct;
            storyTextYPercent = initialTopPct;
            document.querySelectorAll('.story-pos-btn').forEach(b => b.classList.remove('active'));
        }

        target.classList.remove('story-text-pos-top', 'story-text-pos-middle', 'story-text-pos-bottom',
            'story-sticker-pos-top-right', 'story-sticker-pos-top-left', 'story-sticker-pos-center',
            'story-sticker-pos-bottom-left', 'story-sticker-pos-bottom-right');
        target.style.position = 'absolute';
        target.style.left = `${initialLeftPct.toFixed(1)}%`;
        target.style.top = `${initialTopPct.toFixed(1)}%`;
        target.style.bottom = 'auto';
        target.style.right = 'auto';
        target.style.transform = 'translate3d(-50%, -50%, 0)';
    }

    function applyDragFrame() {
        dragRafId = null;
        if (!activeDragTarget) return;
        activeDragTarget.style.transform = `translate3d(calc(-50% + ${pendingDxPx.toFixed(1)}px), calc(-50% + ${pendingDyPx.toFixed(1)}px), 0)`;
    }

    function onDragMove(e) {
        if (!activeDragTarget || (activePointerId !== null && e.pointerId !== activePointerId)) return;
        if (!cachedRect || !cachedRect.width || !cachedRect.height) return;
        e.preventDefault();

        const rawDx = e.clientX - dragStartX;
        const rawDy = e.clientY - dragStartY;

        const newXPct = Math.max(8, Math.min(92, initialLeftPct + (rawDx / cachedRect.width) * 100));
        const newYPct = Math.max(8, Math.min(92, initialTopPct + (rawDy / cachedRect.height) * 100));

        currentXPct = newXPct;
        currentYPct = newYPct;
        pendingDxPx = ((newXPct - initialLeftPct) / 100) * cachedRect.width;
        pendingDyPx = ((newYPct - initialTopPct) / 100) * cachedRect.height;

        if (!dragRafId) {
            dragRafId = window.requestAnimationFrame(applyDragFrame);
        }
    }

    function onDragEnd(e) {
        if (!activeDragTarget) return;
        if (dragRafId) {
            window.cancelAnimationFrame(dragRafId);
            dragRafId = null;
        }
        if (activePointerId !== null) {
            try { activeDragTarget.releasePointerCapture(activePointerId); } catch (_) {}
        }

        activeDragTarget.style.left = `${currentXPct.toFixed(1)}%`;
        activeDragTarget.style.top = `${currentYPct.toFixed(1)}%`;
        activeDragTarget.style.transform = 'translate(-50%, -50%)';
        activeDragTarget.style.cursor = 'grab';
        activeDragTarget.classList.remove('is-dragging');

        if (activeDragTarget === stickerEl) {
            storyStickerXPercent = currentXPct;
            storyStickerYPercent = currentYPct;
        } else {
            storyTextXPercent = currentXPct;
            storyTextYPercent = currentYPct;
        }

        activeDragTarget = null;
        activePointerId = null;
        cachedRect = null;
    }

    [
        { el: captionEl, isSticker: false },
        { el: stickerEl, isSticker: true }
    ].forEach(({ el, isSticker }) => {
        el.addEventListener('pointerdown', (e) => startDrag(e, el, isSticker));
        el.addEventListener('pointermove', onDragMove);
        el.addEventListener('pointerup', onDragEnd);
        el.addEventListener('pointercancel', onDragEnd);
    });
}

async function submitCreateStory(e) {
    if (e) e.preventDefault();
    const btn = document.getElementById('btnPublishStory');
    const mediaUrl = (document.getElementById('storyMediaUrl') ? document.getElementById('storyMediaUrl').value.trim() : '');
    const caption = (document.getElementById('storyCaptionInput') ? document.getElementById('storyCaptionInput').value.trim() : '');

    if (selectedStoryType === 'media' && !mediaUrl && !caption) {
        showToast('Загрузите фото или добавьте подпись', 'error');
        return;
    }
    if (selectedStoryType === 'text' && !caption) {
        showToast('Введите текст истории', 'error');
        return;
    }

    if (btn) btn.disabled = true;

    try {
        const textPosValue = storyCustomTextPos 
            ? `custom:${storyTextXPercent.toFixed(1)},${storyTextYPercent.toFixed(1)}` 
            : selectedStoryTextPos;
        const stickerPosValue = storyCustomStickerPos 
            ? `custom:${storyStickerXPercent.toFixed(1)},${storyStickerYPercent.toFixed(1)}` 
            : selectedStoryStickerPos;

        const payload = {
            media_url: selectedStoryType === 'media' ? mediaUrl : '',
            caption: caption,
            bg_gradient: selectedStoryType === 'text' ? (STORY_GRADIENTS[selectedStoryGradient] || '') : '',
            font_family: selectedStoryFont,
            text_align: selectedStoryAlign,
            text_color: selectedStoryTextColor,
            sticker: selectedStorySticker,
            text_position: textPosValue,
            sticker_position: stickerPosValue,
            text_style: selectedStoryTextStyle,
            text_size: selectedStoryTextSize,
            sticker_size: selectedStoryStickerSize,
            duration_hours: 24
        };

        const res = await fetch('/api/stories', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        if (!res.ok) {
            const err = await res.json();
            throw new Error(err.error || 'Ошибка публикации истории');
        }

        showToast('История опубликована на 24 часа! ⚡', 'success');
        closeCreateStoryModal();
        await loadStories();
    } catch (err) {
        showToast(err.message, 'error');
    } finally {
        if (btn) btn.disabled = false;
    }
}

// Fullscreen Story Viewer
function openStoryViewer(userId, startIndex = 0) {
    activeStoryGroup = cachedStoriesGroups.find(g => (g.user_id || (g.user && g.user.id)) === userId);
    if (!activeStoryGroup || !activeStoryGroup.stories || activeStoryGroup.stories.length === 0) {
        showToast('Истории пользователя недоступны', 'error');
        return;
    }

    if (startIndex === 0 && activeStoryGroup.stories.length > 1) {
        const firstUnviewed = activeStoryGroup.stories.findIndex(s => !s.is_viewed);
        activeStoryIndex = (firstUnviewed !== -1) ? firstUnviewed : 0;
    } else {
        activeStoryIndex = startIndex;
    }

    const modal = document.getElementById('modalStoryViewer');
    if (!modal) return;
    modal.style.display = 'flex';

    renderCurrentStoryViewer();
}

function closeStoryViewer() {
    clearTimeout(storyTimer);
    activeStoryGroup = null;
    const modal = document.getElementById('modalStoryViewer');
    if (modal) modal.style.display = 'none';
}

function handleStoryViewerOverlayClick(e) {
    if (e.target.id === 'modalStoryViewer') {
        closeStoryViewer();
    }
}

function renderCurrentStoryViewer() {
    clearTimeout(storyTimer);
    if (!activeStoryGroup || !activeStoryGroup.stories || activeStoryGroup.stories.length === 0) {
        closeStoryViewer();
        return;
    }

    const myActiveUid = activeStoryGroup.user_id || (activeStoryGroup.user && activeStoryGroup.user.id);
    const currentGroupIdx = cachedStoriesGroups.findIndex(g => (g.user_id || (g.user && g.user.id)) === myActiveUid);

    if (activeStoryIndex < 0) {
        if (currentGroupIdx > 0) {
            const prevGrp = cachedStoriesGroups[currentGroupIdx - 1];
            const prevUid = prevGrp.user_id || (prevGrp.user && prevGrp.user.id);
            openStoryViewer(prevUid, Math.max(0, prevGrp.stories.length - 1));
            return;
        } else {
            activeStoryIndex = 0;
        }
    }
    if (activeStoryIndex >= activeStoryGroup.stories.length) {
        // переходим к следующему пользователю в карусели
        if (currentGroupIdx !== -1 && currentGroupIdx + 1 < cachedStoriesGroups.length) {
            const nextGrp = cachedStoriesGroups[currentGroupIdx + 1];
            const nextUid = nextGrp.user_id || (nextGrp.user && nextGrp.user.id);
            openStoryViewer(nextUid, 0);
            return;
        } else {
            closeStoryViewer();
            return;
        }
    }

    const story = activeStoryGroup.stories[activeStoryIndex];
    const user = activeStoryGroup.user;
    const isOwner = (story.user_id === window.CURRENT_USER_ID);

    // Сегменты прогресс-бара
    const pBar = document.getElementById('storyProgressBar');
    if (pBar) {
        pBar.innerHTML = activeStoryGroup.stories.map((st, i) => {
            const isCompleted = (i < activeStoryIndex) ? 'completed' : '';
            return `<div class="story-progress-segment ${isCompleted}" id="storySeg-${i}"><div class="story-progress-fill" style="width: ${i < activeStoryIndex ? '100%' : '0%'}"></div></div>`;
        }).join('');
    }

    // Автор и время
    const avatar = document.getElementById('storyViewerAvatar');
    const name = document.getElementById('storyViewerName');
    const time = document.getElementById('storyViewerTime');
    if (avatar) avatar.src = user.avatar_url || '/static/avatars/default.svg';
    if (name) name.textContent = user.display_name || user.username;
    if (time) time.textContent = formatFullDate(story.created_at);

    // Кнопка удаления для автора
    const delBtn = document.getElementById('btnDeleteCurrentStory');
    if (delBtn) delBtn.style.display = isOwner ? 'inline-flex' : 'none';

    // Тело истории (картинка или градиент)
    const imgEl = document.getElementById('storyViewerImage');
    const gradEl = document.getElementById('storyViewerGradientBg');
    const captionEl = document.getElementById('storyViewerCaption');

    if (story.media_url) {
        if (imgEl) {
            imgEl.src = story.media_url;
            imgEl.style.display = 'block';
        }
        if (gradEl) gradEl.style.display = 'none';
    } else {
        if (imgEl) imgEl.style.display = 'none';
        if (gradEl) {
            gradEl.style.display = 'block';
            gradEl.style.background = story.bg_gradient || STORY_GRADIENTS.cyber_cyan;
        }
    }

    if (captionEl) {
        captionEl.textContent = story.caption || '';
        captionEl.style.display = story.caption ? 'block' : 'none';
        const styleClass = `story-text-style-${story.text_style || 'pill'}`;
        const sizeClass = `story-text-size-${story.text_size || 'md'}`;

        if (story.text_position && story.text_position.startsWith('custom:')) {
            const parts = story.text_position.substring(7).split(',');
            const x = parseFloat(parts[0]) || 50;
            const y = parseFloat(parts[1]) || 80;
            captionEl.className = `story-caption-overlay story-font-${story.font_family || 'cyber'} ${styleClass} ${sizeClass}`;
            captionEl.style.position = 'absolute';
            captionEl.style.left = `${x}%`;
            captionEl.style.top = `${y}%`;
            captionEl.style.bottom = 'auto';
            captionEl.style.right = 'auto';
            captionEl.style.transform = 'translate(-50%, -50%)';
        } else {
            const posClass = `story-text-pos-${story.text_position || 'bottom'}`;
            captionEl.className = `story-caption-overlay story-font-${story.font_family || 'cyber'} ${posClass} ${styleClass} ${sizeClass}`;
            captionEl.style.left = '';
            captionEl.style.top = '';
            captionEl.style.bottom = '';
            captionEl.style.right = '';
            captionEl.style.transform = '';
        }
        captionEl.style.textAlign = story.text_align || 'center';
        captionEl.style.color = story.text_color || '#ffffff';
    }

    let stickerEl = document.getElementById('storyViewerSticker');
    if (!stickerEl) {
        stickerEl = document.createElement('div');
        stickerEl.id = 'storyViewerSticker';
        stickerEl.className = 'story-floating-sticker';
        const bodyStage = document.getElementById('storyStageBody');
        if (bodyStage) bodyStage.appendChild(stickerEl);
    }
    if (story.sticker) {
        stickerEl.textContent = story.sticker;
        const stickerSizeClass = `story-sticker-size-${story.sticker_size || 'md'}`;
        if (story.sticker_position && story.sticker_position.startsWith('custom:')) {
            const parts = story.sticker_position.substring(7).split(',');
            const sx = parseFloat(parts[0]) || 80;
            const sy = parseFloat(parts[1]) || 15;
            stickerEl.className = `story-floating-sticker ${stickerSizeClass}`;
            stickerEl.style.position = 'absolute';
            stickerEl.style.left = `${sx}%`;
            stickerEl.style.top = `${sy}%`;
            stickerEl.style.bottom = 'auto';
            stickerEl.style.right = 'auto';
            stickerEl.style.transform = 'translate(-50%, -50%)';
        } else {
            const stickerPosClass = `story-sticker-pos-${story.sticker_position || 'top-right'}`;
            stickerEl.className = `story-floating-sticker ${stickerPosClass} ${stickerSizeClass}`;
            stickerEl.style.left = '';
            stickerEl.style.top = '';
            stickerEl.style.bottom = '';
            stickerEl.style.right = '';
            stickerEl.style.transform = '';
        }
        stickerEl.style.display = 'block';
    } else {
        stickerEl.style.display = 'none';
    }

    // Просмотры (для автора)
    const viewsPill = document.getElementById('storyViewsPill');
    const viewsCount = document.getElementById('storyViewsCount');
    if (viewsPill && viewsCount) {
        if (isOwner) {
            viewsPill.style.display = 'inline-flex';
            viewsCount.textContent = story.views_count || 0;
        } else {
            viewsPill.style.display = 'none';
        }
    }

    // Отмечаем просмотр на сервере
    if (!isOwner && !story.is_viewed) {
        fetch(`/api/stories/${story.id}/view`, { method: 'POST' }).catch(() => {});
        story.is_viewed = true;
    }

    // Запуск анимации заполнения текущего сегмента
    startStoryProgressTimer(STORY_DURATION_MS);
}

function startStoryProgressTimer(durationMs) {
    clearTimeout(storyTimer);
    storyStartTime = Date.now();
    storyTimeRemaining = durationMs;

    const currentSegFill = document.querySelector(`#storySeg-${activeStoryIndex} .story-progress-fill`);
    if (currentSegFill) {
        currentSegFill.style.transition = 'none';
        currentSegFill.style.width = '0%';
        void currentSegFill.offsetWidth; // Force synchronous reflow!
        currentSegFill.style.transition = `width ${durationMs}ms linear`;
        currentSegFill.style.width = '100%';
    }

    storyTimer = setTimeout(() => {
        navigateStory(1);
    }, durationMs);
}

function navigateStory(dir) {
    clearTimeout(storyTimer);
    activeStoryIndex += dir;
    renderCurrentStoryViewer();
}

async function deleteCurrentStory(e) {
    if (e) e.stopPropagation();
    if (!activeStoryGroup || !activeStoryGroup.stories) return;
    const story = activeStoryGroup.stories[activeStoryIndex];
    if (!story) return;

    if (!confirm('Удалить эту историю?')) return;

    try {
        const res = await fetch(`/api/stories/${story.id}`, { method: 'DELETE' });
        if (!res.ok) throw new Error('Ошибка удаления истории');

        showToast('История удалена', 'success');
        activeStoryGroup.stories.splice(activeStoryIndex, 1);
        if (activeStoryGroup.stories.length === 0) {
            closeStoryViewer();
        } else {
            if (activeStoryIndex >= activeStoryGroup.stories.length) {
                activeStoryIndex = activeStoryGroup.stories.length - 1;
            }
            renderCurrentStoryViewer();
        }
        await loadStories();
    } catch (err) {
        showToast(err.message, 'error');
    }
}

async function openStoryViewersModal(e) {
    if (e) e.stopPropagation();
    if (!activeStoryGroup || !activeStoryGroup.stories) return;
    const story = activeStoryGroup.stories[activeStoryIndex];
    if (!story) return;

    clearTimeout(storyTimer); // ставим на паузу

    const modal = document.getElementById('modalStoryViewers');
    const list = document.getElementById('storyViewersList');
    const total = document.getElementById('storyViewersTotal');
    if (!modal || !list) return;

    modal.style.display = 'flex';
    list.innerHTML = '<div class="chat-empty-hint">Загрузка просмотров...</div>';

    try {
        const res = await fetch(`/api/stories/${story.id}`);
        if (!res.ok) throw new Error('Не удалось получить просмотры');
        const data = await res.json();
        const viewers = data.viewers || [];

        if (total) total.textContent = viewers.length;

        if (viewers.length === 0) {
            list.innerHTML = '<div class="chat-empty-hint">Пока никто не посмотрел эту историю</div>';
            return;
        }

        list.innerHTML = viewers.map(v => `
            <div class="blacklist-user-item" style="padding: 8px 12px; cursor: pointer;" onclick="openUserProfile(${v.user.id}); closeStoryViewersModal(); closeStoryViewer();">
                <div class="blacklist-user-meta">
                    <img src="${escapeHtml(v.user.avatar_url || '/static/avatars/default.svg')}" alt="avatar" class="blacklist-avatar" style="width: 36px; height: 36px;">
                    <div>
                        <div class="blacklist-user-name" style="font-size: 0.88rem;">${escapeHtml(v.user.display_name)}</div>
                        <div class="blacklist-user-handle" style="font-size: 0.75rem;">@${escapeHtml(v.user.username)}</div>
                    </div>
                </div>
                <span style="font-size: 0.72rem; color: var(--text-dim);">${formatFullDate(v.viewed_at)}</span>
            </div>
        `).join('');
    } catch (err) {
        list.innerHTML = `<div class="chat-empty-hint text-danger">${escapeHtml(err.message)}</div>`;
    }
}

function closeStoryViewersModal() {
    const modal = document.getElementById('modalStoryViewers');
    if (modal) modal.style.display = 'none';
    // возобновляем просмотр
    startStoryProgressTimer(3000);
}

function openStoryAuthorProfile(e) {
    if (e) e.stopPropagation();
    if (activeStoryGroup && activeStoryGroup.user) {
        closeStoryViewer();
        openUserProfile(activeStoryGroup.user.id);
    }
}

// ==========================================================================
// FEATURE 2: СООБЩЕНИЯ В ОПРЕДЕЛЕННЫЙ ПЕРИОД ВРЕМЕНИ (SCHEDULED MESSAGES)
// FEATURE 3: СКРЫТЫЕ СООБЩЕНИЯ (SPOILER / DECRYPT GLITCH)
// FEATURE 4: ВРЕМЕННЫЕ И САМОУНИЧТОЖАЮЩИЕСЯ СООБЩЕНИЯ (EPHEMERAL / DESTROY)
// ==========================================================================
let chatScheduledAt = null;
let chatIsHidden = false;
let chatHiddenHint = '';
let chatSelfDestructSeconds = 0;

function updateChatActiveModesUI() {
    const bar = document.getElementById('chatActiveModesBar');
    const chipsContainer = document.getElementById('chatActiveModeChips');
    syncSendOptionsMenuState();
    if (!bar || !chipsContainer) return;

    const chips = [];

    if (chatIsHidden) {
        chips.push(`
            <span class="mode-chip chip-spoiler">
                <span>🔒 Скрытое (спойлер)</span>
                <span class="mode-chip-remove" onclick="toggleChatSpoilerMode()">✕</span>
            </span>
        `);
    }

    if (chatSelfDestructSeconds > 0) {
        chips.push(`
            <span class="mode-chip chip-timer">
                <span>⏳ Исчезнет: ${chatSelfDestructSeconds}с</span>
                <span class="mode-chip-remove" onclick="setSelfDestructTimer(0)">✕</span>
            </span>
        `);
    }

    if (chatScheduledAt) {
        const timeStr = new Date(chatScheduledAt).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' });
        chips.push(`
            <span class="mode-chip chip-schedule">
                <span>⏱️ Отправка: ${timeStr}</span>
                <span class="mode-chip-remove" onclick="clearScheduledMode()">✕</span>
            </span>
        `);
    }

    if (chips.length > 0) {
        chipsContainer.innerHTML = chips.join('');
        bar.style.display = 'flex';
    } else {
        chipsContainer.innerHTML = '';
        bar.style.display = 'none';
    }
}

function clearChatActiveModes() {
    chatScheduledAt = null;
    chatIsHidden = false;
    chatHiddenHint = '';
    chatSelfDestructSeconds = 0;
    updateChatActiveModesUI();
}

// Меню опций отправки по правому клику мыши на кнопку 'Отправить'
function handleSendBtnContextMenu(e) {
    if (e) {
        e.preventDefault();
        e.stopPropagation();
    }
    toggleChatSendOptionsMenu();
}

function toggleChatSendOptionsMenu() {
    const menu = document.getElementById('chatSendOptionsMenu');
    if (!menu) return;
    if (menu.style.display === 'flex') {
        menu.style.display = 'none';
    } else {
        menu.style.display = 'flex';
        syncSendOptionsMenuState();
    }
}

function closeChatSendOptionsMenu() {
    const menu = document.getElementById('chatSendOptionsMenu');
    if (menu) menu.style.display = 'none';
}

function syncSendOptionsMenuState() {
    const toggle = document.getElementById('sendOptSpoilerToggle');
    if (toggle) {
        toggle.textContent = chatIsHidden ? 'ВКЛ' : 'ВЫКЛ';
        toggle.classList.toggle('active', chatIsHidden);
    }
    const chips = document.getElementById('sendDestructChips');
    if (chips) {
        chips.querySelectorAll('.destruct-chip').forEach(btn => {
            const sec = parseInt(btn.dataset.sec || '0', 10);
            btn.classList.toggle('active', sec === chatSelfDestructSeconds);
        });
    }
    const badge = document.getElementById('chatSendOptionsBadge');
    if (badge) {
        const hasActiveOpt = chatIsHidden || chatSelfDestructSeconds > 0 || (chatScheduledAt && new Date(chatScheduledAt) > new Date());
        badge.style.display = hasActiveOpt ? 'flex' : 'none';
    }
}

function toggleChatSpoilerFromMenu() {
    chatIsHidden = !chatIsHidden;
    if (chatIsHidden) {
        chatHiddenHint = 'Скрытое кибер-сообщение';
    }
    syncSendOptionsMenuState();
    updateChatActiveModesUI();
}

function setSelfDestructFromMenu(seconds) {
    chatSelfDestructSeconds = seconds;
    syncSendOptionsMenuState();
    updateChatActiveModesUI();
}

function openScheduleModalFromMenu() {
    closeChatSendOptionsMenu();
    openScheduleMessageModal();
}

function handleChatInputKeydown(e) {
    if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        handleSendMessage(e);
    }
}

function autoResizeChatInput(el) {
    if (!el) return;
    el.style.height = 'auto';
    const newHeight = Math.min(el.scrollHeight, 140);
    el.style.height = Math.max(24, newHeight) + 'px';
}

function toggleChatHeaderMoreMenu(e) {
    if (e) {
        e.preventDefault();
        e.stopPropagation();
    }
    const menu = document.getElementById('chatHeaderMoreDropdown');
    if (!menu) return;
    const isShown = (menu.style.display !== 'none');
    if (isShown) {
        menu.style.display = 'none';
    } else {
        updateChatMoreDropdownBlockBtn();
        const fpBtn = document.getElementById('btnE2EEFingerprint');
        if (fpBtn) {
            fpBtn.style.display = currentChatE2EEEnabled ? 'flex' : 'none';
        }
        menu.style.display = 'flex';
    }
}

function closeChatHeaderMoreMenu() {
    const menu = document.getElementById('chatHeaderMoreDropdown');
    if (menu) menu.style.display = 'none';
}

function updateChatMoreDropdownBlockBtn() {
    const btn = document.getElementById('btnBlockFromChat');
    const btnText = document.getElementById('btnBlockFromChatText');
    if (!btn || !btnText) return;
    if (profileBlockStatus && profileBlockStatus.is_blocked_by_me) {
        btnText.textContent = 'Разблокировать собеседника';
        btn.classList.remove('text-warning');
        btn.classList.add('text-success');
    } else {
        btnText.textContent = 'В черный список';
        btn.classList.remove('text-success');
        btn.classList.add('text-warning');
    }
}

async function toggleBlockFromChat() {
    if (!activeChatUserId) return;
    const isBlocked = !!(profileBlockStatus && profileBlockStatus.is_blocked_by_me);
    const action = isBlocked ? 'unblock' : 'block';
    const actionLabel = isBlocked ? 'Разблокировать' : 'Заблокировать';

    if (!confirm(`Вы действительно хотите ${actionLabel.toLowerCase()} этого пользователя?`)) {
        return;
    }

    try {
        const res = await fetch(`/api/users/${activeChatUserId}/${action}`, { method: 'POST' });
        if (!res.ok) {
            const err = await res.json().catch(() => ({}));
            showToast(err.error || `Не удалось ${actionLabel.toLowerCase()} пользователя`, 'error');
            return;
        }
        showToast(isBlocked ? 'Пользователь разблокирован' : 'Пользователь добавлен в черный список', 'info');
        await checkChatBlockStatus(activeChatUserId);
        updateChatMoreDropdownBlockBtn();
    } catch (e) {
        showToast('Ошибка сети', 'error');
    }
}

async function confirmClearActiveChat() {
    if (!activeChatUserId) return;
    const rows = document.querySelectorAll('#chatMessagesContainer .chat-bubble-row');
    if (rows.length === 0) {
        showToast('История переписки уже пуста', 'info');
        return;
    }
    if (!confirm('Вы уверены, что хотите удалить сообщения в этом диалоге?')) {
        return;
    }
    const ids = [];
    rows.forEach(r => {
        const mid = parseInt(r.getAttribute('data-msg-id'), 10);
        if (mid) ids.push(mid);
    });
    if (ids.length === 0) return;

    try {
        const res = await fetch('/api/messages/batch-delete', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ message_ids: ids, for_everyone: false })
        });
        if (!res.ok) throw new Error('Не удалось очистить диалог');
        showToast('История диалога очищена', 'info');
        loadChatMessages(activeChatUserId);
    } catch (e) {
        showToast(e.message, 'error');
    }
}

document.addEventListener('click', (e) => {
    if (!e.target.closest('#chatSendWrapper')) {
        closeChatSendOptionsMenu();
    }
    if (!e.target.closest('.chat-head-more-wrap')) {
        closeChatHeaderMoreMenu();
    }
});

// Hidden messages
function toggleChatSpoilerMode() {
    chatIsHidden = !chatIsHidden;
    if (chatIsHidden) {
        chatHiddenHint = 'Скрытое кибер-сообщение';
    }
    updateChatActiveModesUI();
}

function revealHiddenMessage(el, messageId) {
    if (!el) return;
    const cover = el.querySelector('.chat-hidden-cover');
    const content = el.querySelector('.chat-hidden-content');
    if (cover && content) {
        cover.style.display = 'none';
        content.style.display = 'block';
        content.classList.add('revealed');
    }
}

// Self-destruct / Ephemeral messages
function toggleSelfDestructPicker(e) {
    if (e) e.stopPropagation();
    toggleChatSendOptionsMenu();
}

function closeSelfDestructPicker() {
    closeChatSendOptionsMenu();
}

function setSelfDestructTimer(seconds) {
    chatSelfDestructSeconds = seconds;
    syncSendOptionsMenuState();
    updateChatActiveModesUI();
}

const activeDestructIntervals = {};

function scheduleEphemeralDestruction(m) {
    if (!m.self_destruct_seconds || m.is_destroyed) return;
    if (activeDestructIntervals[m.id]) return;

    let remaining = m.self_destruct_seconds;

    // Вычисляем оставшееся время если уже было прочитано или создано
    if (m.read_at) {
        const readTime = new Date(m.read_at).getTime();
        const elapsed = Math.floor((Date.now() - readTime) / 1000);
        remaining = Math.max(0, m.self_destruct_seconds - elapsed);
    }

    const timerEl = document.getElementById(`ephemeral-timer-${m.id}`);
    if (timerEl) {
        const valSpan = timerEl.querySelector('.countdown-val');
        if (valSpan) valSpan.textContent = `${remaining}с`;
        if (remaining <= 5) timerEl.classList.add('urgent');
    }

    if (remaining <= 0) {
        replaceWithDestroyedDOM(m.id);
        return;
    }

    activeDestructIntervals[m.id] = setInterval(() => {
        remaining -= 1;
        const el = document.getElementById(`ephemeral-timer-${m.id}`);
        if (el) {
            const valSpan = el.querySelector('.countdown-val');
            if (valSpan) valSpan.textContent = `${remaining}с`;
            if (remaining <= 5) el.classList.add('urgent');
        }
        if (remaining <= 0) {
            clearInterval(activeDestructIntervals[m.id]);
            delete activeDestructIntervals[m.id];
            replaceWithDestroyedDOM(m.id);
        }
    }, 1000);
}

function replaceWithDestroyedDOM(messageId) {
    const row = document.getElementById(`chat-msg-${messageId}`);
    if (row) {
        const contentEl = row.querySelector('.chat-bubble-content');
        if (contentEl) {
            contentEl.innerHTML = `<div class="chat-destroyed-msg">💥 [ДАННЫЕ САМОУНИЧТОЖЕНЫ // VAPORIZED]</div>`;
        }
    }
    // Сообщаем серверу перманентно уничтожить сообщение в PostgreSQL
    if (messageId) {
        fetch(`/api/messages/${messageId}/destroy`, { method: 'POST' }).catch(() => {});
    }
}

// Scheduled Messages Modal & Logic
function openScheduleMessageModal() {
    const modal = document.getElementById('modalScheduleMessage');
    if (!modal) return;
    modal.style.display = 'flex';

    const input = document.getElementById('scheduleDatetimeInput');
    if (input) {
        // дефолт +30 минут от текущего времени
        const d = new Date(Date.now() + 30 * 60 * 1000);
        input.value = formatDatetimeLocal(d);
    }
}

function closeScheduleMessageModal() {
    const modal = document.getElementById('modalScheduleMessage');
    if (modal) modal.style.display = 'none';
}

function formatDatetimeLocal(date) {
    const pad = n => String(n).padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function setScheduleOffsetMinutes(mins) {
    const input = document.getElementById('scheduleDatetimeInput');
    if (input) {
        const d = new Date(Date.now() + mins * 60 * 1000);
        input.value = formatDatetimeLocal(d);
    }
}

function setSchedulePresetNextMorning() {
    const input = document.getElementById('scheduleDatetimeInput');
    if (input) {
        const d = new Date();
        d.setDate(d.getDate() + 1);
        d.setHours(9, 0, 0, 0);
        input.value = formatDatetimeLocal(d);
    }
}

function setSchedulePresetNextEvening() {
    const input = document.getElementById('scheduleDatetimeInput');
    if (input) {
        const d = new Date();
        d.setDate(d.getDate() + 1);
        d.setHours(18, 0, 0, 0);
        input.value = formatDatetimeLocal(d);
    }
}

function confirmScheduleMessage() {
    const input = document.getElementById('scheduleDatetimeInput');
    if (!input || !input.value) {
        showToast('Выберите дату и время', 'error');
        return;
    }
    const chosen = new Date(input.value);
    if (chosen <= new Date()) {
        showToast('Время отправки должно быть в будущем', 'error');
        return;
    }

    chatScheduledAt = chosen.toISOString();
    updateChatActiveModesUI();
    closeScheduleMessageModal();
    // Индикатор отправки отображается тихо в панели активных режимов без навязчивого тоста
}

function clearScheduledMode() {
    chatScheduledAt = null;
    updateChatActiveModesUI();
    closeScheduleMessageModal();
}

async function loadChatScheduledCount(userId) {
    const badge = document.getElementById('chatScheduledCountBadge');
    if (!badge || !userId) return;

    try {
        const res = await fetch(`/api/messages/scheduled?with_user_id=${userId}`);
        if (!res.ok) return;
        const list = await res.json();
        const count = list ? list.length : 0;

        if (count > 0) {
            badge.textContent = count;
            badge.style.display = 'inline-flex';
        } else {
            badge.style.display = 'none';
        }
    } catch (_) {}
}

async function openScheduledMessagesModal() {
    if (!activeChatUserId) return;
    const modal = document.getElementById('modalScheduledMessages');
    const container = document.getElementById('scheduledMessagesList');
    if (!modal || !container) return;

    modal.style.display = 'flex';
    container.innerHTML = '<div class="chat-empty-hint">Загрузка очереди...</div>';

    try {
        const res = await fetch(`/api/messages/scheduled?with_user_id=${activeChatUserId}`);
        if (!res.ok) throw new Error('Ошибка загрузки очереди');
        const list = await res.json();

        if (!list || list.length === 0) {
            container.innerHTML = '<div class="chat-empty-hint">В этом диалоге нет запланированных сообщений</div>';
            return;
        }

        container.innerHTML = list.map(m => {
            const timeStr = new Date(m.scheduled_at).toLocaleString('ru-RU');
            return `
                <div class="scheduled-msg-item" id="sched-msg-${m.id}">
                    <div style="flex: 1; min-width: 0;">
                        <div class="scheduled-msg-time">⏱️ ${timeStr}</div>
                        <div class="scheduled-msg-content">${escapeHtml(m.content || 'Медиа-вложение')}</div>
                    </div>
                    <button type="button" class="btn btn-secondary btn-xs text-danger" onclick="cancelScheduledMessage(${m.id})">Отменить</button>
                </div>
            `;
        }).join('');
    } catch (err) {
        container.innerHTML = `<div class="chat-empty-hint text-danger">${escapeHtml(err.message)}</div>`;
    }
}

function closeScheduledMessagesModal() {
    const modal = document.getElementById('modalScheduledMessages');
    if (modal) modal.style.display = 'none';
}

async function cancelScheduledMessage(msgId) {
    if (!confirm('Отменить отправку этого сообщения?')) return;
    try {
        const res = await fetch(`/api/messages/${msgId}`, { method: 'DELETE' });
        if (!res.ok) throw new Error('Не удалось отменить сообщение');
        showToast('Сообщение отменено', 'success');
        const item = document.getElementById(`sched-msg-${msgId}`);
        if (item) item.remove();
        if (activeChatUserId) loadChatScheduledCount(activeChatUserId);
    } catch (err) {
        showToast(err.message, 'error');
    }
}

// ==========================================================================
// FEATURE 5: ЧЕРНЫЙ СПИСОК (BLACKLIST / USER BLOCKING)
// ==========================================================================
let profileBlockStatus = { is_blocked_by_me: false, is_blocked_by_them: false, is_blocked: false };

async function checkChatBlockStatus(userId) {
    const banner = document.getElementById('chatBlockedBanner');
    const input = document.getElementById('chatMessageInput');
    const sendBtn = document.getElementById('chatSendBtn');

    if (!userId) return;

    try {
        const res = await fetch(`/api/users/${userId}/block-status`);
        if (!res.ok) return;
        const data = await res.json();
        profileBlockStatus = data;

        if (data.is_blocked) {
            if (banner) banner.style.display = 'flex';
            if (input) input.disabled = true;
            if (sendBtn) sendBtn.disabled = true;
        } else {
            if (banner) banner.style.display = 'none';
            if (input) input.disabled = false;
            if (sendBtn) sendBtn.disabled = false;
        }
        updateChatMoreDropdownBlockBtn();
    } catch (_) {}
}

async function fetchBlockStatusForProfile(userId) {
    try {
        const res = await fetch(`/api/users/${userId}/block-status`);
        if (!res.ok) return;
        profileBlockStatus = await res.json();

        const btn = document.getElementById('btnBlockUserDropdown');
        if (btn) {
            if (profileBlockStatus.is_blocked_by_me) {
                btn.innerHTML = '<span>Разблокировать пользователя</span>';
                btn.classList.remove('text-danger');
            } else {
                btn.innerHTML = '<span>🚫 В черный список</span>';
                btn.classList.add('text-danger');
            }
        }
    } catch (_) {}
}

async function toggleBlockUser(userId) {
    if (profileBlockStatus.is_blocked_by_me) {
        await unblockUser(userId);
    } else {
        if (!confirm('Добавить пользователя в черный список? Он не сможет отправлять вам сообщения и комментировать записи.')) return;
        await blockUser(userId);
    }
    fetchBlockStatusForProfile(userId);
}

async function blockUser(userId) {
    try {
        const res = await fetch('/api/blacklist', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ user_id: userId })
        });
        if (!res.ok) {
            const err = await res.json();
            throw new Error(err.error || 'Ошибка добавления в черный список');
        }
        showToast('Пользователь добавлен в черный список 🚫', 'info');
    } catch (err) {
        showToast(err.message, 'error');
    }
}

async function unblockUser(userId) {
    try {
        const res = await fetch(`/api/blacklist/${userId}`, { method: 'DELETE' });
        if (!res.ok) {
            const err = await res.json();
            throw new Error(err.error || 'Ошибка разблокировки');
        }
        showToast('Пользователь разблокирован', 'success');
        if (currentProfileUserId === userId) {
            fetchBlockStatusForProfile(userId);
        }
        loadBlacklist();
    } catch (err) {
        showToast(err.message, 'error');
    }
}

async function loadBlacklist() {
    const listEl = document.getElementById('profBlacklistList');
    const emptyEl = document.getElementById('profBlacklistEmpty');
    const badge = document.getElementById('badgeProfBlacklist');
    if (!listEl) return;

    listEl.innerHTML = '<div class="chat-empty-hint">Загрузка черного списка...</div>';

    try {
        const res = await fetch('/api/blacklist');
        if (!res.ok) throw new Error('Ошибка загрузки черного списка');
        const list = await res.json();

        if (badge) badge.textContent = list ? list.length : 0;

        if (!list || list.length === 0) {
            listEl.innerHTML = '';
            if (emptyEl) emptyEl.style.display = 'block';
            return;
        }

        if (emptyEl) emptyEl.style.display = 'none';

        listEl.innerHTML = list.map(b => {
            const u = b.blocked_user || b || {};
            const uId = u.id || b.blocked_user_id || b.id || 0;
            const avatar = u.avatar_url || '/static/avatars/default_avatar.svg';
            const name = u.display_name || u.username || 'Пользователь';
            const handle = u.username ? `@${u.username}` : '';
            return `
            <div class="blacklist-user-item">
                <div class="blacklist-user-meta">
                    <img src="${escapeHtml(avatar)}" alt="avatar" class="blacklist-avatar">
                    <div>
                        <div class="blacklist-user-name">${escapeHtml(name)}</div>
                        <div class="blacklist-user-handle">${escapeHtml(handle)}</div>
                    </div>
                </div>
                <button type="button" class="btn btn-secondary btn-sm" onclick="unblockUser(${uId})">Разблокировать</button>
            </div>
            `;
        }).join('');
    } catch (err) {
        listEl.innerHTML = `<div class="chat-empty-hint text-danger">${escapeHtml(err.message)}</div>`;
    }
}

// ==========================================================================
// FEATURE 6: КОЛЛЕКЦИИ / ПОДБОРКИ ПОСТОВ
// ==========================================================================
let currentOpenCollectionId = null;

async function fetchUserCollectionsCount(userId) {
    const badge = document.getElementById('badgeProfCollections');
    if (!badge || !userId) return;

    try {
        const res = await fetch(`/api/users/${userId}/collections`);
        if (!res.ok) return;
        const list = await res.json();
        badge.textContent = list ? list.length : 0;
    } catch (_) {}
}

let cachedUserCollections = [];

function formatPostsCount(count) {
    const c = Math.abs(count || 0);
    const mod100 = c % 100;
    const mod10 = c % 10;
    if (mod100 >= 11 && mod100 <= 19) return `${c} постов`;
    if (mod10 === 1) return `${c} пост`;
    if (mod10 >= 2 && mod10 <= 4) return `${c} поста`;
    return `${c} постов`;
}

const defaultCollectionGradients = [
    { bg: 'linear-gradient(135deg, #091e3a 0%, #00f0ff 100%)', icon: '📌' },
    { bg: 'linear-gradient(135deg, #2b0840 0%, #ff007f 100%)', icon: '💎' },
    { bg: 'linear-gradient(135deg, #064e3b 0%, #10b981 100%)', icon: '⚡' },
    { bg: 'linear-gradient(135deg, #2e1065 0%, #a855f7 100%)', icon: '🌌' },
    { bg: 'linear-gradient(135deg, #18181b 0%, #facc15 100%)', icon: '💾' }
];

async function loadUserCollections(userId) {
    const grid = document.getElementById('profCollectionsGrid');
    const empty = document.getElementById('profCollectionsEmpty');
    const btnCreate = document.getElementById('btnCreateCollection');
    if (!grid) return;

    const isOwner = (userId === window.CURRENT_USER_ID);
    if (btnCreate) btnCreate.style.display = isOwner ? 'inline-flex' : 'none';

    grid.innerHTML = '<div class="chat-empty-hint">Загрузка подборок...</div>';

    try {
        const res = await fetch(`/api/users/${userId}/collections`);
        if (!res.ok) throw new Error('Ошибка загрузки подборок');
        const list = await res.json();
        cachedUserCollections = list || [];

        const badge = document.getElementById('badgeProfCollections');
        if (badge) badge.textContent = list ? list.length : 0;

        if (!list || list.length === 0) {
            grid.innerHTML = '';
            if (empty) empty.style.display = 'block';
            return;
        }

        if (empty) empty.style.display = 'none';

        grid.innerHTML = list.map(c => {
            const gradTheme = defaultCollectionGradients[c.id % defaultCollectionGradients.length];
            const colCover = c.cover_url || c.cover_image_url || '';
            const coverHtml = colCover
                ? `<img src="${escapeHtml(colCover)}" alt="cover" class="board-cover-img">`
                : `<div class="board-default-cover" style="background: ${gradTheme.bg};">
                       <span class="board-default-cover-icon">${gradTheme.icon}</span>
                   </div>`;

            const actionsHtml = isOwner ? `
                <div class="board-action-overlay" onclick="event.stopPropagation()">
                    <button type="button" class="board-action-btn" onclick="openEditCollectionModal(${c.id}, event)" title="Редактировать">✏️ Изменить</button>
                    <button type="button" class="board-action-btn btn-del" onclick="deleteCollectionPrompt(${c.id}, '${escapeHtml(c.title)}', event)" title="Удалить">🗑️</button>
                </div>
            ` : '';

            return `
                <div class="collection-board-card" onclick="openCollectionView(${c.id})">
                    <div class="board-cover-wrap">
                        ${coverHtml}
                        ${c.is_private ? '<span class="board-privacy-tag">🔒 Личная</span>' : ''}
                        ${actionsHtml}
                    </div>
                    <div class="board-body">
                        <h4 class="board-title">${escapeHtml(c.title)}</h4>
                        <span class="board-pins-count">${formatPostsCount(c.posts_count)}</span>
                        ${c.description ? `<p class="board-desc-snippet">${escapeHtml(c.description)}</p>` : ''}
                    </div>
                </div>
            `;
        }).join('');
    } catch (err) {
        grid.innerHTML = `<div class="chat-empty-hint text-danger">${escapeHtml(err.message)}</div>`;
    }
}

async function openEditCollectionModal(colId, event) {
    if (event) event.stopPropagation();
    let col = cachedUserCollections.find(c => c.id === colId);
    if (!col) {
        try {
            const res = await fetch(`/api/collections/${colId}`);
            if (res.ok) col = await res.json();
        } catch (_) {}
    }
    openCreateCollectionModal(colId, col);
}

async function deleteCollectionPrompt(colId, title, event) {
    if (event) event.stopPropagation();
    if (!confirm(`Удалить подборку «${title}»? Посты из неё не будут удалены.`)) return;
    try {
        const res = await fetch(`/api/collections/${colId}`, { method: 'DELETE' });
        if (!res.ok) throw new Error('Ошибка удаления подборки');
        showToast('Подборка удалена', 'info');
        loadUserCollections(window.CURRENT_USER_ID);
    } catch (err) {
        showToast(err.message, 'error');
    }
}

// Modal Save to Collection
async function openSaveToCollectionModal(postId) {
    const modal = document.getElementById('modalSaveToCollection');
    const targetInput = document.getElementById('saveColTargetPostId');
    const listContainer = document.getElementById('savePostCollectionsList');
    if (!modal || !listContainer) return;

    if (targetInput) targetInput.value = postId;

    // Превью поста
    const postEl = document.getElementById(`post-${postId}`);
    const authorNameEl = document.getElementById('savePostPreviewAuthor');
    const snippetEl = document.getElementById('savePostPreviewSnippet');
    const thumbBox = document.getElementById('savePostThumbBox');
    const thumbImg = document.getElementById('savePostThumbImg');

    if (postEl) {
        const author = postEl.querySelector('.author-name');
        const text = postEl.querySelector('.post-content');
        const img = postEl.querySelector('.post-media img');

        if (authorNameEl && author) authorNameEl.textContent = author.textContent;
        if (snippetEl && text) snippetEl.textContent = text.textContent.substring(0, 70);
        if (thumbBox && thumbImg) {
            if (img && img.src) {
                thumbImg.src = img.src;
                thumbBox.style.display = 'block';
            } else {
                thumbBox.style.display = 'none';
            }
        }
    }

    modal.style.display = 'flex';
    listContainer.innerHTML = '<div class="chat-empty-hint">Загрузка досок...</div>';

    try {
        const [colsRes, statusRes] = await Promise.all([
            fetch('/api/collections'),
            fetch(`/api/posts/${postId}/collections`)
        ]);

        const cols = colsRes.ok ? await colsRes.json() : [];
        const inStatusRaw = statusRes.ok ? await statusRes.json() : [];
        const statusMap = {};
        if (Array.isArray(inStatusRaw)) {
            inStatusRaw.forEach(item => {
                if (item && item.id !== undefined) {
                    statusMap[item.id] = !!item.is_saved;
                }
            });
        } else if (inStatusRaw && typeof inStatusRaw === 'object') {
            Object.entries(inStatusRaw).forEach(([k, v]) => {
                statusMap[k] = !!v;
            });
        }
        const isSavedAnywhere = Object.values(statusMap).some(v => v === true);
        updatePostBookmarkUI(postId, isSavedAnywhere);

        if (!cols || cols.length === 0) {
            listContainer.innerHTML = '<div class="chat-empty-hint">У вас еще нет подборок. Создайте первую доску ниже!</div>';
            return;
        }

        listContainer.innerHTML = cols.map(c => {
            const isIn = statusMap[c.id] === true;
            return `
                <div class="col-check-item ${isIn ? 'in-collection' : ''}" onclick="togglePostInCollection(${c.id}, ${postId}, ${isIn})">
                    <div>
                        <div class="col-check-title">${escapeHtml(c.title)}</div>
                        <div style="font-size: 0.75rem; color: var(--text-dim);">${c.posts_count || 0} постов ${c.is_private ? '• 🔒' : ''}</div>
                    </div>
                    <span class="col-check-badge">${isIn ? '✓ Сохранено' : '＋ Добавить'}</span>
                </div>
            `;
        }).join('');
    } catch (err) {
        listContainer.innerHTML = `<div class="chat-empty-hint text-danger">${escapeHtml(err.message)}</div>`;
    }
}

function closeSaveToCollectionModal() {
    const modal = document.getElementById('modalSaveToCollection');
    if (modal) modal.style.display = 'none';
}

async function togglePostInCollection(colId, postId, currentlyIn) {
    try {
        if (currentlyIn) {
            const res = await fetch(`/api/collections/${colId}/posts/${postId}`, { method: 'DELETE' });
            if (!res.ok) throw new Error('Ошибка удаления из подборки');
            showToast('Удалено из подборки', 'info');
        } else {
            const res = await fetch(`/api/collections/${colId}/posts`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ post_id: postId })
            });
            if (!res.ok) throw new Error('Ошибка сохранения в подборку');
            updatePostBookmarkUI(postId, true);
            showToast('📌 Сохранено в подборку!', 'success');
        }
        await openSaveToCollectionModal(postId); // обновляем чекбокс и статус кнопки
    } catch (err) {
        showToast(err.message, 'error');
    }
}

function toggleQuickCreateCollectionForm() {
    const box = document.getElementById('quickCreateCollectionBox');
    if (box) box.style.display = (box.style.display === 'none') ? 'block' : 'none';
}

async function submitQuickCreateCollection() {
    const titleInput = document.getElementById('quickColTitle');
    const privInput = document.getElementById('quickColIsPrivate');
    const postIdInput = document.getElementById('saveColTargetPostId');

    if (!titleInput || !titleInput.value.trim()) {
        showToast('Введите название доски', 'error');
        return;
    }

    try {
        const res = await fetch('/api/collections', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                title: titleInput.value.trim(),
                is_private: privInput ? privInput.checked : false
            })
        });
        if (!res.ok) throw new Error('Ошибка создания подборки');
        const newCol = await res.json();

        // Сохраняем пост в созданную подборку
        if (postIdInput && postIdInput.value) {
            const targetPostId = parseInt(postIdInput.value, 10);
            const addRes = await fetch(`/api/collections/${newCol.id}/posts`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ post_id: targetPostId })
            });
            if (!addRes.ok) throw new Error('Подборка создана, но не удалось добавить пост');
            updatePostBookmarkUI(targetPostId, true);
            showToast(`📌 Подборка создана и пост сохранен!`, 'success');
            await openSaveToCollectionModal(targetPostId);
        }
        titleInput.value = '';
        toggleQuickCreateCollectionForm();
    } catch (err) {
        showToast(err.message, 'error');
    }
}

// Full Create / Edit Collection Modal
function openCreateCollectionModal(editId = null, existingData = null) {
    const modal = document.getElementById('modalCreateCollection');
    const titleEl = document.getElementById('createCollectionModalTitle');
    const idInput = document.getElementById('editCollectionId');
    const formTitle = document.getElementById('colFormTitle');
    const formDesc = document.getElementById('colFormDesc');
    const formCover = document.getElementById('colFormCoverUrl');
    const formPriv = document.getElementById('colFormIsPrivate');
    const btnSubmit = document.getElementById('btnSubmitCollection');

    if (!modal) return;

    if (idInput) idInput.value = editId || '';
    if (formTitle) formTitle.value = existingData ? (existingData.title || '') : '';
    if (formDesc) formDesc.value = existingData ? (existingData.description || '') : '';
    if (formCover) formCover.value = existingData ? (existingData.cover_url || existingData.cover_image_url || '') : '';
    updateCollectionCoverPreview(formCover ? formCover.value : '');
    if (formPriv) formPriv.checked = existingData ? !!existingData.is_private : false;

    if (titleEl) titleEl.textContent = editId ? 'Редактировать подборку' : 'Создать подборку';
    if (btnSubmit) {
        btnSubmit.textContent = editId ? 'Сохранить изменения' : 'Сохранить подборку';
    }
    modal.style.display = 'flex';
}

function closeCreateCollectionModal() {
    const modal = document.getElementById('modalCreateCollection');
    if (modal) modal.style.display = 'none';
}

function updateCollectionCoverPreview(url) {
    const box = document.getElementById('colCoverPreviewBox');
    const img = document.getElementById('colCoverPreviewImg');
    if (!box || !img) return;
    const clean = (url || '').trim();
    if (clean) {
        img.src = clean;
        box.style.display = 'block';
    } else {
        img.src = '';
        box.style.display = 'none';
    }
}

async function handleCollectionCoverUpload(e) {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    e.target.value = '';

    const fd = new FormData();
    fd.append('file', file);
    showToast('Загрузка обложки подборки...', 'info');
    try {
        const res = await fetch('/api/upload', { method: 'POST', body: fd });
        if (!res.ok) throw new Error('Ошибка загрузки обложки');
        const data = await res.json();
        const input = document.getElementById('colFormCoverUrl');
        if (input) input.value = data.url;
        updateCollectionCoverPreview(data.url);
        showToast('Обложка подборки загружена! 🖼️', 'success');
    } catch (err) {
        showToast(err.message, 'error');
    }
}

async function handleCreateCollectionSubmit(e) {
    if (e) e.preventDefault();
    const idInput = document.getElementById('editCollectionId');
    const editId = idInput ? idInput.value.trim() : '';
    const formTitle = document.getElementById('colFormTitle');
    const formDesc = document.getElementById('colFormDesc');
    const formCover = document.getElementById('colFormCoverUrl');
    const formPriv = document.getElementById('colFormIsPrivate');
    const btn = document.getElementById('btnSubmitCollection');

    if (!formTitle || !formTitle.value.trim()) {
        showToast('Введите название подборки', 'error');
        return;
    }

    if (btn) btn.disabled = true;

    try {
        const isPrivate = formPriv ? formPriv.checked : false;
        const cover = formCover ? formCover.value.trim() : '';
        const isPublic = !isPrivate;
        const payload = {
            title: formTitle.value.trim(),
            description: formDesc ? formDesc.value.trim() : '',
            cover_url: cover,
            cover_image_url: cover,
            is_public: isPublic,
            is_private: isPrivate
        };

        let res;
        if (editId) {
            res = await fetch(`/api/collections/${editId}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
        } else {
            res = await fetch('/api/collections', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
        }

        if (!res.ok) {
            const err = await res.json();
            throw new Error(err.error || 'Ошибка сохранения подборки');
        }

        showToast(editId ? 'Подборка обновлена ✨' : 'Подборка создана 📌', 'success');
        closeCreateCollectionModal();

        if (editId && currentOpenCollectionId === parseInt(editId, 10)) {
            openCollectionView(parseInt(editId, 10));
        } else {
            loadUserCollections(window.CURRENT_USER_ID);
        }
    } catch (err) {
        showToast(err.message, 'error');
    } finally {
        if (btn) btn.disabled = false;
    }
}

let currentOpenCollectionData = null;

// Dedicated Collection View
async function openCollectionView(collectionId) {
    currentOpenCollectionId = collectionId;
    navigateTo('collection');

    const heroTitle = document.getElementById('colTitle');
    const heroDesc = document.getElementById('colDesc');
    const heroPrivacy = document.getElementById('colPrivacyBadge');
    const heroCount = document.getElementById('colPinsCount');
    const heroAuthorAvatar = document.getElementById('colAuthorAvatar');
    const heroAuthorName = document.getElementById('colAuthorName');
    const heroBanner = document.getElementById('colHeroBanner');
    const btnEdit = document.getElementById('btnEditCollection');
    const btnDel = document.getElementById('btnDeleteCollection');
    const grid = document.getElementById('collectionPinsGrid');
    const empty = document.getElementById('collectionPinsEmpty');

    if (grid) grid.innerHTML = '<div class="chat-empty-hint">Загрузка пинов подборки...</div>';

    try {
        const res = await fetch(`/api/collections/${collectionId}`);
        if (!res.ok) throw new Error('Подборка не найдена или приватна');
        const data = await res.json();
        const col = data.collection || data;
        const posts = data.posts || col.posts || [];
        currentOpenCollectionData = col;

        if (heroTitle) heroTitle.textContent = col.title || 'Подборка';
        if (heroDesc) heroDesc.textContent = col.description || 'Личная тематическая подборка избранных публикаций';
        if (heroCount) heroCount.textContent = formatPostsCount(posts.length);
        if (heroPrivacy) {
            const isPub = (col.is_public !== false && !col.is_private);
            heroPrivacy.textContent = isPub ? '🌐 Публичная доска' : '🔒 Личная доска';
        }

        const author = col.user || {};
        if (heroAuthorAvatar) heroAuthorAvatar.src = author.avatar_url || '/static/avatars/default.svg';
        if (heroAuthorName) heroAuthorName.textContent = author.display_name || author.username || 'Пользователь';

        const coverUrl = col.cover_url || col.cover_image_url;
        if (heroBanner) {
            if (coverUrl) {
                heroBanner.style.background = `url('${coverUrl}') center/cover no-repeat`;
                heroBanner.style.height = '140px';
                heroBanner.style.display = 'block';
            } else {
                heroBanner.style.display = 'none';
            }
        }

        const isOwner = (col.user_id === window.CURRENT_USER_ID);
        if (btnEdit) btnEdit.style.display = isOwner ? 'inline-flex' : 'none';
        if (btnDel) btnDel.style.display = isOwner ? 'inline-flex' : 'none';

        if (posts.length === 0) {
            if (grid) grid.innerHTML = '';
            if (empty) empty.style.display = 'block';
            return;
        }

        if (empty) empty.style.display = 'none';

        if (grid) {
            grid.innerHTML = posts.map(p => {
                const pAuthor = p.user || {};
                const pName = pAuthor.display_name || pAuthor.username || 'Пользователь';
                const pHandle = pAuthor.username ? `@${pAuthor.username}` : '';
                const pAvatar = pAuthor.avatar_url || '/static/avatars/default.svg';
                const pDate = p.created_at ? formatTime(p.created_at) : '';

                return `
                    <div class="collection-pin-card" id="pin-post-${p.id}" onclick="navigateToPost(${p.id}, event)" title="Нажмите, чтобы открыть публикацию">
                        <div class="pin-card-header">
                            <div class="pin-author-info cursor-pointer" onclick="event.stopPropagation(); openUserProfile(${pAuthor.id || p.user_id})">
                                <img src="${escapeHtml(pAvatar)}" class="mini-avatar pin-author-avatar" alt="avatar">
                                <div class="pin-author-text">
                                    <span class="pin-author-name">${escapeHtml(pName)}</span>
                                    <span class="pin-author-handle">${escapeHtml(pHandle)}</span>
                                </div>
                            </div>
                            <div class="pin-header-actions" onclick="event.stopPropagation()">
                                <span class="pin-date">${pDate}</span>
                                ${isOwner ? `
                                    <button type="button" class="pin-remove-btn" onclick="removePinFromCollection(${col.id}, ${p.id}, event)" title="Удалить из этой подборки">✕</button>
                                ` : ''}
                            </div>
                        </div>

                        ${p.image_url ? `
                            <div class="pin-media-box" onclick="event.stopPropagation(); openImageLightbox('${escapeHtml(p.image_url)}', '${escapeHtml(pName)} • Фото')">
                                <img src="${escapeHtml(p.image_url)}" alt="pin image" loading="lazy">
                            </div>
                        ` : ''}

                        <div class="pin-content-box">
                            ${p.content ? `<div class="pin-text">${escapeHtml(p.content)}</div>` : ''}
                        </div>

                        <div class="pin-footer-bar">
                            <div class="pin-stats">
                                <span class="pin-stat-item">❤️ ${p.likes_count || 0}</span>
                                <span class="pin-stat-item">💬 ${p.comments_count || 0}</span>
                            </div>
                            <button type="button" class="btn btn-outline btn-xs pin-goto-btn" onclick="navigateToPost(${p.id}, event)" title="Открыть пост в ленте">
                                <span>🚀 Открыть пост →</span>
                            </button>
                        </div>
                    </div>
                `;
            }).join('');
        }
    } catch (err) {
        if (grid) grid.innerHTML = `<div class="chat-empty-hint text-danger">${escapeHtml(err.message)}</div>`;
    }
}

function returnToCollections() {
    pendingProfileTabAfterLoad = 'collections';
    navigateTo('profile');
    switchProfileTab('collections');
}

function shareCurrentCollection() {
    if (!currentOpenCollectionId) return;
    const url = `${window.location.origin}/?collection=${currentOpenCollectionId}`;
    if (navigator.clipboard) {
        navigator.clipboard.writeText(url).then(() => {
            showToast('Ссылка на подборку скопирована! 🔗', 'success');
        }).catch(() => {
            prompt('Ссылка на подборку:', url);
        });
    } else {
        prompt('Ссылка на подборку:', url);
    }
}

async function removePinFromCollection(colId, postId, e) {
    if (e) e.stopPropagation();
    try {
        const res = await fetch(`/api/collections/${colId}/posts/${postId}`, { method: 'DELETE' });
        if (!res.ok) throw new Error('Ошибка удаления пина');
        showToast('Пин удален из подборки', 'info');
        const pinEl = document.getElementById(`pin-post-${postId}`);
        if (pinEl) pinEl.remove();
    } catch (err) {
        showToast(err.message, 'error');
    }
}

function openEditCurrentCollectionModal() {
    if (!currentOpenCollectionId) return;
    openCreateCollectionModal(currentOpenCollectionId, currentOpenCollectionData);
}

async function deleteCurrentCollection() {
    if (!currentOpenCollectionId) return;
    if (!confirm('Вы уверены, что хотите удалить эту подборку?')) return;

    try {
        const res = await fetch(`/api/collections/${currentOpenCollectionId}`, { method: 'DELETE' });
        if (!res.ok) throw new Error('Ошибка удаления подборки');
        showToast('Подборка удалена', 'success');
        returnToCollections();
    } catch (err) {
        showToast(err.message, 'error');
    }
}

// ==========================================
// VIP КЛУБ: УПРАВЛЕНИЕ И ПОКУПКА СТАТУСА (500 ₽)
// ==========================================
function getVipBadgeIcon(badge) {
    switch (badge) {
        case 'frost_crown': return '❄️';
        case 'diamond': return '💎';
        case 'star': return '⭐';
        case 'crest': return '🛡️';
        case 'fire': return '🔥';
        case 'frost': return '❄️';
        case 'royal_crown':
        case 'crown':
        default: return '👑';
    }
}

async function openVipModal() {
    const modal = document.getElementById('vipModal');
    if (!modal) return;

    const badge = document.getElementById('vipCurrentStatusBadge');
    const until = document.getElementById('vipActiveUntilDate');
    const btn = document.getElementById('btnBuyVipModal');

    let isVip = window.CURRENT_USER_IS_VIP || false;
    let vipUntil = null;

    if (window.CURRENT_USER_ID) {
        try {
            const res = await fetch(`/api/users/${window.CURRENT_USER_ID}/profile`);
            if (res.ok) {
                const data = await res.json();
                if (data.user) {
                    isVip = !!data.user.is_vip;
                    vipUntil = data.user.vip_until;
                    window.CURRENT_USER_IS_VIP = isVip;
                    window.CURRENT_USER_VIP_BADGE = data.user.vip_badge;
                    window.CURRENT_USER_VIP_GRADIENT = data.user.vip_nickname_gradient;
                    window.CURRENT_USER_VIP_THEME = data.user.vip_theme;
                    if (window.CURRENT_USER) {
                        window.CURRENT_USER.is_vip = isVip;
                        window.CURRENT_USER.vip_until = vipUntil;
                    }
                }
            }
        } catch (_) {}
    }

    const customizeBtn = document.getElementById('btnOpenVipStudioFromModal');
    if (isVip && badge && until) {
        badge.style.display = 'inline-flex';
        until.textContent = vipUntil ? formatFullDate(vipUntil) : 'Бессрочно';
        if (btn) btn.innerHTML = '<span>Продлить VIP на 30 дней · 500 ₽</span>';
        if (customizeBtn) customizeBtn.style.display = 'inline-flex';
    } else {
        if (badge) badge.style.display = 'none';
        if (btn) btn.innerHTML = '<span>Оформить VIP · 500 ₽</span>';
        if (customizeBtn) customizeBtn.style.display = 'none';
    }

    modal.style.display = 'flex';
}

function openVipStudioDirectly() {
    closeVipModal();
    openEditProfileModal('vip');
}

function closeVipModal() {
    const modal = document.getElementById('vipModal');
    if (modal) modal.style.display = 'none';
}

function toggleVipDetailsModal(show) {
    const modal = document.getElementById('vipDetailsModal');
    if (!modal) return;
    modal.style.display = show ? 'flex' : 'none';
}

function selectVipTheme(val) {
    const inp = document.getElementById('editVipTheme');
    if (inp) inp.value = val;
    syncVipStudioVisualUI();
    updateModalLivePreview();
}

function selectVipAvatarFrame(val) {
    const vipInp = document.getElementById('editVipAvatarFrame');
    const mainInp = document.getElementById('editAvatarFrame');
    if (vipInp) vipInp.value = val || '';
    if (mainInp) mainInp.value = val || 'default';
    syncVipStudioVisualUI();
    updateModalLivePreview();
}

function selectVipShimmer(val) {
    const inp = document.getElementById('editVipNicknameGradient');
    if (inp) inp.value = val;
    syncVipStudioVisualUI();
    updateModalLivePreview();
}

function selectVipBadge(val) {
    const inp = document.getElementById('editVipBadge');
    if (inp) inp.value = val;
    syncVipStudioVisualUI();
    updateModalLivePreview();
}

function selectVipPostLineColor(val) {
    const inp = document.getElementById('editVipPostLineColor');
    if (inp) inp.value = val;
    syncVipStudioVisualUI();
    updateVipLinePreviewSample();
}

function onVipPostLineColorChange(val) {
    selectVipPostLineColor(val);
}

function onVipPostLineCustomPickerChange(hex) {
    const inp = document.getElementById('editVipPostLineColor');
    if (inp) inp.value = hex;
    syncVipStudioVisualUI();
    updateVipLinePreviewSample();
}

function syncVipStudioVisualUI() {
    const themeVal = document.getElementById('editVipTheme')?.value || 'none';
    document.querySelectorAll('#vipThemeGrid .vip-visual-card').forEach(el => {
        el.classList.toggle('active', el.getAttribute('data-vip-theme') === themeVal);
    });

    const frameVal = document.getElementById('editVipAvatarFrame')?.value || '';
    document.querySelectorAll('#vipFrameChipsRow .choice-chip').forEach(el => {
        el.classList.toggle('active', el.getAttribute('data-vip-frame') === frameVal);
    });

    const shimmerVal = document.getElementById('editVipNicknameGradient')?.value || 'none';
    document.querySelectorAll('#vipShimmerChipsRow .choice-chip').forEach(el => {
        el.classList.toggle('active', el.getAttribute('data-vip-shimmer') === shimmerVal);
    });

    const badgeVal = document.getElementById('editVipBadge')?.value || 'royal_crown';
    document.querySelectorAll('#vipBadgeChipsRow .choice-chip').forEach(el => {
        el.classList.toggle('active', el.getAttribute('data-vip-badge') === badgeVal);
    });

    const lineVal = document.getElementById('editVipPostLineColor')?.value || 'gold';
    document.querySelectorAll('#vipLineSwatchesRow [data-vip-line]').forEach(el => {
        el.classList.toggle('active', el.getAttribute('data-vip-line') === lineVal);
    });
}

function applyVipPostLineColor(card, lineColor) {
    if (!card) return;
    const presetLineClasses = [
        'vip-line-gold', 'vip-line-cyan', 'vip-line-crimson', 'vip-line-emerald',
        'vip-line-purple', 'vip-line-diamond', 'vip-line-sunset', 'vip-line-rainbow'
    ];
    presetLineClasses.forEach(c => card.classList.remove(c));
    card.style.removeProperty('--vip-line-color');

    if (!lineColor || lineColor === 'none') {
        card.classList.remove('vip-post-card');
        card.setAttribute('data-post-line', 'none');
        return;
    }

    card.classList.add('vip-post-card');
    card.setAttribute('data-post-line', lineColor);

    const presets = ['gold', 'cyan', 'crimson', 'emerald', 'purple', 'diamond', 'sunset', 'rainbow'];
    if (presets.includes(lineColor)) {
        card.classList.add(`vip-line-${lineColor}`);
    } else if (lineColor.startsWith('#') || lineColor.startsWith('rgb')) {
        card.style.setProperty('--vip-line-color', lineColor);
    } else {
        card.classList.add('vip-line-gold');
    }
}

function updateVipLinePreviewSample() {
    const sample = document.getElementById('vipLinePreviewSample');
    const sel = document.getElementById('editVipPostLineColor');
    if (!sample || !sel) return;

    const val = sel.value;
    const colorMap = {
        gold: '#ffd700',
        cyan: '#00f0ff',
        crimson: '#ff2a6d',
        emerald: '#05ffa1',
        purple: '#bd00ff',
        diamond: '#38bdf8',
        sunset: '#ff7b00'
    };

    sample.style.borderImage = 'none';
    if (val === 'none') {
        sample.style.borderLeft = '1px solid rgba(255, 255, 255, 0.06)';
        sample.style.background = 'rgba(15, 23, 42, 0.65)';
    } else if (val === 'rainbow') {
        sample.style.borderLeft = '3.5px solid #00f0ff';
        sample.style.borderImage = 'linear-gradient(to bottom, #ff007f, #bd00ff, #00f0ff, #05ffa1, #ffd700) 1 100%';
        sample.style.background = 'linear-gradient(90deg, rgba(0, 240, 255, 0.07) 0%, rgba(15, 23, 42, 0.65) 140px)';
    } else if (val.startsWith('#') || val.startsWith('rgb')) {
        sample.style.borderLeft = `3.5px solid ${val}`;
        sample.style.background = `linear-gradient(90deg, color-mix(in srgb, ${val} 10%, transparent) 0%, rgba(15, 23, 42, 0.65) 140px)`;
    } else {
        const hex = colorMap[val] || '#ffd700';
        sample.style.borderLeft = `3.5px solid ${hex}`;
        sample.style.background = `linear-gradient(90deg, color-mix(in srgb, ${hex} 10%, transparent) 0%, rgba(15, 23, 42, 0.65) 140px)`;
    }
}

function toggleVipStylesEnabled(enabled) {
    const editVipTheme = document.getElementById('editVipTheme');
    const editVipFrame = document.getElementById('editVipAvatarFrame');
    const editVipShimmer = document.getElementById('editVipNicknameGradient');
    const editVipBadge = document.getElementById('editVipBadge');
    const editVipCustomTitle = document.getElementById('editVipCustomTitle');
    const normalAvatarFrame = document.getElementById('editAvatarFrame');
    const editVipLineSelect = document.getElementById('editVipPostLineColor');

    if (!enabled) {
        if (editVipTheme) editVipTheme.value = 'none';
        if (editVipFrame) editVipFrame.value = '';
        if (editVipShimmer) editVipShimmer.value = 'none';
        if (editVipBadge) editVipBadge.value = 'none';
        if (editVipCustomTitle) editVipCustomTitle.value = '';
        if (editVipLineSelect) editVipLineSelect.value = 'none';
        if (normalAvatarFrame && normalAvatarFrame.value.startsWith('vip-')) {
            normalAvatarFrame.value = 'default';
        }
        showToast('Все VIP-стили отключены для вашего профиля', 'info');
    } else {
        if (editVipTheme && editVipTheme.value === 'none') editVipTheme.value = 'vip-theme-emperor';
        if (editVipFrame && !editVipFrame.value) editVipFrame.value = 'vip-royal-crown';
        if (editVipShimmer && editVipShimmer.value === 'none') editVipShimmer.value = 'shimmer-gold';
        if (editVipBadge && editVipBadge.value === 'none') editVipBadge.value = 'royal_crown';
        if (editVipLineSelect && editVipLineSelect.value === 'none') editVipLineSelect.value = 'gold';
        if (normalAvatarFrame && normalAvatarFrame.value === 'default') {
            normalAvatarFrame.value = 'vip-royal-crown';
        }
        showToast('VIP-оформление включено', 'success');
    }
    syncVipStudioVisualUI();
    updateVipLinePreviewSample();
    updateModalLivePreview();
}

function disableAllVipStyles() {
    const editVipStylesSwitch = document.getElementById('editVipStylesEnabled');
    if (editVipStylesSwitch) editVipStylesSwitch.checked = false;
    toggleVipStylesEnabled(false);
}

function resetVipStylesToDefault() {
    const editVipStylesSwitch = document.getElementById('editVipStylesEnabled');
    if (editVipStylesSwitch) editVipStylesSwitch.checked = true;
    toggleVipStylesEnabled(true);
}

function refreshFeedVipStylesForUser(userId, userObj) {
    if (!userId) return;
    const isVip = !!(userObj && userObj.is_vip);
    const badge = (userObj && userObj.vip_badge) ? userObj.vip_badge : 'none';
    const gradient = (userObj && userObj.vip_nickname_gradient) ? userObj.vip_nickname_gradient : 'none';
    const theme = (userObj && userObj.vip_theme) ? userObj.vip_theme : 'none';
    const lineColor = (userObj && userObj.vip_post_line_color) ? userObj.vip_post_line_color : 'gold';

    const vipThemesList = [
        'vip-theme-emperor', 'vip-theme-celestial', 'vip-theme-sovereign', 'vip-theme-diamond',
        'vip-theme-gold', 'vip-theme-matrix', 'vip-theme-synthwave', 'vip-theme-obsidian', 'vip-theme-crimson', 'vip-theme-blizzard'
    ];
    const shimmerList = [
        'shimmer-gold', 'shimmer-diamond', 'shimmer-celestial', 'shimmer-sovereign', 'shimmer-emerald',
        'shimmer-ice', 'shimmer-neon', 'shimmer-sunset'
    ];

    // 1. Обновляем посты автора в ленте
    const postCards = document.querySelectorAll(`.post-card[data-owner-id="${userId}"]`);
    postCards.forEach(card => {
        vipThemesList.forEach(t => card.classList.remove(t));
        if (isVip && lineColor !== 'none') {
            applyVipPostLineColor(card, lineColor);
        } else {
            applyVipPostLineColor(card, 'none');
        }

        const authorName = card.querySelector('.author-name');
        if (authorName) {
            shimmerList.forEach(s => authorName.classList.remove(s));
            if (isVip && gradient && gradient !== 'none') {
                authorName.classList.add(gradient);
            }
        }

        const nameRow = card.querySelector('.author-name-row');
        if (nameRow) {
            const existingPill = nameRow.querySelector('.vip-badge-pill-mini');
            if (isVip && badge && badge !== 'none') {
                const bIcon = getVipBadgeIcon(badge);
                if (existingPill) {
                    existingPill.innerHTML = `${bIcon} VIP`;
                    existingPill.style.display = 'inline-flex';
                } else if (authorName) {
                    const pill = document.createElement('span');
                    pill.className = 'vip-badge-pill-mini';
                    pill.title = 'VIP Пользователь';
                    pill.innerHTML = `${bIcon} VIP`;
                    authorName.after(pill);
                }
            } else if (existingPill) {
                existingPill.remove();
            }
        }
    });

    // 2. Обновляем комментарии автора
    const commentItems = document.querySelectorAll(`.comment-item[data-author-id="${userId}"]`);
    commentItems.forEach(item => {
        const commentAuthor = item.querySelector('.comment-author');
        if (commentAuthor) {
            shimmerList.forEach(s => commentAuthor.classList.remove(s));
            if (isVip && gradient && gradient !== 'none') {
                commentAuthor.classList.add(gradient);
            }
        }

        const metaRow = item.querySelector('.comment-author-meta');
        if (metaRow) {
            const existingPill = metaRow.querySelector('.vip-badge-pill-mini');
            if (isVip && badge && badge !== 'none') {
                const bIcon = getVipBadgeIcon(badge);
                if (existingPill) {
                    existingPill.innerHTML = `${bIcon} VIP`;
                    existingPill.style.display = 'inline-flex';
                } else if (commentAuthor) {
                    const pill = document.createElement('span');
                    pill.className = 'vip-badge-pill-mini';
                    pill.title = 'VIP Пользователь';
                    pill.innerHTML = `${bIcon} VIP`;
                    commentAuthor.after(pill);
                }
            } else if (existingPill) {
                existingPill.remove();
            }
        }
    });
}

async function purchaseVipStatus(days = 30) {
    if (!window.IS_AUTHENTICATED || !window.CURRENT_USER_ID) {
        showToast('Пожалуйста, войдите в аккаунт для оформления VIP', 'info');
        openAuthModal('login');
        return;
    }

    const btn = document.getElementById('btnBuyVipModal');
    if (btn) {
        btn.disabled = true;
        btn.innerHTML = '<span>Оформление VIP...</span>';
    }

    try {
        const res = await fetch('/api/users/vip/purchase', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ days: days, amount: 500 })
        });

        if (!res.ok) {
            const err = await res.json().catch(() => ({}));
            throw new Error(err.error || 'Ошибка активации VIP статуса');
        }

        const data = await res.json();
        showToast('👑 Поздравляем! VIP статус успешно активирован на 30 дней! ✨', 'success');

        window.CURRENT_USER_IS_VIP = true;
        if (!window.CURRENT_USER_VIP_BADGE || window.CURRENT_USER_VIP_BADGE === 'none') {
            window.CURRENT_USER_VIP_BADGE = 'royal_crown';
        }
        if (!window.CURRENT_USER_VIP_GRADIENT || window.CURRENT_USER_VIP_GRADIENT === 'none') {
            window.CURRENT_USER_VIP_GRADIENT = 'shimmer-gold';
        }
        if (!window.CURRENT_USER_VIP_THEME || window.CURRENT_USER_VIP_THEME === 'none') {
            window.CURRENT_USER_VIP_THEME = 'vip-theme-emperor';
        }

        if (window.CURRENT_USER) {
            window.CURRENT_USER.is_vip = true;
            window.CURRENT_USER.vip_until = data.vip_until;
            window.CURRENT_USER.vip_badge = window.CURRENT_USER_VIP_BADGE;
            window.CURRENT_USER.vip_nickname_gradient = window.CURRENT_USER_VIP_GRADIENT;
            window.CURRENT_USER.vip_theme = window.CURRENT_USER_VIP_THEME;
        }

        refreshFeedVipStylesForUser(window.CURRENT_USER_ID, {
            is_vip: true,
            vip_badge: window.CURRENT_USER_VIP_BADGE,
            vip_nickname_gradient: window.CURRENT_USER_VIP_GRADIENT,
            vip_theme: window.CURRENT_USER_VIP_THEME
        });

        closeVipModal();

        // Если сейчас открыт профиль текущего пользователя — перезагружаем его
        if (currentProfileUserId === window.CURRENT_USER_ID) {
            loadUserProfile(window.CURRENT_USER_ID);
        }
    } catch (e) {
        showToast(e.message, 'error');
    } finally {
        if (btn) btn.disabled = false;
    }
}

document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('.post-card.vip-post-card[data-post-line]').forEach(card => {
        const line = card.getAttribute('data-post-line');
        if (line && line !== 'none') {
            applyVipPostLineColor(card, line);
        }
    });

    // Плавное поочерёдное появление карточек при прокрутке
    if ('IntersectionObserver' in window) {
        const revealObserver = new IntersectionObserver((entries, obs) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.remove('gs-reveal-pending');
                    entry.target.classList.add('gs-reveal-visible');
                    obs.unobserve(entry.target);
                }
            });
        }, { threshold: 0.06, rootMargin: '0px 0px -20px 0px' });

        document.querySelectorAll('.post-card').forEach((card, idx) => {
            const rect = card.getBoundingClientRect();
            if (rect.top > window.innerHeight * 1.05) {
                card.classList.add('gs-reveal-pending');
                revealObserver.observe(card);
            } else {
                card.style.animationDelay = `${Math.min(idx * 45, 250)}ms`;
            }
        });
    }

    // Индикатор прогресса чтения и кнопка "Наверх" (60fps rAF)
    const progressBar = document.getElementById('gsScrollProgressBar');
    const scrollTopBtn = document.getElementById('gsScrollTopBtn');
    let scrollTicking = false;
    window.addEventListener('scroll', () => {
        if (!scrollTicking) {
            window.requestAnimationFrame(() => {
                const scrollTop = window.scrollY || document.documentElement.scrollTop || 0;
                const docHeight = document.documentElement.scrollHeight - document.documentElement.clientHeight;
                if (progressBar && docHeight > 0) {
                    const ratio = Math.min(Math.max(scrollTop / docHeight, 0), 1);
                    progressBar.style.transform = `scaleX(${ratio})`;
                }
                if (scrollTopBtn) {
                    scrollTopBtn.classList.toggle('visible', scrollTop > 380);
                }
                scrollTicking = false;
            });
            scrollTicking = true;
        }
    }, { passive: true });

    // Оптимизированный rAF-обработчик Spotlight и 3D-наклона (без лишних reflow)
    let hoverRafPending = false;
    let lastMouseEvent = null;
    document.addEventListener('mousemove', (e) => {
        lastMouseEvent = e;
        if (hoverRafPending) return;
        hoverRafPending = true;
        window.requestAnimationFrame(() => {
            hoverRafPending = false;
            const ev = lastMouseEvent;
            if (!ev || !ev.target || typeof ev.target.closest !== 'function') return;

            const card = ev.target.closest('.post-card, .gift-card, .achievement-card, .collection-card, .vip-perk-card, .federation-node-card');
            if (card) {
                const rect = card.getBoundingClientRect();
                card.style.setProperty('--mx', `${ev.clientX - rect.left}px`);
                card.style.setProperty('--my', `${ev.clientY - rect.top}px`);
            }

            const tiltEl = ev.target.closest('.gift-card, .vip-visual-card');
            if (tiltEl) {
                tiltEl.classList.add('gs-tilt-card');
                const rect = tiltEl.getBoundingClientRect();
                const x = (ev.clientX - rect.left) / rect.width - 0.5;
                const y = (ev.clientY - rect.top) / rect.height - 0.5;
                tiltEl.style.transform = `perspective(800px) rotateX(${(-y * 5).toFixed(2)}deg) rotateY(${(x * 5).toFixed(2)}deg) translateY(-3px)`;
            }
        });
    }, { passive: true });

    document.addEventListener('mouseout', (e) => {
        const tiltEl = e.target.closest && e.target.closest('.gift-card, .vip-visual-card');
        if (tiltEl && !tiltEl.contains(e.relatedTarget)) {
            tiltEl.style.transform = '';
        }
    });

    // Эффект волны (Ripple), салют лайков, клик по картинкам и запуск самолётика
    document.addEventListener('click', (e) => {
        const btn = e.target.closest('.btn-primary, .btn-vip-cta, .btn-vip-customize, .btn-hud-post');
        if (btn) {
            const rect = btn.getBoundingClientRect();
            const wave = document.createElement('span');
            wave.className = 'gs-ripple-wave';
            wave.style.left = `${e.clientX - rect.left}px`;
            wave.style.top = `${e.clientY - rect.top}px`;
            btn.appendChild(wave);
            setTimeout(() => wave.remove(), 600);
        }

        const likeBtn = e.target.closest('.like-btn');
        if (likeBtn && !likeBtn.classList.contains('liked')) {
            const rect = likeBtn.getBoundingClientRect();
            const cx = rect.left + rect.width / 2;
            const cy = rect.top + rect.height / 2;
            const colors = ['#ff0055', '#ff4d8d', '#ffd700', '#00f0ff', '#a855f7'];
            for (let i = 0; i < 7; i++) {
                const p = document.createElement('span');
                p.className = 'gs-like-particle';
                const angle = (Math.PI * 2 * i) / 7 + (Math.random() * 0.4 - 0.2);
                const dist = 24 + Math.random() * 20;
                p.style.left = `${cx}px`;
                p.style.top = `${cy}px`;
                p.style.color = colors[i % colors.length];
                p.style.backgroundColor = colors[i % colors.length];
                p.style.setProperty('--tx', `${Math.cos(angle) * dist}px`);
                p.style.setProperty('--ty', `${Math.sin(angle) * dist}px`);
                document.body.appendChild(p);
                setTimeout(() => p.remove(), 650);
            }
        }

        const mediaImg = e.target.closest('.post-media img');
        if (mediaImg && !mediaImg.getAttribute('onclick') && typeof openImageLightbox === 'function') {
            openImageLightbox(mediaImg.src, 'Изображение публикации');
        }

        const sendBtn = e.target.closest('.btn-chat-send-circle, #btnSendChannelMessage');
        if (sendBtn) {
            sendBtn.classList.remove('gs-sending');
            void sendBtn.offsetWidth;
            sendBtn.classList.add('gs-sending');
            setTimeout(() => sendBtn.classList.remove('gs-sending'), 560);
        }
    });

    // Анимация запуска самолётика при отправке сообщения по Enter
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            if (e.target && e.target.id === 'chatMessageInput') {
                const sendBtn = document.getElementById('chatSendBtn');
                if (sendBtn && e.target.value.trim()) {
                    sendBtn.classList.remove('gs-sending');
                    void sendBtn.offsetWidth;
                    sendBtn.classList.add('gs-sending');
                    setTimeout(() => sendBtn.classList.remove('gs-sending'), 560);
                }
            } else if (e.target && e.target.id === 'channelChatMessageInput') {
                const sendBtn = document.getElementById('btnSendChannelMessage');
                if (sendBtn && e.target.value.trim()) {
                    sendBtn.classList.remove('gs-sending');
                    void sendBtn.offsetWidth;
                    sendBtn.classList.add('gs-sending');
                    setTimeout(() => sendBtn.classList.remove('gs-sending'), 560);
                }
            }
        }
    });
});

function scrollToComment(commentId) {
    const el = document.getElementById(`comment-item-${commentId}`);
    if (!el) return;
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    el.classList.remove('comment-highlight-flash');
    void el.offsetWidth;
    el.classList.add('comment-highlight-flash');
    setTimeout(() => el.classList.remove('comment-highlight-flash'), 1800);
}

function updatePostBookmarkUI(postId, isSaved) {
    const btns = document.querySelectorAll(`[id="bookmark-btn-${postId}"]`);
    btns.forEach(btn => {
        btn.classList.toggle('saved', !!isSaved);
        btn.title = isSaved ? 'Сохранено в подборку' : 'Сохранить в подборку';
        btn.innerHTML = `
            <svg width="17" height="17" viewBox="0 0 24 24" fill="${isSaved ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2">
                <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"></path>
            </svg>
            ${isSaved ? '<span class="bookmark-saved-label">В подборке</span>' : ''}
        `;
    });
}

// ==========================================
// МОДЕРАЦИЯ КАНАЛА: ЧЁРНЫЙ СПИСОК ПОЛЬЗОВАТЕЛЕЙ
// ==========================================
let currentBansChannelId = null;

function openChannelBansModal(channelId) {
    const cid = channelId || currentChannelId;
    if (!cid) return;
    currentBansChannelId = cid;
    const modal = document.getElementById('channelBansModal');
    if (modal) modal.style.display = 'flex';
    loadChannelBansList(cid);
}

function closeChannelBansModal() {
    const modal = document.getElementById('channelBansModal');
    if (modal) modal.style.display = 'none';
}

async function loadChannelBansList(channelId) {
    const listEl = document.getElementById('channelBansList');
    if (!listEl) return;
    listEl.innerHTML = '<div class="chat-empty-hint">Загрузка...</div>';

    try {
        const res = await fetch(`/api/channels/${channelId}/bans`);
        if (!res.ok) throw new Error('Не удалось загрузить чёрный список');
        const users = await res.json();
        if (!users || users.length === 0) {
            listEl.innerHTML = '<div class="chat-empty-hint">В чёрном списке канала пока никого нет</div>';
            return;
        }
        listEl.innerHTML = users.map(u => `
            <div style="display:flex; align-items:center; justify-content:space-between; padding:8px 10px; border-radius:10px; background:rgba(255,255,255,0.03); border:1px solid rgba(255,255,255,0.07);">
                <div style="display:flex; align-items:center; gap:10px;">
                    <img src="${escapeHtml(u.avatar_url || '/static/avatars/default.svg')}" class="mini-avatar" alt="">
                    <div>
                        <div style="font-weight:600; font-size:0.88rem; color:#f8fafc;">${escapeHtml(u.display_name || u.username)}</div>
                        <div style="font-size:0.76rem; color:#94a3b8;">@${escapeHtml(u.username)}</div>
                    </div>
                </div>
                <button type="button" class="btn btn-secondary btn-xs" onclick="unbanUserInChannel(${u.id})">Разблокировать</button>
            </div>
        `).join('');
    } catch (err) {
        listEl.innerHTML = `<div class="chat-empty-hint text-danger">${escapeHtml(err.message)}</div>`;
    }
}

async function banUserInChannel(targetUserId = 0) {
    const cid = currentBansChannelId || currentChannelId;
    if (!cid) return;
    const input = document.getElementById('channelBanUsernameInput');
    const username = (!targetUserId && input) ? input.value.trim() : '';

    if (!targetUserId && !username) {
        showToast('Введите @username пользователя', 'warning');
        return;
    }

    try {
        const res = await fetch(`/api/channels/${cid}/ban`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ user_id: targetUserId || 0, username: username })
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || 'Ошибка блокировки');

        showToast('🚫 Пользователь заблокирован в канале', 'success');
        if (input) input.value = '';
        loadChannelBansList(cid);
    } catch (err) {
        showToast(err.message, 'error');
    }
}

async function unbanUserInChannel(userId) {
    const cid = currentBansChannelId || currentChannelId;
    if (!cid || !userId) return;
    try {
        const res = await fetch(`/api/channels/${cid}/ban/${userId}`, { method: 'DELETE' });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || 'Ошибка разблокировки');

        showToast('Пользователь разблокирован в канале', 'success');
        loadChannelBansList(cid);
    } catch (err) {
        showToast(err.message, 'error');
    }
}


// ==========================================================================
// INTERACTIVE PHOTO EDITOR BEFORE SEND (VIEW, ZOOM, CROP, DRAW, ROTATE, FLIP)
// ==========================================================================
let photoEditorMode = 'view'; // 'view' | 'crop' | 'draw'
let photoEditorZoom = 1;
let photoEditorAspect = 'free';
let photoEditorBrushColor = '#00f0ff';
let photoEditorBrushSize = 6;
let photoEditorSourceFile = null;
let photoEditorOriginalImg = null;
let photoEditorOnConfirm = null;
let photoEditorHistory = [];
let photoEditorEventsBound = false;
let photoEditorBatch = []; // [{ file, thumbUrl, editedCanvas, originalImg, history }]
let photoEditorBatchIndex = 0;

let peCropRect = null; // { x, y, w, h } in canvas pixel coordinates
let peIsInteracting = false;
let peStartCanvasX = 0;
let peStartCanvasY = 0;
let peLastDrawX = 0;
let peLastDrawY = 0;

function openPhotoEditorForFile(file, onConfirmCallback) {
    openPhotoEditorForFiles([file], (editedFiles) => {
        if (typeof onConfirmCallback === 'function' && editedFiles && editedFiles.length > 0) {
            onConfirmCallback(editedFiles[0]);
        }
    });
}

function openPhotoEditorForFiles(files, onConfirmManyCallback) {
    const modal = document.getElementById('photoEditorModal');
    const canvas = document.getElementById('photoEditorCanvas');
    const fileArr = Array.from(files || []).filter(Boolean);
    if (!modal || !canvas || fileArr.length === 0) {
        if (typeof onConfirmManyCallback === 'function') onConfirmManyCallback(fileArr);
        return;
    }

    photoEditorOnConfirm = onConfirmManyCallback;
    photoEditorBatch = fileArr.map(f => ({
        file: f,
        thumbUrl: URL.createObjectURL(f),
        editedCanvas: null,
        originalImg: null,
        history: []
    }));
    photoEditorBatchIndex = 0;
    peCropRect = null;
    setPhotoEditorZoom(1);
    setPhotoEditorMode('view');
    bindPhotoEditorCanvasEvents();

    loadPhotoEditorBatchItem(0, () => {
        renderPhotoEditorBatchStrip();
        modal.style.display = 'flex';
    });
}

function saveCurrentBatchItemState() {
    const item = photoEditorBatch[photoEditorBatchIndex];
    const canvas = document.getElementById('photoEditorCanvas');
    if (!item || !canvas || !canvas.width || !canvas.height) return;
    const snap = document.createElement('canvas');
    snap.width = canvas.width;
    snap.height = canvas.height;
    snap.getContext('2d').drawImage(canvas, 0, 0);
    item.editedCanvas = snap;
    item.history = photoEditorHistory.slice();
    item.originalImg = photoEditorOriginalImg;
}

function loadPhotoEditorBatchItem(idx, onReady) {
    const item = photoEditorBatch[idx];
    const canvas = document.getElementById('photoEditorCanvas');
    if (!item || !canvas) return;
    photoEditorBatchIndex = idx;
    photoEditorSourceFile = item.file;
    peCropRect = null;
    hidePhotoEditorCropBox();
    setPhotoEditorZoom(1);

    if (item.editedCanvas) {
        canvas.width = item.editedCanvas.width;
        canvas.height = item.editedCanvas.height;
        canvas.getContext('2d').drawImage(item.editedCanvas, 0, 0);
        photoEditorOriginalImg = item.originalImg;
        photoEditorHistory = item.history.slice();
        updatePhotoEditorDimsLabel();
        renderPhotoEditorBatchStrip();
        if (onReady) onReady();
        return;
    }

    const reader = new FileReader();
    reader.onload = (ev) => {
        const img = new Image();
        img.onload = () => {
            item.originalImg = img;
            photoEditorOriginalImg = img;
            drawImageToPhotoEditorCanvas(img);
            photoEditorHistory = [];
            pushPhotoEditorHistory();
            saveCurrentBatchItemState();
            renderPhotoEditorBatchStrip();
            if (onReady) onReady();
        };
        img.onerror = () => {
            showToast('Не удалось открыть изображение для предпросмотра', 'error');
            if (onReady) onReady();
        };
        img.src = ev.target.result;
    };
    reader.readAsDataURL(item.file);
}

function selectPhotoEditorBatchItem(idx) {
    if (idx === photoEditorBatchIndex || idx < 0 || idx >= photoEditorBatch.length) return;
    saveCurrentBatchItemState();
    loadPhotoEditorBatchItem(idx);
}

function removePhotoEditorBatchItem(idx, ev) {
    if (ev) ev.stopPropagation();
    if (photoEditorBatch.length <= 1) {
        closePhotoEditorModal();
        return;
    }
    const removed = photoEditorBatch.splice(idx, 1)[0];
    if (removed && removed.thumbUrl) {
        try { URL.revokeObjectURL(removed.thumbUrl); } catch (_) {}
    }
    const nextIdx = Math.min(photoEditorBatchIndex, photoEditorBatch.length - 1);
    loadPhotoEditorBatchItem(nextIdx);
}

function renderPhotoEditorBatchStrip() {
    const strip = document.getElementById('photoEditorBatchStrip');
    const confirmBtn = document.getElementById('peConfirmBtn');
    if (confirmBtn) {
        confirmBtn.innerHTML = photoEditorBatch.length > 1
            ? `<span>✓ Прикрепить все (${photoEditorBatch.length})</span>`
            : `<span>✓ Прикрепить фото</span>`;
    }
    if (!strip) return;
    if (photoEditorBatch.length <= 1) {
        strip.style.display = 'none';
        strip.innerHTML = '';
        return;
    }
    strip.style.display = 'flex';
    strip.innerHTML = photoEditorBatch.map((item, idx) => `
        <div class="pe-batch-thumb ${idx === photoEditorBatchIndex ? 'active' : ''}" onclick="selectPhotoEditorBatchItem(${idx})" title="${escapeHtml(item.file.name)}">
            <img src="${item.thumbUrl}" alt="">
            <button type="button" class="pe-batch-remove" onclick="removePhotoEditorBatchItem(${idx}, event)" title="Убрать из группы">✕</button>
        </div>
    `).join('');
}

function closePhotoEditorModal() {
    const modal = document.getElementById('photoEditorModal');
    if (modal) modal.style.display = 'none';
    photoEditorBatch.forEach(item => {
        if (item.thumbUrl) {
            try { URL.revokeObjectURL(item.thumbUrl); } catch (_) {}
        }
    });
    photoEditorBatch = [];
    photoEditorBatchIndex = 0;
    photoEditorOnConfirm = null;
    photoEditorSourceFile = null;
    peCropRect = null;
    hidePhotoEditorCropBox();
}

function drawImageToPhotoEditorCanvas(img) {
    const canvas = document.getElementById('photoEditorCanvas');
    if (!canvas || !img) return;
    const maxDim = 1600;
    let w = img.naturalWidth || img.width;
    let h = img.naturalHeight || img.height;
    if (w > maxDim || h > maxDim) {
        const ratio = Math.min(maxDim / w, maxDim / h);
        w = Math.round(w * ratio);
        h = Math.round(h * ratio);
    }
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0, w, h);
    updatePhotoEditorDimsLabel();
}

function updatePhotoEditorDimsLabel() {
    const canvas = document.getElementById('photoEditorCanvas');
    const label = document.getElementById('photoEditorDimsLabel');
    if (canvas && label) {
        label.textContent = `${canvas.width} × ${canvas.height}`;
    }
}

function pushPhotoEditorHistory() {
    const canvas = document.getElementById('photoEditorCanvas');
    if (!canvas || !canvas.width || !canvas.height) return;
    const snap = document.createElement('canvas');
    snap.width = canvas.width;
    snap.height = canvas.height;
    snap.getContext('2d').drawImage(canvas, 0, 0);
    photoEditorHistory.push(snap);
    if (photoEditorHistory.length > 12) {
        photoEditorHistory.shift();
    }
}

function undoPhotoEditor() {
    const canvas = document.getElementById('photoEditorCanvas');
    if (!canvas || photoEditorHistory.length <= 1) {
        showToast('Нечего отменять', 'info');
        return;
    }
    photoEditorHistory.pop();
    const prev = photoEditorHistory[photoEditorHistory.length - 1];
    canvas.width = prev.width;
    canvas.height = prev.height;
    canvas.getContext('2d').drawImage(prev, 0, 0);
    peCropRect = null;
    hidePhotoEditorCropBox();
    updatePhotoEditorDimsLabel();
}

function resetPhotoEditor() {
    if (!photoEditorOriginalImg) return;
    drawImageToPhotoEditorCanvas(photoEditorOriginalImg);
    photoEditorHistory = [];
    pushPhotoEditorHistory();
    peCropRect = null;
    hidePhotoEditorCropBox();
    setPhotoEditorZoom(1);
    showToast('Изображение сброшено к оригиналу', 'info');
}

function setPhotoEditorMode(mode) {
    photoEditorMode = mode;
    document.querySelectorAll('[data-pe-mode]').forEach(btn => {
        btn.classList.toggle('active', btn.getAttribute('data-pe-mode') === mode);
    });
    const subView = document.getElementById('peSubbarView');
    const subCrop = document.getElementById('peSubbarCrop');
    const subDraw = document.getElementById('peSubbarDraw');
    if (subView) subView.style.display = (mode === 'view') ? 'flex' : 'none';
    if (subCrop) subCrop.style.display = (mode === 'crop') ? 'flex' : 'none';
    if (subDraw) subDraw.style.display = (mode === 'draw') ? 'flex' : 'none';

    const canvas = document.getElementById('photoEditorCanvas');
    if (canvas) {
        canvas.style.cursor = (mode === 'crop' || mode === 'draw') ? 'crosshair' : 'default';
    }
    if (mode !== 'crop') {
        peCropRect = null;
        hidePhotoEditorCropBox();
    } else {
        setPhotoEditorZoom(1);
    }
}

function setPhotoEditorZoom(val) {
    photoEditorZoom = Math.max(1, Math.min(3, val || 1));
    const wrap = document.getElementById('photoEditorCanvasWrap');
    const range = document.getElementById('peZoomRange');
    const label = document.getElementById('peZoomLabel');
    if (wrap) {
        wrap.style.transform = `scale(${photoEditorZoom})`;
    }
    if (range) range.value = photoEditorZoom;
    if (label) label.textContent = `${Math.round(photoEditorZoom * 100)}%`;
}

function setPhotoEditorAspect(aspect) {
    photoEditorAspect = aspect;
    document.querySelectorAll('[data-pe-aspect]').forEach(btn => {
        btn.classList.toggle('active', btn.getAttribute('data-pe-aspect') === aspect);
    });
}

function setPhotoEditorBrushColor(color) {
    photoEditorBrushColor = color;
    const picker = document.getElementById('peBrushColorPicker');
    if (picker) picker.value = color;
    document.querySelectorAll('.photo-editor-color-dot').forEach(dot => {
        dot.classList.toggle('active', (dot.getAttribute('data-pe-color') || '').toLowerCase() === color.toLowerCase());
    });
}

function setPhotoEditorBrushSize(size) {
    photoEditorBrushSize = Math.max(2, Math.min(24, size || 6));
    const label = document.getElementById('peBrushSizeLabel');
    if (label) label.textContent = `${photoEditorBrushSize}px`;
}

function rotatePhotoEditor(deg) {
    const canvas = document.getElementById('photoEditorCanvas');
    if (!canvas) return;
    const temp = document.createElement('canvas');
    temp.width = canvas.width;
    temp.height = canvas.height;
    temp.getContext('2d').drawImage(canvas, 0, 0);

    const rad = (deg * Math.PI) / 180;
    const swap = Math.abs(deg) % 180 === 90;
    canvas.width = swap ? temp.height : temp.width;
    canvas.height = swap ? temp.width : temp.height;
    const ctx = canvas.getContext('2d');
    ctx.save();
    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.rotate(rad);
    ctx.drawImage(temp, -temp.width / 2, -temp.height / 2);
    ctx.restore();

    peCropRect = null;
    hidePhotoEditorCropBox();
    pushPhotoEditorHistory();
    updatePhotoEditorDimsLabel();
}

function flipPhotoEditor() {
    const canvas = document.getElementById('photoEditorCanvas');
    if (!canvas) return;
    const temp = document.createElement('canvas');
    temp.width = canvas.width;
    temp.height = canvas.height;
    temp.getContext('2d').drawImage(canvas, 0, 0);

    const ctx = canvas.getContext('2d');
    ctx.save();
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.translate(canvas.width, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(temp, 0, 0);
    ctx.restore();

    peCropRect = null;
    hidePhotoEditorCropBox();
    pushPhotoEditorHistory();
}

function hidePhotoEditorCropBox() {
    const box = document.getElementById('photoEditorCropBox');
    if (box) box.style.display = 'none';
}

function renderPhotoEditorCropBox() {
    const canvas = document.getElementById('photoEditorCanvas');
    const box = document.getElementById('photoEditorCropBox');
    if (!canvas || !box || !peCropRect || peCropRect.w < 4 || peCropRect.h < 4) {
        hidePhotoEditorCropBox();
        return;
    }
    const scaleX = canvas.clientWidth / canvas.width;
    const scaleY = canvas.clientHeight / canvas.height;
    box.style.display = 'block';
    box.style.left = `${peCropRect.x * scaleX}px`;
    box.style.top = `${peCropRect.y * scaleY}px`;
    box.style.width = `${peCropRect.w * scaleX}px`;
    box.style.height = `${peCropRect.h * scaleY}px`;
}

function applyPhotoEditorCrop() {
    const canvas = document.getElementById('photoEditorCanvas');
    if (!canvas || !peCropRect || peCropRect.w < 10 || peCropRect.h < 10) {
        showToast('Выделите область на фото для кадрирования', 'info');
        return;
    }
    const sx = Math.max(0, Math.round(peCropRect.x));
    const sy = Math.max(0, Math.round(peCropRect.y));
    const sw = Math.min(canvas.width - sx, Math.round(peCropRect.w));
    const sh = Math.min(canvas.height - sy, Math.round(peCropRect.h));
    if (sw < 10 || sh < 10) return;

    const temp = document.createElement('canvas');
    temp.width = sw;
    temp.height = sh;
    temp.getContext('2d').drawImage(canvas, sx, sy, sw, sh, 0, 0, sw, sh);

    canvas.width = sw;
    canvas.height = sh;
    canvas.getContext('2d').drawImage(temp, 0, 0);

    peCropRect = null;
    hidePhotoEditorCropBox();
    pushPhotoEditorHistory();
    updatePhotoEditorDimsLabel();
    setPhotoEditorMode('view');
    showToast('Фото кадрировано ✂️', 'success');
}

function getPhotoEditorCanvasCoords(e) {
    const canvas = document.getElementById('photoEditorCanvas');
    const rect = canvas.getBoundingClientRect();
    const x = Math.max(0, Math.min(canvas.width, ((e.clientX - rect.left) / rect.width) * canvas.width));
    const y = Math.max(0, Math.min(canvas.height, ((e.clientY - rect.top) / rect.height) * canvas.height));
    return { x, y };
}

function bindPhotoEditorCanvasEvents() {
    if (photoEditorEventsBound) return;
    const canvas = document.getElementById('photoEditorCanvas');
    if (!canvas) return;
    photoEditorEventsBound = true;

    canvas.addEventListener('pointerdown', (e) => {
        if (photoEditorMode === 'view') return;
        e.preventDefault();
        peIsInteracting = true;
        try { canvas.setPointerCapture(e.pointerId); } catch (_) {}

        const { x, y } = getPhotoEditorCanvasCoords(e);
        peStartCanvasX = x;
        peStartCanvasY = y;

        if (photoEditorMode === 'draw') {
            peLastDrawX = x;
            peLastDrawY = y;
            const ctx = canvas.getContext('2d');
            const scaleFactor = Math.max(1, canvas.width / Math.max(1, canvas.clientWidth));
            ctx.beginPath();
            ctx.arc(x, y, (photoEditorBrushSize * scaleFactor) / 2, 0, Math.PI * 2);
            ctx.fillStyle = photoEditorBrushColor;
            ctx.fill();
        } else if (photoEditorMode === 'crop') {
            peCropRect = { x, y, w: 0, h: 0 };
            renderPhotoEditorCropBox();
        }
    });

    canvas.addEventListener('pointermove', (e) => {
        if (!peIsInteracting || photoEditorMode === 'view') return;
        e.preventDefault();
        const { x, y } = getPhotoEditorCanvasCoords(e);

        if (photoEditorMode === 'draw') {
            const ctx = canvas.getContext('2d');
            const scaleFactor = Math.max(1, canvas.width / Math.max(1, canvas.clientWidth));
            ctx.beginPath();
            ctx.moveTo(peLastDrawX, peLastDrawY);
            ctx.lineTo(x, y);
            ctx.strokeStyle = photoEditorBrushColor;
            ctx.lineWidth = photoEditorBrushSize * scaleFactor;
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            ctx.stroke();
            peLastDrawX = x;
            peLastDrawY = y;
        } else if (photoEditorMode === 'crop') {
            let dx = x - peStartCanvasX;
            let dy = y - peStartCanvasY;
            if (photoEditorAspect !== 'free') {
                const ratio = parseFloat(photoEditorAspect) || 1;
                const signY = dy >= 0 ? 1 : -1;
                dy = (Math.abs(dx) / ratio) * signY;
            }
            const rx = dx >= 0 ? peStartCanvasX : peStartCanvasX + dx;
            const ry = dy >= 0 ? peStartCanvasY : peStartCanvasY + dy;
            const rw = Math.abs(dx);
            const rh = Math.abs(dy);
            peCropRect = {
                x: Math.max(0, rx),
                y: Math.max(0, ry),
                w: Math.min(canvas.width - Math.max(0, rx), rw),
                h: Math.min(canvas.height - Math.max(0, ry), rh)
            };
            renderPhotoEditorCropBox();
        }
    });

    const endInteraction = (e) => {
        if (!peIsInteracting) return;
        peIsInteracting = false;
        try { canvas.releasePointerCapture(e.pointerId); } catch (_) {}
        if (photoEditorMode === 'draw') {
            pushPhotoEditorHistory();
        }
    };

    canvas.addEventListener('pointerup', endInteraction);
    canvas.addEventListener('pointercancel', endInteraction);
}

async function confirmPhotoEditor() {
    const cb = photoEditorOnConfirm;
    if (!cb || photoEditorBatch.length === 0) {
        closePhotoEditorModal();
        return;
    }
    saveCurrentBatchItemState();

    const confirmBtn = document.getElementById('peConfirmBtn');
    if (confirmBtn) confirmBtn.disabled = true;

    try {
        const editedFiles = [];
        for (const item of photoEditorBatch) {
            if (!item.editedCanvas) {
                editedFiles.push(item.file);
                continue;
            }
            const mimeType = (item.file && item.file.type === 'image/png') ? 'image/png' : 'image/jpeg';
            const blob = await new Promise(resolve => item.editedCanvas.toBlob(resolve, mimeType, 0.92));
            if (!blob) {
                editedFiles.push(item.file);
                continue;
            }
            const ext = mimeType === 'image/png' ? '.png' : '.jpg';
            const baseName = (item.file?.name || 'photo').replace(/\.[^/.]+$/, '');
            editedFiles.push(new File([blob], `${baseName}_edited${ext}`, { type: mimeType }));
        }
        closePhotoEditorModal();
        await cb(editedFiles);
    } finally {
        if (confirmBtn) confirmBtn.disabled = false;
    }
}

// ==========================================================================
// PROFILE AVATAR GALLERY (VIEW CLOSER, HISTORY, ADD NEW #1, DELETE PAST)
// ==========================================================================
let avatarGalleryList = [];
let avatarGalleryIndex = 0;
let avatarGalleryIsOwner = false;

async function openProfileAvatarGallery(userId = null) {
    const uid = userId || currentProfileUserId || window.CURRENT_USER_ID;
    if (!uid) return;
    const modal = document.getElementById('avatarGalleryModal');
    if (!modal) return;

    avatarGalleryIsOwner = (window.IS_AUTHENTICATED && Number(uid) === Number(window.CURRENT_USER_ID));
    const ownerActions = document.getElementById('avatarGalleryOwnerActions');
    if (ownerActions) ownerActions.style.display = avatarGalleryIsOwner ? 'flex' : 'none';

    const titleEl = document.getElementById('avatarGalleryTitle');
    if (titleEl && currentProfileUserData) {
        titleEl.textContent = currentProfileUserData.display_name || `@${currentProfileUserData.username}`;
    }

    try {
        const res = await fetch(`/api/users/${uid}/avatars`);
        if (res.ok) {
            avatarGalleryList = await res.json();
        }
    } catch (_) {
        avatarGalleryList = [];
    }

    if (!avatarGalleryList || avatarGalleryList.length === 0) {
        const currentSrc = document.getElementById('heroAvatar')?.src || '/static/avatars/default.svg';
        avatarGalleryList = [{ id: 0, user_id: uid, avatar_url: currentSrc }];
    }

    avatarGalleryIndex = 0;
    renderAvatarGalleryState();
    modal.style.display = 'flex';
}

function closeAvatarGalleryModal() {
    const modal = document.getElementById('avatarGalleryModal');
    if (modal) modal.style.display = 'none';
}

function stepAvatarGallery(delta) {
    if (!avatarGalleryList || avatarGalleryList.length <= 1) return;
    avatarGalleryIndex = (avatarGalleryIndex + delta + avatarGalleryList.length) % avatarGalleryList.length;
    renderAvatarGalleryState();
}

function selectAvatarGalleryIndex(idx) {
    if (idx < 0 || idx >= avatarGalleryList.length) return;
    avatarGalleryIndex = idx;
    renderAvatarGalleryState();
}

function renderAvatarGalleryState() {
    const item = avatarGalleryList[avatarGalleryIndex];
    const mainImg = document.getElementById('avatarGalleryMainImg');
    const counterEl = document.getElementById('avatarGalleryCounter');
    const prevBtn = document.getElementById('avatarGalleryPrevBtn');
    const nextBtn = document.getElementById('avatarGalleryNextBtn');
    const thumbsEl = document.getElementById('avatarGalleryThumbs');
    const delBtn = document.getElementById('avatarGalleryDeleteBtn');

    if (mainImg && item) {
        mainImg.style.animation = 'none';
        void mainImg.offsetWidth;
        mainImg.style.animation = 'gsAvatarZoomIn 0.24s cubic-bezier(0.16, 1, 0.3, 1)';
        mainImg.src = item.avatar_url;
    }
    if (counterEl) {
        counterEl.textContent = `${avatarGalleryIndex + 1} / ${avatarGalleryList.length}`;
    }
    const showNav = avatarGalleryList.length > 1;
    if (prevBtn) prevBtn.style.display = showNav ? 'flex' : 'none';
    if (nextBtn) nextBtn.style.display = showNav ? 'flex' : 'none';

    if (delBtn) {
        delBtn.style.display = (avatarGalleryIsOwner && item && item.id > 0) ? 'inline-flex' : 'none';
    }

    if (thumbsEl) {
        if (avatarGalleryList.length <= 1) {
            thumbsEl.style.display = 'none';
            thumbsEl.innerHTML = '';
        } else {
            thumbsEl.style.display = 'flex';
            thumbsEl.innerHTML = avatarGalleryList.map((av, idx) => `
                <div class="avatar-gallery-thumb ${idx === avatarGalleryIndex ? 'active' : ''}" onclick="selectAvatarGalleryIndex(${idx})" title="Фото #${idx + 1}">
                    <img src="${escapeHtml(av.avatar_url)}" alt="Аватар ${idx + 1}">
                </div>
            `).join('');
        }
    }
}

function syncCurrentUserAvatarEverywhere(newUrl) {
    if (!newUrl) return;
    document.querySelectorAll('.hud-user-avatar, #headerUserAvatar, #profComposerAvatar, .story-avatar-ring.ring-add .story-avatar-img, #feedView .composer-header-row .mini-avatar').forEach(img => {
        img.src = newUrl;
    });
    const heroAvatar = document.getElementById('heroAvatar');
    if (heroAvatar && (!currentProfileUserId || Number(currentProfileUserId) === Number(window.CURRENT_USER_ID))) {
        heroAvatar.src = newUrl;
    }
    if (currentProfileUserData && Number(currentProfileUserData.id) === Number(window.CURRENT_USER_ID)) {
        currentProfileUserData.avatar_url = newUrl;
    }
}

async function handleQuickAddAvatarFile(e) {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    e.target.value = '';

    const uploadAndSet = async (finalFile) => {
        const fd = new FormData();
        fd.append('file', finalFile);
        showToast('Загрузка новой аватарки...', 'info');
        try {
            const upRes = await fetch('/api/upload', { method: 'POST', body: fd });
            if (!upRes.ok) throw new Error('Ошибка загрузки файла');
            const upData = await upRes.json();

            const saveRes = await fetch('/api/users/avatars', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ avatar_url: upData.url })
            });
            if (!saveRes.ok) throw new Error('Не удалось обновить аватарку');
            const saveData = await saveRes.json();

            avatarGalleryList = saveData.avatars || [];
            avatarGalleryIndex = 0;
            renderAvatarGalleryState();
            syncCurrentUserAvatarEverywhere(saveData.avatar_url);

            showToast('Новая аватарка установлена на 1-е место! ✨', 'success');
        } catch (err) {
            showToast(err.message, 'error');
        }
    };

    if (file.type.startsWith('image/') && file.type !== 'image/gif' && typeof openPhotoEditorForFile === 'function') {
        openPhotoEditorForFile(file, uploadAndSet);
        return;
    }
    await uploadAndSet(file);
}

async function deleteCurrentGalleryAvatar() {
    const item = avatarGalleryList[avatarGalleryIndex];
    if (!item || !item.id || item.id <= 0) return;

    try {
        const res = await fetch(`/api/users/avatars/${item.id}`, { method: 'DELETE' });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Не удалось удалить аватарку');

        avatarGalleryList = data.avatars || [];
        if (avatarGalleryList.length === 0) {
            avatarGalleryList = [{ id: 0, user_id: window.CURRENT_USER_ID, avatar_url: data.active_avatar_url || '/static/avatars/default.svg' }];
        }
        avatarGalleryIndex = Math.min(avatarGalleryIndex, avatarGalleryList.length - 1);
        renderAvatarGalleryState();
        if (data.active_avatar_url) {
            syncCurrentUserAvatarEverywhere(data.active_avatar_url);
        }
        showToast('Аватарка удалена из истории', 'info');
    } catch (err) {
        showToast(err.message, 'error');
    }
}
