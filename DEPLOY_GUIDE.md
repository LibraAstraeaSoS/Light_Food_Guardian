# 云函数部署指南

## 需要部署的核心云函数

### 1. **login**
- **功能**：获取用户 openid
- **代码**：
```javascript
const cloud = require('wx-server-sdk');

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
});

exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext();
  
  return {
    success: true,
    openid: wxContext.OPENID,
    appid: wxContext.APPID,
    unionid: wxContext.UNIONID
  };
};
```

### 2. **calculateBudget**
- **功能**：计算每日热量预算
- **代码**：
```javascript
const cloud = require('wx-server-sdk');

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
});

const db = cloud.database();

exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext();
  const { gender, age, height, weight, activityLevel, goal } = event;

  try {
    // 计算 BMR (基础代谢率)
    let bmr;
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

    // 根据目标调整
    let dailyBudget;
    switch (goal) {
      case 'lose':
        dailyBudget = tdee - 500; // 每天减少 500 大卡
        break;
      case 'gain':
        dailyBudget = tdee + 300; // 每天增加 300 大卡
        break;
      default: // maintain
        dailyBudget = tdee;
    }

    // 确保预算在合理范围内
    dailyBudget = Math.max(1200, Math.min(3500, Math.round(dailyBudget)));

    // 保存用户信息到数据库
    await db.collection('users').doc(wxContext.OPENID).set({
      data: {
        gender,
        age,
        height,
        weight,
        activityLevel,
        goal,
        dailyBudget,
        createdAt: db.serverDate()
      }
    });

    return {
      success: true,
      dailyBudget: dailyBudget,
      bmr: Math.round(bmr),
      tdee: Math.round(tdee)
    };
  } catch (err) {
    return {
      success: false,
      error: err.message
    };
  }
};
```

### 3. **recordMeal**
- **功能**：记录饮食信息
- **代码**：
```javascript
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
```

### 4. **getTodayRecords**
- **功能**：获取今日饮食记录
- **代码**：
```javascript
const cloud = require('wx-server-sdk');

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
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
```

## 部署步骤

### 1. **进入云开发控制台**
- 打开微信开发者工具
- 点击顶部菜单栏的「云开发」按钮
- 进入云开发控制台

### 2. **创建云函数**
- 在左侧导航栏中点击「云函数」
- 点击「新建」按钮
- 输入云函数名称（如 `login`）
- 选择运行环境：Node.js 12.16
- 点击「确定」

### 3. **上传代码**
- 在云函数详情页，点击「函数代码」
- 复制对应云函数的代码
- 粘贴到在线编辑器中
- 点击「保存并部署」

### 4. **测试云函数**
- 部署完成后，点击「测试」按钮
- 验证云函数是否正常运行

### 5. **重复操作**
- 对所有核心云函数重复以上步骤

## 验证部署

部署完成后，在云函数列表中应该看到所有函数都显示「已部署」状态。然后重新编译小程序，测试各项功能是否正常。
