const cloud = require('wx-server-sdk');

// 直接使用具体的云环境 ID
cloud.init({
  env: 'cloud1-1gzvsf61c75cb0c9'
});

exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext();
  
  return {
    success: true,
    openId: wxContext.OPENID,
    appid: wxContext.APPID,
    unionid: wxContext.UNIONID
  };
};
