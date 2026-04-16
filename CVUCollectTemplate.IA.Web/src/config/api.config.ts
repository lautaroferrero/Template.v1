export const ApiConfig = {
  baseUrl: import.meta.env.VITE_API_URL as string,
  timeout: 10_000,
} as const;
