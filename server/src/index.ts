import { env } from './config/env.js';
import { createApp } from './app.js';
import { seedDatabase } from './db/seed.js';

async function start() {
  try {
    await seedDatabase();
    const app = createApp();
    app.listen(env.port, () => {
      console.log(`Brindhavanam Hotel & Resort API running on http://localhost:${env.port}`);
    });
  } catch (err) {
    console.error('Failed to start Brindhavanam server:', err);
    process.exit(1);
  }
}

start();
