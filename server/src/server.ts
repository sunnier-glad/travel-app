import { app } from "./app.js";
import { config } from "./config.js";

app.listen(config.PORT, "0.0.0.0", () => {
  console.log(`Xintu API listening on http://0.0.0.0:${config.PORT}`);
});
