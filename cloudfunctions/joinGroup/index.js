const cloud = require('wx-server-sdk');

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
});

const db = cloud.database();

exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext();
  const { groupId, inviteCode } = event;

  if (!groupId && !inviteCode) {
    return {
      success: false,
      error: '请提供小组ID或邀请码'
    };
  }

  try {
    let group;

    if (inviteCode) {
      const result = await db.collection('groups')
        .where({ inviteCode: inviteCode.toUpperCase() })
        .get();

      if (result.data.length === 0) {
        return {
          success: false,
          error: '邀请码无效'
        };
      }
      group = result.data[0];
    } else {
      const result = await db.collection('groups').doc(groupId).get();
      group = result.data;
    }

    const isMember = group.members.some(m => m.openId === wxContext.OPENID);

    if (isMember) {
      return {
        success: false,
        error: '您已经是小组成员'
      };
    }

    await db.collection('groups').doc(group._id).update({
      data: {
        members: db.push([{
          openId: wxContext.OPENID,
          role: 'member',
          joinedAt: db.serverDate()
        }])
      }
    });

    return {
      success: true,
      groupId: group._id,
      groupName: group.name
    };
  } catch (err) {
    return {
      success: false,
      error: err.message
    };
  }
};