'use strict';
(function () {
  var L = window.LinkCheckerLogic;
  var input = document.getElementById('repoInput');
  var btn = document.getElementById('checkBtn');
  var statusEl = document.getElementById('status');
  var progress = document.getElementById('progress');
  var bar = document.getElementById('progressBar');
  var summaryEl = document.getElementById('summary');
  var resultsEl = document.getElementById('results');
  var TIMEOUT = 8000, CONCURRENCY = 4;

  function setStatus(msg, isError) {
    statusEl.textContent = msg || '';
    statusEl.className = 'status' + (isError ? ' error' : '');
  }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function fetchWithTimeout(url, ms) {
    var ctrl = new AbortController();
    var timer = setTimeout(function () { ctrl.abort(); }, ms);
    var start = Date.now();
    return fetch(url, { method: 'GET', signal: ctrl.signal, redirect: 'follow' })
      .then(function (res) {
        clearTimeout(timer);
        // We only need the status; stop downloading the body.
        if (res.body && res.body.cancel) res.body.cancel().catch(function () {});
        return { status: res.status, redirected: res.redirected, ms: Date.now() - start };
      })
      .catch(function () {
        clearTimeout(timer);
        return { status: 0, redirected: false, ms: Date.now() - start };
      });
  }

  function fetchReadme(owner, repo) {
    var urls = L.rawReadmeUrls(owner, repo);
    var i = 0;
    function next() {
      if (i >= urls.length) return Promise.resolve(null);
      var url = urls[i++];
      var branch = url.indexOf('/master/') !== -1 ? 'master' : 'main';
      return fetch(url).then(function (res) {
        if (!res.ok) return next();
        return res.text().then(function (text) { return { text: text, branch: branch }; });
      }).catch(next);
    }
    return next();
  }

  function checkAll(links, owner, repo, branch, onProgress) {
    var results = new Array(links.length), index = 0, done = 0;
    function worker() {
      if (index >= links.length) return Promise.resolve();
      var i = index++;
      var resolved = L.resolveLink(links[i].url, owner, repo, branch);
      return fetchWithTimeout(resolved, TIMEOUT).then(function (r) {
        var c = L.classify(r.status, r.redirected, r.ms);
        results[i] = { url: links[i].url, resolved: resolved, text: links[i].text,
          status: r.status, ms: r.ms, group: c.group, slow: c.slow };
        done++; onProgress(done, links.length);
        return worker();
      });
    }
    var workers = [];
    for (var w = 0; w < Math.min(CONCURRENCY, links.length); w++) workers.push(worker());
    return Promise.all(workers).then(function () { return results; });
  }

  function render(results) {
    var s = L.summarize(results);
    summaryEl.hidden = false;
    summaryEl.innerHTML =
      '<div class="stat"><b>' + s.total + '</b><span>Total links</span></div>' +
      '<div class="stat ok"><b>' + s.ok + '</b><span>OK</span></div>' +
      '<div class="stat redirect"><b>' + s.redirect + '</b><span>Redirect</span></div>' +
      '<div class="stat broken"><b>' + s.broken + '</b><span>Broken</span></div>' +
      '<div class="verdict ' + (s.pass ? 'pass' : 'fail') + '">' +
      (s.pass ? 'PASS — no broken links' : 'FAIL — ' + s.broken + ' broken link(s) to fix') + '</div>';

    var groups = [['broken', 'Broken links'], ['redirect', 'Redirected links'], ['ok', 'Working links']];
    resultsEl.innerHTML = groups.map(function (g) {
      var items = results.filter(function (r) { return r.group === g[0]; });
      if (!items.length) return '';
      return '<section class="group ' + g[0] + '"><h3>' + g[1] + ' (' + items.length + ')</h3><ul>' +
        items.map(function (r) {
          return '<li><span class="code">' + (r.status || 'ERR') + '</span>' +
            '<a href="' + esc(r.resolved) + '" target="_blank" rel="noopener noreferrer">' + esc(r.url) + '</a>' +
            (r.slow ? '<span class="slow">slow ' + (r.ms / 1000).toFixed(1) + 's</span>' : '') + '</li>';
        }).join('') + '</ul></section>';
    }).join('');
  }

  function run() {
    var parsed = L.parseRepoUrl(input.value);
    summaryEl.hidden = true; resultsEl.innerHTML = '';
    if (!input.value.trim()) { setStatus('Please paste a GitHub repository URL first.', true); return; }
    if (!parsed) { setStatus('That does not look like a GitHub repository URL. Example: https://github.com/owner/repository', true); return; }

    btn.disabled = true;
    progress.hidden = false; bar.style.width = '5%';
    setStatus('Fetching README from ' + parsed.owner + '/' + parsed.repo + ' …');

    fetchReadme(parsed.owner, parsed.repo).then(function (readme) {
      if (!readme) {
        throw new Error('No README found. The repository may be private, may not exist, or has no README.md on main/master.');
      }
      var links = L.extractLinks(readme.text);
      if (!links.length) {
        setStatus('README found, but it contains no links to check.');
        progress.hidden = true; btn.disabled = false; return;
      }
      setStatus('Checking ' + links.length + ' link(s) …');
      return checkAll(links, parsed.owner, parsed.repo, readme.branch, function (done, total) {
        bar.style.width = Math.round(done / total * 100) + '%';
        setStatus('Checking links … ' + done + ' / ' + total);
      }).then(function (results) {
        render(results);
        setStatus('Done. Checked ' + results.length + ' link(s) in ' + parsed.owner + '/' + parsed.repo + '.');
      });
    }).catch(function (err) {
      setStatus(err.message || 'Something went wrong. Please check the URL and your connection, then try again.', true);
    }).then(function () {
      progress.hidden = true; btn.disabled = false;
    });
  }

  btn.addEventListener('click', run);
  input.addEventListener('keydown', function (e) { if (e.key === 'Enter') run(); });
})();
