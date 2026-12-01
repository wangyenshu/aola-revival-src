// 水帘洞's 小鱼儿 (scene/waterhole LittleFish): 54e_3 asks whether today's fight is still to be had,
// 54e_4 takes it; once a day.
import assert from "node:assert/strict";
import { test } from "node:test";
import { amf3Encode } from "../src/core/amf3.ts";
import { concat } from "../src/core/bytes.ts";
import { FrameSplitter } from "../src/core/framing.ts";
import { MemoryStore } from "../src/core/store.ts";
import { createGameHost } from "../src/game/sfs2013/host.ts";
import { EXT_NAMES, Reader, Up, clientPayload, encodeClientFrame, nextPacketNum } from "../src/game/sfs2013/protocol.ts";
import { SFS2013_FRAMING } from "../src/game/sfs2013/server.ts";

const tick = (ms = 15) => new Promise((r) => setTimeout(r, ms));
const EXT = (name: string) => Number(Object.entries(EXT_NAMES).find(([, n]) => n === name)![0]);

test("54e_3 / 54e_4: 小鱼儿's fight once a day", async () => {
  const host = createGameHost({ store: new MemoryStore(), loadJson: async () => undefined, dev: true });
  const out: Uint8Array[] = [];
  const s = host.attach({ remote: "t", send: (b) => out.push(b), close: () => {} });
  let pn = -1;
  const send = (payload: Uint8Array) => s.receive(encodeClientFrame((pn = nextPacketNum(pn)), payload));
  const sp = new FrameSplitter(SFS2013_FRAMING);
  let first = true;
  const got: Record<string, unknown>[] = [];
  const wait = async (cmd: string) => {
    for (let i = 0; i < 300; i++) {
      let all = concat(...out.splice(0));
      if (first && all[0] === 0x3c) all = all.subarray(all.indexOf(0) + 1);
      if (all.length) first = false;
      for (const f of sp.push(all)) {
        const r = new Reader(f);
        r.i32();
        if (r.u8() === 1) got.push(r.amf3() as Record<string, unknown>);
      }
      const k = got.findIndex((o) => o._cmd === cmd);
      if (k >= 0) return got.splice(k, 1)[0];
      await tick(10);
    }
    return undefined;
  };
  const xt = (ext: string, cmd: string, params: Record<string, unknown>) =>
    send(clientPayload(1, Up.XtReq, 1).i16(EXT(ext)).utf(cmd).raw(amf3Encode(params)).body());
  send(clientPayload(0, Up.Login, -1).utf("aola").utf("小奥拉").utf("").body());
  assert.ok(await wait("logOK"));
  xt("PetExtension2", "54e_3", { type: 0 });
  assert.equal((await wait("54e_3"))!.canFight, true, "not yet today");
  xt("PetExtension2", "54e_4", { type: 0 });
  await tick(50);
  xt("PetExtension2", "54e_3", { type: 0 });
  assert.equal((await wait("54e_3"))!.canFight, false, "taken today");
});
