const { USER_REGISTERED } = require("../eventBus");

function subscribeToRegistrations(eventBus, logger = console.log) {
  eventBus.subscribe(USER_REGISTERED, ({ registeredAt }) => {
    logger(`Logging: New user signed up at ${registeredAt}`);
  });
}

module.exports = { subscribeToRegistrations };
