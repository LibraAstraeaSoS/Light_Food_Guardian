const cloud = require('wx-server-sdk');

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
});

const db = cloud.database();

exports.main = async (event, context) => {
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
    const today = new Date();
    const weekStart = new Date(today);
    weekStart.setDate(today.getDate() - 7);
    weekStart.setHours(0, 0, 0, 0);

    const leaderboard = [];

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

      leaderboard.push({
        openId: member.openId,
        nickname: userResult.data?.nickname || '用户',
        avatar: userResult.data?.avatar || '',
        checkInDays: daysWithRecords,
        role: member.role
      });
    }

    leaderboard.sort((a, b) => b.checkInDays - a.checkInDays);

    return {
      success: true,
      leaderboard: leaderboard,
      totalMembers: group.members.length,
      weekStartDate: weekStart.toISOString().split('T')[0],
      weekEndDate: today.toISOString().split('T')[0]
    };
  } catch (err) {
    return {
      success: false,
      error: err.message
    };
  }
};