import { createFileRoute, redirect } from "@tanstack/react-router";
// Editorial section removed; old links go to the app home.
export const Route = createFileRoute("/editorial/")({ beforeLoad: () => { throw redirect({ to: "/", statusCode: 301 }); } });
