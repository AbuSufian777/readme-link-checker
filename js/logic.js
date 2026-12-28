'use strict';
/* README Link Checker — pure logic (browser + Node) */

function parseRepoUrl(input) {
  if (!input || typeof input !== 'string') return null;
  var s = input.trim();
  if (!s) return null;
  // owner/repo shorthand
  var short = s.match(/^([\w.-]+)\/([\w.-]+)$/);
  if (short) return { owner: short[1], repo: short[2].replace(/\.git$/, '') };
  try {
    var u = new URL(s.indexOf('://') === -1 ? 'https://' + s : s);
    if (!/(^|\.)github\.com$/i.test(u.hostname)) return null;
    var parts = u.pathname.split('/').filter(Boolean);
    if (parts.length < 2) return null;
    return { owner: parts[0], repo: parts[1].replace(/\.git$/, '') };
  } catch (e) { return null; }
}

function rawReadmeUrls(owner, repo) {
  var base = 'https://raw.githubusercontent.com/' + owner + '/' + repo + '/';
  return [base + 'main/README.md', base + 'master/README.md',
          base + 'main/readme.md', base + 'master/readme.md'];
}

function extractLinks(markdown) {
  if (!markdown) return [];
  var found = [], seen = {};
  function add(url, text) {
    if (!url) return;
    url = url.trim().replace(/^<|>$/g, '');
    if (!url || url.charAt(0) === '#') return;
    if (/^(mailto:|tel:|javascript:|data:)/i.test(url)) return;
    if (seen[url]) return;
    seen[url] = true;
    found.push({ url: url, text: (text || '').trim() });
  }
  var m;
  // Markdown links & images: [text](url "title") / ![alt](url)
  var md = /!?\[([^\]]*)\]\(\s*<?([^)\s>]+)>?(?:\s+"[^"]*")?\s*\)/g;
  while ((m = md.exec(markdown)) !== null) add(m[2], m[1]);
  // HTML href / src
  var html = /(?:href|src)\s*=\s*["']([^"']+)["']/gi;
  while ((m = html.exec(markdown)) !== null) add(m[1], '');
  // Autolinks <https://...>
  var auto = /<(https?:\/\/[^>\s]+)>/g;
  while ((m = auto.exec(markdown)) !== null) add(m[1], '');
  return found;
}

function resolveLink(url, owner, repo, branch) {
  branch = branch || 'main';
  if (/^https?:\/\//i.test(url)) return url;
  if (url.indexOf('//') === 0) return 'https:' + url;
  var base = 'https://raw.githubusercontent.com/' + owner + '/' + repo + '/' + branch + '/';
  try { return new URL(url.replace(/^\.\//, ''), base).href; }
  catch (e) { return url; }
}

function classify(status, redirected, elapsedMs) {
  var slow = typeof elapsedMs === 'number' && elapsedMs > 3000;
  if (status === 0 || status == null) return { group: 'broken', label: 'Broken', slow: slow };
  if (redirected || (status >= 300 && status < 400))
    return { group: 'redirect', label: 'Redirect', slow: slow };
  if (status >= 200 && status < 300) return { group: 'ok', label: 'OK', slow: slow };
  return { group: 'broken', label: 'Broken', slow: slow };
}

function summarize(results) {
  var s = { total: results.length, ok: 0, redirect: 0, broken: 0, slow: 0 };
  results.forEach(function (r) {
    if (s[r.group] != null) s[r.group]++;
    if (r.slow) s.slow++;
  });
  s.pass = s.broken === 0;
  return s;
}

var api = { parseRepoUrl: parseRepoUrl, rawReadmeUrls: rawReadmeUrls,
  extractLinks: extractLinks, resolveLink: resolveLink,
  classify: classify, summarize: summarize };

if (typeof module !== 'undefined' && module.exports) module.exports = api;
if (typeof window !== 'undefined') window.LinkCheckerLogic = api;
