export const env = {
  apiBaseUrl: (
    process.env.NEXT_PUBLIC_API_URL ?? 'https://repz-gym-api-uzb9.onrender.com/api'
  ).replace(/\/+$/, ''),
} as const;
