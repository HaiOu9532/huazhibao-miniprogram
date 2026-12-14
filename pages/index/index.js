const { factories } = require('../../data/factories.js');
const store = require('../../utils/store.js');

// 调研名录总数来自台账说明：42 家为公开渠道可检索名录（非全部在册主体）
const SURVEY_TOTAL = 42;

function computeStats() {
    var towns = {};
    var distanceSum = 0;
    factories.forEach(function (f) {
        towns[f.town] = true;
        distanceSum += f.distance;
    });
    return {
        totalFactories: factories.length,
        surveyTotal: SURVEY_TOTAL,
        townCount: Object.keys(towns).length,
        avgDistance: factories.length ? Math.round(distanceSum / factories.length * 10) / 10 : 0
    };
}

Page({
    data: Object.assign({
        favCount: 0,
        batchCount: 0,
        greeting: '你好，我是花智宝',
        greetingSub: '肇庆花生油的小小守护者',
        quickEntries: [
            { id: 'factories', icon: '/images/icon-factory.png', title: '附近油坊', desc: '10 家候选名录', path: '/pages/factories/factories' },
            { id: 'ledger', icon: '/images/icon-ledger.png', title: '台账助手', desc: '记一批油', path: '/pages/ledger/ledger' },
            { id: 'science', icon: '/images/icon-science.png', title: '品质科普', desc: '看懂检验报告', path: '/pages/science/science' }
        ],
        highlights: [
            { id: 'a1', title: '真实调研', desc: '42 家工厂作坊公开名录', color: '#C8412E' },
            { id: 'a2', title: '六个镇街', desc: '莲塘·新桥·金渡·白土·蚬岗·蛟塘', color: '#B8860B' },
            { id: 'a3', title: '校企共创', desc: '百千万工程实践项目', color: '#2E7D5B' }
        ]
    }, computeStats()),

    onShow: function () {
        var fav = store.listFavorites();
        var batches = store.listBatches();
        this.setData({
            favCount: fav.error ? 0 : fav.data.length,
            batchCount: batches.error ? 0 : batches.data.length
        });
    },

    goTo: function (e) {
        var path = e.currentTarget.dataset.path;
        if (!path) return;
        wx.switchTab({ url: path });
    },

    onShareAppMessage: function () {
        return {
            title: '花智宝 · 肇庆花生油产业智能化升级项目',
            path: '/pages/index/index'
        };
    }
});
