// 台账导出工具：CSV 格式化 + 本地文件写入
// CSV 带 UTF-8 BOM，Excel / WPS 打开中文不乱码。

const BOM = '\ufeff';

function escapeCell(value) {
  const s = value === null || value === undefined ? '' : String(value);
  if (/[",\n\r]/.test(s)) {
    return '"' + s.replace(/"/g, '""') + '"';
  }
  return s;
}

function formatTime(ts) {
  if (!ts) return '';
  try {
    var d = new Date(ts);
    var pad = function (n) { return n < 10 ? '0' + n : String(n); };
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) +
        ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
  } catch (err) {
    return String(ts);
  }
}

/** 把台账数组格式化为 CSV 文本（纯函数，便于测试）
 *  共 12 列：记录ID、结构化数量数值/单位、最后修改时间。
 *  历史记录无这些字段时留空，不写 0 / Invalid Date。 */
function buildBatchCSV(list) {
  var headers = ['记录ID', '批次名称', '来源/供应商', '批次号', '日期', '数量', '数量数值', '单位',
                 '检验资料状态', '备注', '创建时间', '最后修改时间'];
  var lines = [headers.map(escapeCell).join(',')];
  (list || []).forEach(function (item) {
    lines.push([
      item.id,
      item.title,
      item.source,
      item.batchNo,
      item.date,
      item.quantity,
      item.quantityValue,
      item.quantityUnit,
      item.reportStatus,
      item.note,
      formatTime(item.createdAt),
      formatTime(item.updatedAt)
    ].map(escapeCell).join(','));
  });
  return BOM + lines.join('\r\n');
}

/** 删除导出用的临时 CSV；转发完成或降级到剪贴板后调用
 *  清理失败不影响主流程，下次导出仍会覆盖/新建文件 */
function removeTempFile(filePath) {
  if (!filePath) return;
  try {
    var fs = wx.getFileSystemManager();
    if (typeof fs.unlinkSync === 'function') {
      fs.unlinkSync(filePath);
    } else if (typeof fs.unlink === 'function') {
      fs.unlink({ filePath: filePath, fail: function () {} });
    }
  } catch (err) {
    // 静默降级，不向用户报错
  }
}

function timestamp() {
  var d = new Date();
  var pad = function (n) { return n < 10 ? '0' + n : String(n); };
  return String(d.getFullYear()) + pad(d.getMonth() + 1) + pad(d.getDate()) +
      '_' + pad(d.getHours()) + pad(d.getMinutes());
}

/** 写入本地用户目录，返回文件路径；失败返回 error */
function saveToFile(content) {
  try {
    var fs = wx.getFileSystemManager();
    var path = wx.env.USER_DATA_PATH + '/台账备份_' + timestamp() + '.csv';
    fs.writeFileSync(path, content, 'utf8');
    return { data: path, error: null };
  } catch (err) {
    // 文件写入失败（磁盘空间 / 临时目录不可用）不直接向用户报错：
    // ledger.js 检测到 error 后会自动降级为剪贴板导出。
    return { data: null, error: 'FILE_WRITE_FAILED' };
  }
}

module.exports = {
  escapeCell: escapeCell,
  buildBatchCSV: buildBatchCSV,
  saveToFile: saveToFile,
  removeTempFile: removeTempFile
};
