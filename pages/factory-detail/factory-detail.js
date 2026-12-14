const { factories, TOWN_CENTERS } = require('../../data/factories.js');
const store = require('../../utils/store.js');
const privacy = require('../../utils/privacy.js');

function formatTime(ts) {
    var d = ts ? new Date(ts) : new Date();
    function pad(n) { return n < 10 ? '0' + n : '' + n; }
    return (d.getMonth() + 1) + '月' + d.getDate() + '日 ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
}

Page({
    data: {
        factory: null,
        favorited: false,
        visitCount: 0,
        visits: [],
        showVisitModal: false,
        visitNote: '',
        loadError: false
    },

    onLoad: function (options) {
        var id = options.id;
        var found = factories.filter(function (f) { return f.id === id; })[0];
        if (!found) {
            // 非法 id 不再白屏，渲染带返回入口的错误态
            this.setData({ loadError: true });
            wx.setNavigationBarTitle({ title: '未找到' });
            return;
        }
        var fav = store.listFavorites();
        this.setData({
            factory: found,
            favorited: !fav.error && fav.data.indexOf(id) !== -1
        });
        wx.setNavigationBarTitle({ title: found.name });
        this.refreshVisits();
    },

    refreshVisits: function () {
        var visits = store.listVisits();
        if (visits.error) return;
        var id = this.data.factory && this.data.factory.id;
        var mine = visits.data.filter(function (v) { return v.factoryId === id; });
        var formatted = mine.map(function (v) {
            return {
                id: v.id,
                note: v.note || '',
                timeText: formatTime(v.createdAt)
            };
        });
        this.setData({ visits: formatted, visitCount: formatted.length });
    },

    onFavTap: function () {
        var id = this.data.factory.id;
        var r = store.toggleFavorite(id);
        if (r.error) {
            wx.showToast({ title: store.shortMessage(r.error), icon: 'none' });
            return;
        }
        this.setData({ favorited: r.data.added });
        wx.showToast({ title: r.data.added ? '已收藏' : '已取消', icon: 'none' });
    },

    copyText: function (e) {
        var text = e.currentTarget.dataset.text;
        if (!text) return;
        privacy.ensurePrivacy(function () {
            wx.setClipboardData({
                data: String(text),
                success: function () {
                    wx.showToast({ title: '已复制', icon: 'success' });
                },
                fail: function () {
                    wx.showToast({ title: '复制失败，请重试', icon: 'none' });
                }
            });
        }, { title: '需同意隐私指引后才能复制' });
    },

    openMap: function () {
        var f = this.data.factory;
        if (!f) return;
        var center = TOWN_CENTERS[f.town];
        if (!center) return;
        // 打开镇街几何中心，明确不是企业实际位置
        privacy.ensurePrivacy(function () {
            wx.openLocation({
                latitude: center.lat,
                longitude: center.lng,
                name: f.town + '镇（区域中心示意）',
                address: '肇庆市高要区' + f.town + '镇 · 镇街中心代表点，非具体经营场所',
                scale: 13,
                fail: function () {
                    wx.showToast({ title: '地图打开失败，请检查定位权限', icon: 'none' });
                }
            });
        }, { title: '需同意隐私指引后才能查看地图' });
    },

    // 打开录入弹层，每次重置上次的输入
    addVisit: function () {
        this.setData({ showVisitModal: true, visitNote: '' });
    },

    onVisitNoteInput: function (e) {
        this.setData({ visitNote: e.detail.value });
    },

    cancelVisit: function () {
        this.setData({ showVisitModal: false });
    },

    // 阻止弹层内点击/滚动穿透到遮罩
    noop: function () {},

    submitVisit: function () {
        var f = this.data.factory;
        if (!f) return;
        var note = String(this.data.visitNote || '').trim();
        // note 可为空；旧记录没有该字段，展示时按无备注兼容
        var r = store.addVisit({ factoryId: f.id, name: f.name, note: note });
        if (r.error) {
            wx.showToast({ title: store.shortMessage(r.error), icon: 'none' });
            return;
        }
        this.setData({ showVisitModal: false, visitNote: '' });
        this.refreshVisits();
        wx.showToast({ title: '已记录', icon: 'success' });
    },

    removeVisit: function (e) {
        var id = e.currentTarget.dataset.id;
        var self = this;
        if (!id) return;
        wx.showModal({
            title: '删除走访记录',
            content: '确定删除这条走访记录？删除后不可恢复。',
            confirmColor: '#C8412E',
            success: function (res) {
                if (!res.confirm) return;
                var r = store.removeVisit(id);
                if (r.error) {
                    wx.showToast({ title: store.shortMessage(r.error), icon: 'none' });
                    return;
                }
                self.refreshVisits();
                wx.showToast({ title: '已删除', icon: 'success' });
            }
        });
    },

    goBackList: function () {
        wx.switchTab({
            url: '/pages/factories/factories',
            fail: function () {
                wx.navigateBack({ delta: 1 });
            }
        });
    },

    onShareAppMessage: function () {
        var f = this.data.factory;
        return {
            title: f ? (f.name + ' · 肇庆花生油调研名录') : '肇庆花生油调研名录',
            path: f ? ('/pages/factory-detail/factory-detail?id=' + f.id) : '/pages/index/index'
        };
    }
});
