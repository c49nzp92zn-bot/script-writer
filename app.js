// ===== 数据存储 =====
const STORAGE_KEY = 'script_writer_data';

function loadData() {
  try {
    const d = localStorage.getItem(STORAGE_KEY);
    return d ? JSON.parse(d) : { ideas: [], outlines: { act1: [], act2: [], act3: [] }, characters: [], scenes: [], activity: [] };
  } catch(e) {
    return { ideas: [], outlines: { act1: [], act2: [], act3: [] }, characters: [], scenes: [], activity: [] };
  }
}

function saveData(data) {
  data._updatedAt = new Date().toISOString();
  if (!data.activity) data.activity = [];
  data.activity.unshift({ type: data._lastActivity || '保存数据', time: new Date().toISOString() });
  if (data.activity.length > 20) data.activity = data.activity.slice(0, 20);
  delete data._lastActivity;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

function genId() { return Date.now().toString(36) + Math.random().toString(36).substr(2, 5); }

function formatDate(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  return d.toLocaleDateString('zh-CN') + ' ' + d.toLocaleTimeString('zh-CN', {hour:'2-digit', minute:'2-digit'});
}

function timeAgo(iso) {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return '刚刚';
  if (mins < 60) return mins + '分钟前';
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return hrs + '小时前';
  const days = Math.floor(hrs / 24);
  if (days < 30) return days + '天前';
  return formatDate(iso);
}

// ===== 导航 =====
function navigateTo(page) {
  document.querySelectorAll('.page').forEach(function(p) { p.classList.remove('active'); });
  document.querySelectorAll('.nav-item').forEach(function(n) { n.classList.remove('active'); });
  var target = document.getElementById('page-' + page);
  if (target) target.classList.add('active');
  var navItem = document.querySelector('[data-page="' + page + '"]');
  if (navItem) navItem.classList.add('active');
  renderPage(page);
}

document.querySelectorAll('.nav-item').forEach(function(item) {
  item.addEventListener('click', function() { navigateTo(item.dataset.page); });
});

function renderPage(page) {
  switch(page) {
    case 'dashboard': renderDashboard(); break;
    case 'ideas': renderIdeas(); break;
    case 'outline': renderOutline(); break;
    case 'characters': renderCharacters(); break;
    case 'scenes': renderScenes(); break;
  }
}

// ===== 模态框 =====
function openModal(html) {
  document.getElementById('modal-content').innerHTML = html;
  document.getElementById('modal-overlay').style.display = 'flex';
}

function closeModal() {
  document.getElementById('modal-overlay').style.display = 'none';
}

// ===== 工具函数 =====
function escHtml(str) {
  if (!str) return '';
  return String(str).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

function escAttr(str) {
  if (!str) return '';
  return String(str).replace(/"/g,'&quot;').replace(/'/g,'&#39;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
}

// ===== 仪表板 =====
function renderDashboard() {
  var data = loadData();
  document.getElementById('stat-ideas').textContent = data.ideas ? data.ideas.length : 0;
  var outlineCount = 0;
  if (data.outlines) {
    outlineCount = (data.outlines.act1||[]).length + (data.outlines.act2||[]).length + (data.outlines.act3||[]).length;
  }
  document.getElementById('stat-outline').textContent = outlineCount;
  document.getElementById('stat-characters').textContent = data.characters ? data.characters.length : 0;
  document.getElementById('stat-scenes').textContent = data.scenes ? data.scenes.length : 0;

  var recent = document.getElementById('recent-list');
  if (!data.activity || data.activity.length === 0) {
    recent.innerHTML = '<div class="empty-state"><div class="icon">📝</div><p>暂无编辑记录，开始创作吧！</p></div>';
  } else {
    recent.innerHTML = data.activity.slice(0, 10).map(function(a) {
      return '<div class="recent-item"><span>' + escHtml(a.type) + '</span><span class="time">' + timeAgo(a.time) + '</span></div>';
    }).join('');
  }
}

// ===== 灵感白板 =====
function renderIdeas() {
  var data = loadData();
  var container = document.getElementById('ideas-container');
  if (!data.ideas || data.ideas.length === 0) {
    container.innerHTML = '<div class="empty-state" style="grid-column:1/-1"><div class="icon">💡</div><p>还没有灵感笔记，点击"新建灵感"开始记录</p></div>';
    return;
  }
  container.innerHTML = data.ideas.map(function(idea) {
    var preview = (idea.content || '').substring(0, 150);
    var ellipsis = idea.content && idea.content.length > 150 ? '...' : '';
    return '<div class="card" onclick="openIdeaModal(\'' + idea.id + '\')">' +
      '<h3>' + escHtml(idea.title || '无标题') + '</h3>' +
      '<p>' + escHtml(preview) + ellipsis + '</p>' +
      '<div class="card-meta"><span class="tag tag-blue">' + escHtml(idea.category || '未分类') + '</span><span>' + timeAgo(idea.updatedAt) + '</span>' +
      '<div class="card-actions"><button onclick="event.stopPropagation();deleteIdea(\'' + idea.id + '\')">🗑️</button></div></div></div>';
  }).join('');
}

function openIdeaModal(id) {
  var data = loadData();
  var idea = id ? data.ideas.find(function(i) { return i.id === id; }) : null;
  var title = idea ? idea.title : '';
  var content = idea ? idea.content : '';
  var category = idea ? idea.category : '想法';

  openModal('<h3>' + (idea ? '编辑灵感' : '新建灵感') + '</h3>' +
    '<div class="form-group"><label>标题</label><input id="idea-title" value="' + escAttr(title) + '" placeholder="灵感标题"></div>' +
    '<div class="form-group"><label>分类</label><select id="idea-category">' +
    '<option value="想法"' + (category==='想法'?' selected':'') + '>想法</option>' +
    '<option value="对话"' + (category==='对话'?' selected':'') + '>对话</option>' +
    '<option value="场景"' + (category==='场景'?' selected':'') + '>场景</option>' +
    '<option value="主题"' + (category==='主题'?' selected':'') + '>主题</option>' +
    '<option value="角色"' + (category==='角色'?' selected':'') + '>角色</option>' +
    '<option value="其他"' + (category==='其他'?' selected':'') + '>其他</option>' +
    '</select></div>' +
    '<div class="form-group"><label>内容</label><textarea id="idea-content" rows="6" placeholder="记录你的灵感...">' + escHtml(content) + '</textarea></div>' +
    '<div class="modal-actions">' +
    '<button class="btn-secondary" onclick="closeModal()">取消</button>' +
    '<button class="btn-primary" onclick="saveIdea(\'' + (id||'') + '\')">' + (idea ? '保存' : '创建') + '</button>' +
    '</div>');
  setTimeout(function() { var el = document.getElementById('idea-title'); if(el) el.focus(); }, 100);
}

function saveIdea(editId) {
  var data = loadData();
  var titleEl = document.getElementById('idea-title');
  var contentEl = document.getElementById('idea-content');
  var categoryEl = document.getElementById('idea-category');
  if (!titleEl || !contentEl) return;
  var title = titleEl.value.trim();
  var content = contentEl.value.trim();
  var category = categoryEl.value;
  if (!title && !content) { alert('请输入标题或内容'); return; }

  if (editId) {
    var idea = data.ideas.find(function(i) { return i.id === editId; });
    if (idea) { idea.title = title; idea.content = content; idea.category = category; idea.updatedAt = new Date().toISOString(); }
  } else {
    data.ideas.push({ id: genId(), title: title, content: content, category: category, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() });
  }
  data._lastActivity = '灵感: ' + (title || '无标题');
  saveData(data);
  closeModal();
  renderIdeas();
}

function deleteIdea(id) {
  if (!confirm('确定删除这条灵感？')) return;
  var data = loadData();
  data.ideas = data.ideas.filter(function(i) { return i.id !== id; });
  data._lastActivity = '删除灵感';
  saveData(data);
  renderIdeas();
}

// ===== 大纲搭建 =====
function renderOutline() {
  var data = loadData();
  var acts = ['act1','act2','act3'];
  acts.forEach(function(act, idx) {
    var container = document.getElementById('act' + (idx+1) + '-items');
    var items = data.outlines[act] || [];
    if (items.length === 0) {
      container.innerHTML = '<p style="color:var(--text-secondary);font-size:0.85em;padding:10px;text-align:center;">点击"添加条目"开始编写</p>';
    } else {
      container.innerHTML = items.map(function(item, i) {
        return '<div class="outline-item">' +
          '<textarea onchange="updateOutlineItem(\'' + act + '\',' + i + ',this.value)" placeholder="描述这一部分的内容...">' + escHtml(item) + '</textarea>' +
          '<div class="outline-item-actions"><span style="font-size:0.8em;color:var(--text-secondary)">' + (i+1) + '. ' + act.toUpperCase() + '</span>' +
          '<button class="btn-small btn-danger" onclick="removeOutlineItem(\'' + act + '\',' + i + ')">删除</button></div></div>';
      }).join('');
    }
  });
}

function addOutlineItem() {
  var data = loadData();
  var acts = ['act1','act2','act3'];
  var act = acts[(data.outlines.act1.length + data.outlines.act2.length + data.outlines.act3.length) % 3];
  if (!data.outlines[act]) data.outlines[act] = [];
  data.outlines[act].push('');
  saveData(data);
  renderOutline();
}

function updateOutlineItem(act, idx, value) {
  var data = loadData();
  if (!data.outlines[act]) data.outlines[act] = [];
  data.outlines[act][idx] = value;
  saveData(data);
}

function removeOutlineItem(act, idx) {
  var data = loadData();
  data.outlines[act].splice(idx, 1);
  data._lastActivity = '删除大纲条目';
  saveData(data);
  renderOutline();
}

// ===== 人物小传 =====
function renderCharacters() {
  var data = loadData();
  var container = document.getElementById('characters-container');
  if (!data.characters || data.characters.length === 0) {
    container.innerHTML = '<div class="empty-state" style="grid-column:1/-1"><div class="icon">👥</div><p>还没有角色，点击"创建角色"开始设计</p></div>';
    return;
  }
  container.innerHTML = data.characters.map(function(ch) {
    var rolePart = ch.role ? ch.role + '<br>' : '';
    var descPreview = ch.desc ? ch.desc.substring(0, 100) : '';
    var fullText = rolePart + descPreview;
    var ellipsis = ch.desc && ch.desc.length > 100 ? '...' : '';
    return '<div class="card" onclick="openCharacterModal(\'' + ch.id + '\')">' +
      '<h3>' + escHtml(ch.name || '未命名') + '</h3>' +
      '<p>' + escHtml(fullText) + ellipsis + '</p>' +
      '<div class="card-meta">' +
      '<div><span class="tag tag-green">' + escHtml(ch.role || '角色') + '</span></div>' +
      '<div class="card-actions"><button onclick="event.stopPropagation();deleteCharacter(\'' + ch.id + '\')">🗑️</button></div></div></div>';
  }).join('');
}

function openCharacterModal(id) {
  var data = loadData();
  var ch = id ? data.characters.find(function(c) { return c.id === id; }) : null;
  var name = ch ? ch.name : '';
  var role = ch ? ch.role : '';
  var desc = ch ? ch.desc : '';
  var traits = ch ? ch.traits : '';
  var arc = ch ? ch.arc : '';
  var relations = ch ? ch.relations : '';

  openModal('<h3>' + (ch ? '编辑角色' : '创建角色') + '</h3>' +
    '<div class="form-group"><label>角色名称</label><input id="char-name" value="' + escAttr(name) + '" placeholder="输入角色名字"></div>' +
    '<div class="form-group"><label>角色定位</label><input id="char-role" value="' + escAttr(role) + '" placeholder="主角 / 反派 / 配角 / 导师..."></div>' +
    '<div class="form-group"><label>性格特征</label><textarea id="char-traits" rows="2" placeholder="开朗、倔强、内心敏感...">' + escHtml(traits) + '</textarea></div>' +
    '<div class="form-group"><label>背景描述</label><textarea id="char-desc" rows="4" placeholder="角色的背景故事、动机、目标...">' + escHtml(desc) + '</textarea></div>' +
    '<div class="form-group"><label>成长弧线</label><textarea id="char-arc" rows="2" placeholder="角色在故事中的变化轨迹...">' + escHtml(arc) + '</textarea></div>' +
    '<div class="form-group"><label>人物关系</label><textarea id="char-relations" rows="2" placeholder="与其他角色的关系...">' + escHtml(relations) + '</textarea></div>' +
    '<div class="modal-actions">' +
    '<button class="btn-secondary" onclick="closeModal()">取消</button>' +
    '<button class="btn-primary" onclick="saveCharacter(\'' + (id||'') + '\')">' + (ch ? '保存' : '创建') + '</button>' +
    '</div>');
  setTimeout(function() { var el = document.getElementById('char-name'); if(el) el.focus(); }, 100);
}

function saveCharacter(editId) {
  var data = loadData();
  var nameEl = document.getElementById('char-name');
  var roleEl = document.getElementById('char-role');
  var descEl = document.getElementById('char-desc');
  var traitsEl = document.getElementById('char-traits');
  var arcEl = document.getElementById('char-arc');
  var relEl = document.getElementById('char-relations');
  if (!nameEl) return;
  var name = nameEl.value.trim();
  var role = roleEl.value.trim();
  var desc = descEl.value.trim();
  var traits = traitsEl.value.trim();
  var arc = arcEl.value.trim();
  var relations = relEl.value.trim();
  if (!name) { alert('请输入角色名称'); return; }

  if (editId) {
    var ch = data.characters.find(function(c) { return c.id === editId; });
    if (ch) { ch.name = name; ch.role = role; ch.desc = desc; ch.traits = traits; ch.arc = arc; ch.relations = relations; ch.updatedAt = new Date().toISOString(); }
  } else {
    data.characters.push({ id: genId(), name: name, role: role, desc: desc, traits: traits, arc: arc, relations: relations, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() });
  }
  data._lastActivity = '角色: ' + name;
  saveData(data);
  closeModal();
  renderCharacters();
}

function deleteCharacter(id) {
  if (!confirm('确定删除这个角色？')) return;
  var data = loadData();
  data.characters = data.characters.filter(function(c) { return c.id !== id; });
  data._lastActivity = '删除角色';
  saveData(data);
  renderCharacters();
}

// ===== 场景剧本 =====
function renderScenes() {
  var data = loadData();
  var container = document.getElementById('scenes-container');
  if (!data.scenes || data.scenes.length === 0) {
    container.innerHTML = '<div class="empty-state"><div class="icon">🎞️</div><p>还没有场景，点击"新建场景"开始编写剧本</p></div>';
    return;
  }
  var sorted = data.scenes.slice().sort(function(a,b) { return (b.seq||0) - (a.seq||0); });
  container.innerHTML = sorted.map(function(scene) {
    var dlgHtml = (scene.dialogues || []).map(function(d) {
      return '<div class="scene-dialogue">' +
        '<div class="dialogue-character">' + escHtml(d.character || '未知') + '</div>' +
        (d.action ? '<div class="dialogue-action">' + escHtml(d.action) + '</div>' : '') +
        '<div class="dialogue-line">' + escHtml(d.line || '') + '</div>' +
        '</div>';
    }).join('');
    return '<div class="scene-card">' +
      '<div class="scene-header">' +
      '<h3>第' + (scene.seq || '?') + '场：' + escHtml(scene.title || '无标题') + '</h3>' +
      '<div class="card-actions">' +
      '<button onclick="openSceneModal(\'' + scene.id + '\')">✏️</button>' +
      '<button onclick="deleteScene(\'' + scene.id + '\')">🗑️</button></div></div>' +
      '<div class="scene-body">' +
      '<p class="scene-location">📍 ' + escHtml(scene.location || '未指定地点') + ' | ' + escHtml(scene.time || '时间未定') + '</p>' +
      (scene.description ? '<p style="color:var(--text-secondary);white-space:pre-wrap;line-height:1.6;">' + escHtml(scene.description) + '</p>' : '') +
      dlgHtml +
      '</div></div>';
  }).join('');
}

function openSceneModal(id) {
  var data = loadData();
  var scene = id ? data.scenes.find(function(s) { return s.id === id; }) : null;
  var title = scene ? scene.title : '';
  var location = scene ? scene.location : '';
  var time = scene ? scene.time : '';
  var description = scene ? scene.description : '';
  var seq = scene ? scene.seq : (data.scenes.length + 1);
  var dialogues = scene ? (scene.dialogues || []) : [];

  var dialogueHtml = dialogues.map(function(d, i) {
    return '<div class="dialogue-entry" data-idx="' + i + '" style="background:var(--bg-input);padding:12px;border-radius:8px;margin-bottom:10px;">' +
      '<div style="display:grid;grid-template-columns:100px 1fr;gap:8px;margin-bottom:8px;">' +
      '<input value="' + escAttr(d.character||'') + '" placeholder="角色名" class="dlg-char" style="background:var(--bg-input);border:1px solid var(--border);border-radius:6px;padding:6px 10px;color:var(--text-primary);font-size:0.9em;">' +
      '<input value="' + escAttr(d.line||'') + '" placeholder="台词..." class="dlg-line" style="background:var(--bg-input);border:1px solid var(--border);border-radius:6px;padding:6px 10px;color:var(--text-primary);font-size:0.9em;">' +
      '</div>' +
      '<input value="' + escAttr(d.action||'') + '" placeholder="动作/表情描述（可选）" class="dlg-action" style="width:100%;background:var(--bg-dark);border:1px solid var(--border);border-radius:6px;padding:6px 10px;color:var(--text-secondary);font-size:0.85em;">' +
      '<div style="margin-top:8px;text-align:right;"><button class="btn-small btn-danger" onclick="this.closest(\'.dialogue-entry\').remove()">删除</button></div>' +
      '</div>';
  }).join('');

  openModal('<h3>' + (scene ? '编辑场景' : '新建场景') + '</h3>' +
    '<div style="display:grid;grid-template-columns:80px 1fr;gap:12px;">' +
    '<div class="form-group"><label>场号</label><input id="scene-seq" type="number" value="' + seq + '" min="1"></div>' +
    '<div class="form-group"><label>场景标题</label><input id="scene-title" value="' + escAttr(title) + '" placeholder="场景标题"></div>' +
    '</div>' +
    '<div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">' +
    '<div class="form-group"><label>地点</label><input id="scene-location" value="' + escAttr(location) + '" placeholder="内景-客厅-夜"></div>' +
    '<div class="form-group"><label>时间</label><input id="scene-time" value="' + escAttr(time) + '" placeholder="夜 / 日 / 黄昏"></div>' +
    '</div>' +
    '<div class="form-group"><label>场景描述</label><textarea id="scene-desc" rows="3" placeholder="场景氛围、环境描写...">' + escHtml(description) + '</textarea></div>' +
    '<div class="form-group">' +
    '<label>台词对话</label>' +
    '<div id="dialogues-container">' + dialogueHtml + '</div>' +
    '<button class="btn-secondary btn-small" onclick="addDialogueEntry()" style="margin-top:8px;">+ 添加对话</button>' +
    '</div>' +
    '<div class="modal-actions">' +
    '<button class="btn-secondary" onclick="closeModal()">取消</button>' +
    '<button class="btn-primary" onclick="saveScene(\'' + (id||'') + '\')">' + (scene ? '保存' : '创建') + '</button>' +
    '</div>');
}

function addDialogueEntry() {
  var container = document.getElementById('dialogues-container');
  if (!container) return;
  var idx = container.children.length;
  var div = document.createElement('div');
  div.className = 'dialogue-entry';
  div.setAttribute('data-idx', idx);
  div.innerHTML = '<div style="display:grid;grid-template-columns:100px 1fr;gap:8px;margin-bottom:8px;">' +
    '<input value="" placeholder="角色名" class="dlg-char" style="background:var(--bg-input);border:1px solid var(--border);border-radius:6px;padding:6px 10px;color:var(--text-primary);font-size:0.9em;">' +
    '<input value="" placeholder="台词..." class="dlg-line" style="background:var(--bg-input);border:1px solid var(--border);border-radius:6px;padding:6px 10px;color:var(--text-primary);font-size:0.9em;">' +
    '</div>' +
    '<input value="" placeholder="动作/表情描述（可选）" class="dlg-action" style="width:100%;background:var(--bg-dark);border:1px solid var(--border);border-radius:6px;padding:6px 10px;color:var(--text-secondary);font-size:0.85em;">' +
    '<div style="margin-top:8px;text-align:right;"><button class="btn-small btn-danger" onclick="this.closest(\'.dialogue-entry\').remove()">删除</button></div>';
  container.appendChild(div);
}

function saveScene(editId) {
  var data = loadData();
  var titleEl = document.getElementById('scene-title');
  var locEl = document.getElementById('scene-location');
  var timeEl = document.getElementById('scene-time');
  var descEl = document.getElementById('scene-desc');
  var seqEl = document.getElementById('scene-seq');
  if (!titleEl) return;
  var title = titleEl.value.trim();
  var location = locEl.value.trim();
  var time = timeEl.value.trim();
  var description = descEl.value.trim();
  var seq = parseInt(seqEl.value) || (data.scenes.length + 1);

  var dialogues = [];
  document.querySelectorAll('#dialogues-container .dialogue-entry').forEach(function(entry) {
    var charEl = entry.querySelector('.dlg-char');
    var lineEl = entry.querySelector('.dlg-line');
    var actionEl = entry.querySelector('.dlg-action');
    if (!charEl) return;
    var char = charEl.value.trim();
    var line = lineEl.value.trim();
    var action = actionEl ? actionEl.value.trim() : '';
    if (char || line) dialogues.push({ character: char, line: line, action: action });
  });

  if (!title && !location) { alert('请至少填写场景标题或地点'); return; }

  if (editId) {
    var scene = data.scenes.find(function(s) { return s.id === editId; });
    if (scene) { scene.title = title; scene.location = location; scene.time = time; scene.description = description; scene.seq = seq; scene.dialogues = dialogues; scene.updatedAt = new Date().toISOString(); }
  } else {
    data.scenes.push({ id: genId(), title: title, location: location, time: time, description: description, seq: seq, dialogues: dialogues, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() });
  }
  data._lastActivity = '场景: ' + (title || '无标题');
  saveData(data);
  closeModal();
  renderScenes();
}

function deleteScene(id) {
  if (!confirm('确定删除这个场景？')) return;
  var data = loadData();
  data.scenes = data.scenes.filter(function(s) { return s.id !== id; });
  data._lastActivity = '删除场景';
  saveData(data);
  renderScenes();
}

// ===== 数据导出/导入 =====
function exportData() {
  var data = loadData();
  var blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  var url = URL.createObjectURL(blob);
  var a = document.createElement('a');
  a.href = url;
  a.download = '剧本创作_' + new Date().toLocaleDateString('zh-CN').replace(/\//g, '-') + '.json';
  a.click();
  URL.revokeObjectURL(url);
}

function importData(event) {
  var file = event.target.files[0];
  if (!file) return;
  var reader = new FileReader();
  reader.onload = function(e) {
    try {
      var data = JSON.parse(e.target.result);
      if (data.ideas || data.outlines || data.characters || data.scenes) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
        alert('数据导入成功！页面将刷新。');
        location.reload();
      } else {
        alert('无效的数据格式');
      }
    } catch(err) {
      alert('文件解析失败：' + err.message);
    }
  };
  reader.readAsText(file);
  event.target.value = '';
}

// ===== 初始化 =====
document.getElementById('importBtn').addEventListener('click', function() {
  document.getElementById('importFile').click();
});

// 等待DOM完全加载后再渲染
window.addEventListener('DOMContentLoaded', function() {
  renderDashboard();
});