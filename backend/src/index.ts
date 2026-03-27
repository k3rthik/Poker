import { buildServer } from "./server.js";

const { httpServer } = buildServer();
const port = Number(process.env.PORT ?? 4000);

httpServer.listen(port, () => {
  console.log(`Poker backend listening on port ${port}`);
});

