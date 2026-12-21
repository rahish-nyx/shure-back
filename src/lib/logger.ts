const lvl = process.env.LOG_LEVEL ?? "info";
const order = { debug: 10, info: 20, warn: 30, error: 40 };
const on = (l: keyof typeof order) => order[l] >= (order[lvl as keyof typeof order] ?? 20);

function emit(l: keyof typeof order, ctx: unknown, msg: string) {
  if (!on(l)) return;
  const line = JSON.stringify({ l, msg, t: new Date().toISOString(), ...(ctx as object) });
  if (l === "error") console.error(line);
  else if (l === "warn") console.warn(line);
  else console.log(line);
}

export const log = {
  debug: (c: unknown, m: string) => emit("debug", c, m),
  info: (c: unknown, m: string) => emit("info", c, m),
  warn: (c: unknown, m: string) => emit("warn", c, m),
  error: (c: unknown, m: string) => emit("error", c, m)
};
