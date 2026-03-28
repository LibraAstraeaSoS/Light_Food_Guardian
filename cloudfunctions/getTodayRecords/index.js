const cloud = require('wx-server-sdk');

// 直接使用具体的云环境 ID
cloud.init({
  env: 'cloud1-1gzvsf61c75cb0c9'
});

const db = cloud.database();

exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext();
  const { date } = event;

  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);

  const endOfDay = new Date();
  endOfDay.setHours(23, 59, 59, 999);

  try {
    const result = await db.collection('meal_records')
      .where({
        _openid: wxContext.OPENID,
        date: db.command.gte(startOfDay).and(db.command.lte(endOfDay))
      })
      .orderBy('createdAt', 'desc')
      .get();

    let totalCalories = 0;
    result.data.forEach(record => {
      totalCalories += record.calories || 0;
    });

    return {
      success: true,
      records: result.data,
      totalCalories: Math.round(totalCalories)
    };
  } catch (err) {
    return {
      success: false,
      error: err.message
    };
  }
};
