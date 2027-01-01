const { EventEmitter } = require("node:events");
const events = new EventEmitter();
events.setMaxListeners(0);

function notifyLearner(id) {
  events.emit(String(id));
}

function subscribeLearner(id, callback) {
  const key = String(id);
  events.on(key, callback);
  return () => events.off(key, callback);
}

module.exports = { notifyLearner, subscribeLearner };
