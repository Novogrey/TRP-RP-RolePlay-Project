(function () {
  'use strict';
  const url = new URL(window.TRP_RELAY_API_URL || 'https://trp-rp-api.trprpofficial.workers.dev/api');
  url.searchParams.set('action', 'donators');
  window.TRP_DONATORS_API_URL = url.href;
}());
