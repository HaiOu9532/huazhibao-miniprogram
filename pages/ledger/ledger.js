const store = require('../../utils/store.js');
const exporter = require('../../utils/export.js');

// 单位选项：结构化字段用于后续统计；记录里同时保留 quantity 字符串兼容旧展示
const UNIT_OPTIONS = ['斤', 'kg', '吨', 'L'];

function isValidDate(s) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
    var p = s.split('-');
    var y = Number(p[0]), m = Number(p[1]), d = Number(p[2]);
    var dt = new Date(y, m - 1, d);
    return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d;
}

function normalizeUnit(u) {
    var s = String(u || '').trim();
    if (/^(公斤|千克|kg)$/i.test(s)) return 'kg';
    if (/^(升|L)$/i.test(s)) return 'L';
    if (s === '吨') return '吨';
    return '斤';
}

// 解析旧记录里的自由文本数量；无法解析时把原值放进 legacy，保存时原样保留不丢
function parseQuantity(text) {
    var s = String(text === null || text === undefined ? '' : text).trim();
    if (!s) return { value: '', unit: '斤', legacy: '' };
    var m = /^(\d+(?:\.\d+)?)\s*(斤|公斤|千克|kg|吨|升|L)?$/i.exec(s);
    if (!m) return { value: '', unit: '斤', legacy: s };
    return { value: m[1], unit: normalizeUnit(m[2]), legacy: '' };
}

// 纯函数：保存前校验，返回 { ok, errors }，便于单测
// 日期不限制未来（台账可能记计划），批次号不强制格式（各厂编号规则不同）
function validateForm(f) {
    var errors = {};
    var title = String(f.title || '').trim();
    if (!title) errors.title = '请填写原料/批次名称';
    else if (title.length > 40) errors.title = '名称请控制在 40 字以内';

    var date = String(f.date || '').trim();
    if (date && !isValidDate(date)) errors.date = '日期应为 YYYY-MM-DD 且为有效日期';

    var qv = String(f.quantityValue || '').trim();
    if (qv && !/^\d+(\.\d+)?$/.test(qv)) errors.quantityValue = '数量请填数字（可带小数）';

    if (String(f.source || '').length > 40) errors.source = '来源请控制在 40 字以内';
    if (String(f.batchNo || '').length > 40) errors.batchNo = '批次号请控制在 40 字以内';
    if (String(f.note || '').length > 200) errors.note = '备注请控制在 200 字以内';

    return { ok: Object.keys(errors).length === 0, errors: errors };
}

