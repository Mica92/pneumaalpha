import { createFileRoute, redirect } from "@tanstack/react-router";
// Ideas now live inside Explorar ideas.
export const Route = createFileRoute("/_authenticated/ideas/")({ beforeLoad: () => { throw redirect({ to: "/explorar", hash: "ideas", statusCode: 301 }); } });
