const { EventEmitter } = require("node:events");

const USER_REGISTERED = "user.registered";

function createEventBus() {
  const emitter = new EventEmitter();

  return {
    publish(eventName, payload) {
      setImmediate(() => emitter.emit(eventName, payload));
    },
    subscribe(eventName, handler) {
      emitter.on(eventName, handler);
    },
  };
}

module.exports = { USER_REGISTERED, createEventBus };
