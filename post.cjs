"use strict";
// Only a cancelled or failed main step should have live tokens left.
if (process.env.STATE_installation_tokens) {
  require("./main.cjs")(true).catch(() => {
    console.warn("::warning::BrewPR could not finish token cleanup");
  });
}
