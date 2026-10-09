// Talking to hueloop.app (functions/api/canva): who is asking comes from Canva's user token, so
// the free allowance works without an account; a linked Hueloop account (Canva's sign-in window,
// Hueloop as the provider) brings Pro.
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

const SCOPE = new Set(["account"]);
const oauth = auth.initOauth();

/** The linked Hueloop account's token, or null (Canva keeps it fresh). */
async function linkedToken() {
  try {
    return (await oauth.getAccessToken({ scope: SCOPE }))?.token ?? null;
  } catch {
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
export async function link() {
  const r = await oauth.requestAuthorization({ scope: SCOPE });
  return r.status === "completed";
}

export async function unlink() {
  await oauth.deauthorize();
}
