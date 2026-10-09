// Talking to hueloop.app (functions/api/canva): who is asking comes from Canva's user token, so
// the free allowance works without an account; a linked Hueloop account (Canva's sign-in window,
// Hueloop as the provider) brings Pro.
import type { Oauth } from "@canva/user";
import { auth } from "@canva/user";

export type Usage = {
  day: number;
  month: number;
  dayLimit: number;
  monthLimit: number;
};
export type Account = { email: string; pro: boolean };
export type Me = { pro: boolean; account: Account | null; usage: Usage };
export type Ticket = { pro: boolean; usage?: Usage };

/** The free allowance is used up for today or this month. */
export class LimitError extends Error {
  constructor(
    readonly reason: "day" | "month",
    readonly usage?: Usage,
  ) {
    super(reason);
  }
}
/** Hueloop could not be reached, or said no. */
export class ServerError extends Error {}

/** The auth provider's name in the Developer Portal (Inside Canva → Auth providers). */
export const PROVIDER = "hueloop";
const SCOPE = new Set(["account"]);
type Client = Oauth;

// Canva's sign-in for the "hueloop" provider; apps set up before named providers use the
// unnamed one, so that is tried when the named one isn't known.
let named: Client | null = null;
let plain: Client | null = null;
const namedClient = () =>
  (named ||= auth.initOauth({ type: "single_account", provider: PROVIDER }));
const plainClient = () => (plain ||= auth.initOauth());
let active: "named" | "plain" = "named";
const client = () => (active === "named" ? namedClient() : plainClient());

const errorCode = (e: unknown) => {
  const err = e as { oauthCode?: string; code?: string };
  return String(err?.oauthCode || err?.code || "");
};
/** The named provider doesn't exist in this app's settings: use the unnamed one. */
const unknownProvider = (e: unknown) =>
  [
    "bad_request",
    "not_found",
    "failed_precondition",
    "invalid_request",
  ].includes(errorCode(e));

/** The linked Hueloop account's token, or null (Canva keeps it fresh). */
async function linkedToken() {
  try {
    return (await client().getAccessToken({ scope: SCOPE }))?.token ?? null;
  } catch (e) {
    if (active === "named" && unknownProvider(e)) {
      active = "plain";
      return linkedToken();
    }
    return null;
  }
}

async function call<T>(
  route: string,
  method: "GET" | "POST" = "GET",
): Promise<T & { ok: boolean }> {
  const headers: Record<string, string> = {
    Authorization: `Bearer ${await auth.getCanvaUserToken()}`,
  };
  const linked = await linkedToken();
  if (linked) headers["X-Hueloop-Session"] = linked;
  if (method === "POST") headers["Content-Type"] = "application/json";
  let res: Response;
  try {
    res = await fetch(`${HUELOOP_HOST}/api/canva/${route}`, {
      method,
      headers,
      body: method === "POST" ? "{}" : undefined,
    });
  } catch {
    throw new ServerError("offline");
  }
  const data = await res.json().catch(() => null);
  if (!res.ok || !data) throw new ServerError(String(res.status));
  return data;
}

export async function me(): Promise<Me> {
  const d = await call<Me>("me");
  return { pro: !!d.pro, account: d.account || null, usage: d.usage };
}

/** Count one free background (or pass straight through with Pro). */
export async function reserve(): Promise<Ticket> {
  const d = await call<{
    pro?: boolean;
    reason?: "day" | "month";
    usage?: Usage;
  }>("export", "POST");
  if (!d.ok)
    throw new LimitError(d.reason === "month" ? "month" : "day", d.usage);
  return { pro: !!d.pro, usage: d.usage };
}

/** A background that couldn't be added gives its count back. */
export async function release(): Promise<Usage | null> {
  try {
    const d = await call<{ usage?: Usage }>("export-release", "POST");
    return d.usage || null;
  } catch {
    return null;
  }
}

/** Canva's sign-in window, with Hueloop's connect page in it. True when an account was linked. */
export async function link(): Promise<boolean> {
  try {
    const r = await client().requestAuthorization({ scope: SCOPE });
    return r.status === "completed";
  } catch (e) {
    if (active === "named" && unknownProvider(e)) {
      active = "plain";
      return link();
    }
    throw e;
  }
}

export async function unlink() {
  await client().deauthorize();
}
