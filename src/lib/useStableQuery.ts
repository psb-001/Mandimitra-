import { useRef } from "react";
import { useQuery } from "convex/react";
import { FunctionReference } from "convex/server";

/**
 * Like useQuery, but keeps showing the previous result while new arguments load,
 * so the UI doesn't flash a spinner on every keystroke / tab change.
 */
export function useStableQuery<Q extends FunctionReference<"query">>(query: Q, args: Q["_args"] | "skip"): Q["_returnType"] | undefined {
  const result = useQuery(query, args as any);
  const last = useRef(result);
  if (result !== undefined) last.current = result;
  return result ?? last.current;
}
