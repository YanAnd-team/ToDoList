// 任务清单页面共用脚本：从 GitHub Issues 读取状态，填进编程表格和美术板块。
// 每个子页面有一个 <div id="art-tasks">，用 data-* 属性告诉脚本这是哪个作业：
//   data-repo          仓库名（owner/name）
//   data-code-prefix   编程 Issue 标题前缀，例如「编程」→ 匹配「[编程 #N]」
//   data-art-label     这个作业的美术 Issue 额外标签（空 = 不带任何作业标签的旧美术任务）
//   data-art-exclude   要排除的作业标签，逗号分隔（Assignment 1 用来排除 A2 的美术任务）
//   data-art-template  「＋ 添加美术任务」使用的 Issue 模板文件名
//   data-lang          页面语言：en（默认）或 zh，决定脚本生成的文字和新 Issue 的标题前缀
(function () {
  var root = document.getElementById('art-tasks');
  if (!root) return;
  var list = document.getElementById('art-list');
  var lang = root.getAttribute('data-lang') === 'zh' ? 'zh' : 'en';
  var T = {
    en: {
      noRepo: 'Repository name not found: this section only works on GitHub Pages.',
      claim: '⬜ Claim', done: '🟨 Done →',
      doneTip: 'Open the issue and click Close issue to mark it done',
      claimTip: 'Open the issue and click "assign yourself" under Assignees',
      issueBody: function (n, url) { return 'Coding task #' + n + ' on the task list: ' + url; },
      empty: 'No art tasks yet. Click ＋ above to add the first one.',
      head: ['#', 'Status', 'Owner', 'Type', 'Task', 'Spec', 'Coding task'],
      fail: function (m) { return 'Failed to load (' + m + '). The repository must be public, ' +
        'or the GitHub API limit (60 requests per hour) was reached; refresh later.'; },
      viewOnGitHub: 'View on GitHub'
    },
    zh: {
      noRepo: '找不到仓库名：这个板块只在 GitHub Pages 上运行时有效。',
      claim: '⬜ 认领', done: '🟨 完成 →',
      doneTip: '打开 Issue，点 Close issue 标记完成',
      claimTip: '打开 Issue，在右侧 Assignees 点 assign yourself',
      issueBody: function (n, url) { return '编程任务清单第 ' + n + ' 项：' + url; },
      empty: '还没有美术任务，点上面的 ＋ 添加第一个。',
      head: ['#', '状态', '负责人', '类型', '任务', '规格', '对应编程任务'],
      fail: function (m) { return '加载失败（' + m + '）。仓库需要是公开的；' +
        '也可能是 GitHub API 的访问次数超限（每小时 60 次），稍后再刷新。'; },
      viewOnGitHub: '直接在 GitHub 上查看'
    }
  }[lang];
  var repo = root.getAttribute('data-repo');
  if (!repo || repo.indexOf('{') !== -1) {
    list.innerHTML = '<p>' + T.noRepo + '</p>';
    return;
  }
  // 编程 Issue 的标题前缀有中英两种写法（「A2 编程」/「A2 Code」），两种都认；
  // 新建 Issue 时用当前页面的语言
  var codePrefix = root.getAttribute('data-code-prefix') || '编程';
  var codePrefixEn = codePrefix.replace('编程', 'Code');
  var newPrefix = lang === 'en' ? codePrefixEn : codePrefix;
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
  // 从 Issue 表单生成的正文里取出某个小标题下面那一行。
  // 小标题可能是旧的中文（「### 类型」），也可能是新的双语（「### Type · 类型」），所以给几个候选词
  function field(body, labels) {
    var m = new RegExp('###[^\\n]*(?:' + labels.join('|') + ')[^\\n]*\\n+([^\\n]+)').exec(body || '');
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
      '" title="' + T.doneTip + '">' + T.done + '</a>';
  }
  // 编程表格：按标题「[前缀 #N]」把 Issue 对应到第 N 行，填入状态和负责人
  function fillCodeTables(issues) {
    var re = new RegExp('^\\[(?:' + [codePrefix, codePrefixEn].map(function (p) {
      return escRe(p).replace(/ /g, '\\s*');
    }).join('|') + ')\\s*#(\\d+)\\]');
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
          var title = '[' + newPrefix + ' #' + n + '] ' + td[3].textContent.trim();
          var body = T.issueBody(n, page + '#coding');
          var url = base + '/issues/new?labels=code&title=' + encodeURIComponent(title) +
            '&body=' + encodeURIComponent(body);
          td[1].innerHTML = '<a class="code-claim" href="' + esc(url) + '">' + T.claim + '</a>';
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
        list.innerHTML = '<p>' + T.empty + '</p>';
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
            '<a class="code-claim" href="' + esc(i.html_url) + '" title="' + T.claimTip + '">' + T.claim + '</a>')) + '</td>' +
          '<td>' + (who || '') + '</td>' +
          '<td>' + esc(field(i.body, ['类型', 'Type'])) + '</td>' +
          '<td><a href="' + esc(i.html_url) + '">' + esc(title) + '</a> ' + tags + '</td>' +
          '<td>' + esc(field(i.body, ['规格', 'Spec'])) + '</td>' +
          '<td>' + esc(field(i.body, ['对应的编程任务', 'Related coding task'])) + '</td>' +
          '</tr>';
      }).join('');
      list.innerHTML =
        '<table><thead><tr>' + T.head.map(function (h) { return '<th>' + h + '</th>'; }).join('') +
        '</tr></thead>' +
        '<tbody>' + rows + '</tbody></table>';
    })
    .catch(function (e) {
      list.innerHTML = '<p>' + T.fail(esc(e.message)) +
        ' <a href="' + base + '/issues?q=label%3Aart">' + T.viewOnGitHub + '</a></p>';
    });
})();
