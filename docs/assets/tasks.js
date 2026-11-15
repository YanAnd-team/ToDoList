// 任务清单页面共用脚本：从 GitHub Issues 读取状态，填进编程表格和美术板块。
// 每个子页面有一个 <div id="art-tasks">，用 data-* 属性告诉脚本这是哪个作业：
//   data-repo          仓库名（owner/name）
//   data-code-prefix   编程 Issue 标题前缀，例如「编程」→ 匹配「[编程 #N]」
//   data-art-label     这个作业的美术 Issue 额外标签（空 = 不带任何作业标签的旧美术任务）
//   data-art-exclude   要排除的作业标签，逗号分隔（Assignment 1 用来排除 A2 的美术任务）
//   data-art-template  「＋ 添加美术任务」使用的 Issue 模板文件名
(function () {
  var root = document.getElementById('art-tasks');
  if (!root) return;
  var list = document.getElementById('art-list');
  var repo = root.getAttribute('data-repo');
  if (!repo || repo.indexOf('{') !== -1) {
    list.innerHTML = '<p>找不到仓库名：这个板块只在 GitHub Pages 上运行时有效。</p>';
    return;
  }
  var codePrefix = root.getAttribute('data-code-prefix') || '编程';
  var artLabel = root.getAttribute('data-art-label') || '';
  var artExclude = (root.getAttribute('data-art-exclude') || '')
    .split(',').map(function (s) { return s.trim(); }).filter(Boolean);
  var artTemplate = root.getAttribute('data-art-template') || 'art-task.yml';
  var base = 'https://github.com/' + repo;
  document.getElementById('art-add').href = base + '/issues/new?template=' + encodeURIComponent(artTemplate);
  document.getElementById('art-all').href = base + '/issues?q=' +
    encodeURIComponent('label:art' + (artLabel ? ' label:' + artLabel : '') +
    artExclude.map(function (l) { return ' -label:' + l; }).join(''));

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function escRe(s) {
    return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }
  // 从 Issue 表单生成的正文里取出「### 类型」下面那一行
  function field(body, label) {
    var m = new RegExp('###\\s*' + label + '\\s*\\n+([^\\n]+)').exec(body || '');
    return m && m[1].trim() !== '_No response_' ? m[1].trim() : '';
  }
  // 一次取回全部 Issue（每页 100 个，最多 5 页），编程和美术两个板块共用
  function fetchAll(page, acc) {
    return fetch('https://api.github.com/repos/' + repo + '/issues?state=all&per_page=100&page=' + page)
      .then(function (r) {
        if (!r.ok) throw new Error(r.status);
        return r.json();
      })
      .then(function (batch) {
        acc = acc.concat(batch);
        return (batch.length === 100 && page < 5) ? fetchAll(page + 1, acc) : acc;
      });
  }
  function hasLabel(issue, name) {
    return issue.labels.some(function (l) { return l.name === name; });
  }
  function whoOf(issue) {
    return issue.assignees.map(function (a) { return esc(a.login); }).join(', ');
  }
  // 已认领未完成的任务显示「完成 →」，跳到 Issue 页面去点 Close issue
  function doneLink(issue) {
    return '<a class="code-claim" href="' + esc(issue.html_url) +
      '" title="打开 Issue，点 Close issue 标记完成">🟨 完成 →</a>';
  }
  // 编程表格：按标题「[前缀 #N]」把 Issue 对应到第 N 行，填入状态和负责人
  function fillCodeTables(issues) {
    var re = new RegExp('^\\[' + escRe(codePrefix).replace(/ /g, '\\s*') + '\\s*#(\\d+)\\]');
    var byTask = {};
    issues.forEach(function (i) {
      var m = re.exec(i.title);
      if (!m) return;
      var prev = byTask[m[1]];
      // 同一项有多个 Issue 时，优先用未关闭的，其次用最新的
      if (!prev || (prev.state === 'closed' && i.state === 'open') ||
          (prev.state === i.state && i.number > prev.number)) {
        byTask[m[1]] = i;
      }
    });
    var page = location.href.split('#')[0];
    document.querySelectorAll('table').forEach(function (table) {
      if (root.contains(table)) return;
      table.querySelectorAll('tbody tr').forEach(function (tr) {
        var td = tr.children;
        if (td.length < 4 || !/^\d+$/.test(td[0].textContent.trim())) return;
        var n = td[0].textContent.trim();
        var issue = byTask[n];
        if (!issue) {
          var title = '[' + codePrefix + ' #' + n + '] ' + td[3].textContent.trim();
          var body = '编程任务清单第 ' + n + ' 项：' + page + '#coding';
          var url = base + '/issues/new?labels=code&title=' + encodeURIComponent(title) +
            '&body=' + encodeURIComponent(body);
          td[1].innerHTML = '<a class="code-claim" href="' + esc(url) + '">⬜ 认领</a>';
          td[2].innerHTML = '';
          return;
        }
        var done = issue.state === 'closed';
        var who = whoOf(issue);
        td[1].innerHTML = (done ? '✅' : (who ? doneLink(issue) : '⬜')) +
          ' <a href="' + esc(issue.html_url) + '">#' + issue.number + '</a>';
        td[2].innerHTML = who;
        if (done) tr.classList.add('art-done');
      });
    });
  }
  // 这个作业的美术任务：带 art 标签；指定了作业标签就必须带上，且不能带被排除的标签
  function isMyArt(issue) {
    if (!hasLabel(issue, 'art')) return false;
    if (artLabel && !hasLabel(issue, artLabel)) return false;
    return !artExclude.some(function (l) { return hasLabel(issue, l); });
  }
  fetchAll(1, [])
    .then(function (issues) {
      issues = issues.filter(function (i) { return !i.pull_request; });
      fillCodeTables(issues);
      issues = issues.filter(isMyArt);
      if (issues.length === 0) {
        list.innerHTML = '<p>还没有美术任务，点上面的 ＋ 添加第一个。</p>';
        return;
      }
      // 未完成的排前面，同状态按编号排
      issues.sort(function (a, b) {
        if (a.state !== b.state) return a.state === 'open' ? -1 : 1;
        return a.number - b.number;
      });
      var rows = issues.map(function (i) {
        var done = i.state === 'closed';
        var who = whoOf(i);
        var tags = i.labels
          .filter(function (l) { return l.name !== 'art' && l.name !== artLabel; })
          .map(function (l) { return '<span class="art-tag">' + esc(l.name) + '</span>'; })
          .join('');
        var title = i.title.replace(/^\[(美术|Art)\]\s*/i, '');
        return '<tr' + (done ? ' class="art-done"' : '') + '>' +
          '<td>' + i.number + '</td>' +
          '<td>' + (done ? '✅' : (who ? doneLink(i) :
            '<a class="code-claim" href="' + esc(i.html_url) + '" title="打开 Issue，在右侧 Assignees 点 assign yourself">⬜ 认领</a>')) + '</td>' +
          '<td>' + (who || '') + '</td>' +
          '<td>' + esc(field(i.body, '类型')) + '</td>' +
          '<td><a href="' + esc(i.html_url) + '">' + esc(title) + '</a> ' + tags + '</td>' +
          '<td>' + esc(field(i.body, '规格')) + '</td>' +
          '<td>' + esc(field(i.body, '对应的编程任务')) + '</td>' +
          '</tr>';
      }).join('');
      list.innerHTML =
        '<table><thead><tr><th>#</th><th>状态</th><th>负责人</th><th>类型</th>' +
        '<th>任务</th><th>规格</th><th>对应编程任务</th></tr></thead>' +
        '<tbody>' + rows + '</tbody></table>';
    })
    .catch(function (e) {
      list.innerHTML = '<p>加载失败（' + esc(e.message) + '）。仓库需要是公开的；' +
        '也可能是 GitHub API 的访问次数超限（每小时 60 次），稍后再刷新。' +
        '<a href="' + base + '/issues?q=label%3Aart">直接在 GitHub 上查看</a>。</p>';
    });
})();
