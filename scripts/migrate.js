import { migrate } from "../server/db/migrate.js";

await migrate();
console.log("Database đã sẵn sàng.");
