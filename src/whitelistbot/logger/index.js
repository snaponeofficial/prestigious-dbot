function write(level, scope, message, meta) {
  const payload = {
    ts: new Date().toISOString(),
    level,
    scope,
    message,
    ...(meta ? { meta } : {})
  };

  const line = JSON.stringify(payload);

  if (level === 'error') {
    console.error(line);
    return;
  }

  console.log(line);
}

export const logger = {
  info(scope, message, meta) {
    write('info', scope, message, meta);
  },
  warn(scope, message, meta) {
    write('warn', scope, message, meta);
  },
  error(scope, message, meta) {
    write('error', scope, message, meta);
  }
};
