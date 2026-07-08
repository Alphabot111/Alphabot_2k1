(function () {
  const questions = window.__QUESTIONS__ || [];
  const savedAnswers = window.__ANSWERS__ || {};
  const answers = { ...savedAnswers };

  let index = 0;

  const sectionBadge = document.getElementById('sectionBadge');
  const questionText = document.getElementById('questionText');
  const answerArea = document.getElementById('answerArea');
  const progressFill = document.getElementById('progressFill');
  const progressText = document.getElementById('progressText');
  const prevBtn = document.getElementById('prevBtn');
  const nextBtn = document.getElementById('nextBtn');
  const autosaveStatus = document.getElementById('autosaveStatus');

  let saveTimer = null;

  function currentQuestion() {
    return questions[index];
  }

  function render() {
    const q = currentQuestion();
    sectionBadge.textContent = q.section;
    questionText.textContent = q.text;

    answerArea.innerHTML = '';

    if (q.type === 'options') {
      const list = document.createElement('div');
      list.className = 'option-list';
      q.options.forEach((opt) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'option-btn' + (answers[q.key] === opt.value ? ' selected' : '');
        btn.textContent = opt.label;
        btn.addEventListener('click', () => {
          answers[q.key] = opt.value;
          [...list.children].forEach((c) => c.classList.remove('selected'));
          btn.classList.add('selected');
          scheduleSave(q.key, opt.value);
        });
        list.appendChild(btn);
      });
      answerArea.appendChild(list);
    } else {
      const textarea = document.createElement('textarea');
      textarea.placeholder = 'Type your answer...';
      textarea.value = answers[q.key] || '';
      textarea.addEventListener('input', () => {
        answers[q.key] = textarea.value;
        scheduleSave(q.key, textarea.value);
      });
      answerArea.appendChild(textarea);
      setTimeout(() => textarea.focus(), 50);
    }

    progressFill.style.width = ((index) / questions.length) * 100 + '%';
    progressText.textContent = `Question ${index + 1} of ${questions.length}`;

    prevBtn.style.visibility = index === 0 ? 'hidden' : 'visible';
    nextBtn.textContent = index === questions.length - 1 ? 'Finish 💖' : 'Next →';
  }

  function scheduleSave(key, value) {
    autosaveStatus.textContent = 'Saving...';
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      fetch('/questions/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key, value }),
      })
        .then((r) => r.json())
        .then(() => {
          autosaveStatus.textContent = 'Saved ✓';
          setTimeout(() => {
            if (autosaveStatus.textContent === 'Saved ✓') autosaveStatus.textContent = '';
          }, 1500);
        })
        .catch(() => {
          autosaveStatus.textContent = 'Could not save';
        });
    }, 500);
  }

  function goNext() {
    if (index < questions.length - 1) {
      index++;
      render();
    } else {
      submitAll();
    }
  }

  function goPrev() {
    if (index > 0) {
      index--;
      render();
    }
  }

  function submitAll() {
    nextBtn.disabled = true;
    nextBtn.textContent = 'Saving...';
    fetch('/questions/submit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ answers }),
    })
      .then((r) => r.json())
      .then((data) => {
        window.location.href = data.redirect || '/chat';
      })
      .catch(() => {
        nextBtn.disabled = false;
        nextBtn.textContent = 'Finish 💖';
        autosaveStatus.textContent = 'Something went wrong. Try again.';
      });
  }

  nextBtn.addEventListener('click', goNext);
  prevBtn.addEventListener('click', goPrev);

  // Jump to the first unanswered question when editing.
  if (window.__EDIT_MODE__) {
    const firstUnanswered = questions.findIndex((q) => !answers[q.key]);
    if (firstUnanswered !== -1) index = firstUnanswered;
  }

  render();
})();
