export const SecurityConfig = {
  jwt: {
    accessTokenKey: 'access_token',
    refreshTokenKey: 'refresh_token',
    bufferMinutes: 5,
  },
  securityHeaders: {
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'X-XSS-Protection': '1; mode=block',
  },
} as const;
