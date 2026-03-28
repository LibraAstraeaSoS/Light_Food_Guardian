const cloud = require('wx-server-sdk');

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
});

const db = cloud.database();

exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext();
  const { keyword } = event;

  if (!keyword || keyword.trim().length === 0) {
    return {
      success: false,
      error: '请输入搜索关键词'
    };
  }

  try {
    const localResult = await db.collection('foods')
      .where({
        name: db.RegExp({
          regexp: keyword,
          options: 'i'
        })
      })
      .limit(10)
      .get();

    let foods = localResult.data || [];

    if (foods.length < 3) {
      const moguAppKey = process.env.MOGU_APP_KEY;
      if (moguAppKey) {
        try {
          const moguResult = await searchMoguAPI(keyword, moguAppKey);
          if (moguResult && moguResult.length > 0) {
            foods = [...foods, ...moguResult].slice(0, 10);
          }
        } catch (e) {
          console.error('Mogu API error:', e);
        }
      }
    }

    return {
      success: true,
      foods: foods,
      source: foods.length > 0 ? 'mixed' : 'empty'
    };
  } catch (err) {
    return {
      success: false,
      error: err.message
    };
  }
};

function searchMoguAPI(keyword, appKey) {
  return new Promise((resolve) => {
    resolve([]);
  });
}