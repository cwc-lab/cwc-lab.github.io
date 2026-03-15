(function () {
  'use strict';

  const BOARD_KEY = 'myhomepage_board_posts';
  const WRITE_PERMISSION_KEY = 'myhomepage_write_allowed';

  function getBoardConfig() {
    var el = document.getElementById('board');
    if (!el) return { email: '', token: '' };
    return {
      email: (el.getAttribute('data-contact-email') || '').trim(),
      token: (el.getAttribute('data-write-token') || '').trim()
    };
  }

  function hasWritePermission() {
    return localStorage.getItem(WRITE_PERMISSION_KEY) === 'true';
  }

  function grantWritePermission() {
    localStorage.setItem(WRITE_PERMISSION_KEY, 'true');
  }

  function getPosts() {
    try {
      const raw = localStorage.getItem(BOARD_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  function savePosts(posts) {
    localStorage.setItem(BOARD_KEY, JSON.stringify(posts));
  }

  function formatDate(iso) {
    const d = new Date(iso);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    const h = String(d.getHours()).padStart(2, '0');
    const min = String(d.getMinutes()).padStart(2, '0');
    return `${y}.${m}.${day} ${h}:${min}`;
  }

  function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  function applyWriteTokenFromUrl() {
    var config = getBoardConfig();
    if (!config.token) return;
    var params = new URLSearchParams(window.location.search);
    var token = params.get('write');
    if (token && token === config.token) {
      grantWritePermission();
      params.delete('write');
      var newSearch = params.toString();
      var newUrl = window.location.pathname + (newSearch ? '?' + newSearch : '') + window.location.hash;
      window.history.replaceState({}, '', newUrl);
    }
  }

  var requestAccessMessageEl = document.querySelector('.request-access-message');

  function openRequestAccessModal() {
    var config = getBoardConfig();
    var modal = document.getElementById('request-access-modal');
    var mailtoEl = document.getElementById('request-access-mailto');
    if (!modal) return;
    if (mailtoEl && config.email) {
      var subject = encodeURIComponent('글쓰기 권한 요청');
      var body = encodeURIComponent('안녕하세요. 홈페이지 게시판에 글쓰기 권한을 요청합니다.\n\n이름(닉네임): ');
      mailtoEl.href = 'mailto:' + config.email + '?subject=' + subject + '&body=' + body;
      mailtoEl.style.display = '';
      if (requestAccessMessageEl) requestAccessMessageEl.textContent = '글쓰기를 하시려면 아래 버튼으로 연락해 주세요. 확인 후 글쓰기 링크를 보내드립니다.';
    } else {
      if (mailtoEl) mailtoEl.style.display = 'none';
      if (requestAccessMessageEl) requestAccessMessageEl.textContent = '글쓰기를 원하시면 관리자에게 연락해 주세요. 확인 후 글쓰기 링크를 보내드립니다.';
    }
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
  }

  function closeRequestAccessModal() {
    var modal = document.getElementById('request-access-modal');
    if (modal) {
      modal.classList.remove('is-open');
      modal.setAttribute('aria-hidden', 'true');
    }
  }

  function renderBoardList() {
    const listEl = document.getElementById('board-list');
    const emptyEl = document.getElementById('board-empty');
    if (!listEl) return;

    const posts = getPosts();

    if (posts.length === 0) {
      emptyEl.style.display = 'block';
      listEl.querySelectorAll('.board-post').forEach(function (el) { el.remove(); });
      return;
    }

    emptyEl.style.display = 'none';
    const existing = listEl.querySelectorAll('.board-post');
    existing.forEach(function (el) { el.remove(); });

    posts.slice().reverse().forEach(function (post) {
      const article = document.createElement('article');
      article.className = 'board-post';
      article.dataset.id = post.id;
      article.innerHTML =
        '<h4 class="board-post-title">' + escapeHtml(post.title) + '</h4>' +
        '<div class="board-post-meta">' + escapeHtml(post.author) + ' · ' + formatDate(post.date) + '</div>' +
        '<p class="board-post-preview">' + escapeHtml(post.content.replace(/\n/g, ' ').slice(0, 120)) + (post.content.length > 120 ? '…' : '') + '</p>';
      listEl.appendChild(article);
    });
  }

  function openPostModal(post) {
    const modal = document.getElementById('post-modal');
    const titleEl = document.getElementById('post-detail-title');
    const authorEl = document.getElementById('post-detail-author');
    const dateEl = document.getElementById('post-detail-date');
    const contentEl = document.getElementById('post-detail-content');
    if (!modal || !titleEl || !authorEl || !dateEl || !contentEl) return;

    titleEl.textContent = post.title;
    authorEl.textContent = post.author;
    dateEl.textContent = formatDate(post.date);
    dateEl.dateTime = post.date;
    contentEl.textContent = post.content;
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
  }

  function closePostModal() {
    const modal = document.getElementById('post-modal');
    if (modal) {
      modal.classList.remove('is-open');
      modal.setAttribute('aria-hidden', 'true');
    }
  }

  applyWriteTokenFromUrl();

  document.getElementById('board-form')?.addEventListener('submit', function (e) {
    e.preventDefault();
    if (!hasWritePermission()) {
      openRequestAccessModal();
      return;
    }
    const authorInput = document.getElementById('author');
    const titleInput = document.getElementById('title');
    const contentInput = document.getElementById('content');
    if (!authorInput || !titleInput || !contentInput) return;

    const author = authorInput.value.trim();
    const title = titleInput.value.trim();
    const content = contentInput.value.trim();
    if (!author || !title || !content) return;

    const posts = getPosts();
    const newPost = {
      id: Date.now().toString(36) + Math.random().toString(36).slice(2),
      author: author,
      title: title,
      content: content,
      date: new Date().toISOString()
    };
    posts.push(newPost);
    savePosts(posts);

    authorInput.value = '';
    titleInput.value = '';
    contentInput.value = '';

    renderBoardList();
  });

  document.getElementById('board-list')?.addEventListener('click', function (e) {
    const postEl = e.target.closest('.board-post');
    if (!postEl) return;
    const id = postEl.dataset.id;
    const posts = getPosts();
    const post = posts.find(function (p) { return p.id === id; });
    if (post) openPostModal(post);
  });

  document.addEventListener('click', function (e) {
    if (e.target.classList.contains('modal-backdrop')) {
      var modal = e.target.closest('.modal');
      if (modal && modal.id === 'request-access-modal') closeRequestAccessModal();
      else if (modal && modal.id === 'post-modal') closePostModal();
    }
  });
  document.querySelector('.modal-close')?.addEventListener('click', closePostModal);
  document.querySelector('.request-access-close')?.addEventListener('click', closeRequestAccessModal);

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      closeRequestAccessModal();
      closePostModal();
    }
  });

  var nav = document.querySelector('.nav');
  var navToggle = document.querySelector('.nav-toggle');
  if (navToggle && nav) {
    navToggle.addEventListener('click', function () {
      nav.classList.toggle('is-open');
    });
  }

  renderBoardList();
})();
