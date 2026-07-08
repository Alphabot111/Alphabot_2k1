(function () {
  const avatarInput = document.getElementById('avatarInput');
  const avatarPreview = document.getElementById('avatarPreview');
  if (!avatarInput) return;

  avatarInput.addEventListener('change', () => {
    const file = avatarInput.files[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('avatar', file);

    fetch('/profile/avatar', { method: 'POST', body: formData })
      .then((r) => r.json())
      .then((data) => {
        if (data.ok) {
          avatarPreview.innerHTML = `<img src="${data.avatar}" alt="Your avatar" />`;
        } else {
          alert(data.error || 'Failed to upload photo.');
        }
      })
      .catch(() => alert('Failed to upload photo.'));
  });
})();
