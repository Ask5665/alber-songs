import { NextResponse } from "next/server";
import { getCatalog } from "@/lib/catalog";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q") ?? "";
  const songs = await getCatalog(q);
  return NextResponse.json({ songs });
}
