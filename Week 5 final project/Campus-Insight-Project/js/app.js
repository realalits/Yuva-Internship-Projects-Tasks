/* ==========================================================
   Campus Insights – app.js
   What this file does:
   1. Loads data from data/data.json
   2. Filters / sorts / paginates the student list
   3. Draws the charts as SVG (no external libraries)
   4. Keeps the page accessible (ARIA, focus, live announcements)
   ========================================================== */
(function () {
  'use strict';

  // ---------- Small helpers ----------
  const $ = (selector) => document.querySelector(selector);
  const SVG_NS = 'http://www.w3.org/2000/svg';

  // Create an SVG element and set its attributes in one go
  function svgEl(name, attrs) {
    const el = document.createElementNS(SVG_NS, name);
    for (const key in attrs) el.setAttribute(key, attrs[key]);
    return el;
  }

  // Create a normal HTML element with optional class and text
  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  const average = (list, key) =>
    list.length ? list.reduce((sum, item) => sum + item[key], 0) / list.length : 0;

  // Debounce: wait until the user stops typing before running the filter
  function debounce(fn, delay) {
    let timer;
    return function () {
      clearTimeout(timer);
      timer = setTimeout(fn, delay);
    };
  }

  // ---------- Application state ----------
  const state = {
    students: [],
    departments: [],
    monthly: [],
    meta: {},
    dept: 'all',
    semester: 'all',
    query: '',
    sortKey: 'score',
    sortDir: 'desc',
    page: 1,
    pageSize: 8
  };

  // ---------- Grades ----------
  const GRADES = ['A', 'B', 'C', 'D', 'F'];
  function gradeFor(score) {
    if (score >= 85) return 'A';
    if (score >= 70) return 'B';
    if (score >= 55) return 'C';
    if (score >= 40) return 'D';
    return 'F';
  }

  // ---------- 1. Loading data ----------
  async function loadData() {
    try {
      const response = await fetch('data/data.json');
      if (!response.ok) throw new Error('HTTP ' + response.status);
      return await response.json();
    } catch (err) {
      // fetch() is blocked when the page is opened as a file:// URL,
      // so we fall back to a script copy of the same data.
      console.warn('fetch failed, using fallback data file.', err);
      return loadFallback();
    }
  }

  function loadFallback() {
    return new Promise(function (resolve, reject) {
      const script = document.createElement('script');
      script.src = 'data/data.fallback.js';
      script.onload = function () {
        window.DASHBOARD_DATA ? resolve(window.DASHBOARD_DATA) : reject(new Error('No data found'));
      };
      script.onerror = function () { reject(new Error('Could not load the data file.')); };
      document.head.appendChild(script);
    });
  }

  // ---------- 2. Filtering ----------
  // "base" filters = search + semester (used by the bar chart so every department stays visible)
  function matchesBase(student) {
    const semesterOk = state.semester === 'all' || String(student.semester) === state.semester;
    const q = state.query;
    const queryOk = !q || student.name.toLowerCase().includes(q) || student.id.toLowerCase().includes(q);
    return semesterOk && queryOk;
  }

  function getFiltered() {
    return state.students.filter(function (s) {
      return matchesBase(s) && (state.dept === 'all' || s.department === state.dept);
    });
  }

  // ---------- 3. KPI cards ----------
  function renderKPIs(list) {
    const passMark = state.meta.passMark || 40;
    $('#kpi-count').textContent = list.length;

    if (!list.length) {
      ['#kpi-score', '#kpi-att', '#kpi-pass', '#kpi-top'].forEach(function (id) { $(id).textContent = '–'; });
      return;
    }
    const passed = list.filter(function (s) { return s.score >= passMark; }).length;
    const top = list.reduce(function (best, s) { return s.score > best.score ? s : best; });

    $('#kpi-score').textContent = average(list, 'score').toFixed(1);
    $('#kpi-att').textContent = average(list, 'attendance').toFixed(1) + '%';
    $('#kpi-pass').textContent = Math.round((passed / list.length) * 100) + '%';
    $('#kpi-top').textContent = top.name + ' (' + top.score + ')';
  }

  // ---------- 4. Charts ----------
  // 4a. Bar chart – average score per department
  function renderBarChart() {
    const box = $('#bar-chart');
    const W = 600, H = 300, left = 40, right = 10, top = 24, bottom = 40;
    const innerW = W - left - right;
    const innerH = H - top - bottom;

    // Remember which bar had keyboard focus so we can restore it after redrawing
    const focused = document.activeElement && document.activeElement.dataset
      ? document.activeElement.dataset.dept : null;

    const data = state.departments.map(function (d) {
      const group = state.students.filter(function (s) { return s.department === d.name && matchesBase(s); });
      return { name: d.name, short: d.short, count: group.length, avg: average(group, 'score') };
    });

    const svg = svgEl('svg', {
      viewBox: '0 0 ' + W + ' ' + H,
      role: 'group',
      'aria-label': 'Bar chart of average score by department. Each bar is a button that filters the table.'
    });

    // Horizontal grid lines + y-axis labels
    [0, 25, 50, 75, 100].forEach(function (tick) {
      const y = top + innerH - (tick / 100) * innerH;
      svg.appendChild(svgEl('line', { x1: left, x2: W - right, y1: y, y2: y, class: 'grid-line' }));
      const label = svgEl('text', { x: left - 8, y: y + 4, 'text-anchor': 'end', class: 'axis-text' });
      label.textContent = tick;
      svg.appendChild(label);
    });

    const band = innerW / data.length;
    const barW = band * 0.6;

    data.forEach(function (d, i) {
      const x = left + i * band + (band - barW) / 2;
      const h = (d.avg / 100) * innerH;
      const y = top + innerH - h;

      const active = state.dept === d.name;
      const group = svgEl('g', {
        class: 'bar-group' + (active ? ' is-active' : ''),
        tabindex: '0',
        role: 'button',
        'aria-pressed': String(active),
        'data-dept': d.name,
        'aria-label': d.name + ': average score ' + (d.count ? d.avg.toFixed(1) : 'no data') +
          ' from ' + d.count + ' students. ' + (active ? 'Selected. Press to clear.' : 'Press to filter.')
      });

      group.appendChild(svgEl('rect', { class: 'bar', x: x, y: y, width: barW, height: Math.max(h, 0), rx: 6 }));

      if (d.count) {
        const value = svgEl('text', { class: 'bar-value', x: x + barW / 2, y: y - 6 });
        value.textContent = d.avg.toFixed(1);
        group.appendChild(value);
      }

      const name = svgEl('text', { class: 'axis-text', x: x + barW / 2, y: H - 16, 'text-anchor': 'middle' });
      name.textContent = d.short;
      group.appendChild(name);

      group.addEventListener('click', function () { toggleDepartment(d.name); });
      group.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          toggleDepartment(d.name);
        }
      });
      svg.appendChild(group);
    });

    box.replaceChildren(svg);

    // Put focus back where the user was
    if (focused) {
      const again = box.querySelector('[data-dept="' + focused.replace(/"/g, '\\"') + '"]');
      if (again) again.focus();
    }

    // Text alternative for the chart
    buildTable($('#bar-table'), ['Department', 'Students', 'Average score'],
      data.map(function (d) { return [d.name, d.count, d.count ? d.avg.toFixed(1) : '–']; }));
  }

  function toggleDepartment(name) {
    state.dept = state.dept === name ? 'all' : name;
    $('#dept').value = state.dept;
    state.page = 1;
    render();
  }

  // 4b. Line chart – monthly trend (does not change with filters)
  function renderLineChart() {
    const box = $('#line-chart');
    const W = 600, H = 300, left = 40, right = 16, top = 16, bottom = 36;
    const innerW = W - left - right;
    const innerH = H - top - bottom;
    const min = 50, max = 100;
    const months = state.monthly;

    const xFor = function (i) { return left + (i / (months.length - 1)) * innerW; };
    const yFor = function (v) { return top + innerH - ((v - min) / (max - min)) * innerH; };

    const first = months[0], last = months[months.length - 1];
    const svg = svgEl('svg', {
      viewBox: '0 0 ' + W + ' ' + H,
      role: 'img',
      'aria-label': 'Line chart of monthly average score and attendance. Average score rose from ' +
        first.avgScore + ' in ' + first.month + ' to ' + last.avgScore + ' in ' + last.month +
        '. Attendance moved from ' + first.avgAttendance + ' percent to ' + last.avgAttendance +
        ' percent. A data table is available below the chart.'
    });

    [50, 60, 70, 80, 90, 100].forEach(function (tick) {
      const y = yFor(tick);
      svg.appendChild(svgEl('line', { x1: left, x2: W - right, y1: y, y2: y, class: 'grid-line' }));
      const label = svgEl('text', { x: left - 8, y: y + 4, 'text-anchor': 'end', class: 'axis-text' });
      label.textContent = tick;
      svg.appendChild(label);
    });

    months.forEach(function (m, i) {
      const t = svgEl('text', { x: xFor(i), y: H - 12, 'text-anchor': 'middle', class: 'axis-text' });
      t.textContent = m.month;
      svg.appendChild(t);
    });

    function addSeries(key, lineClass, dotClass, label) {
      const points = months.map(function (m, i) { return xFor(i) + ',' + yFor(m[key]); }).join(' ');
      svg.appendChild(svgEl('polyline', { points: points, class: lineClass }));
      months.forEach(function (m, i) {
        const dot = svgEl('circle', { cx: xFor(i), cy: yFor(m[key]), r: 4.5, class: dotClass });
        const title = svgEl('title', {});
        title.textContent = m.month + ': ' + label + ' ' + m[key];
        dot.appendChild(title);
        svg.appendChild(dot);
      });
    }
    addSeries('avgAttendance', 'line-att', 'dot-att', 'attendance');
    addSeries('avgScore', 'line-score', 'dot-score', 'score');

    box.replaceChildren(svg);

    buildTable($('#line-table'), ['Month', 'Average score', 'Average attendance (%)'],
      months.map(function (m) { return [m.month, m.avgScore, m.avgAttendance]; }));
  }

  // 4c. Grade distribution – simple CSS bars
  function renderGrades(list) {
    const ul = $('#grade-list');
    const counts = {};
    GRADES.forEach(function (g) { counts[g] = 0; });
    list.forEach(function (s) { counts[gradeFor(s.score)]++; });
    const biggest = Math.max.apply(null, GRADES.map(function (g) { return counts[g]; }).concat(1));

    ul.replaceChildren();
    GRADES.forEach(function (g) {
      const li = el('li');
      const track = el('span', 'grade-track');
      const fill = el('span', 'grade-fill');
      fill.style.width = (counts[g] / biggest) * 100 + '%';
      track.appendChild(fill);
      li.appendChild(el('span', 'grade-name', 'Grade ' + g));
      li.appendChild(track);
      li.appendChild(el('span', 'grade-count', String(counts[g])));
      // Grade name stays visible; screen readers read "Grade A ... 5"
      ul.appendChild(li);
    });
  }

  // Build a simple accessible <table> (used as the text version of the charts)
  function buildTable(container, headings, rows) {
    const table = el('table');
    const thead = el('thead');
    const hr = el('tr');
    headings.forEach(function (h) {
      const th = el('th', '', h);
      th.scope = 'col';
      hr.appendChild(th);
    });
    thead.appendChild(hr);
    const tbody = el('tbody');
    rows.forEach(function (row) {
      const tr = el('tr');
      row.forEach(function (cell) { tr.appendChild(el('td', '', String(cell))); });
      tbody.appendChild(tr);
    });
    table.append(thead, tbody);
    container.replaceChildren(table);
  }

  // ---------- 5. Table ----------
  function sortList(list) {
    const dir = state.sortDir === 'asc' ? 1 : -1;
    const key = state.sortKey;
    return list.slice().sort(function (a, b) {
      let x = key === 'grade' ? a.score : a[key];
      let y = key === 'grade' ? b.score : b[key];
      // grade sorts by score, but A should come first when ascending
      if (key === 'grade') { x = -x; y = -y; }
      if (typeof x === 'string') return x.localeCompare(y, undefined, { numeric: true }) * dir;
      return (x - y) * dir;
    });
  }

  function renderTable(list) {
    const tbody = $('#tbody');
    const sorted = sortList(list);
    const pages = Math.max(1, Math.ceil(sorted.length / state.pageSize));
    if (state.page > pages) state.page = pages;

    const start = (state.page - 1) * state.pageSize;
    const slice = sorted.slice(start, start + state.pageSize);
    const lowBelow = state.meta.lowAttendanceBelow || 75;

    tbody.replaceChildren();

    if (!slice.length) {
      const tr = el('tr');
      const td = el('td', 'empty', 'No students match these filters.');
      td.colSpan = 7;
      tr.appendChild(td);
      tbody.appendChild(tr);
    }

    // DocumentFragment = build all rows off-screen, insert once (faster)
    const fragment = document.createDocumentFragment();
    slice.forEach(function (s) {
      const tr = el('tr');
      tr.appendChild(el('td', '', s.id));
      const nameCell = el('th', '', s.name);
      nameCell.scope = 'row';
      tr.appendChild(nameCell);
      tr.appendChild(el('td', '', s.department));
      tr.appendChild(el('td', 'num', String(s.semester)));

      const att = el('td', 'num');
      att.textContent = s.attendance + '%';
      if (s.attendance < lowBelow) {
        att.classList.add('low');
        att.textContent += ' (low)'; // text label so meaning is not colour-only
      }
      tr.appendChild(att);

      tr.appendChild(el('td', 'num', String(s.score)));
      const gradeCell = el('td');
      gradeCell.appendChild(el('span', 'badge', gradeFor(s.score)));
      tr.appendChild(gradeCell);
      fragment.appendChild(tr);
    });
    tbody.appendChild(fragment);

    // Pagination controls
    $('#page-info').textContent = 'Page ' + state.page + ' of ' + pages;
    $('#prev').disabled = state.page <= 1;
    $('#next').disabled = state.page >= pages;

    // Update aria-sort on the headers
    document.querySelectorAll('#table thead th').forEach(function (th) {
      const key = th.querySelector('button').dataset.key;
      th.setAttribute('aria-sort', key === state.sortKey
        ? (state.sortDir === 'asc' ? 'ascending' : 'descending') : 'none');
    });
  }

  // ---------- 6. Main render ----------
  function render() {
    const list = getFiltered();
    renderKPIs(list);
    renderBarChart();
    renderGrades(list);
    renderTable(list);

    // Tell screen-reader users what changed
    $('#status').textContent = 'Showing ' + list.length + ' of ' + state.students.length + ' students' +
      (state.dept !== 'all' ? ' in ' + state.dept : '') + '.';
  }

  // ---------- 7. Events ----------
  function setupEvents() {
    $('#search').addEventListener('input', debounce(function () {
      state.query = $('#search').value.trim().toLowerCase();
      state.page = 1;
      render();
    }, 200));

    $('#dept').addEventListener('change', function (e) {
      state.dept = e.target.value;
      state.page = 1;
      render();
    });

    $('#semester').addEventListener('change', function (e) {
      state.semester = e.target.value;
      state.page = 1;
      render();
    });

    $('#reset').addEventListener('click', function () {
      state.dept = 'all';
      state.semester = 'all';
      state.query = '';
      state.page = 1;
      $('#dept').value = 'all';
      $('#semester').value = 'all';
      $('#search').value = '';
      render();
      $('#search').focus();
    });

    // Sorting – one listener on the table head (event delegation)
    $('#table thead').addEventListener('click', function (e) {
      const button = e.target.closest('button[data-key]');
      if (!button) return;
      const key = button.dataset.key;
      if (state.sortKey === key) {
        state.sortDir = state.sortDir === 'asc' ? 'desc' : 'asc';
      } else {
        state.sortKey = key;
        state.sortDir = (key === 'score' || key === 'attendance') ? 'desc' : 'asc';
      }
      state.page = 1;
      renderTable(getFiltered());
      $('#status').textContent = 'Sorted by ' + button.textContent.trim() + ', ' +
        (state.sortDir === 'asc' ? 'ascending' : 'descending') + '.';
    });

    $('#prev').addEventListener('click', function () { state.page--; renderTable(getFiltered()); });
    $('#next').addEventListener('click', function () { state.page++; renderTable(getFiltered()); });

    $('#export').addEventListener('click', exportCSV);
    $('#theme-toggle').addEventListener('click', toggleTheme);
  }

  // ---------- 8. Extras ----------
  function exportCSV() {
    const rows = [['ID', 'Name', 'Department', 'Semester', 'Attendance %', 'Score', 'Grade']];
    sortList(getFiltered()).forEach(function (s) {
      rows.push([s.id, s.name, s.department, s.semester, s.attendance, s.score, gradeFor(s.score)]);
    });
    const csv = rows.map(function (r) {
      return r.map(function (v) { return '"' + String(v).replace(/"/g, '""') + '"'; }).join(',');
    }).join('\n');

    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'students.csv';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    $('#status').textContent = 'Downloaded ' + (rows.length - 1) + ' records as CSV.';
  }

  // Theme: saved choice > operating-system preference > light
  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    const dark = theme === 'dark';
    $('#theme-toggle').setAttribute('aria-pressed', String(dark));
    $('#theme-label').textContent = dark ? 'Light mode' : 'Dark mode';
    $('#theme-icon').textContent = dark ? '☀️' : '🌙';
  }

  function toggleTheme() {
    const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    applyTheme(next);
    try { localStorage.setItem('ci-theme', next); } catch (e) { /* storage may be blocked – ignore */ }
  }

  function initTheme() {
    let saved = null;
    try { saved = localStorage.getItem('ci-theme'); } catch (e) { /* ignore */ }
    const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    applyTheme(saved || (prefersDark ? 'dark' : 'light'));
  }

  // Fill the <select> dropdowns from the data
  function fillSelects() {
    const deptSelect = $('#dept');
    state.departments.forEach(function (d) {
      const option = el('option', '', d.name);
      option.value = d.name;
      deptSelect.appendChild(option);
    });

    const semesters = Array.from(new Set(state.students.map(function (s) { return s.semester; })))
      .sort(function (a, b) { return a - b; });
    const semSelect = $('#semester');
    semesters.forEach(function (n) {
      const option = el('option', '', 'Semester ' + n);
      option.value = String(n);
      semSelect.appendChild(option);
    });
  }

  // ---------- 9. Start ----------
  async function init() {
    initTheme();
    setupEvents();
    try {
      const data = await loadData();
      state.students = data.students.map(function (s) { return Object.assign({}, s, { grade: gradeFor(s.score) }); });
      state.departments = data.departments;
      state.monthly = data.monthly;
      state.meta = data.meta || {};
      $('#year').textContent = state.meta.academicYear || '';
      fillSelects();
      renderLineChart(); // only needs to be drawn once
      render();
    } catch (err) {
      console.error(err);
      $('#status').textContent = '';
      const box = $('#error');
      box.hidden = false;
      box.textContent = 'Sorry, the data could not be loaded. If you opened this file directly, try running a local server (see README).';
    }
  }

  init();
})();
