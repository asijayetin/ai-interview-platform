const test = require("node:test");
const assert = require("node:assert/strict");
const { deleteAccountData } = require("../deleteAccount");

test("account cleanup is scoped to the owner and deletes the account last", async () => {
  const calls = [];
  const owned = [1, 2].map(n => ({deleteMany: async filter => calls.push([n, filter])}));
  const User = {deleteOne: async filter => calls.push(["user", filter])};
  await deleteAccountData("owner", {owned, User});
  assert.deepEqual(calls, [[1,{userId:"owner"}],[2,{userId:"owner"}],["user",{_id:"owner"}]]);
});
test("a failed cleanup keeps the account available for retry", async () => {
  let deleted = false;
  await assert.rejects(deleteAccountData("owner", {
    owned:[{deleteMany:async()=>{throw Error("database unavailable");}}],
    User:{deleteOne:async()=>{deleted=true;}}
  }));
  assert.equal(deleted,false);
});
