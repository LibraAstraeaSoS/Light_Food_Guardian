const cloud = require('wx-server-sdk');

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
});

const db = cloud.database();

exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext();
  const { groupName, goal, isPublic } = event;

  if (!groupName || groupName.trim().length === 0) {
    return {
      success: false,
      error: '请输入小组名称'
    };
  }

  try {
    const inviteCode = generateInviteCode();

    const result = await db.collection('groups').add({
      data: {
        name: groupName,
        goal: goal || '',
        isPublic: isPublic !== false,
        inviteCode: inviteCode,
        creatorId: wxContext.OPENID,
        createdAt: db.serverDate(),
        members: [{
          openId: wxContext.OPENID,
          role: 'creator',
          joinedAt: db.serverDate()
        }]
      }
    });

    return {
      success: true,
      groupId: result._id,
      inviteCode: inviteCode
    };
  } catch (err) {
    return {
      success: false,
      error: err.message
    };
  }
};

function generateInviteCode() {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}