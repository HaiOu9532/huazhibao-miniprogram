// 油坊分布图（公开仓库版）：按镇街聚合展示，不暴露企业精确位置。
// 合规：坐标一律使用镇街几何中心代表点（TOWN_CENTERS），非经营场所实际位置，不可用于导航到场。
// 地图内核：小程序原生 <map>（腾讯地图 GCJ-02，无需 key）。
const { factories, towns, TOWN_CENTERS } = require('../../data/factories.js');
const privacy = require('../../utils/privacy.js');

const MARKER_ICON = '/images/icon-factory.png';

// 按镇街聚合：每个镇街一个点位，点开看该镇街候选主体列表
function buildTownGroups() {
    var keys = towns.filter(function (t) { return t !== '全部'; });
    return keys.map(function (town) {
        var center = TOWN_CENTERS[town];
        var list = factories.filter(function (f) { return f.town === town; });
        return {
            id: town,
            name: town + '镇',
            town: town,
            count: list.length,
            list: list.map(function (f) {
                return {
                    id: f.id, name: f.name, town: f.town,
                    distance: f.distance, type: f.type, level: f.level,
                    color: f.color, quality: f.quality
                };
            }),
            lat: center.lat,
            lng: center.lng,
            color: list.length && list[0].color ? list[0].color : '#8C2F21'
        };
    }).filter(function (g) { return g.count > 0; });
}

Page({
    data: {
        groups: [],
        markers: [],
        includePoints: [],
        centerLat: 23.0,
        centerLng: 112.54,
        scale: 10,
        selected: null,
        activeTown: '全部',
        townList: [],
        points: [],
        allPoints: [],
        mode: 'diagram', // diagram=分布示意图（预览/真机均可） | map=原生腾讯地图（真机）
        total: factories.length
    },

    onLoad: function () {
        var groups = buildTownGroups();
        var townList = [{ town: '全部', count: factories.length }].concat(groups.map(function (g) {
            return { town: g.town, count: g.count };
        }));

        // marker id 必须是数字，用序号映射回 groups 下标
        var markers = groups.map(function (g, i) {
            return {
                id: i + 1,
                latitude: g.lat,
                longitude: g.lng,
                iconPath: MARKER_ICON,
                width: 32,
                height: 40,
                callout: {
                    content: g.name + ' · ' + g.count + ' 家',
                    color: '#2E2A26',
                    fontSize: 10,
                    bgColor: '#FFFFFF',
                    padding: 6,
                    borderRadius: 8,
                    display: 'ALWAYS'
                }
            };
        });
        var includePoints = groups.map(function (g) {
            return { latitude: g.lat, longitude: g.lng };
        });

        // 示意图：把镇街中心经纬度线性映射到画布百分比（纯相对位置，无底图）
        var lats = groups.map(function (g) { return g.lat; });
        var lngs = groups.map(function (g) { return g.lng; });
        var minLat = Math.min.apply(null, lats);
        var maxLat = Math.max.apply(null, lats);
        var minLng = Math.min.apply(null, lngs);
        var maxLng = Math.max.apply(null, lngs);
        var pad = 12;
        var points = groups.map(function (g, i) {
            var x = minLng === maxLng ? 50 : pad + (g.lng - minLng) / (maxLng - minLng) * (100 - 2 * pad);
            var y = minLat === maxLat ? 50 : pad + (maxLat - g.lat) / (maxLat - minLat) * (100 - 2 * pad);
            return {
                id: g.id, name: g.name, town: g.town, count: g.count,
                color: g.color, x: x, y: y, index: i
            };
        });

        this.setData({
            groups: groups,
            markers: markers,
            includePoints: includePoints,
            townList: townList,
            points: points,
            allPoints: points
        });
    },

    switchMode: function (e) {
        this.setData({ mode: e.currentTarget.dataset.mode, selected: null });
    },

    // 镇街点位点击：展开该镇街的候选主体列表
    onPointTap: function (e) {
        var g = this.data.groups[e.currentTarget.dataset.index];
        if (!g) return;
        this.setData({ selected: g });
    },

    onMarkerTap: function (e) {
        var g = this.data.groups[e.detail.markerId - 1];
        if (!g) return;
        this.setData({ selected: g });
    },

    onTownTap: function (e) {
        var town = e.currentTarget.dataset.town;
        this.setData({ activeTown: town });
        if (town === '全部') {
            var all = this.data.groups.map(function (g) {
                return { latitude: g.lat, longitude: g.lng };
            });
            this.setData({
                points: this.data.allPoints,
                includePoints: all,
                scale: 10,
                selected: null
            });
            return;
        }
        var group = this.data.groups.filter(function (g) { return g.town === town; })[0];
        if (!group) return;
        this.setData({
            // 保留全量坐标映射，只显示当前镇街点位，避免位置跳变
            points: this.data.allPoints.filter(function (p) { return p.town === town; }),
            includePoints: [{ latitude: group.lat, longitude: group.lng }],
            centerLat: group.lat,
            centerLng: group.lng,
            scale: 13,
            selected: group
        });
    },

    closeCard: function () {
        this.setData({ selected: null });
    },

    // 从镇街列表进入某家油坊详情
    goDetail: function (e) {
        var id = e.currentTarget.dataset.id;
        if (!id) return;
        wx.navigateTo({ url: '/pages/factory-detail/factory-detail?id=' + id });
    },

    // 查看镇街区域：打开的是镇街几何中心，明确不是企业实际位置
    navigateHere: function () {
        var g = this.data.selected;
        if (!g) return;
        privacy.ensurePrivacy(function () {
            wx.openLocation({
                latitude: g.lat,
                longitude: g.lng,
                name: g.name + '（区域中心示意）',
                address: '肇庆市高要区' + g.name + ' · 镇街中心代表点，非具体经营场所',
                scale: 13,
                fail: function () {
                    wx.showToast({ title: '地图打开失败，请检查定位权限', icon: 'none' });
                }
            });
        }, { title: '需同意隐私指引后才能查看地图' });
    },

    goList: function () {
        wx.switchTab({ url: '/pages/factories/factories' });
    }
});
