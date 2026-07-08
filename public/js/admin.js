(function () {
  document.querySelectorAll('.delete-answer-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (!confirm('Delete this answer permanently?')) return;
      const id = btn.dataset.id;
      fetch(`/admin/answers/${id}/delete`, { method: 'POST' })
        .then((r) => r.json())
        .then((data) => {
          if (data.ok) {
            const card = btn.closest('.answer-card');
            if (card) card.remove();
          }
        });
    });
  });

  document.querySelectorAll('.admin-delete-msg').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (!confirm('Delete this message permanently?')) return;
      const id = btn.dataset.id;
      fetch(`/admin/messages/${id}/delete`, { method: 'POST' })
        .then((r) => r.json())
        .then((data) => {
          if (data.ok) {
            const row = document.querySelector(`[data-message-id="${id}"]`);
            if (row) row.remove();
          }
        });
    });
  });
})();
