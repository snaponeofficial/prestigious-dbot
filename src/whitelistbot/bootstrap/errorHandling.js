import { logger } from '../logger/index.js';

function summarizeError(error) {
  if (!error) return 'Unknown error';
  if (typeof error === 'string') return error;
  if (error.message) return error.message;
  return JSON.stringify(error);
}

export function attachGlobalErrorHandlers() {
  process.on('unhandledRejection', (reason) => {
    logger.error('unhandledRejection', summarizeError(reason));
  });

  process.on('uncaughtException', (error) => {
    logger.error('uncaughtException', summarizeError(error));
  });

  process.on('warning', (warning) => {
    if (warning.message?.includes('ephemeral')) return; // suppress noisy Discord deprecation warning
    logger.warn('process-warning', warning.message);
  });
}
