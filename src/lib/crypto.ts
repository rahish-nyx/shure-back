import crypto from "node:crypto";

function key() {
  const raw = process.env.TOKEN_ENC_KEY;
  if (!raw || raw.length !== 64) throw new Error("TOKEN_ENC_KEY must be 64 hex chars");
  return Buffer.from(raw, "hex");
}

export function encrypt(plain: string) {
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv("aes-256-gcm", key(), iv);
  const enc = Buffer.concat([c.update(plain, "utf8"), c.final()]);
  return [iv.toString("base64"), enc.toString("base64"), c.getAuthTag().toString("base64")].join(".");
}

export function decrypt(blob: string) {
  const [iv, data, tag] = blob.split(".").map((s) => Buffer.from(s, "base64"));
  const d = crypto.createDecipheriv("aes-256-gcm", key(), iv);
  d.setAuthTag(tag);
  return Buffer.concat([d.update(data), d.final()]).toString("utf8");
}
