// Prints one line per pipeline stage so the order of execution is visible.
// Turn it off with TRACE=false.
const { AsyncLocalStorage } = require('node:async_hooks');

const context = new AsyncLocalStorage();

function trace(stage, detail = '') {
  if (process.env.TRACE === 'false') return;
  const id = context.getStore()?.requestId ?? '-';
  console.log(`[pipeline] [${id.slice(0, 8)}] ${stage}${detail ? ' - ' + detail : ''}`);
}

module.exports = { context, trace };
