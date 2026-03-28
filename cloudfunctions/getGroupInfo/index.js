const cloud = require('wx-server-sdk');

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
});

const db = cloud.database();

exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext();
  const { groupId } = event;

  if (!groupId) {
    return {
      success: false,
      error: '请提供小组ID'
    };
  }

  try {
    const groupResult = await db.collection('groups').doc(groupId).get();

    if (!groupResult.data) {
      return {
        success: false,
        error: '小组不存在'
      };
    }

    const group = groupResult.data;
    const isMember = group.members.some(m => m.openId === wxContext.OPENID);

    if (!isMember && !group.isPublic) {
      return {
        success: false,
        error: '您不是小组成员，无法查看小组信息'
      };
    }

    const today = new Date();
    const weekStart = new Date(today);
    weekStart.setDate(today.getDate() - 7);
    weekStart.setHours(0, 0, 0, 0);

    const memberStats = [];

    for (const member of group.members) {
      const records = await db.collection('meal_records')
        .where({
          _openid: member.openId,
          date: db.command.gte(weekStart)
        })
        .get();

      const daysWithRecords = new Set(
        records.data.map(r => r.date.toISOString().split('T')[0])
      ).size;

      const userResult = await db.collection('users').doc(member.openId).get();

      memberStats.push({
        openId: member.openId,
        nickname: userResult.data?.nickname || '用户',
        avatar: userResult.data?.avatar || '',
        role: member.role,
        checkInDays: daysWithRecords
      });
    }

    memberStats.sort((a, b) => b.checkInDays - a.checkInDays);

    return {
      success: true,
      group: {
        id: group._id,
        name: group.name,
        goal: group.goal,
        isPublic: group.isPublic,
        inviteCode: group.inviteCode,
        createdAt: group.createdAt,
        memberCount: group.members.length,
        members: memberStats,
        isCreator: group.creatorId === wxContext.OPENID
      }
    };
  } catch (err) {
    return {
      success: false,
      error: err.message
    };
  }
};