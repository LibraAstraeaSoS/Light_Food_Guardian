const cloud = require('wx-server-sdk');
const https = require('https');
const crypto = require('crypto');

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
});

const db = cloud.database();

function generateSignature(secretId, secretKey, timestamp) {
  const signStr = `POSTimage干饭识别.api.qcloud.com/v2/index.php?Action=DishDetect&nonce=Math.random()&secretId=${secretId}&timestamp=${timestamp}`;
  const hmac = crypto.createHmac('sha1', secretKey);
  hmac.update(signStr);
  return hmac.digest('base64');
}

function callTencentDishAPI(imageBuffer, secretId, secretKey) {
  return new Promise((resolve, reject) => {
    const timestamp = Math.floor(Date.now() / 1000);
    const nonce = Math.floor(Math.random() * 1000000);

    const auth = generateSignature(secretId, secretKey, timestamp);

    const options = {
      hostname: 'image.api.qcloud.com',
      port: 443,
      path: '/v2/index.php',
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Authorization': auth
      }
    };

    const req = https.request(options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          resolve(JSON.parse(data));
        } catch (e) {
          reject(e);
        }
      });
    });

    req.on('error', reject);

    const params = {
      Action: 'DishDetect',
      nonce: nonce,
      secretId: secretId,
      timestamp: timestamp,
      image: imageBuffer.toString('base64')
    };

    const body = Object.keys(params).map(key => `${key}=${encodeURIComponent(params[key])}`).join('&');
    req.write(body);
    req.end();
  });
}

async function searchFoodFromLocal(name) {
  try {
    const result = await db.collection('foods')
      .where({
        name: db.RegExp({
          regexp: name,
          options: 'i'
        })
      })
      .limit(5)
      .get();

    return result.data;
  } catch (err) {
    return [];
  }
}

async function searchFoodFromMog(foodName, secretKey) {
  return new Promise((resolve) => {
    resolve([]);
  });
}

exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext();
  const { imageUrl } = event;

  if (!imageUrl) {
    return {
      success: false,
      error: '缺少图片路径'
    };
  }

  try {
    const downloadResult = await cloud.downloadFile({
      fileID: imageUrl
    });

    const secretId = process.env.TENCENT_SECRET_ID;
    const secretKey = process.env.TENCENT_SECRET_KEY;

    if (!secretId || !secretKey) {
      return {
        success: false,
        error: '腾讯云API密钥未配置'
      };
    }

    const dishResult = await callTencentDishAPI(downloadResult.fileContent, secretId, secretKey);

    if (dishResult.Response && dishResult.Response.Dishes && dishResult.Response.Dishes.length > 0) {
      const topDish = dishResult.Response.Dishes[0];

      if (topDish.Confidence < 80) {
        return {
          success: false,
          error: '识别置信度不足，请尝试重新拍照或手动搜索'
        };
      }

      const foodName = topDish.Name;
      const localFoods = await searchFoodFromLocal(foodName);

      if (localFoods.length > 0) {
        return {
          success: true,
          foodName: foodName,
          confidence: topDish.Confidence,
          foods: localFoods
        };
      }

      return {
        success: true,
        foodName: foodName,
        confidence: topDish.Confidence,
        foods: []
      };
    }

    return {
      success: false,
      error: '未能识别出食物，请尝试重新拍照或手动搜索'
    };
  } catch (err) {
    console.error('recognizeFood error:', err);
    return {
      success: false,
      error: '识别服务暂时不可用，请稍后重试或手动搜索'
    };
  }
};