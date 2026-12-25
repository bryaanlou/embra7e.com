import { NextResponse, type NextRequest } from "next/server";
import { endSession, rejectNonEditor } from "@/lib/editor-auth";

export async function POST(request: NextRequest) {
  const rejected = await rejectNonEditor(request);
  if (rejected) return rejected;
  await endSession();
  return NextResponse.redirect(new URL("/glasspads", request.nextUrl.origin), 303);
}
