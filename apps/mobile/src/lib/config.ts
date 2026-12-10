export const config = {
  apiUrl: import.meta.env.VITE_API_URL?.replace(/\/$/, '') || 'http://localhost:4000',
  tenantHost: import.meta.env.VITE_TENANT_HOST || 'demo-a.localhost',
  tenantId: import.meta.env.VITE_TENANT_ID || '',
};