const cloud = require('wx-server-sdk');

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
});

const db = cloud.database();

exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext();
  const { foodName, weight, unit, calories, imageUrl } = event;

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  try {
    const result = await db.collection('meal_records').add({
      data: {
        _openid: wxContext.OPENID,
        foodName,
        weight: weight || 100,
        unit: unit || 'g',
        calories: calories || 0,
        imageUrl: imageUrl || '',
        date: today,
        createdAt: db.serverDate()
      }
    });

    const userResult = await db.collection('users').doc(wxContext.OPENID).get();
    const user = userResult.data;
    const dailyBudget = user.dailyBudget || 2000;

    const todayRecords = await db.collection('meal_records')
      .where({
        _openid: wxContext.OPENID,
        date: db.command.gte(today)
      })
      .get();

    let totalCalories = 0;
    todayRecords.data.forEach(record => {
      totalCalories += record.calories || 0;
    });

    return {
      success: true,
      recordId: result._id,
      remainingBudget: Math.max(0, dailyBudget - totalCalories),
      totalCalories: Math.round(totalCalories),
      percentUsed: Math.round((totalCalories / dailyBudget) * 100)
    };
  } catch (err) {
    return {
      success: false,
      error: err.message
    };
  }
};
