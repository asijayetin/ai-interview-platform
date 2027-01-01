const test = require("node:test");
const assert = require("node:assert/strict");
const { shouldRemindEmail, recordLogin } = require("../verificationReminders");

test("unverified users get reminders on logins 1, 6, 11 and 16 only", () => {
  assert.deepEqual(Array.from({length: 16}, (_, i) => i + 1).filter(n => shouldRemindEmail(false, n)), [1, 6, 11, 16]);
  assert.equal(shouldRemindEmail(true, 6), false);
  assert.equal(shouldRemindEmail(false, 0), false);
});
test("login counts are incremented atomically", async () => {
  const userModel = { async findByIdAndUpdate(id, update) {
    assert.equal(id, "abc"); assert.equal(update.$inc.verificationLoginCount, 1);
    return { verificationLoginCount: 6 };
  }};
  assert.equal(await recordLogin(userModel, "abc"), 6);
});
