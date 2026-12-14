// 本地存储封装：台账记录 + 收藏 + 走访记录
// 所有方法返回 { data, error }，不 reject，便于页面统一处理。
// error 为稳定错误码；页面请用 errorMessage / shortMessage 取中文文案，
// 不要把英文错误码直接展示给用户。

const BATCH_KEY = 'peanut_batches_v1';
const FAV_KEY = 'peanut_favorites_v1';
const VISIT_KEY = 'peanut_visits_v1';

// 错误码 → 中文文案（唯一出处，避免各页面各写一套）
// errorMessage 用于页面内文本（可长），shortMessage 用于 toast（宜短）。
const ERROR_TEXT = {
  STORAGE_FAILED: '本机存储不可用，请重启小程序后重试',
  STORAGE_QUOTA_EXCEEDED: '本机存储空间已满，请先导出备份并清理旧记录',
  FILE_WRITE_FAILED: '导出文件写入失败，已改用剪贴板方式',
  INVALID_PAYLOAD: '填写内容不完整，请检查后重试',
  INVALID_ID: '记录标识无效，请刷新后重试',
  NOT_FOUND_OR_FORBIDDEN: '记录不存在或已被删除，请刷新后重试'
};

const SHORT_TEXT = {
  STORAGE_FAILED: '存储不可用，请重试',
  STORAGE_QUOTA_EXCEEDED: '存储空间已满',
  FILE_WRITE_FAILED: '文件写入失败',
  INVALID_PAYLOAD: '内容不完整',
  INVALID_ID: '记录标识无效',
  NOT_FOUND_OR_FORBIDDEN: '记录已不存在'
};

function errorMessage(code) {
  return ERROR_TEXT[code] || '操作未完成，请重试';
}

function shortMessage(code) {
  return SHORT_TEXT[code] || '操作未完成';
}

// 微信 setStorageSync 超配额时的报错形如
// "setStorageSync:fail:exceed storage max size 1024KB" / "quota exceeded"
// 平台限制：单 key 1MB、总 10MB，需与普通的读写异常区分提示。
function classifyWriteError(err) {
  var msg = (err && (err.errMsg || err.message)) || '';
  if (/exceed|quota|max.?size|size.?limit|too.?large|storage.?limit/i.test(String(msg))) {
    return 'STORAGE_QUOTA_EXCEEDED';
  }
  return 'STORAGE_FAILED';
}

// 类型兜底：storage 若被污染成字符串/对象，直接回退为空数组，
// 避免下游 list.filter / list.indexOf 抛出 "is not a function"。
function normalize(value, fallback) {
  if (value === '' || value === null || value === undefined) return fallback;
  if (Array.isArray(value)) return value;
  if (typeof value === 'object' && Array.isArray(value.data)) return value.data;
  return fallback;
}

function read(key, fallback) {
  try {
    const value = wx.getStorageSync(key);
    return { data: normalize(value, fallback), error: null };
  } catch (err) {
    return { data: fallback, error: 'STORAGE_FAILED' };
  }
}

function write(key, value) {
  try {
    wx.setStorageSync(key, value);
    return { data: value, error: null };
  } catch (err) {
    return { data: null, error: classifyWriteError(err) };
  }
}

function genId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

// ---------- 批次台账 ----------
function listBatches() {
  return read(BATCH_KEY, []);
}

function createBatch(payload) {
  if (!payload || !payload.title || !String(payload.title).trim()) {
    return { data: null, error: 'INVALID_PAYLOAD' };
  }
  const r = read(BATCH_KEY, []);
  if (r.error) return { data: null, error: r.error };
  const item = Object.assign({}, payload, {
    id: genId(),
    createdAt: Date.now()
  });
  const next = [item].concat(r.data);
  const w = write(BATCH_KEY, next);
  return w.error ? { data: null, error: w.error } : { data: item, error: null };
}

function updateBatch(id, payload) {
  if (!id) return { data: null, error: 'INVALID_ID' };
  if (!payload || Object.keys(payload).length === 0) return { data: null, error: 'INVALID_PAYLOAD' };
  const r = read(BATCH_KEY, []);
  if (r.error) return { data: null, error: r.error };
  let found = false;
  const next = r.data.map(function (item) {
    if (item.id === id) {
      found = true;
      return Object.assign({}, item, payload, { updatedAt: Date.now() });
    }
    return item;
  });
  if (!found) return { data: null, error: 'NOT_FOUND_OR_FORBIDDEN' };
  const w = write(BATCH_KEY, next);
  return w.error ? { data: null, error: w.error } : { data: next, error: null };
}

function removeBatch(id) {
  if (!id) return { data: null, error: 'INVALID_ID' };
  const r = read(BATCH_KEY, []);
  if (r.error) return { data: null, error: r.error };
  const next = r.data.filter(function (item) { return item.id !== id; });
  if (next.length === r.data.length) return { data: null, error: 'NOT_FOUND_OR_FORBIDDEN' };
  const w = write(BATCH_KEY, next);
  return w.error ? { data: null, error: w.error } : { data: next, error: null };
}

// ---------- 收藏 ----------
function listFavorites() {
  return read(FAV_KEY, []);
}

function isFavorite(id) {
  const r = listFavorites();
  if (r.error) return false;
  return r.data.indexOf(id) !== -1;
}

function toggleFavorite(id) {
  if (!id) return { data: null, error: 'INVALID_ID' };
  const r = listFavorites();
  if (r.error) return { data: null, error: r.error };
  const has = r.data.indexOf(id) !== -1;
  const next = has ? r.data.filter(function (x) { return x !== id; }) : r.data.concat([id]);
  const w = write(FAV_KEY, next);
  return w.error ? { data: null, error: w.error } : { data: { added: !has, list: next }, error: null };
}

// ---------- 走访记录 ----------
function listVisits() {
  return read(VISIT_KEY, []);
}

function addVisit(payload) {
  const r = read(VISIT_KEY, []);
  if (r.error) return { data: null, error: r.error };
  const item = Object.assign({}, payload, { id: genId(), createdAt: Date.now() });
  const w = write(VISIT_KEY, [item].concat(r.data));
  return w.error ? { data: null, error: w.error } : { data: item, error: null };
}

function removeVisit(id) {
  if (!id) return { data: null, error: 'INVALID_ID' };
  const r = read(VISIT_KEY, []);
  if (r.error) return { data: null, error: r.error };
  const next = r.data.filter(function (item) { return item.id !== id; });
  const w = write(VISIT_KEY, next);
  return w.error ? { data: null, error: w.error } : { data: next, error: null };
}

module.exports = {
  listBatches: listBatches,
  createBatch: createBatch,
  updateBatch: updateBatch,
  removeBatch: removeBatch,
  listFavorites: listFavorites,
  isFavorite: isFavorite,
  toggleFavorite: toggleFavorite,
  listVisits: listVisits,
  addVisit: addVisit,
  removeVisit: removeVisit,
  errorMessage: errorMessage,
  shortMessage: shortMessage,
  ERROR_TEXT: ERROR_TEXT
};
