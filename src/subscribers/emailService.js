const { USER_REGISTERED } = require("../eventBus");

function subscribeToRegistrations(eventBus, logger = console.log) {
  eventBus.subscribe(USER_REGISTERED, ({ name, email }) => {
    logger(`Sending Welcome Email to ${name} (${email})`);
  });
}

module.exports = { subscribeToRegistrations };
