// 油坊名录数据（公开仓库版）——来源：花生油-十家电话台账.xlsx / 肇庆花生油工厂（一些调查）.xlsx
//
// 【公开仓库脱敏口径 B6】
// 本文件只保留「候选编号 + 镇街 + 字号名 + 相对距离 + 中性化抽检结论」。
// 已移除：工商全称 fullName、地图 POI 名 mapName、到场级指引 guide、
//         米级企业坐标、联系方式相关标签、商业查询平台措辞。
// 坐标一律使用所属镇街的几何中心代表点（TOWN_CENTERS），不是企业实际位置，不可用于导航到场。
// 完整调研名录（含真实坐标与到场指引）不进公开仓库，由项目组本地 / 私有仓库保管。
//
// 注意：地图按「镇街聚合」展示，点开镇街后看到的是该镇街候选主体列表，非精确点位。

// 镇街几何中心代表点：仅用于区域分布展示，非企业实际经营位置
const TOWN_CENTERS = {
    '莲塘': { lat: 22.9980, lng: 112.4731 },
    '新桥': { lat: 22.9466, lng: 112.4138 },
    '金渡': { lat: 23.0392, lng: 112.5202 },
    '白土': { lat: 22.9870, lng: 112.5782 },
    '蚬岗': { lat: 23.0422, lng: 112.6787 },
    '蛟塘': { lat: 22.8957, lng: 112.6066 }
};

const factories = [
  {
    id: '01', name: '端溪城花生油',
    town: '莲塘', distance: 5, level: 'A', type: '规模型 SC 企业',
    bestTime: '工作日白天',
    quality: '持 SC 生产许可', duration: 90,
    focus: '全线工艺与关键控制点、自检项目、黄曲霉毒素B1把控、近12个月检测台账',
    tags: ['SC企业', '全流程'], color: '#C8412E'
  },
  {
    id: '02', name: '康源花生油厂',
    town: '新桥', distance: 10, level: 'A+', type: '中型油厂',
    bestTime: '工作日上午',
    quality: '多源信息可查证', duration: 90,
    focus: '全线工艺、实验室自检、原料验收、信息化现状',
    tags: ['4源可查'], color: '#B8860B'
  },
  {
    id: '03', name: '星泉粮油',
    town: '金渡', distance: 11, level: 'A', type: '批发流通为主',
    bestTime: '工作日白天',
    quality: '2025 年市级「老字号」', duration: 60,
    focus: '流通环节、包装交接、批次记录、委托加工范围',
    tags: ['市级老字号', '批发流通'], color: '#8C6D3F'
  },
  {
    id: '04', name: '渡口花生油厂',
    town: '金渡', distance: 11, level: 'A-', type: '榨油作坊',
    bestTime: '工作日上午',
    quality: '2023Q3、2024Q3 区级抽检花生油均合格', duration: 90,
    focus: '土榨工艺、过滤沉淀、快检与送检频次、台账记录',
    tags: ['两次抽检合格'], color: '#2E7D5B'
  },
  {
    id: '05', name: '昌兴花生油厂',
    town: '白土', distance: 13, level: 'A', type: '持证小作坊',
    bestTime: '工作日上午',
    quality: '2025-12 完成经营信息变更，在办在营', duration: 60,
    focus: '换证后原料来源、加工日期与批次、销售去向',
    tags: ['新换证'], color: '#C05621'
  },
  {
    id: '06', name: '明记花生油厂',
    town: '白土', distance: 14, level: 'A-', type: '家族作坊',
    bestTime: '工作日上午',
    quality: '家族经营，兼营粮食加工', duration: 90,
    focus: '原料来源与储存、土榨工艺、台账记录、检测成本接受度',
    tags: ['家族经营', '原料渠道'], color: '#9C4221'
  },
  {
    id: '07', name: '何记油厂',
    town: '白土', distance: 14, level: 'A', type: '榨油作坊',
    bestTime: '工作日白天',
    quality: '2023Q3 区级抽检花生油合格', duration: 60,
    focus: '日产量与周转、现场卫生、扫码溯源/快检试用意愿',
    tags: ['抽检合格', '营业时间长'], color: '#2E7D5B'
  },
  {
    id: '08', name: '阿当粮油加工店',
    town: '白土', distance: 15, level: 'A', type: '门店式小作坊',
    bestTime: '工作日上午',
    quality: '2024Q2 区政府抽检名单在列且全项合格', duration: 90,
    focus: '顾客反馈、退货情况、不合格成因复盘、快检试用意愿',
    tags: ['抽检合格', '门店式'], color: '#2E7D5B'
  },
  {
    id: '09', name: '金伦食用油加工店',
    town: '蚬岗', distance: 16, level: 'A', type: '规范商铺作坊',
    bestTime: '工作日白天',
    quality: '场地规范，信息公开可查', duration: 60,
    focus: '包装与交接安排、可提供哪类记录样例、全流程',
    tags: ['信息公开', '场地规范'], color: '#8B5E3C'
  },
  {
    id: '10', name: '罗记花生油加工厂',
    town: '蛟塘', distance: 18, level: 'A-', type: '2 人小厂',
    bestTime: '工作日上午',
    quality: '2024-07 完成信息变更，在营', duration: 60,
    focus: '实际榨油流程、主要设备、适合参访的作业时段',
    tags: ['流程清晰'], color: '#A0522D'
  }
];

const towns = ['全部', '莲塘', '新桥', '金渡', '白土', '蚬岗', '蛟塘'];

module.exports = { factories, towns, TOWN_CENTERS };