Page({
    data: {
        list: [],
        viewState: 'loading',
        showForm: false,
        submitting: false,
        editingId: '',
        unitOptions: UNIT_OPTIONS,
        formData: {
            title: '',
            source: '',
            batchNo: '',
            quantityValue: '',
            quantityUnitIndex: 0,
            legacyQuantity: '',
            date: '',
            note: '',
            reportStatus: '待上传'
        },
        fieldErrors: {},
        errorMsg: '',
        loadErrorMsg: '',
        stats: { total: 0, pending: 0, done: 0 }
    },

    onShow: function () {
        this.loadList();
    },

    loadList: function () {
        this.setData({ viewState: 'loading' });
        var r = store.listBatches();
        if (r.error) {
            this.setData({
                viewState: 'error',
                loadErrorMsg: store.errorMessage(r.error)
            });
            return;
        }
        var list = r.data.slice();
        var pending = list.filter(function (x) { return x.reportStatus !== '已核对'; }).length;
        this.setData({
            list: list,
            stats: {
                total: list.length,
                pending: pending,
                done: list.length - pending
            },
            loadErrorMsg: '',
            viewState: list.length > 0 ? 'ready' : 'empty'
        });
    },

    onRetry: function () {
        this.loadList();
    },

    exportData: function () {
        var r = store.listBatches();
        if (r.error) {
            wx.showToast({ title: store.shortMessage(r.error), icon: 'none' });
            return;
        }
        if (!r.data.length) {
            wx.showToast({ title: '暂无记录可导出', icon: 'none' });
            return;
        }

        var csv = exporter.buildBatchCSV(r.data);
        var saved = exporter.saveToFile(csv);
        if (saved.error) {
            this.fallbackCopy(csv);
            return;
        }

        var self = this;
        // 转发完成或降级后清理临时文件，避免 USER_DATA_PATH 里越堆越多
        var cleanup = function () { exporter.removeTempFile(saved.data); };
        if (typeof wx.shareFileMessage === 'function') {
            wx.shareFileMessage({
                filePath: saved.data,
                fileName: '台账备份.csv',
                success: function () {
                    cleanup();
                    wx.showToast({ title: '已转发，请保存', icon: 'success' });
                },
                fail: function () {
                    cleanup();
                    self.fallbackCopy(csv);
                }
            });
        } else {
            cleanup();
            this.fallbackCopy(csv);
        }
    },

    fallbackCopy: function (csv) {
        wx.setClipboardData({
            data: csv,
            success: function () {
                wx.showToast({ title: '已复制，请粘贴保存', icon: 'success' });
            },
            fail: function () {
                wx.showToast({ title: '导出失败，请重试', icon: 'none' });
            }
        });
    },

    showAdd: function () {
        this.setData({
            showForm: true,
            editingId: '',
            submitting: false,
            errorMsg: '',
            fieldErrors: {},
            formData: {
                title: '', source: '', batchNo: '',
                quantityValue: '', quantityUnitIndex: 0, legacyQuantity: '',
                date: this.getToday(), note: '', reportStatus: '待上传'
            }
        });
    },

    getToday: function () {
        var d = new Date();
        var y = d.getFullYear();
        var m = (d.getMonth() + 1) < 10 ? '0' + (d.getMonth() + 1) : String(d.getMonth() + 1);
        var day = d.getDate() < 10 ? '0' + d.getDate() : String(d.getDate());
        return y + '-' + m + '-' + day;
    },

    onFieldInput: function (e) {
        var field = e.currentTarget.dataset.field;
        var patch = {};
        patch['formData.' + field] = e.detail.value;
        patch['fieldErrors.' + field] = '';
        this.setData(patch);
        if (this.data.errorMsg) this.setData({ errorMsg: '' });
    },

    onDateChange: function (e) {
        this.setData({
            'formData.date': e.detail.value,
            'fieldErrors.date': ''
        });
    },

    onUnitChange: function (e) {
        this.setData({ 'formData.quantityUnitIndex': Number(e.detail.value) || 0 });
    },

    onStatusChange: function (e) {
        this.setData({ 'formData.reportStatus': e.currentTarget.dataset.status });
    },

    closeForm: function () {
        this.setData({ showForm: false, submitting: false, errorMsg: '', fieldErrors: {} });
    },

    save: function () {
        // 提交锁：避免快速连点生成两条相同记录
        if (this.data.submitting) return;
        var f = this.data.formData;

        // 校验放在加锁之前，失败不进入写入流程；错误定位到具体字段
        var check = validateForm(f);
        if (!check.ok) {
            this.setData({ fieldErrors: check.errors });
            return;
        }
        this.setData({ submitting: true, fieldErrors: {}, errorMsg: '' });

        var qv = String(f.quantityValue || '').trim();
        var unit = UNIT_OPTIONS[Number(f.quantityUnitIndex) || 0] || '斤';
        var payload = {
            title: String(f.title).trim(),
            source: String(f.source || '').trim(),
            batchNo: String(f.batchNo || '').trim(),
            date: String(f.date || '').trim(),
            // quantity 为兼容字段：旧列表渲染和 CSV 展示仍用它
            quantity: qv ? qv + ' ' + unit : (f.legacyQuantity || ''),
            quantityValue: qv ? Number(qv) : '',
            quantityUnit: qv ? unit : '',
            note: String(f.note || '').trim(),
            reportStatus: f.reportStatus
        };

        var r;
        try {
            r = this.data.editingId
                ? store.updateBatch(this.data.editingId, payload)
                : store.createBatch(payload);
        } catch (err) {
            r = { data: null, error: 'STORAGE_FAILED' };
        }
        this.setData({ submitting: false });

        if (r.error) {
            this.setData({ errorMsg: store.errorMessage(r.error) });
            return;
        }
        this.setData({ showForm: false, editingId: '' });
        wx.showToast({ title: '已保存', icon: 'success' });
        this.loadList();
    },

    editItem: function (e) {
        var id = e.currentTarget.dataset.id;
        var item = this.data.list.filter(function (x) { return x.id === id; })[0];
        if (!item) return;

        // 新记录优先用结构化字段回填；旧记录用 quantity 自由文本解析
        var q;
        if (item.quantityValue !== undefined && item.quantityValue !== null && item.quantityValue !== '') {
            q = { value: String(item.quantityValue), unit: item.quantityUnit || '斤', legacy: '' };
        } else {
            q = parseQuantity(item.quantity);
        }
        var unitIndex = UNIT_OPTIONS.indexOf(normalizeUnit(q.unit));
        if (unitIndex < 0) unitIndex = 0;

        // 历史脏日期不塞给 picker（组件只接受合法日期），留空并提示重新选择
        var dateVal = isValidDate(item.date || '') ? item.date : '';
        var fieldErrors = (!dateVal && item.date) ? { date: '原日期格式不规范，请重新选择' } : {};

        this.setData({
            showForm: true,
            editingId: id,
            submitting: false,
            errorMsg: '',
            fieldErrors: fieldErrors,
            formData: {
                title: item.title || '',
                source: item.source || '',
                batchNo: item.batchNo || '',
                quantityValue: q.value,
                quantityUnitIndex: unitIndex,
                legacyQuantity: q.legacy,
                date: dateVal,
                note: item.note || '',
                reportStatus: item.reportStatus || '待上传'
            }
        });
    },

    removeItem: function (e) {
        var id = e.currentTarget.dataset.id;
        var self = this;
        wx.showModal({
            title: '确认删除',
            content: '删除后无法恢复，确定删除这条记录吗？',
            confirmColor: '#C8412E',
            success: function (res) {
                if (!res.confirm) return;
                var r = store.removeBatch(id);
                if (r.error) {
                    wx.showToast({ title: store.shortMessage(r.error), icon: 'none' });
                    return;
                }
                wx.showToast({ title: '已删除', icon: 'success' });
                self.loadList();
            }
        });
    },

    toggleStatus: function (e) {
        var id = e.currentTarget.dataset.id;
        var current = e.currentTarget.dataset.current;
        var next = current === '已核对' ? '待上传' : '已核对';
        var r = store.updateBatch(id, { reportStatus: next });
        if (r.error) {
            wx.showToast({ title: store.shortMessage(r.error), icon: 'none' });
            return;
        }
        this.loadList();
    }
});
