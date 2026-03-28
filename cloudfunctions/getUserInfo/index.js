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

  try {
    // 查询用户信息
    const userResult = await db.collection('users').doc(wxContext.OPENID).get();
    
    return {
      success: true,
      openId: wxContext.OPENID,
      userInfo: userResult.data || null
    };
  } catch (err) {
    console.error('getUserInfo error:', err);
    return {
      success: false,
      error: err.message,
      openId: wxContext.OPENID,
      userInfo: null
    };
  }
};
