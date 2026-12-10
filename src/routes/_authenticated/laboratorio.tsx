import { createFileRoute, redirect } from "@tanstack/react-router";

// The Argument Lab section was removed; old links go to the app home.
export const Route = createFileRoute("/_authenticated/laboratorio")({
  beforeLoad: () => {
    throw redirect({ to: "/", statusCode: 301 });
  },
});
