const cloud = require('wx-server-sdk');

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
});

const db = cloud.database();

exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext();

  const today = new Date();
  const lastWeekStart = new Date(today);
  lastWeekStart.setDate(today.getDate() - 7);
  lastWeekStart.setHours(0, 0, 0, 0);

  const lastWeekEnd = new Date(today);
  lastWeekEnd.setDate(today.getDate() - 1);
  lastWeekEnd.setHours(23, 59, 59, 999);

  const twoWeeksAgoStart = new Date(today);
  twoWeeksAgoStart.setDate(today.getDate() - 14);
  twoWeeksAgoStart.setHours(0, 0, 0, 0);

  try {
    const lastWeekRecords = await db.collection('meal_records')
      .where({
        _openid: wxContext.OPENID,
        date: db.command.gte(lastWeekStart).and(db.command.lte(lastWeekEnd))
      })
      .get();

    const previousWeekRecords = await db.collection('meal_records')
      .where({
        _openid: wxContext.OPENID,
        date: db.command.gte(twoWeeksAgoStart).and(db.command.lt(lastWeekStart))
      })
      .get();

    const lastWeekData = aggregateByDate(lastWeekRecords.data);
    const previousWeekData = aggregateByDate(previousWeekRecords.data);

    const lastWeekTotal = lastWeekRecords.data.reduce((sum, r) => sum + (r.calories || 0), 0);
    const previousWeekTotal = previousWeekRecords.data.reduce((sum, r) => sum + (r.calories || 0), 0);

    const avgLastWeek = lastWeekData.days > 0 ? Math.round(lastWeekTotal / lastWeekData.days) : 0;
    const avgPreviousWeek = previousWeekData.days > 0 ? Math.round(previousWeekTotal / previousWeekData.days) : 0;

    const changePercent = avgPreviousWeek > 0
      ? Math.round(((avgLastWeek - avgPreviousWeek) / avgPreviousWeek) * 100)
      : 0;

    const userResult = await db.collection('users').doc(wxContext.OPENID).get();
    const dailyBudget = userResult.data?.dailyBudget || 2000;

    return {
      success: true,
      lastWeek: {
        total: Math.round(lastWeekTotal),
        average: avgLastWeek,
        days: lastWeekData.days,
        dailyData: lastWeekData.daily
      },
      previousWeek: {
        total: Math.round(previousWeekTotal),
        average: avgPreviousWeek,
        days: previousWeekData.days
      },
      change: {
        percent: changePercent,
        direction: changePercent > 0 ? 'increase' : changePercent < 0 ? 'decrease' : 'same'
      },
      dailyBudget: dailyBudget
    };
  } catch (err) {
    return {
      success: false,
      error: err.message
    };
  }
};

function aggregateByDate(records) {
  const daily = {};
  records.forEach(record => {
    const dateStr = record.date.toISOString().split('T')[0];
    daily[dateStr] = (daily[dateStr] || 0) + (record.calories || 0);
  });

  return {
    days: Object.keys(daily).length,
    daily: daily
  };
}