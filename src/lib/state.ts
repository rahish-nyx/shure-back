import { SignJWT, jwtVerify } from "jose";

const enc = () => {
  const s = process.env.STATE_SECRET;
  if (!s) throw new Error("STATE_SECRET missing");
  return new TextEncoder().encode(s);
};

export async function signState(applicationId: string, nonce: string) {
  return new SignJWT({ applicationId, nonce })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("10m")
    .sign(enc());
}

export async function verifyState(token: string) {
  const { payload } = await jwtVerify(token, enc());
  return { applicationId: payload.applicationId as string, nonce: payload.nonce as string };
}
