// Remove only records owned by the authenticated account. Delete the user last
// so a failed cleanup can be retried without leaving an inaccessible account.
async function deleteAccountData(userId, models) {
  for (const model of models.owned) await model.deleteMany({ userId });
  return models.User.deleteOne({ _id: userId });
}
module.exports = { deleteAccountData };
