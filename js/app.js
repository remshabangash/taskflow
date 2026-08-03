/**
 * ============================================================
 *  TASKFLOW — task manager logic
 * ------------------------------------------------------------
 *  Add / complete / edit / delete tasks with priorities and
 *  due dates, filter + search, and localStorage persistence.
 * ============================================================
 */
(function () {
  'use strict';

  var KEY = 'tf_tasks_v1';
  var tasks = JSON.parse(localStorage.getItem(KEY) || '[]');
  var nextId = tasks.reduce(function (m, t) { return Math.max(m, t.id); }, 0) + 1;

  var $ = function (id) { return document.getElementById(id); };
  var state = { filter: 'all', q: '' };

  function save() { localStorage.setItem(KEY, JSON.stringify(tasks)); }
  function todayStr() { return new Date().toISOString().slice(0, 10); }

  function meta(t) {
    var parts = [];
    if (t.date) {
      var soon = t.date <= todayStr() && !t.done;
      parts.push('<span class="due' + (soon ? ' soon' : '') + '"><i class="fa-regular fa-calendar"></i>' + t.date + '</span>');
    }
    parts.push('<span><i class="fa-solid fa-flag"></i> ' + t.priority + '</span>');
    return parts.join('');
  }

  function row(t) {
    return (
      '<div class="task ' + t.priority + (t.done ? ' done' : '') + '" data-id="' + t.id + '">' +
        '<button class="t-check' + (t.done ? ' done' : '') + '" data-act="toggle" aria-label="Toggle"><i class="fa-solid fa-check"></i></button>' +
        '<div class="t-info">' +
          '<div class="t-title">' + t.title + '</div>' +
          '<div class="t-meta">' + meta(t) + '</div>' +
        '</div>' +
        '<div class="t-actions">' +
          '<button data-act="edit" title="Edit"><i class="fa-solid fa-pen"></i></button>' +
          '<button class="del" data-act="del" title="Delete"><i class="fa-solid fa-trash-can"></i></button>' +
        '</div>' +
      '</div>'
    );
  }

  function editRow(t) {
    return (
      '<div class="task ' + t.priority + '" data-id="' + t.id + '">' +
        '<div class="t-edit">' +
          '<input class="edit-input" value="' + t.title + '" maxlength="80">' +
          '<button data-act="save" title="Save"><i class="fa-solid fa-check"></i></button>' +
          '<button data-act="cancel" title="Cancel" style="background:rgba(255,255,255,.06);color:var(--muted)"><i class="fa-solid fa-xmark"></i></button>' +
        '</div>' +
      '</div>'
    );
  }

  function render() {
    var q = state.q.toLowerCase();
    var list = tasks.filter(function (t) {
      if (state.filter === 'active' && t.done) return false;
      if (state.filter === 'done' && !t.done) return false;
      return !q || t.title.toLowerCase().indexOf(q) !== -1;
    });
    $('emptyMsg').hidden = list.length > 0;
    $('taskList').innerHTML = list.map(function (t) { return t.editing ? editRow(t) : row(t); }).join('');
    updateStats();
  }

  function updateStats() {
    var done = tasks.filter(function (t) { return t.done; }).length;
    $('sAll').textContent = tasks.length;
    $('sActive').textContent = tasks.length - done;
    $('sDone').textContent = done;
    $('sPct').textContent = tasks.length ? Math.round(done / tasks.length * 100) + '%' : '0%';
  }

  function find(id) { return tasks.find(function (t) { return t.id === id; }); }

  function init() {
    render();

    $('addForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var title = $('tTitle').value.trim();
      if (!title) return;
      tasks.push({ id: nextId++, title: title, date: $('tDate').value || null, priority: $('tPriority').value, done: false, editing: false });
      save();
      $('tTitle').value = '';
      $('tDate').value = '';
      $('tPriority').value = 'medium';
      render();
    });

    $('filters').addEventListener('click', function (e) {
      var btn = e.target.closest('.f-btn');
      if (!btn) return;
      document.querySelectorAll('.f-btn').forEach(function (b) { b.classList.remove('active'); });
      btn.classList.add('active');
      state.filter = btn.dataset.f;
      render();
    });

    $('searchInput').addEventListener('input', function () { state.q = this.value.trim(); render(); });

    $('taskList').addEventListener('click', function (e) {
      var act = e.target.closest('[data-act]');
      if (!act) return;
      var id = Number(act.closest('.task').dataset.id);
      var t = find(id);
      if (!t) return;

      switch (act.dataset.act) {
        case 'toggle':
          t.done = !t.done;
          break;
        case 'edit':
          tasks.forEach(function (x) { x.editing = false; });
          t.editing = true;
          break;
        case 'del':
          tasks = tasks.filter(function (x) { return x.id !== id; });
          break;
        case 'save': {
          var input = act.closest('.task').querySelector('.edit-input');
          var v = input.value.trim();
          if (v) t.title = v;
          t.editing = false;
          break;
        }
        case 'cancel':
          t.editing = false;
          break;
      }
      save();
      render();
    });

    $('taskList').addEventListener('keydown', function (e) {
      if (e.key === 'Enter') {
        var saveBtn = e.target.closest('.t-edit');
        if (saveBtn) saveBtn.querySelector('[data-act=save]').click();
      } else if (e.key === 'Escape') {
        var t = e.target.closest('.t-edit');
        if (t) t.querySelector('[data-act=cancel]').click();
      }
    });

    $('clearDone').addEventListener('click', function () {
      tasks = tasks.filter(function (t) { return !t.done; });
      save();
      render();
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
