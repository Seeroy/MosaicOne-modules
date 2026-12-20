/** runs the jobs of one owner one after another, those of different owners side by side */
export function createTurns() {
  const last = new Map<string, Promise<unknown>>();
  return <Result>(userId: string, job: () => Promise<Result>): Promise<Result> => {
    const next = (last.get(userId) ?? Promise.resolve()).then(job, job);
    last.set(
      userId,
      next.catch(() => undefined),
    );
    return next;
  };
}
