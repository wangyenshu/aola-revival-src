// The small JSON API of a shared server (Node: src/node/multi.ts, Cloudflare:
// src/cloudflare/worker.ts), for the page's start screen:
//   GET  /__api/status                       -> {ok, online, name, imports, register}
//   POST /__api/register {name, pass, look}  -> {ok} or {ok: false, error}   (注册: 新建奥拉; look,
//                                              its 形象: game.ts LOOKS)
//   POST /__api/remember {name, pass}        -> {ok, token} or {ok: false, error}   (记住密码: the
//                                              page keeps the token, not the password)
//   POST /__api/forget {name, token}         -> {ok}                         (记住密码 taken off)
//   POST /__api/rename {name, pass, to, now?} -> {ok} or {ok: false, error}   (改名字; now: in the
//                                              game, which ends: the page logs in again)
//   POST /__api/password {name, pass, to}    -> {ok} or {ok: false, error}   (改密码, in the game)
// and for the 工具箱's 存档 (web/saves.js), one 奥拉's save as a file (saves.ts):
//   POST /__api/save/export {name, pass}     -> {ok, save} or {ok: false, error}
//   POST /__api/save/import {name, pass, save, from?}  -> {ok} or {ok: false, error, names?}
//                                              (names: the 奥拉 of a file of several, to choose from)
// A wrong password, or a name the server does not have (the same answer: accounts.ts WRONG), is
// answered a second later (and counts towards the name's lock). An address makes API_BURST requests
// at once, then one every API_REFILL_MS (429, API_TOO_FAST): each may cost a password's hash, and
// changing the name tried does not get round it.

import { API_TOO_FAST, RateBucket, WRONG } from "./accounts.ts";
import type { GameHost } from "./host.ts";
import { SAVE_BODY_MAX } from "./saves.ts";

export interface ApiResult {
  status: number;
  body: Record<string, unknown>;
}

/** A request's body, at most (a rename is a few dozen bytes). */
export const API_BODY_MAX = 4096;

/** The body a request to this path may have, at most (an import carries a save file). */
export const apiBodyMax = (pathname: string) => (pathname === "/__api/save/import" ? SAVE_BODY_MAX : API_BODY_MAX);

/** A wrong password's answer waits this long (one after another, guessing is slow). */
export const WRONG_PASS_DELAY_MS = 1000;
const wrongPass = (error: string | undefined) => error === WRONG;
const ROUTES = ["/__api/register", "/__api/remember", "/__api/forget", "/__api/rename", "/__api/password", "/__api/save/export", "/__api/save/import"];
const later = (ms: number) => new Promise((ok) => setTimeout(ok, ms));

/** A 形象 asked (game.ts LOOKS): a small whole number, else the first. */
const lookOf = (v: unknown) => (typeof v === "number" && Number.isInteger(v) && v >= 0 && v < 16 ? v : 0);

/** The API's requests per address, a bucket for each server. */
const buckets = new WeakMap<GameHost, RateBucket>();

/** addr: the client's address, as its game connection gives it ("ws <ip>": the password lock's). */
export async function handleApi(host: GameHost, pathname: string, method: string, body: string, addr = ""): Promise<ApiResult> {
  if (method === "OPTIONS") return { status: 204, body: {} };
  if (pathname === "/__api/status") return { status: 200, body: { ok: true, online: host.online(), name: "aola-revival", imports: host.imports, register: host.registers } };
  if (method !== "POST" || !ROUTES.includes(pathname)) {
    return { status: 404, body: { ok: false, error: "not found" } };
  }
  let bucket = buckets.get(host);
  if (!bucket) buckets.set(host, (bucket = new RateBucket()));
  if (!bucket.take(addr)) return { status: 429, body: { ok: false, error: API_TOO_FAST } };
  let p: { name?: unknown; pass?: unknown; to?: unknown; save?: unknown; from?: unknown; now?: unknown; look?: unknown };
  try {
    p = JSON.parse(body || "{}");
  } catch {
    p = null as never;
  }
  if (!p || typeof p !== "object") return { status: 400, body: { ok: false, error: "请求不对。" } };
  const name = String(p.name ?? ""), pass = String(p.pass ?? "");
  const refused = async (error: string, extra: Record<string, unknown> = {}): Promise<ApiResult> => {
    if (wrongPass(error)) await later(WRONG_PASS_DELAY_MS);
    return { status: 400, body: { ok: false, error, ...extra } };
  };
  if (pathname === "/__api/register") {
    const error = await host.register(name, pass, addr, lookOf(p.look));
    return error ? refused(error) : { status: 200, body: { ok: true } };
  }
  if (pathname === "/__api/remember") {
    const r = await host.remember(name, pass, addr);
    return r.error || !r.token ? refused(r.error ?? WRONG) : { status: 200, body: { ok: true, token: r.token } };
  }
  if (pathname === "/__api/forget") {
    await host.forget(name, String((p as { token?: unknown }).token ?? ""));
    return { status: 200, body: { ok: true } };
  }
  if (pathname === "/__api/rename") {
    const error = await host.rename(name, String(p.to ?? ""), pass, addr, p.now === true);
    return error ? refused(error) : { status: 200, body: { ok: true } };
  }
  if (pathname === "/__api/password") {
    const error = await host.changePassword(name, pass, String(p.to ?? ""), addr);
    return error ? refused(error) : { status: 200, body: { ok: true } };
  }
  if (pathname === "/__api/save/export") {
    const r = await host.exportSave(name, pass, addr);
    return r.error || !r.save ? refused(r.error ?? "没有导出。") : { status: 200, body: { ok: true, save: r.save } };
  }
  const r = await host.importSave(name, pass, p.save, p.from == null ? undefined : String(p.from), addr);
  return r.error ? refused(r.error, r.names ? { names: r.names } : {}) : { status: 200, body: { ok: true } };
}
