// /auth endpoints: register, login, me.
//
// None of these need special header work - once login succeeds, the
// caller does setApiToken(result.token) (Task 7 wires that up), and
// client.ts attaches the token to every later request automatically.

import { apiRequest } from "./client";

import type {
  AuthResult,
  LoginInput,
  PublicUser,
  RegisterInput,
} from "../types/api";

/** POST /auth/register - creates a user (always role "student") + a session token. */
export function register(input: RegisterInput): Promise<AuthResult> {
  return apiRequest("/auth/register", { method: "POST", body: input });
}

/**
 * POST /auth/login. Wrong email and wrong password fail with the
 * SAME 401 message (the API does that on purpose), so the UI cannot
 * accidentally reveal which emails exist.
 */
export function login(input: LoginInput): Promise<AuthResult> {
  return apiRequest("/auth/login", { method: "POST", body: input });
}

/** GET /auth/me - which user does the stored token belong to? */
export function getMe(): Promise<PublicUser> {
  return apiRequest("/auth/me");
}
