export const rupee = (n: number) => "₹" + Math.round(n).toLocaleString("en-IN");

export const errMsg = (e: unknown) => {
  const m = e instanceof Error ? e.message : String(e);
  // Convex wraps server errors: "... Uncaught Error: <msg> at handler ..."
  return m.match(/Uncaught Error: (.+?)(\n|\s+at |$)/)?.[1] ?? m;
};
