const cloud = require('wx-server-sdk');

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
});

const db = cloud.database();

exports.main = async (event, context) => {
  const { mealType } = event;

  const mealTimes = {
    breakfast: { hour: 8, templateId: 'YOUR_BREAKFAST_TEMPLATE_ID' },
    lunch: { hour: 12, templateId: 'YOUR_LUNCH_TEMPLATE_ID' },
    dinner: { hour: 18, templateId: 'YOUR_DINNER_TEMPLATE_ID' }
  };

  const config = mealTimes[mealType];
  if (!config) {
    return { success: false, error: 'Invalid meal type' };
  }

  const now = new Date();
  const currentHour = now.getHours();

  if (currentHour !== config.hour) {
    return { success: false, error: 'Not the scheduled time' };
  }

  try {
    const subscriptions = await db.collection('subscriptions')
      .where({
        mealType: mealType,
        enabled: true
      })
      .get();

    const results = [];

    for (const sub of subscriptions.data) {
      try {
        await cloud.openapi.subscribeMessage.send({
          touser: sub._openid,
          page: 'pages/index/index',
          data: {
            thing1: { value: '饮食记录提醒' },
            time2: { value: `${config.hour}:00` },
            phrase3: { value: `该记录今日${mealType === 'breakfast' ? '早餐' : mealType === 'lunch' ? '午餐' : '晚餐'}啦` }
          },
          templateId: config.templateId
        });

        results.push({ openId: sub._openid, success: true });
      } catch (err) {
        console.error(`Failed to send reminder to ${sub._openid}:`, err);
        results.push({ openId: sub._openid, success: false, error: err.message });
      }
    }

    return {
      success: true,
      sent: results.filter(r => r.success).length,
      failed: results.filter(r => !r.success).length
    };
  } catch (err) {
    return {
      success: false,
      error: err.message
    };
  }
};