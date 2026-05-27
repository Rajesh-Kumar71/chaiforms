import Cookies from "js-cookie";

// keys used to store data in the browser
const ACCESS_TOKEN_KEY = "cf_access_token";
const REFRESH_TOKEN_KEY = "cf_refresh_token";
const USER_KEY = "cf_user";

// shape of the logged in user we store locally
export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
}

// save tokens and user info after login or register
export function setAuth(data: {
  accessToken: string;
  refreshToken: string;
  user: AuthUser;
}) {
  // access token in localStorage - read by the tRPC client on every request
  localStorage.setItem(ACCESS_TOKEN_KEY, data.accessToken);

  // refresh token in a cookie - lasts 30 days
  // httpOnly would be more secure but we need JS access for refresh calls
  Cookies.set(REFRESH_TOKEN_KEY, data.refreshToken, { expires: 30 });

  // store user info so we can show their name without an API call
  localStorage.setItem(USER_KEY, JSON.stringify(data.user));
}

// read the stored user - returns null if not logged in
export function getUser(): AuthUser | null {
  // can't access localStorage on the server
  if (typeof window === "undefined") return null;

  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? (JSON.parse(raw) as AuthUser) : null;
  } catch {
    return null;
  }
}

// read the access token
export function getAccessToken(): string | null {
  if (typeof window === "undefined") return null;

  try {
    return localStorage.getItem(ACCESS_TOKEN_KEY);
  } catch {
    return null;
  }
}

// read the refresh token
export function getRefreshToken(): string | null {
  return Cookies.get(REFRESH_TOKEN_KEY) ?? null;
}

// check if someone is logged in
export function isLoggedIn(): boolean {
  return !!getAccessToken();
}

// wipe everything on logout
export function clearAuth() {
  localStorage.removeItem(ACCESS_TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
  Cookies.remove(REFRESH_TOKEN_KEY);
}