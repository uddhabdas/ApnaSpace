module.exports = async function globalTeardown() {
  if (global.__APNASPACE_PG__) {
    await global.__APNASPACE_PG__.stop();
  }
};
