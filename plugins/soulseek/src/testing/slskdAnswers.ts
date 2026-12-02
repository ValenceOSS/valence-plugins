type Answer = { status: number; text: string };

type Asked = { method: string; url: string; body: string | undefined };

/**
 * A slskd that answers as the test says, by method and path, and remembers what it was asked.
 *
 * @param routes - Each `METHOD /path` and its answer, the path under `/api/v0`.
 * @returns The answers for the host, and what was asked.
 */
const slskdAnswers = (routes: Record<string, Answer | (() => Answer)>) => {
  const asked: Asked[] = [];

  return {
    asked,
    answers: (url: string, init: { method?: string; body?: string }): Answer => {
      const method = init.method ?? 'GET';
      const path = url.replace(/^https?:\/\/[^/]+\/api\/v0/u, '');

      asked.push({ method, url, body: init.body });

      const route = routes[`${method} ${path}`];

      if (route === undefined) {
        return { status: 404, text: '' };
      }

      return typeof route === 'function' ? route() : route;
    },
  };
};

const json = (status: number, value: unknown): Answer => ({ status, text: JSON.stringify(value) });

export { json, slskdAnswers };
