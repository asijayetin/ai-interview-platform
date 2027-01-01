const test = require("node:test");
const assert = require("node:assert/strict");
const { notifyLearner, subscribeLearner } = require("./learnerUpdates");

test("learner access updates reach only that learner and unsubscribe cleanly", () => {
  let first = 0;
  let second = 0;
  const stopFirst = subscribeLearner("first", () => first++);
  const stopSecond = subscribeLearner("second", () => second++);
  notifyLearner("first");
  assert.equal(first, 1);
  assert.equal(second, 0);
  stopFirst();
  notifyLearner("first");
  notifyLearner("second");
  assert.equal(first, 1);
  assert.equal(second, 1);
  stopSecond();
});
