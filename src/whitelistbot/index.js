import { bootstrap } from './bootstrap/bootstrap.js';
import { attachGlobalErrorHandlers } from './bootstrap/errorHandling.js';

attachGlobalErrorHandlers();

bootstrap().catch((error) => {
  console.error('[bootstrap:fatal]', error);
  process.exit(1);
});
