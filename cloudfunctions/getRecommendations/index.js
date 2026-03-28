const cloud = require('wx-server-sdk');

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
});

const db = cloud.database();

exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext();
  const { remainingBudget, timeSlot } = event;

  const calorieRanges = {
    'breakfast': { min: 300, max: 400 },
    'lunch': { min: 400, max: 600 },
    'dinner': { min: 300, max: 500 },
    'snack': { min: 100, max: 200 }
  };

  const range = calorieRanges[timeSlot] || calorieRanges.snack;

  try {
    const userHistory = await db.collection('meal_records')
      .where({ _openid: wxContext.OPENID })
      .field({ foodName: true })
      .limit(50)
      .get();

    const favoriteFoods = {};
    userHistory.data.forEach(record => {
      const name = record.foodName;
      favoriteFoods[name] = (favoriteFoods[name] || 0) + 1;
    });

    const sortedFavorites = Object.entries(favoriteFoods)
      .sort((a, b) => b[1] - a[1])
      .map(([name]) => name);

    const allFoods = await db.collection('foods')
      .where({
        caloriesPerHundred: db.command.lte(remainingBudget)
      })
      .limit(100)
      .get();

    if (allFoods.data.length === 0) {
      return {
        success: true,
        recommendations: [],
        message: '剩余预算不足'
      };
    }

    const recommendations = [];
    const usedFoods = new Set();

    for (let i = 0; i < 3; i++) {
      let currentCalories = 0;
      let combo = [];
      let attempts = 0;

      while (currentCalories < range.min && attempts < 20) {
        const randomIndex = Math.floor(Math.random() * allFoods.data.length);
        const food = allFoods.data[randomIndex];

        const foodCalories = Math.round((food.caloriesPerHundred || 100) * (food.defaultWeight || 100) / 100);

        if (currentCalories + foodCalories <= remainingBudget &&
            currentCalories + foodCalories <= range.max) {
          combo.push({
            name: food.name,
            weight: food.defaultWeight || 100,
            unit: food.defaultUnit || 'g',
            calories: foodCalories
          });
          currentCalories += foodCalories;
        }
        attempts++;
      }

      if (combo.length > 0) {
        recommendations.push({
          timeSlot: timeSlot,
          items: combo,
          totalCalories: currentCalories,
          budgetPercent: Math.round((currentCalories / remainingBudget) * 100)
        });
      }
    }

    return {
      success: true,
      recommendations: recommendations,
      remainingBudget: remainingBudget,
      suggestedRange: range
    };
  } catch (err) {
    return {
      success: false,
      error: err.message
    };
  }
};