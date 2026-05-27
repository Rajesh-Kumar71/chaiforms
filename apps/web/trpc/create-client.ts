import { httpBatchLink } from "@trpc/client";

// read the API URL from env, fall back to localhost for local dev
const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

// reads the access token from localStorage
// returns null if not found or if running on the server
function getAccessToken(): string | null {
  if (typeof window === "undefined") return null;

  try {
    return localStorage.getItem("cf_access_token");
  } catch {
    return null;
  }
}

interface Options {
  enableStreaming?: boolean;
}

export const createTRPCHttpBatchClientClient = (_opts?: Options) => {
  return httpBatchLink({
    url: `${API_URL}/trpc`,

    // attach the JWT token to every request if user is logged in
    headers() {
      const token = getAccessToken();

      if (!token) return {};

      return {
        Authorization: `Bearer ${token}`,
      };
    },
  });
};