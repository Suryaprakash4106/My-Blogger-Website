require('dotenv').config();
const app = require('./src/app');

const port = Number(process.env.PORT) || 3000;
app.ready.then(() => app.listen(port, () => console.log(`NEXUS is running on http://localhost:${port}`)))
  .catch(() => process.exit(1));
