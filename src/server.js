import { createApp } from './app.js';

const port = Number(process.env.PORT || 8321);
const app = createApp();

app.listen(port, '0.0.0.0', () => {
  console.log(`newapi-monitor listening on ${port}`);
});
