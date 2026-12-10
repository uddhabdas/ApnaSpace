import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
  vus: 10,
  duration: '30s',
  thresholds: {
    http_req_failed: ['rate<0.01'],
    http_req_duration: ['p(95)<500'],
  },
};

const base = __ENV.API_URL || 'http://localhost:4000';

export default function loadHealth() {
  const res = http.get(`${base}/health`);
  check(res, { 'status is 200': (r) => r.status === 200 });
  sleep(0.2);
}