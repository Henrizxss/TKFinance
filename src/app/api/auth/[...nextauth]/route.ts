import { NextResponse, type NextRequest } from "next/server";
import { handlers } from "@/auth";

export async function GET(request: NextRequest) {
  if (request.nextUrl.pathname.endsWith("/callback/credentials")) {
    return NextResponse.redirect(new URL("/login?error=method", request.url));
  }
  return handlers.GET(request);
}

export const POST = handlers.POST;
