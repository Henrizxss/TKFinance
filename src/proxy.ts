import { auth } from "@/auth";

export default auth((request) => {
  if (request.nextUrl.pathname.startsWith("/dashboard") && !request.auth) {
    return Response.redirect(new URL("/login", request.nextUrl));
  }
});

export const config = {
  matcher: ["/dashboard/:path*", "/api/private/:path*"],
};
