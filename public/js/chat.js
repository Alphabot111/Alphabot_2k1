(function () {
  const chatMessagesEl = document.getElementById('chatMessages');
  if (!chatMessagesEl) return; // no other user yet

  const currentUser = window.__CURRENT_USER__;
  const otherUser = window.__OTHER_USER__;

  const socket = io();

  const chatForm = document.getElementById('chatForm');
  const messageInput = document.getElementById('messageInput');
  const presenceStatus = document.getElementById('presenceStatus');
  const typingIndicator = document.getElementById('typingIndicator');
  const imageInput = document.getElementById('imageInput');
  const emojiToggle = document.getElementById('emojiToggle');
  const emojiPicker = document.getElementById('emojiPicker');
  const searchToggle = document.getElementById('searchToggle');
  const chatSearchBar = document.getElementById('chatSearchBar');
  const chatSearchInput = document.getElementById('chatSearchInput');
  const chatSearchClose = document.getElementById('chatSearchClose');
  const chatSearchResults = document.getElementById('chatSearchResults');

  scrollToBottom();

  // -------------------- Sending messages --------------------
  chatForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const content = messageInput.value.trim();
    if (!content) return;

    socket.emit('message:send', { content }, (res) => {
      if (!res || !res.ok) {
        console.error('Failed to send message', res && res.error);
      }
    });
    messageInput.value = '';
    stopTyping();
  });

  socket.on('message:new', (message) => {
    appendMessage(message);
    if (message.sender_id !== currentUser.id) {
      socket.emit('message:read');
    }
  });

  socket.on('message:deleted', ({ id }) => {
    const row = chatMessagesEl.querySelector(`[data-message-id="${id}"]`);
    if (row) row.remove();
  });

  socket.on('message:delivered', ({ ids }) => {
    ids.forEach((id) => {
      const row = chatMessagesEl.querySelector(`[data-message-id="${id}"]`);
      if (!row) return;
      const status = row.querySelector('.msg-status');
      if (status && status.dataset.status !== 'read') {
        status.dataset.status = 'delivered';
        status.textContent = '✓✓';
      }
    });
  });

  socket.on('message:read', ({ readerId }) => {
    if (readerId === otherUser.id) {
      chatMessagesEl.querySelectorAll('.msg-mine .msg-status').forEach((el) => {
        el.dataset.status = 'read';
        el.textContent = '✓✓';
      });
    }
  });

  // -------------------- Presence --------------------
  socket.on('presence:update', ({ userId, online }) => {
    if (userId === otherUser.id) {
      presenceStatus.textContent = online ? 'online' : 'offline';
      presenceStatus.classList.toggle('online', online);
    }
  });

  // -------------------- Typing indicator --------------------
  let typingTimeout = null;
  let isTyping = false;

  messageInput.addEventListener('input', () => {
    if (!isTyping) {
      isTyping = true;
      socket.emit('typing:start');
    }
    clearTimeout(typingTimeout);
    typingTimeout = setTimeout(stopTyping, 1500);
  });

  function stopTyping() {
    if (isTyping) {
      isTyping = false;
      socket.emit('typing:stop');
    }
  }

  socket.on('typing:start', ({ userId }) => {
    if (userId === otherUser.id) {
      typingIndicator.hidden = false;
      scrollToBottom();
    }
  });

  socket.on('typing:stop', ({ userId }) => {
    if (userId === otherUser.id) {
      typingIndicator.hidden = true;
    }
  });

  // -------------------- Image upload --------------------
  imageInput.addEventListener('change', () => {
    const file = imageInput.files[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('image', file);

    fetch('/chat/upload', { method: 'POST', body: formData })
      .then((r) => r.json())
      .then((data) => {
        if (data.ok) {
          socket.emit('message:image', { message: data.message });
        } else {
          alert(data.error || 'Failed to upload image.');
        }
      })
      .catch(() => alert('Failed to upload image.'))
      .finally(() => {
        imageInput.value = '';
      });
  });

  // -------------------- Emoji picker --------------------
  const EMOJIS = [
    '😀', '😂', '🥰', '😍', '😘', '😊', '😉', '😢', '😭', '😡',
    '👍', '👏', '🙏', '🔥', '✨', '🎉', '💯', '😴', '🤔', '😅',
    '❤️', '🧡', '💛', '💚', '💙', '💜', '🖤', '🤍', '💕', '💞',
    '💓', '💗', '💖', '💘', '💝', '😻', '🌹', '🌸', '🥺', '😎',
  ];

  let emojiPickerBuilt = false;
  function buildEmojiPicker() {
    if (emojiPickerBuilt) return;
    EMOJIS.forEach((emoji) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'emoji-option';
      btn.textContent = emoji;
      btn.addEventListener('click', () => {
        messageInput.value += emoji;
        messageInput.focus();
      });
      emojiPicker.appendChild(btn);
    });
    emojiPickerBuilt = true;
  }

  emojiToggle.addEventListener('click', () => {
    buildEmojiPicker();
    emojiPicker.hidden = !emojiPicker.hidden;
  });

  document.addEventListener('click', (e) => {
    if (!emojiPicker.hidden && !emojiPicker.contains(e.target) && e.target !== emojiToggle) {
      emojiPicker.hidden = true;
    }
  });

  // -------------------- Search --------------------
  searchToggle.addEventListener('click', () => {
    chatSearchBar.hidden = !chatSearchBar.hidden;
    if (!chatSearchBar.hidden) chatSearchInput.focus();
    else {
      chatSearchResults.hidden = true;
      chatSearchInput.value = '';
    }
  });

  chatSearchClose.addEventListener('click', () => {
    chatSearchBar.hidden = true;
    chatSearchResults.hidden = true;
    chatSearchInput.value = '';
  });

  let searchDebounce = null;
  chatSearchInput.addEventListener('input', () => {
    clearTimeout(searchDebounce);
    const q = chatSearchInput.value.trim();
    if (!q) {
      chatSearchResults.hidden = true;
      chatSearchResults.innerHTML = '';
      return;
    }
    searchDebounce = setTimeout(() => {
      fetch('/chat/search?q=' + encodeURIComponent(q))
        .then((r) => r.json())
        .then((data) => {
          renderSearchResults(data.results || []);
        });
    }, 300);
  });

  function renderSearchResults(results) {
    chatSearchResults.innerHTML = '';
    chatSearchResults.hidden = results.length === 0;
    results.forEach((m) => {
      const div = document.createElement('div');
      div.className = 'chat-search-result-item';
      const time = new Date(m.created_at + 'Z').toLocaleString();
      div.textContent = `${time} — ${m.content || '[image]'}`;
      div.addEventListener('click', () => {
        const row = chatMessagesEl.querySelector(`[data-message-id="${m.id}"]`);
        if (row) {
          row.scrollIntoView({ behavior: 'smooth', block: 'center' });
          row.style.outline = '2px solid var(--purple-500)';
          setTimeout(() => (row.style.outline = ''), 1500);
        }
      });
      chatSearchResults.appendChild(div);
    });
  }

  // -------------------- Helpers --------------------
  function appendMessage(message) {
    const isMine = message.sender_id === currentUser.id;
    const row = document.createElement('div');
    row.className = 'msg-row ' + (isMine ? 'msg-mine' : 'msg-theirs');
    row.dataset.messageId = message.id;

    const bubble = document.createElement('div');
    bubble.className = 'msg-bubble';

    if (message.image_path) {
      const img = document.createElement('img');
      img.className = 'msg-image';
      img.src = message.image_path;
      img.alt = 'Shared image';
      bubble.appendChild(img);
    }

    if (message.content) {
      const text = document.createElement('div');
      text.className = 'msg-text';
      text.textContent = message.content;
      bubble.appendChild(text);
    }

    const meta = document.createElement('div');
    meta.className = 'msg-meta';
    const time = document.createElement('span');
    time.className = 'msg-time';
    time.textContent = new Date(message.created_at + 'Z').toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });
    meta.appendChild(time);

    if (isMine) {
      const status = document.createElement('span');
      status.className = 'msg-status';
      status.dataset.status = message.delivered ? 'delivered' : 'sent';
      status.textContent = message.delivered ? '✓✓' : '✓';
      meta.appendChild(status);
    }

    bubble.appendChild(meta);
    row.appendChild(bubble);
    chatMessagesEl.appendChild(row);
    scrollToBottom();
  }

  function scrollToBottom() {
    chatMessagesEl.scrollTop = chatMessagesEl.scrollHeight;
  }

  // Mark everything read on load if there's anything unread from the other person.
  socket.on('connect', () => {
    socket.emit('message:read');
  });
})();
