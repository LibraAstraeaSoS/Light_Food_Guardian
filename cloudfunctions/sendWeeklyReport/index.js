const cloud = require('wx-server-sdk');

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
});

const db = cloud.database();

exports.main = async (event, context) => {
  const today = new Date();
  const lastWeekStart = new Date(today);
  lastWeekStart.setDate(today.getDate() - 7);
  lastWeekStart.setHours(0, 0, 0, 0);

  const lastWeekEnd = new Date(today);
  lastWeekEnd.setDate(today.getDate() - 1);
  lastWeekEnd.setHours(23, 59, 59, 999);

  try {
    const users = await db.collection('users').get();

    const results = [];

    for (const user of users.data) {
      const openId = user._id || user._openid;

      const records = await db.collection('meal_records')
        .where({
          _openid: openId,
          date: db.command.gte(lastWeekStart).and(db.command.lte(lastWeekEnd))
        })
        .get();

      const totalCalories = records.data.reduce((sum, r) => sum + (r.calories || 0), 0);
      const avgCalories = records.data.length > 0 ? Math.round(totalCalories / 7) : 0;
      const daysRecorded = new Set(records.data.map(r => r.date.toISOString().split('T')[0])).size;

      try {
        await cloud.openapi.subscribeMessage.send({
          touser: openId,
          page: 'pages/profile/profile',
          data: {
            date6: { value: `${today.getFullYear()}/${today.getMonth() + 1}/${today.getDate() - 1}` },
            phrase7: { value: `本周已记录${daysRecorded}天` },
            amount8: { value: `日均${avgCalories}kcal` }
          },
          templateId: 'YOUR_WEEKLY_REPORT_TEMPLATE_ID'
        });

        results.push({ openId, success: true });
      } catch (err) {
        console.error(`Failed to send to ${openId}:`, err);
        results.push({ openId, success: false, error: err.message });
      }
    }

    return {
      success: true,
      results: results
    };
  } catch (err) {
    return {
      success: false,
      error: err.message
    };
  }
};