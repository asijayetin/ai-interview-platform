function shouldRemindEmail(verified, loginCount) {
  return !verified && Number.isInteger(loginCount) && loginCount > 0 && (loginCount - 1) % 5 === 0;
}

async function recordLogin(User, id) {
  const updated = await User.findByIdAndUpdate(id, { $inc: { verificationLoginCount: 1 } },
    { new: true, projection: { verificationLoginCount: 1 } });
  return updated?.verificationLoginCount || 1;
}

module.exports = { shouldRemindEmail, recordLogin };
