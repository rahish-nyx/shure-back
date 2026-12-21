import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";

const secret = process.env.AUTH_SECRET;
if (!secret && process.env.NODE_ENV === "production") throw new Error("AUTH_SECRET is required in production");

export const { handlers, auth, signIn, signOut } = NextAuth({
  secret: secret ?? "dev-only-secret",
  trustHost: true,
  providers: [
    Credentials({
      credentials: { email: {}, password: {} },
      authorize: async (c) => {
        const email = String(c?.email ?? "");
        const pw = String(c?.password ?? "");
        const adminEmail = process.env.ADMIN_EMAIL;
        if (!adminEmail || email !== adminEmail) return null;
        const hash = process.env.ADMIN_PASSWORD_HASH;
        if (!hash) return null;
        if (!(await bcrypt.compare(pw, hash))) return null;
        return { id: "admin", email, name: "Operator" };
      }
    })
  ],
  pages: { signIn: "/admin/login" },
  session: { strategy: "jwt", maxAge: 60 * 60 * 12 }
});

export async function requireAdmin() {
  const s = await auth();
  if (!s) throw new Response("unauthorized", { status: 401 });
  return s;
}
