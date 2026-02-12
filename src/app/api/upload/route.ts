import fs from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { saveUpload } from "@/lib/catalog";
import { isAuthenticated } from "@/lib/auth";
import { getSupabaseAdmin, hasSupabaseConfig } from "@/lib/cloud";

const MAX_MB = 30;

export async function POST(request: Request) {
  const authed = await isAuthenticated();
  if (!authed) {
    return NextResponse.json({ error: "Unauthorized. Please login." }, { status: 401 });
  }

  const formData = await request.formData();
  const file = formData.get("audio");
  const title = String(formData.get("title") || "").trim();
  const artist = String(formData.get("artist") || "").trim();
  const album = String(formData.get("album") || "Single").trim();

  if (!file || !(file instanceof File)) {
    return NextResponse.json({ error: "audio file is required" }, { status: 400 });
  }
  if (!title || !artist) {
    return NextResponse.json({ error: "title and artist are required" }, { status: 400 });
  }
  if (file.size > MAX_MB * 1024 * 1024) {
    return NextResponse.json({ error: `file too large (max ${MAX_MB}MB)` }, { status: 400 });
  }

  const ext = (file.name.split(".").pop() || "mp3").toLowerCase().replace(/[^a-z0-9]/g, "") || "mp3";
  const filename = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;

  let audioUrl = `/uploads/${filename}`;

  if (hasSupabaseConfig()) {
    const supabase = getSupabaseAdmin();
    const bucket = process.env.SUPABASE_STORAGE_BUCKET as string;
    const filePath = `audio/${filename}`;
    const bytes = Buffer.from(await file.arrayBuffer());

    const { error } = await supabase.storage
      .from(bucket)
      .upload(filePath, bytes, { contentType: file.type || "audio/mpeg", upsert: false });

    if (error) {
      return NextResponse.json({ error: `Cloud upload failed: ${error.message}` }, { status: 500 });
    }

    const { data } = supabase.storage.from(bucket).getPublicUrl(filePath);
    audioUrl = data.publicUrl;
  } else {
    const uploadDir = path.join(process.cwd(), "public", "uploads");
    await fs.mkdir(uploadDir, { recursive: true });
    const bytes = await file.arrayBuffer();
    await fs.writeFile(path.join(uploadDir, filename), Buffer.from(bytes));
  }

  const song = await saveUpload({ title, artist, album, audioUrl });
  return NextResponse.json({ ok: true, song });
}
