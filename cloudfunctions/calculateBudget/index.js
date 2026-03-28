const cloud = require('wx-server-sdk');

// 直接使用具体的云环境 ID
cloud.init({
  env: 'cloud1-1gzvsf61c75cb0c9'
});

const db = cloud.database();

exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext();
  // 确保event是一个有效的对象
  const eventData = typeof event === 'object' && event !== null ? event : {};
  const { gender, age, height, currentWeight, activityLevel, weightLossSpeed, targetWeight } = eventData;

  try {
    // 计算 BMR (基础代谢率)
    let bmr;
    const weight = currentWeight || 0;
    if (gender === 'male') {
      bmr = 88.362 + (13.397 * weight) + (4.799 * height) - (5.677 * age);
    } else {
      bmr = 447.593 + (9.247 * weight) + (3.098 * height) - (4.330 * age);
    }

    // 根据活动水平调整
    const activityMultipliers = {
      'sedentary': 1.2,      // 久坐不动
      'light': 1.375,        // 轻度活动
      'moderate': 1.55,      // 中度活动
      'active': 1.725,       // 高度活动
      'very': 1.9            // 极高活动
    };

    const tdee = bmr * (activityMultipliers[activityLevel] || 1.2);

    // 根据减重速度调整
    let dailyBudget;
    switch (weightLossSpeed) {
      case 'slow':
        dailyBudget = tdee - 300; // 每天减少 300 大卡
        break;
      case 'medium':
        dailyBudget = tdee - 500; // 每天减少 500 大卡
        break;
      case 'fast':
        dailyBudget = tdee - 800; // 每天减少 800 大卡
        break;
      default:
        dailyBudget = tdee;
    }

    // 确保预算在合理范围内
    dailyBudget = Math.max(1200, Math.min(3500, Math.round(dailyBudget)));

    // 保存用户信息到数据库
    const userData = {
      gender,
      age,
      height,
      currentWeight,
      targetWeight: targetWeight || currentWeight,
      activityLevel,
      weightLossSpeed,
      dailyBudget,
      createdAt: new Date()
    };

    // 正确的数据库操作写法
    await db.collection('users').doc(wxContext.OPENID).set(userData);

    return {
      success: true,
      dailyBudget: dailyBudget,
      bmr: Math.round(bmr),
      tdee: Math.round(tdee)
    };
  } catch (err) {
    console.error('calculateBudget error:', err);
    return {
      success: false,
      error: err.message
    };
  }
};
