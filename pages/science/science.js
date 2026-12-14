const { articles, meta } = require('../../data/science.js');
const { factories } = require('../../data/factories.js');

// 记住上次展开的文章：本机存储，纯展示偏好，与内容版本无关
const ACTIVE_KEY = 'peanut_science_active_v1';

// ISO 时间转可读文案，保留真实时刻不改写
function formatUpdated(iso) {
    if (!iso) return '';
    var d = new Date(iso);
    if (isNaN(d.getTime())) return iso;
    function pad(n) { return n < 10 ? '0' + n : '' + n; }
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) +
        ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
}

Page({
    data: {
        articles: [],
        activeId: '',
        meta: {
            version: meta.version,
            source: meta.source,
            disclaimer: meta.disclaimer,
            updatedText: formatUpdated(meta.updatedAt)
        }
    },

    onLoad: function (options) {
        // 分享卡片带 id 时优先；否则恢复上次展开项
        var shareId = options && options.id ? options.id : '';
        var savedId = '';
        if (!shareId) {
            try {
                savedId = wx.getStorageSync(ACTIVE_KEY) || '';
            } catch (err) {
                savedId = '';
            }
        }

        var list = articles.map(function (a) {
            var item = Object.assign({}, a, {
                expanded: false,
                statusText: a.status === 'pending' ? '待到厂核实' : '依据公开方案',
                statusClass: a.status === 'pending' ? 'pending' : 'verified',
                updatedText: formatUpdated(a.updatedAt)
            });

            // 关联油坊：把 id 映射为名录中的实际条目，供展开区展示
            if (a.linkedFactories && a.linkedFactories.length) {
                item.linkedList = a.linkedFactories.map(function (id) {
                    return factories.filter(function (f) { return f.id === id; })[0];
                }).filter(function (f) { return !!f; });
            } else {
                item.linkedList = [];
            }
            return item;
        });

        // 存储里的 id 可能已失效（内容改版），必须校验后再用
        var validIds = list.map(function (a) { return a.id; });
        var activeId = shareId || (validIds.indexOf(savedId) !== -1 ? savedId : '');
        if (activeId) {
            list = list.map(function (a) {
                return Object.assign({}, a, { expanded: a.id === activeId });
            });
            try {
                wx.setStorageSync(ACTIVE_KEY, activeId);
            } catch (err) {
                // 存储不可用时仅影响下次恢复，不影响本次展示
            }
        }
        this.setData({ articles: list, activeId: activeId });
    },

    toggleArticle: function (e) {
        var id = e.currentTarget.dataset.id;
        var active = this.data.activeId === id ? '' : id;
        try {
            wx.setStorageSync(ACTIVE_KEY, active);
        } catch (err) {
            // 同上：保存失败不影响当前展开状态
        }
        var list = this.data.articles.map(function (a) {
            return Object.assign({}, a, { expanded: a.id === active });
        });
        this.setData({ articles: list, activeId: active });
    },

    // 科普 → 油坊详情：点关联油坊进详情页核对抽检结论
    goDetail: function (e) {
        var id = e.currentTarget.dataset.id;
        if (!id) return;
        wx.navigateTo({ url: '/pages/factory-detail/factory-detail?id=' + id });
    },

    // 科普 → 台账助手：CTA 跳转（tabBar 页用 switchTab）
    goCta: function (e) {
        var path = e.currentTarget.dataset.path;
        if (!path) return;
        wx.switchTab({
            url: path,
            fail: function () {
                wx.navigateTo({ url: path });
            }
        });
    },

    // 单篇分享：当前展开哪篇就分享哪篇，链接带回 id 直达
    onShareAppMessage: function () {
        var id = this.data.activeId;
        var current = this.data.articles.filter(function (a) { return a.id === id; })[0];
        if (current) {
            return {
                title: current.title + ' · 花智宝品质科普',
                path: '/pages/science/science?id=' + current.id
            };
        }
        return {
            title: '花智宝 · 品质科普',
            path: '/pages/science/science'
        };
    }
});
