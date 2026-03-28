const cloud = require('wx-server-sdk');

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
});

const db = cloud.database();

const FOODS_DATA = [
  { name: '米饭', caloriesPerHundred: 116, defaultWeight: 150, defaultUnit: 'g', category: '主食' },
  { name: '馒头', caloriesPerHundred: 223, defaultWeight: 100, defaultUnit: 'g', category: '主食' },
  { name: '面条', caloriesPerHundred: 284, defaultWeight: 200, defaultUnit: 'g', category: '主食' },
  { name: '全麦面包', caloriesPerHundred: 247, defaultWeight: 50, defaultUnit: 'g', category: '主食' },
  { name: '燕麦片', caloriesPerHundred: 389, defaultWeight: 40, defaultUnit: 'g', category: '主食' },
  { name: '玉米', caloriesPerHundred: 112, defaultWeight: 200, defaultUnit: 'g', category: '主食' },
  { name: '红薯', caloriesPerHundred: 99, defaultWeight: 150, defaultUnit: 'g', category: '主食' },
  { name: '土豆', caloriesPerHundred: 76, defaultWeight: 150, defaultUnit: 'g', category: '蔬菜' },
  { name: '鸡胸肉', caloriesPerHundred: 133, defaultWeight: 100, defaultUnit: 'g', category: '肉类' },
  { name: '鸡腿肉', caloriesPerHundred: 181, defaultWeight: 100, defaultUnit: 'g', category: '肉类' },
  { name: '牛肉', caloriesPerHundred: 125, defaultWeight: 100, defaultUnit: 'g', category: '肉类' },
  { name: '猪肉', caloriesPerHundred: 143, defaultWeight: 100, defaultUnit: 'g', category: '肉类' },
  { name: '鱼肉', caloriesPerHundred: 90, defaultWeight: 100, defaultUnit: 'g', category: '肉类' },
  { name: '虾', caloriesPerHundred: 85, defaultWeight: 100, defaultUnit: 'g', category: '海鲜' },
  { name: '鸡蛋', caloriesPerHundred: 144, defaultWeight: 50, defaultUnit: 'g', category: '蛋类' },
  { name: '牛奶', caloriesPerHundred: 54, defaultWeight: 250, defaultUnit: 'ml', category: '饮品' },
  { name: '酸奶', caloriesPerHundred: 72, defaultWeight: 200, defaultUnit: 'g', category: '奶制品' },
  { name: '奶酪', caloriesPerHundred: 328, defaultWeight: 30, defaultUnit: 'g', category: '奶制品' },
  { name: '豆腐', caloriesPerHundred: 76, defaultWeight: 100, defaultUnit: 'g', category: '豆制品' },
  { name: '豆浆', caloriesPerHundred: 33, defaultWeight: 300, defaultUnit: 'ml', category: '饮品' },
  { name: '苹果', caloriesPerHundred: 52, defaultWeight: 200, defaultUnit: 'g', category: '水果' },
  { name: '香蕉', caloriesPerHundred: 93, defaultWeight: 120, defaultUnit: 'g', category: '水果' },
  { name: '橙子', caloriesPerHundred: 47, defaultWeight: 180, defaultUnit: 'g', category: '水果' },
  { name: '葡萄', caloriesPerHundred: 67, defaultWeight: 100, defaultUnit: 'g', category: '水果' },
  { name: '西瓜', caloriesPerHundred: 30, defaultWeight: 300, defaultUnit: 'g', category: '水果' },
  { name: '草莓', caloriesPerHundred: 32, defaultWeight: 100, defaultUnit: 'g', category: '水果' },
  { name: '蓝莓', caloriesPerHundred: 57, defaultWeight: 50, defaultUnit: 'g', category: '水果' },
  { name: '胡萝卜', caloriesPerHundred: 35, defaultWeight: 100, defaultUnit: 'g', category: '蔬菜' },
  { name: '西红柿', caloriesPerHundred: 19, defaultWeight: 150, defaultUnit: 'g', category: '蔬菜' },
  { name: '黄瓜', caloriesPerHundred: 15, defaultWeight: 200, defaultUnit: 'g', category: '蔬菜' },
  { name: '菠菜', caloriesPerHundred: 23, defaultWeight: 100, defaultUnit: 'g', category: '蔬菜' },
  { name: '西兰花', caloriesPerHundred: 34, defaultWeight: 100, defaultUnit: 'g', category: '蔬菜' },
  { name: '白菜', caloriesPerHundred: 17, defaultWeight: 150, defaultUnit: 'g', category: '蔬菜' },
  { name: '生菜', caloriesPerHundred: 15, defaultWeight: 100, defaultUnit: 'g', category: '蔬菜' },
  { name: '芹菜', caloriesPerHundred: 14, defaultWeight: 100, defaultUnit: 'g', category: '蔬菜' },
  { name: '茄子', caloriesPerHundred: 21, defaultWeight: 100, defaultUnit: 'g', category: '蔬菜' },
  { name: '青椒', caloriesPerHundred: 22, defaultWeight: 80, defaultUnit: 'g', category: '蔬菜' },
  { name: '洋葱', caloriesPerHundred: 40, defaultWeight: 100, defaultUnit: 'g', category: '蔬菜' },
  { name: '蘑菇', caloriesPerHundred: 22, defaultWeight: 100, defaultUnit: 'g', category: '蔬菜' },
  { name: '木耳', caloriesPerHundred: 21, defaultWeight: 50, defaultUnit: 'g', category: '蔬菜' },
  { name: '紫菜', caloriesPerHundred: 207, defaultWeight: 10, defaultUnit: 'g', category: '海藻' },
  { name: '海带', caloriesPerHundred: 12, defaultWeight: 50, defaultUnit: 'g', category: '海藻' },
  { name: '核桃', caloriesPerHundred: 654, defaultWeight: 30, defaultUnit: 'g', category: '坚果' },
  { name: '杏仁', caloriesPerHundred: 579, defaultWeight: 30, defaultUnit: 'g', category: '坚果' },
  { name: '花生', caloriesPerHundred: 567, defaultWeight: 50, defaultUnit: 'g', category: '坚果' },
  { name: '开心果', caloriesPerHundred: 614, defaultWeight: 30, defaultUnit: 'g', category: '坚果' },
  { name: '芝麻', caloriesPerHundred: 573, defaultWeight: 10, defaultUnit: 'g', category: '坚果' },
  { name: '绿茶', caloriesPerHundred: 1, defaultWeight: 250, defaultUnit: 'ml', category: '饮品' },
  { name: '红茶', caloriesPerHundred: 1, defaultWeight: 250, defaultUnit: 'ml', category: '饮品' },
  { name: '咖啡', caloriesPerHundred: 1, defaultWeight: 250, defaultUnit: 'ml', category: '饮品' },
  { name: '可乐', caloriesPerHundred: 42, defaultWeight: 330, defaultUnit: 'ml', category: '饮品' },
  { name: '橙汁', caloriesPerHundred: 45, defaultWeight: 250, defaultUnit: 'ml', category: '饮品' },
  { name: '奶茶', caloriesPerHundred: 60, defaultWeight: 500, defaultUnit: 'ml', category: '饮品' },
  { name: '火锅', caloriesPerHundred: 130, defaultWeight: 300, defaultUnit: 'g', category: '中式' },
  { name: '烤肉', caloriesPerHundred: 154, defaultWeight: 150, defaultUnit: 'g', category: '中式' },
  { name: '炒饭', caloriesPerHundred: 163, defaultWeight: 300, defaultUnit: 'g', category: '中式' },
  { name: '炒面', caloriesPerHundred: 170, defaultWeight: 200, defaultUnit: 'g', category: '中式' },
  { name: '饺子', caloriesPerHundred: 242, defaultWeight: 150, defaultUnit: 'g', category: '中式' },
  { name: '包子', caloriesPerHundred: 227, defaultWeight: 100, defaultUnit: 'g', category: '中式' },
  { name: '馄饨', caloriesPerHundred: 218, defaultWeight: 200, defaultUnit: 'g', category: '中式' },
  { name: '披萨', caloriesPerHundred: 266, defaultWeight: 200, defaultUnit: 'g', category: '西式' },
  { name: '汉堡', caloriesPerHundred: 295, defaultWeight: 200, defaultUnit: 'g', category: '西式' },
  { name: '薯条', caloriesPerHundred: 312, defaultWeight: 100, defaultUnit: 'g', category: '西式' },
  { name: '炸鸡', caloriesPerHundred: 298, defaultWeight: 150, defaultUnit: 'g', category: '西式' },
  { name: '沙拉', caloriesPerHundred: 35, defaultWeight: 200, defaultUnit: 'g', category: '西式' },
  { name: '三明治', caloriesPerHundred: 250, defaultWeight: 150, defaultUnit: 'g', category: '西式' },
  { name: '蛋糕', caloriesPerHundred: 347, defaultWeight: 100, defaultUnit: 'g', category: '甜点' },
  { name: '饼干', caloriesPerHundred: 435, defaultWeight: 50, defaultUnit: 'g', category: '甜点' },
  { name: '巧克力', caloriesPerHundred: 546, defaultWeight: 30, defaultUnit: 'g', category: '甜点' },
  { name: '冰淇淋', caloriesPerHundred: 207, defaultWeight: 100, defaultUnit: 'g', category: '甜点' },
  { name: '面包', caloriesPerHundred: 265, defaultWeight: 100, defaultUnit: 'g', category: '主食' },
  { name: '油条', caloriesPerHundred: 386, defaultWeight: 50, defaultUnit: 'g', category: '主食' },
  { name: '烧饼', caloriesPerHundred: 304, defaultWeight: 100, defaultUnit: 'g', category: '主食' },
  { name: '汤圆', caloriesPerHundred: 280, defaultWeight: 150, defaultUnit: 'g', category: '主食' },
  { name: '粽子', caloriesPerHundred: 232, defaultWeight: 150, defaultUnit: 'g', category: '主食' },
  { name: '腊肉', caloriesPerHundred: 181, defaultWeight: 50, defaultUnit: 'g', category: '肉类' },
  { name: '香肠', caloriesPerHundred: 340, defaultWeight: 50, defaultUnit: 'g', category: '肉类' },
  { name: '火腿', caloriesPerHundred: 270, defaultWeight: 50, defaultUnit: 'g', category: '肉类' },
  { name: '培根', caloriesPerHundred: 541, defaultWeight: 30, defaultUnit: 'g', category: '肉类' },
  { name: '鸭肉', caloriesPerHundred: 90, defaultWeight: 100, defaultUnit: 'g', category: '肉类' },
  { name: '鹅肉', caloriesPerHundred: 105, defaultWeight: 100, defaultUnit: 'g', category: '肉类' },
  { name: '羊肉', caloriesPerHundred: 118, defaultWeight: 100, defaultUnit: 'g', category: '肉类' },
  { name: '排骨', caloriesPerHundred: 164, defaultWeight: 100, defaultUnit: 'g', category: '肉类' },
  { name: '猪蹄', caloriesPerHundred: 175, defaultWeight: 100, defaultUnit: 'g', category: '肉类' },
  { name: '猪肝', caloriesPerHundred: 129, defaultWeight: 100, defaultUnit: 'g', category: '内脏' },
  { name: '鸡心', caloriesPerHundred: 118, defaultWeight: 50, defaultUnit: 'g', category: '内脏' },
  { name: '毛豆', caloriesPerHundred: 123, defaultWeight: 100, defaultUnit: 'g', category: '豆制品' },
  { name: '腐竹', caloriesPerHundred: 459, defaultWeight: 30, defaultUnit: 'g', category: '豆制品' },
  { name: '豆皮', caloriesPerHundred: 409, defaultWeight: 30, defaultUnit: 'g', category: '豆制品' },
  { name: '红豆', caloriesPerHundred: 324, defaultWeight: 50, defaultUnit: 'g', category: '豆类' },
  { name: '绿豆', caloriesPerHundred: 329, defaultWeight: 50, defaultUnit: 'g', category: '豆类' },
  { name: '黑豆', caloriesPerHundred: 341, defaultWeight: 50, defaultUnit: 'g', category: '豆类' },
  { name: '黄豆', caloriesPerHundred: 390, defaultWeight: 50, defaultUnit: 'g', category: '豆类' },
  { name: '薏米', caloriesPerHundred: 357, defaultWeight: 50, defaultUnit: 'g', category: '谷物' },
  { name: '小米', caloriesPerHundred: 361, defaultWeight: 50, defaultUnit: 'g', category: '谷物' },
  { name: '糯米', caloriesPerHundred: 343, defaultWeight: 100, defaultUnit: 'g', category: '谷物' },
  { name: '糙米', caloriesPerHundred: 370, defaultWeight: 100, defaultUnit: 'g', category: '谷物' },
  { name: '荞麦', caloriesPerHundred: 337, defaultWeight: 50, defaultUnit: 'g', category: '谷物' }
];

exports.main = async (event, context) => {
  try {
    const existingCount = await db.collection('foods').count();

    if (existingCount.total > 0) {
      return {
        success: true,
        message: `数据库已有 ${existingCount.total} 条食物数据，跳过初始化`,
        count: existingCount.total
      };
    }

    const batchSize = 100;
    for (let i = 0; i < FOODS_DATA.length; i += batchSize) {
      const batch = FOODS_DATA.slice(i, i + batchSize).map(food => ({
        ...food,
        createdAt: db.serverDate()
      }));

      await db.collection('foods').add({
        data: batch
      });
    }

    return {
      success: true,
      message: `成功初始化 ${FOODS_DATA.length} 条食物数据`,
      count: FOODS_DATA.length
    };
  } catch (err) {
    return {
      success: false,
      error: err.message
    };
  }
};