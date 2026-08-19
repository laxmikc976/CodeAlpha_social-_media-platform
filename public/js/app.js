/**
 * PulseSocial — Single Page Application JavaScript Engine
 */

(function () {
  'use strict';

  // APP STATE
  const state = {
    currentUser: null,
    token: localStorage.getItem('pulsesocial_token') || null,
    currentTab: 'all', // 'all', 'following', 'profile', 'explore'
    activeTag: null,
    activeSearch: null,
    viewingUsername: null,
    profileSubtab: 'posts', // 'posts', 'likes'
    openCommentsPostId: null
  };

  // DOM ELEMENTS
  const DOM = {
    // Nav & Sidebar
    sidebar: document.getElementById('sidebar'),
    brandLogo: document.getElementById('brandLogo'),
    navHome: document.getElementById('navHome'),
    navExplore: document.getElementById('navExplore'),
    navFollowing: document.getElementById('navFollowing'),
    navProfile: document.getElementById('navProfile'),
    btnOpenComposeModal: document.getElementById('btnOpenComposeModal'),
    accountWidget: document.getElementById('accountWidget'),
    widgetAvatar: document.getElementById('widgetAvatar'),
    widgetDisplayName: document.getElementById('widgetDisplayName'),
    widgetUsername: document.getElementById('widgetUsername'),
    btnQuickSwitch: document.getElementById('btnQuickSwitch'),
    themeToggle: document.getElementById('themeToggle'),
    themeIcon: document.getElementById('themeIcon'),
    themeLabel: document.getElementById('themeLabel'),

    // Top Header
    pageTitle: document.getElementById('pageTitle'),
    pageSubtitle: document.getElementById('pageSubtitle'),
    searchInput: document.getElementById('searchInput'),
    btnSearchClear: document.getElementById('btnSearchClear'),

    // Feed Controls
    feedTabsBar: document.getElementById('feedTabsBar'),
    tabAll: document.getElementById('tabAll'),
    tabFollowing: document.getElementById('tabFollowing'),
    filterPill: document.getElementById('filterPill'),
    filterPillLabel: document.getElementById('filterPillLabel'),
    btnClearFilter: document.getElementById('btnClearFilter'),

    // Feed Composer
    feedComposer: document.getElementById('feedComposer'),
    composerAvatar: document.getElementById('composerAvatar'),
    composerContent: document.getElementById('composerContent'),
    composerMediaPreview: document.getElementById('composerMediaPreview'),
    composerPreviewImage: document.getElementById('composerPreviewImage'),
    btnRemovePreview: document.getElementById('btnRemovePreview'),
    btnAttachImage: document.getElementById('btnAttachImage'),
    btnAttachSample: document.getElementById('btnAttachSample'),
    btnSubmitFeedPost: document.getElementById('btnSubmitFeedPost'),
    composerUrlBox: document.getElementById('composerUrlBox'),
    inputImageUrl: document.getElementById('inputImageUrl'),
    btnApplyImageUrl: document.getElementById('btnApplyImageUrl'),

    // Profile Card
    profileHeaderCard: document.getElementById('profileHeaderCard'),
    profileBannerImg: document.getElementById('profileBannerImg'),
    profileAvatarImg: document.getElementById('profileAvatarImg'),
    btnEditProfile: document.getElementById('btnEditProfile'),
    btnFollowUser: document.getElementById('btnFollowUser'),
    profileDisplayName: document.getElementById('profileDisplayName'),
    profileUsername: document.getElementById('profileUsername'),
    profileBio: document.getElementById('profileBio'),
    profileLocationWrap: document.getElementById('profileLocationWrap'),
    profileLocation: document.getElementById('profileLocation'),
    profileWebsiteWrap: document.getElementById('profileWebsiteWrap'),
    profileWebsite: document.getElementById('profileWebsite'),
    profileJoined: document.getElementById('profileJoined'),
    statPostsCount: document.getElementById('statPostsCount'),
    statFollowersCount: document.getElementById('statFollowersCount'),
    statFollowingCount: document.getElementById('statFollowingCount'),
    statLikesCount: document.getElementById('statLikesCount'),
    btnViewFollowers: document.getElementById('btnViewFollowers'),
    btnViewFollowing: document.getElementById('btnViewFollowing'),
    subtabUserPosts: document.getElementById('subtabUserPosts'),
    subtabUserLikes: document.getElementById('subtabUserLikes'),

    // Posts Feed
    postsFeed: document.getElementById('postsFeed'),

    // Widgets
    sideUserAvatar: document.getElementById('sideUserAvatar'),
    sideUserDisplayName: document.getElementById('sideUserDisplayName'),
    sideUserHandle: document.getElementById('sideUserHandle'),
    sideUserBio: document.getElementById('sideUserBio'),
    trendingList: document.getElementById('trendingList'),
    suggestionsList: document.getElementById('suggestionsList'),

    // Modals
    composeModal: document.getElementById('composeModal'),
    btnCloseComposeModal: document.getElementById('btnCloseComposeModal'),
    modalComposerContent: document.getElementById('modalComposerContent'),
    modalMediaPreview: document.getElementById('modalMediaPreview'),
    modalPreviewImg: document.getElementById('modalPreviewImg'),
    btnModalRemovePreview: document.getElementById('btnModalRemovePreview'),
    modalImageUrl: document.getElementById('modalImageUrl'),
    btnCancelCompose: document.getElementById('btnCancelCompose'),
    btnSubmitModalPost: document.getElementById('btnSubmitModalPost'),

    editProfileModal: document.getElementById('editProfileModal'),
    btnCloseEditProfileModal: document.getElementById('btnCloseEditProfileModal'),
    editDisplayName: document.getElementById('editDisplayName'),
    editBio: document.getElementById('editBio'),
    editLocation: document.getElementById('editLocation'),
    editWebsite: document.getElementById('editWebsite'),
    editAvatarUrl: document.getElementById('editAvatarUrl'),
    editBannerUrl: document.getElementById('editBannerUrl'),
    btnCancelEditProfile: document.getElementById('btnCancelEditProfile'),
    btnSaveProfile: document.getElementById('btnSaveProfile'),

    userListModal: document.getElementById('userListModal'),
    userListModalTitle: document.getElementById('userListModalTitle'),
    userListContent: document.getElementById('userListContent'),
    btnCloseUserListModal: document.getElementById('btnCloseUserListModal'),

    authModal: document.getElementById('authModal'),
    btnCloseAuthModal: document.getElementById('btnCloseAuthModal'),
    demoAccountsGrid: document.getElementById('demoAccountsGrid'),
    authTabLogin: document.getElementById('authTabLogin'),
    authTabRegister: document.getElementById('authTabRegister'),
    authForm: document.getElementById('authForm'),
    groupDisplayName: document.getElementById('groupDisplayName'),
    authDisplayName: document.getElementById('authDisplayName'),
    authUsername: document.getElementById('authUsername'),
    groupEmail: document.getElementById('groupEmail'),
    authEmail: document.getElementById('authEmail'),
    authPassword: document.getElementById('authPassword'),
    btnSubmitAuth: document.getElementById('btnSubmitAuth'),

    toastContainer: document.getElementById('toastContainer')
  };

  // API FETCH HELPER
  async function api(endpoint, options = {}) {
    const headers = {
      'Content-Type': 'application/json',
      ...options.headers
    };

    if (state.token) {
      headers['Authorization'] = `Bearer ${state.token}`;
    }

    const res = await fetch(`/api${endpoint}`, {
      ...options,
      headers
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'API Request Failed');
    }
    return data;
  }

  // TOAST NOTIFICATIONS
  function showToast(message, type = 'info') {
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    const iconMap = {
      success: 'fa-solid fa-circle-check',
      error: 'fa-solid fa-triangle-exclamation',
      info: 'fa-solid fa-circle-info'
    };
    toast.innerHTML = `<i class="${iconMap[type] || iconMap.info}"></i> <span>${message}</span>`;
    DOM.toastContainer.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateX(100%)';
      setTimeout(() => toast.remove(), 300);
    }, 3500);
  }

  // INITIALIZATION
  async function init() {
    setupEventListeners();
    await loadCurrentUser();
    await loadSuggestedUsers();
    renderFeed();
  }

  // AUTHENTICATION LOGIC
  async function loadCurrentUser() {
    if (!state.token) {
      // Auto demo login if no token present
      try {
        const demoRes = await fetch('/api/auth/demo-login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username: 'alex_dev' })
        });
        const data = await demoRes.json();
        if (data.token) {
          state.token = data.token;
          localStorage.setItem('pulsesocial_token', data.token);
          state.currentUser = data.user;
        }
      } catch (err) {
        console.warn('Auto demo login fallback failed', err);
      }
    } else {
      try {
        const data = await api('/auth/me');
        state.currentUser = data.user;
      } catch (err) {
        console.warn('Token invalid, clearing state:', err);
        state.token = null;
        state.currentUser = null;
        localStorage.removeItem('pulsesocial_token');
      }
    }

    updateUserUI();
  }

  function updateUserUI() {
    if (state.currentUser) {
      const u = state.currentUser;
      DOM.widgetAvatar.src = u.avatar_url;
      DOM.widgetDisplayName.textContent = u.display_name;
      DOM.widgetUsername.textContent = `@${u.username}`;
      DOM.composerAvatar.src = u.avatar_url;

      DOM.sideUserAvatar.src = u.avatar_url;
      DOM.sideUserDisplayName.textContent = u.display_name;
      DOM.sideUserHandle.textContent = `@${u.username}`;
      DOM.sideUserBio.textContent = u.bio || 'No bio yet.';
    } else {
      DOM.widgetAvatar.src = 'https://api.dicebear.com/7.x/bottts/svg?seed=guest';
      DOM.widgetDisplayName.textContent = 'Guest User';
      DOM.widgetUsername.textContent = 'Click to Sign In';
      DOM.composerAvatar.src = 'https://api.dicebear.com/7.x/bottts/svg?seed=guest';
    }
  }

  // NAVIGATION & ROUTING
  function switchNav(tabName, username = null) {
    state.currentTab = tabName;
    state.viewingUsername = username;
    state.activeTag = null;
    state.activeSearch = null;

    DOM.searchInput.value = '';
    DOM.btnSearchClear.style.display = 'none';
    DOM.filterPill.style.display = 'none';

    // Update active nav button styling
    [DOM.navHome, DOM.navExplore, DOM.navFollowing, DOM.navProfile].forEach(btn => btn.classList.remove('active'));

    if (tabName === 'all') {
      DOM.navHome.classList.add('active');
      DOM.pageTitle.textContent = 'Home Feed';
      DOM.pageSubtitle.textContent = "What's happening in your network";
      DOM.feedComposer.style.display = 'flex';
      DOM.profileHeaderCard.style.display = 'none';
      DOM.feedTabsBar.style.display = 'flex';
      DOM.tabAll.classList.add('active');
      DOM.tabFollowing.classList.remove('active');
    } else if (tabName === 'following') {
      DOM.navFollowing.classList.add('active');
      DOM.pageTitle.textContent = 'Following Feed';
      DOM.pageSubtitle.textContent = 'Latest posts from users you follow';
      DOM.feedComposer.style.display = 'flex';
      DOM.profileHeaderCard.style.display = 'none';
      DOM.feedTabsBar.style.display = 'flex';
      DOM.tabFollowing.classList.add('active');
      DOM.tabAll.classList.remove('active');
    } else if (tabName === 'explore') {
      DOM.navExplore.classList.add('active');
      DOM.pageTitle.textContent = 'Explore';
      DOM.pageSubtitle.textContent = 'Discover trending topics and popular posts';
      DOM.feedComposer.style.display = 'none';
      DOM.profileHeaderCard.style.display = 'none';
      DOM.feedTabsBar.style.display = 'none';
    } else if (tabName === 'profile') {
      DOM.navProfile.classList.add('active');
      const targetUser = username || (state.currentUser ? state.currentUser.username : 'alex_dev');
      DOM.pageTitle.textContent = `@${targetUser}'s Profile`;
      DOM.pageSubtitle.textContent = 'Posts, likes, and activity';
      DOM.feedComposer.style.display = 'none';
      DOM.profileHeaderCard.style.display = 'flex';
      DOM.feedTabsBar.style.display = 'none';
      loadUserProfile(targetUser);
    }

    renderFeed();
  }

  // PROFILE LOAD & RENDER
  async function loadUserProfile(username) {
    try {
      const data = await api(`/users/${username}`);
      const user = data.user;

      DOM.profileBannerImg.src = user.banner_url || 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1200&q=80';
      DOM.profileAvatarImg.src = user.avatar_url;
      DOM.profileDisplayName.textContent = user.display_name;
      DOM.profileUsername.textContent = `@${user.username}`;
      DOM.profileBio.textContent = user.bio || 'No bio provided yet.';

      if (user.location) {
        DOM.profileLocationWrap.style.display = 'inline-flex';
        DOM.profileLocation.textContent = user.location;
      } else {
        DOM.profileLocationWrap.style.display = 'none';
      }

      if (user.website) {
        DOM.profileWebsiteWrap.style.display = 'inline-flex';
        DOM.profileWebsite.href = user.website;
        DOM.profileWebsite.textContent = user.website.replace(/^https?:\/\//, '');
      } else {
        DOM.profileWebsiteWrap.style.display = 'none';
      }

      DOM.profileJoined.textContent = new Date(user.created_at).toLocaleDateString('en-US', { month: 'short', year: 'numeric' });

      DOM.statPostsCount.textContent = user.stats.posts;
      DOM.statFollowersCount.textContent = user.stats.followers;
      DOM.statFollowingCount.textContent = user.stats.following;
      DOM.statLikesCount.textContent = user.stats.likes_received;

      // Edit vs Follow button visibility
      if (user.is_self) {
        DOM.btnEditProfile.style.display = 'inline-flex';
        DOM.btnFollowUser.style.display = 'none';
      } else {
        DOM.btnEditProfile.style.display = 'none';
        DOM.btnFollowUser.style.display = 'inline-flex';
        if (user.is_following) {
          DOM.btnFollowUser.innerHTML = '<i class="fa-solid fa-user-check"></i> <span>Following</span>';
          DOM.btnFollowUser.className = 'btn btn-secondary';
        } else {
          DOM.btnFollowUser.innerHTML = '<i class="fa-solid fa-user-plus"></i> <span>Follow</span>';
          DOM.btnFollowUser.className = 'btn btn-primary';
        }
      }
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  // RENDER POSTS FEED
  async function renderFeed() {
    DOM.postsFeed.innerHTML = `
      <div class="feed-skeleton">
        <div class="skeleton-card" style="height:120px; background:var(--bg-tertiary); border-radius:16px; margin-bottom:12px;"></div>
        <div class="skeleton-card" style="height:160px; background:var(--bg-tertiary); border-radius:16px;"></div>
      </div>
    `;

    try {
      let endpoint = '/posts?';

      if (state.currentTab === 'all') {
        endpoint += 'type=all';
      } else if (state.currentTab === 'following') {
        endpoint += 'type=following';
      } else if (state.currentTab === 'profile') {
        const u = state.viewingUsername || (state.currentUser ? state.currentUser.username : 'alex_dev');
        if (state.profileSubtab === 'likes') {
          endpoint += `type=liked&username=${u}`;
        } else {
          endpoint += `type=user&username=${u}`;
        }
      } else if (state.currentTab === 'explore') {
        endpoint += 'type=all';
      }

      if (state.activeTag) {
        endpoint += `&tag=${encodeURIComponent(state.activeTag)}`;
      }

      if (state.activeSearch) {
        endpoint += `&search=${encodeURIComponent(state.activeSearch)}`;
      }

      const data = await api(endpoint);
      const posts = data.posts;

      if (posts.length === 0) {
        DOM.postsFeed.innerHTML = `
          <div class="glass-panel" style="padding:40px; text-align:center; color:var(--text-muted);">
            <i class="fa-solid fa-folder-open" style="font-size:36px; margin-bottom:12px; opacity:0.5;"></i>
            <h3>No posts found</h3>
            <p>Try sharing a post or exploring different topics!</p>
          </div>
        `;
        return;
      }

      DOM.postsFeed.innerHTML = posts.map(post => createPostCardHTML(post)).join('');
    } catch (err) {
      DOM.postsFeed.innerHTML = `
        <div class="glass-panel" style="padding:20px; color:var(--danger-color);">
          Error loading posts: ${err.message}
        </div>
      `;
    }
  }

  // GENERATE HTML FOR POST CARD
  function createPostCardHTML(post) {
    const timeAgo = formatTimeAgo(post.created_at);
    
    // Parse hashtags in content into clickable links
    const formattedContent = escapeHTML(post.content).replace(/#([a-zA-Z0-9_]+)/g, '<span class="post-tag" data-tag="$1">#$1</span>');

    const imageHTML = post.image_url
      ? `<div class="post-media"><img src="${escapeHTML(post.image_url)}" alt="Post Media" loading="lazy" /></div>`
      : '';

    const deleteBtnHTML = post.is_author
      ? `<button class="btn-icon-menu btn-delete-post" data-id="${post.id}" title="Delete Post"><i class="fa-solid fa-trash"></i></button>`
      : '';

    return `
      <article class="post-card glass-panel" data-id="${post.id}">
        <div class="post-header">
          <div class="post-author" data-username="${escapeHTML(post.username)}">
            <img src="${escapeHTML(post.avatar_url)}" alt="Avatar" class="avatar-md" />
            <div class="author-meta">
              <div class="author-name">${escapeHTML(post.display_name)}</div>
              <div class="author-handle-time">@${escapeHTML(post.username)} • ${timeAgo}</div>
            </div>
          </div>
          <div class="post-menu">
            ${deleteBtnHTML}
          </div>
        </div>

        <div class="post-content">${formattedContent}</div>

        ${imageHTML}

        <div class="post-actions">
          <button class="action-btn like-btn ${post.has_liked ? 'liked' : ''}" data-id="${post.id}">
            <i class="${post.has_liked ? 'fa-solid' : 'fa-regular'} fa-heart"></i>
            <span class="like-count">${post.likes_count}</span>
          </button>
          <button class="action-btn comment-btn" data-id="${post.id}">
            <i class="fa-regular fa-comment"></i>
            <span class="comment-count">${post.comments_count}</span>
          </button>
          <button class="action-btn btn-share-post" data-id="${post.id}">
            <i class="fa-regular fa-paper-plane"></i>
          </button>
        </div>

        <!-- COMMENTS SECTION -->
        <div class="comments-section" id="commentsSection-${post.id}" style="display: none;">
          <div class="comment-input-row">
            <input type="text" class="input-new-comment" data-id="${post.id}" placeholder="Write a comment..." />
            <button class="btn btn-primary btn-sm btn-post-comment" data-id="${post.id}">Reply</button>
          </div>
          <div class="comments-list" id="commentsList-${post.id}"></div>
        </div>
      </article>
    `;
  }

  // EVENT DELEGATION & EVENT LISTENERS
  function setupEventListeners() {
    // Navigation items
    DOM.brandLogo.addEventListener('click', () => switchNav('all'));
    DOM.navHome.addEventListener('click', () => switchNav('all'));
    DOM.navExplore.addEventListener('click', () => switchNav('explore'));
    DOM.navFollowing.addEventListener('click', () => switchNav('following'));
    DOM.navProfile.addEventListener('click', () => switchNav('profile'));

    // Feed Tabs
    DOM.tabAll.addEventListener('click', () => {
      DOM.tabAll.classList.add('active');
      DOM.tabFollowing.classList.remove('active');
      state.currentTab = 'all';
      renderFeed();
    });

    DOM.tabFollowing.addEventListener('click', () => {
      DOM.tabFollowing.classList.add('active');
      DOM.tabAll.classList.remove('active');
      state.currentTab = 'following';
      renderFeed();
    });

    // Profile Subtabs
    DOM.subtabUserPosts.addEventListener('click', () => {
      DOM.subtabUserPosts.classList.add('active');
      DOM.subtabUserLikes.classList.remove('active');
      state.profileSubtab = 'posts';
      renderFeed();
    });

    DOM.subtabUserLikes.addEventListener('click', () => {
      DOM.subtabUserLikes.classList.add('active');
      DOM.subtabUserPosts.classList.remove('active');
      state.profileSubtab = 'likes';
      renderFeed();
    });

    // Search Input
    DOM.searchInput.addEventListener('input', (e) => {
      const val = e.target.value.trim();
      if (val) {
        DOM.btnSearchClear.style.display = 'block';
        state.activeSearch = val;
      } else {
        DOM.btnSearchClear.style.display = 'none';
        state.activeSearch = null;
      }
      renderFeed();
    });

    DOM.btnSearchClear.addEventListener('click', () => {
      DOM.searchInput.value = '';
      DOM.btnSearchClear.style.display = 'none';
      state.activeSearch = null;
      renderFeed();
    });

    DOM.btnClearFilter.addEventListener('click', () => {
      state.activeTag = null;
      DOM.filterPill.style.display = 'none';
      renderFeed();
    });

    // Theme Toggle
    DOM.themeToggle.addEventListener('click', () => {
      const currentTheme = document.documentElement.getAttribute('data-theme');
      const newTheme = currentTheme === 'light' ? 'dark' : 'light';
      document.documentElement.setAttribute('data-theme', newTheme);
      DOM.themeIcon.className = newTheme === 'light' ? 'fa-solid fa-sun' : 'fa-solid fa-moon';
      DOM.themeLabel.textContent = newTheme === 'light' ? 'Light Mode' : 'Dark Mode';
    });

    // Feed Composer Image Tools
    DOM.btnAttachImage.addEventListener('click', () => {
      DOM.composerUrlBox.style.display = DOM.composerUrlBox.style.display === 'none' ? 'flex' : 'none';
    });

    DOM.btnApplyImageUrl.addEventListener('click', () => {
      const url = DOM.inputImageUrl.value.trim();
      if (url) {
        DOM.composerPreviewImage.src = url;
        DOM.composerMediaPreview.style.display = 'block';
        DOM.composerUrlBox.style.display = 'none';
      }
    });

    DOM.btnRemovePreview.addEventListener('click', () => {
      DOM.composerPreviewImage.src = '';
      DOM.composerMediaPreview.style.display = 'none';
      DOM.inputImageUrl.value = '';
    });

    DOM.btnAttachSample.addEventListener('click', () => {
      const presets = [
        'https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=1000&q=80',
        'https://images.unsplash.com/photo-1507238691740-187a5b1d37b8?auto=format&fit=crop&w=1000&q=80',
        'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=1000&q=80'
      ];
      const randomPreset = presets[Math.floor(Math.random() * presets.length)];
      DOM.composerPreviewImage.src = randomPreset;
      DOM.composerMediaPreview.style.display = 'block';
    });

    // Submit Feed Post
    DOM.btnSubmitFeedPost.addEventListener('click', async () => {
      const content = DOM.composerContent.value.trim();
      const image_url = DOM.composerMediaPreview.style.display !== 'none' ? DOM.composerPreviewImage.src : '';

      if (!content) {
        showToast('Please type some content for your post!', 'error');
        return;
      }

      try {
        await api('/posts', {
          method: 'POST',
          body: JSON.stringify({ content, image_url })
        });
        showToast('Post published successfully!', 'success');
        DOM.composerContent.value = '';
        DOM.composerMediaPreview.style.display = 'none';
        DOM.composerPreviewImage.src = '';
        renderFeed();
      } catch (err) {
        showToast(err.message, 'error');
      }
    });

    // DELEGATION ON POSTS FEED
    DOM.postsFeed.addEventListener('click', async (e) => {
      const target = e.target;

      // Click Author -> View Profile
      const authorEl = target.closest('.post-author');
      if (authorEl) {
        const username = authorEl.dataset.username;
        switchNav('profile', username);
        return;
      }

      // Click Hashtag -> Filter by Tag
      const tagEl = target.closest('.post-tag');
      if (tagEl) {
        const tag = tagEl.dataset.tag;
        state.activeTag = tag;
        DOM.filterPillLabel.textContent = `#${tag}`;
        DOM.filterPill.style.display = 'inline-flex';
        renderFeed();
        return;
      }

      // Click Like Button
      const likeBtn = target.closest('.like-btn');
      if (likeBtn) {
        const postId = likeBtn.dataset.id;
        try {
          const res = await api(`/posts/${postId}/like`, { method: 'POST' });
          const countSpan = likeBtn.querySelector('.like-count');
          const heartIcon = likeBtn.querySelector('i');

          if (res.liked) {
            likeBtn.classList.add('liked');
            heartIcon.className = 'fa-solid fa-heart';
          } else {
            likeBtn.classList.remove('liked');
            heartIcon.className = 'fa-regular fa-heart';
          }
          countSpan.textContent = res.likes_count;
        } catch (err) {
          showToast(err.message, 'error');
        }
        return;
      }

      // Click Comment Toggle Button
      const commentBtn = target.closest('.comment-btn');
      if (commentBtn) {
        const postId = commentBtn.dataset.id;
        const section = document.getElementById(`commentsSection-${postId}`);
        if (section.style.display === 'none') {
          section.style.display = 'flex';
          loadComments(postId);
        } else {
          section.style.display = 'none';
        }
        return;
      }

      // Click Post Comment Reply
      const postCommentBtn = target.closest('.btn-post-comment');
      if (postCommentBtn) {
        const postId = postCommentBtn.dataset.id;
        const input = document.querySelector(`.input-new-comment[data-id="${postId}"]`);
        const content = input.value.trim();

        if (!content) return;

        try {
          const res = await api(`/posts/${postId}/comments`, {
            method: 'POST',
            body: JSON.stringify({ content })
          });
          input.value = '';
          loadComments(postId);
          // Update counter
          const card = target.closest('.post-card');
          card.querySelector('.comment-count').textContent = res.comments_count;
          showToast('Comment added!', 'success');
        } catch (err) {
          showToast(err.message, 'error');
        }
        return;
      }

      // Delete Comment
      const delCommentBtn = target.closest('.btn-del-comment');
      if (delCommentBtn) {
        const commentId = delCommentBtn.dataset.id;
        const postId = delCommentBtn.dataset.postid;
        try {
          const res = await api(`/posts/comments/${commentId}`, { method: 'DELETE' });
          loadComments(postId);
          const card = target.closest('.post-card');
          card.querySelector('.comment-count').textContent = res.comments_count;
          showToast('Comment deleted', 'info');
        } catch (err) {
          showToast(err.message, 'error');
        }
        return;
      }

      // Delete Post
      const delPostBtn = target.closest('.btn-delete-post');
      if (delPostBtn) {
        const postId = delPostBtn.dataset.id;
        if (confirm('Are you sure you want to delete this post?')) {
          try {
            await api(`/posts/${postId}`, { method: 'DELETE' });
            showToast('Post deleted', 'info');
            renderFeed();
          } catch (err) {
            showToast(err.message, 'error');
          }
        }
        return;
      }

      // Share button
      const shareBtn = target.closest('.btn-share-post');
      if (shareBtn) {
        navigator.clipboard.writeText(window.location.href);
        showToast('Link copied to clipboard!', 'info');
      }
    });

    // Trending Tags Widget
    DOM.trendingList.addEventListener('click', (e) => {
      const item = e.target.closest('.trending-item');
      if (item) {
        const tag = item.dataset.tag;
        state.activeTag = tag;
        DOM.filterPillLabel.textContent = `#${tag}`;
        DOM.filterPill.style.display = 'inline-flex';
        renderFeed();
      }
    });

    // Follow User Button (On Profile Page)
    DOM.btnFollowUser.addEventListener('click', async () => {
      if (!state.viewingUsername) return;
      try {
        const res = await api(`/follows/${state.viewingUsername}`, { method: 'POST' });
        loadUserProfile(state.viewingUsername);
        showToast(res.is_following ? `Following @${state.viewingUsername}` : `Unfollowed @${state.viewingUsername}`, 'info');
        loadSuggestedUsers();
      } catch (err) {
        showToast(err.message, 'error');
      }
    });

    // View Followers / Following List Modals
    DOM.btnViewFollowers.addEventListener('click', () => openUserListModal('followers'));
    DOM.btnViewFollowing.addEventListener('click', () => openUserListModal('following'));

    // Compose Modal Trigger
    DOM.btnOpenComposeModal.addEventListener('click', () => openModal(DOM.composeModal));
    DOM.btnCloseComposeModal.addEventListener('click', () => closeModal(DOM.composeModal));
    DOM.btnCancelCompose.addEventListener('click', () => closeModal(DOM.composeModal));

    // Preset Art Chips in Compose Modal
    document.querySelectorAll('.chip-preset').forEach(chip => {
      chip.addEventListener('click', () => {
        const url = chip.dataset.url;
        DOM.modalImageUrl.value = url;
        DOM.modalPreviewImg.src = url;
        DOM.modalMediaPreview.style.display = 'block';
      });
    });

    DOM.btnModalRemovePreview.addEventListener('click', () => {
      DOM.modalImageUrl.value = '';
      DOM.modalPreviewImg.src = '';
      DOM.modalMediaPreview.style.display = 'none';
    });

    DOM.btnSubmitModalPost.addEventListener('click', async () => {
      const content = DOM.modalComposerContent.value.trim();
      const image_url = DOM.modalImageUrl.value.trim();

      if (!content) {
        showToast('Please type post content!', 'error');
        return;
      }

      try {
        await api('/posts', {
          method: 'POST',
          body: JSON.stringify({ content, image_url })
        });
        showToast('Post published!', 'success');
        DOM.modalComposerContent.value = '';
        DOM.modalImageUrl.value = '';
        DOM.modalMediaPreview.style.display = 'none';
        closeModal(DOM.composeModal);
        renderFeed();
      } catch (err) {
        showToast(err.message, 'error');
      }
    });

    // Edit Profile Modal
    DOM.btnEditProfile.addEventListener('click', () => {
      if (!state.currentUser) return;
      const u = state.currentUser;
      DOM.editDisplayName.value = u.display_name;
      DOM.editBio.value = u.bio || '';
      DOM.editLocation.value = u.location || '';
      DOM.editWebsite.value = u.website || '';
      DOM.editAvatarUrl.value = u.avatar_url || '';
      DOM.editBannerUrl.value = u.banner_url || '';
      openModal(DOM.editProfileModal);
    });

    DOM.btnCloseEditProfileModal.addEventListener('click', () => closeModal(DOM.editProfileModal));
    DOM.btnCancelEditProfile.addEventListener('click', () => closeModal(DOM.editProfileModal));

    DOM.btnSaveProfile.addEventListener('click', async () => {
      const payload = {
        display_name: DOM.editDisplayName.value.trim(),
        bio: DOM.editBio.value.trim(),
        location: DOM.editLocation.value.trim(),
        website: DOM.editWebsite.value.trim(),
        avatar_url: DOM.editAvatarUrl.value.trim(),
        banner_url: DOM.editBannerUrl.value.trim()
      };

      try {
        const data = await api('/users/profile', {
          method: 'PUT',
          body: JSON.stringify(payload)
        });
        state.currentUser = data.user;
        updateUserUI();
        loadUserProfile(data.user.username);
        closeModal(DOM.editProfileModal);
        showToast('Profile updated!', 'success');
      } catch (err) {
        showToast(err.message, 'error');
      }
    });

    // Quick Account Switch / Auth Modal
    DOM.btnQuickSwitch.addEventListener('click', () => openAuthModal());
    DOM.accountWidget.addEventListener('click', (e) => {
      if (!e.target.closest('#btnQuickSwitch')) {
        openAuthModal();
      }
    });

    DOM.btnCloseAuthModal.addEventListener('click', () => closeModal(DOM.authModal));

    DOM.authTabLogin.addEventListener('click', () => {
      DOM.authTabLogin.classList.add('active');
      DOM.authTabRegister.classList.remove('active');
      DOM.groupDisplayName.style.display = 'none';
      DOM.groupEmail.style.display = 'none';
      DOM.btnSubmitAuth.textContent = 'Sign In';
    });

    DOM.authTabRegister.addEventListener('click', () => {
      DOM.authTabRegister.classList.add('active');
      DOM.authTabLogin.classList.remove('active');
      DOM.groupDisplayName.style.display = 'flex';
      DOM.groupEmail.style.display = 'flex';
      DOM.btnSubmitAuth.textContent = 'Register Account';
    });

    DOM.authForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const isRegister = DOM.authTabRegister.classList.contains('active');
      const username = DOM.authUsername.value.trim();
      const password = DOM.authPassword.value.trim();

      try {
        let data;
        if (isRegister) {
          data = await api('/auth/register', {
            method: 'POST',
            body: JSON.stringify({
              username,
              password,
              display_name: DOM.authDisplayName.value.trim(),
              email: DOM.authEmail.value.trim()
            })
          });
        } else {
          data = await api('/auth/login', {
            method: 'POST',
            body: JSON.stringify({ username, password })
          });
        }

        state.token = data.token;
        state.currentUser = data.user;
        localStorage.setItem('pulsesocial_token', data.token);
        updateUserUI();
        closeModal(DOM.authModal);
        showToast(`Welcome ${data.user.display_name}!`, 'success');
        renderFeed();
      } catch (err) {
        showToast(err.message, 'error');
      }
    });

    DOM.btnCloseUserListModal.addEventListener('click', () => closeModal(DOM.userListModal));
  }

  // COMMENTS LOADER
  async function loadComments(postId) {
    const listEl = document.getElementById(`commentsList-${postId}`);
    try {
      const data = await api(`/posts/${postId}/comments`);
      const comments = data.comments;

      if (comments.length === 0) {
        listEl.innerHTML = '<div style="font-size:12px; color:var(--text-subtle); padding:6px 0;">No comments yet. Be the first to reply!</div>';
        return;
      }

      listEl.innerHTML = comments.map(c => {
        const canDelete = state.currentUser && state.currentUser.id === c.user_id;
        const delBtn = canDelete ? `<button class="btn-del-comment" data-id="${c.id}" data-postid="${postId}"><i class="fa-solid fa-trash"></i></button>` : '';

        return `
          <div class="comment-item">
            <img src="${escapeHTML(c.avatar_url)}" alt="Avatar" class="avatar-sm" />
            <div class="comment-content-wrap">
              <div class="comment-header">
                <span class="comment-user" onclick="PulseApp.viewUser('${escapeHTML(c.username)}')">${escapeHTML(c.display_name)}</span>
                <div>
                  <span class="comment-time">${formatTimeAgo(c.created_at)}</span>
                  ${delBtn}
                </div>
              </div>
              <div class="comment-text">${escapeHTML(c.content)}</div>
            </div>
          </div>
        `;
      }).join('');
    } catch (err) {
      listEl.innerHTML = `<div style="color:var(--danger-color); font-size:12px;">Failed to load comments</div>`;
    }
  }

  // SUGGESTIONS & DEMO ACCOUNTS
  async function loadSuggestedUsers() {
    try {
      const data = await api('/users/meta/suggested');
      DOM.suggestionsList.innerHTML = data.suggestions.map(u => `
        <div class="user-suggest-item">
          <div class="user-suggest-info" onclick="PulseApp.viewUser('${escapeHTML(u.username)}')">
            <img src="${escapeHTML(u.avatar_url)}" alt="Avatar" class="avatar-sm" />
            <div>
              <div class="suggest-name">${escapeHTML(u.display_name)}</div>
              <div class="suggest-username">@${escapeHTML(u.username)}</div>
            </div>
          </div>
          <button class="btn btn-secondary btn-sm" onclick="PulseApp.quickFollow('${escapeHTML(u.username)}', this)">Follow</button>
        </div>
      `).join('');
    } catch (err) {
      console.warn('Failed to load suggestions', err);
    }
  }

  async function openAuthModal() {
    openModal(DOM.authModal);
    try {
      const data = await api('/auth/demo-accounts');
      DOM.demoAccountsGrid.innerHTML = data.users.map(u => `
        <div class="demo-user-card" onclick="PulseApp.loginAsDemo('${escapeHTML(u.username)}')">
          <img src="${escapeHTML(u.avatar_url)}" class="avatar-sm" alt="Demo" />
          <div class="demo-user-meta">
            <div class="demo-user-name">${escapeHTML(u.display_name)}</div>
            <div class="demo-user-handle">@${escapeHTML(u.username)}</div>
          </div>
        </div>
      `).join('');
    } catch (err) {
      DOM.demoAccountsGrid.innerHTML = '<div>Failed to load demo users</div>';
    }
  }

  async function openUserListModal(type) {
    const targetUser = state.viewingUsername || (state.currentUser ? state.currentUser.username : 'alex_dev');
    DOM.userListModalTitle.textContent = type === 'followers' ? `Followers of @${targetUser}` : `Following of @${targetUser}`;
    openModal(DOM.userListModal);
    DOM.userListContent.innerHTML = '<div style="padding:20px; text-align:center;">Loading...</div>';

    try {
      const data = await api(`/users/${targetUser}/${type}`);
      const list = type === 'followers' ? data.followers : data.following;

      if (list.length === 0) {
        DOM.userListContent.innerHTML = '<div style="padding:20px; text-align:center; color:var(--text-muted);">No users to show</div>';
        return;
      }

      DOM.userListContent.innerHTML = list.map(u => `
        <div class="user-suggest-item" style="padding:10px 0; border-bottom:1px solid var(--glass-border);">
          <div class="user-suggest-info" onclick="PulseApp.viewUser('${escapeHTML(u.username)}')">
            <img src="${escapeHTML(u.avatar_url)}" alt="Avatar" class="avatar-sm" />
            <div>
              <div class="suggest-name">${escapeHTML(u.display_name)}</div>
              <div class="suggest-username">@${escapeHTML(u.username)}</div>
            </div>
          </div>
          ${!u.is_self ? `<button class="btn ${u.is_following ? 'btn-secondary' : 'btn-primary'} btn-sm" onclick="PulseApp.quickFollow('${escapeHTML(u.username)}', this)">${u.is_following ? 'Following' : 'Follow'}</button>` : ''}
        </div>
      `).join('');
    } catch (err) {
      DOM.userListContent.innerHTML = `<div style="padding:20px; color:var(--danger-color);">${err.message}</div>`;
    }
  }

  // MODAL UTILITIES
  function openModal(el) { el.classList.add('active'); }
  function closeModal(el) { el.classList.remove('active'); }

  // HELPERS
  function escapeHTML(str) {
    if (!str) return '';
    return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#039;');
  }

  function formatTimeAgo(dateString) {
    const date = new Date(dateString);
    const now = new Date();
    const seconds = Math.floor((now - date) / 1000);

    if (seconds < 60) return 'just now';
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes}m ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    if (days < 30) return `${days}d ago`;
    return date.toLocaleDateString();
  }

  // GLOBAL EXPORTS FOR INLINE ONCLICK HANDLERS
  window.PulseApp = {
    viewUser: (username) => {
      closeModal(DOM.userListModal);
      switchNav('profile', username);
    },
    loginAsDemo: async (username) => {
      try {
        const data = await api('/auth/demo-login', {
          method: 'POST',
          body: JSON.stringify({ username })
        });
        state.token = data.token;
        state.currentUser = data.user;
        localStorage.setItem('pulsesocial_token', data.token);
        updateUserUI();
        closeModal(DOM.authModal);
        showToast(`Switched account to @${username}`, 'success');
        renderFeed();
      } catch (err) {
        showToast(err.message, 'error');
      }
    },
    quickFollow: async (username, btn) => {
      try {
        const res = await api(`/follows/${username}`, { method: 'POST' });
        if (res.is_following) {
          btn.textContent = 'Following';
          btn.className = 'btn btn-secondary btn-sm';
        } else {
          btn.textContent = 'Follow';
          btn.className = 'btn btn-primary btn-sm';
        }
        showToast(res.is_following ? `Following @${username}` : `Unfollowed @${username}`, 'info');
        loadSuggestedUsers();
      } catch (err) {
        showToast(err.message, 'error');
      }
    }
  };

  // Start app on DOM load
  document.addEventListener('DOMContentLoaded', init);

})();
