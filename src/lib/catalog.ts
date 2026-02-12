import fs from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { mockSongs } from "@/lib/mockData";
import { Song } from "@/lib/types";
import { getSupabaseAdmin, hasSupabaseConfig } from "@/lib/cloud";

const dataDir = path.join(process.cwd(), "data");
const songsFile = path.join(dataDir, "songs.json");

async function ensureStore() {
  await fs.mkdir(dataDir, { recursive: true });
  try {
    await fs.access(songsFile);
  } catch {
    await fs.writeFile(songsFile, "[]", "utf8");
  }
}

async function readUploads(): Promise<Song[]> {
  await ensureStore();
  const raw = await fs.readFile(songsFile, "utf8");
  const parsed = JSON.parse(raw) as Song[];
  return parsed.map((s) => ({ ...s, source: "upload" }));
}

async function writeUploads(songs: Song[]) {
  await ensureStore();
  await fs.writeFile(songsFile, JSON.stringify(songs, null, 2), "utf8");
}

async function getCloudUploads(query: string): Promise<Song[]> {
  const supabase = getSupabaseAdmin();
  const q = query.toLowerCase().trim();
  const { data, error } = await supabase
    .from("songs")
    .select("id,title,artist,album,audio_url,cover_url,duration")
    .order("created_at", { ascending: false })
    .limit(500);

  if (error) throw error;

  const rows = (data ?? []) as Array<{
    id: string;
    title: string;
    artist: string;
    album: string | null;
    audio_url: string;
    cover_url: string | null;
    duration: string | null;
  }>;

  return rows
    .map((r) => ({
      id: r.id,
      title: r.title,
      artist: r.artist,
      album: r.album ?? "Single",
      audioUrl: r.audio_url,
      cover: r.cover_url ?? `https://picsum.photos/seed/${r.id}/300/300`,
      duration: r.duration ?? "--:--",
      source: "upload" as const,
    }))
    .filter((song) => {
      if (!q) return true;
      return (
        song.title.toLowerCase().includes(q) ||
        song.artist.toLowerCase().includes(q) ||
        song.album.toLowerCase().includes(q)
      );
    });
}

export async function getCatalog(query = ""): Promise<Song[]> {
  const q = query.toLowerCase().trim();

  let uploads: Song[] = [];
  try {
    uploads = hasSupabaseConfig() ? await getCloudUploads(q) : await readUploads();
  } catch {
    uploads = await readUploads();
  }

  const all = [
    ...uploads,
    ...mockSongs.map((s) => ({ ...s, source: "seed" as const })),
  ];

  if (!q) return all;
  return all.filter(
    (song) =>
      song.title.toLowerCase().includes(q) ||
      song.artist.toLowerCase().includes(q) ||
      song.album.toLowerCase().includes(q),
  );
}

export async function saveUpload(input: {
  title: string;
  artist: string;
  album: string;
  audioUrl: string;
}) {
  if (hasSupabaseConfig()) {
    const supabase = getSupabaseAdmin();
    const id = randomUUID();
    const row = {
      id,
      title: input.title,
      artist: input.artist,
      album: input.album,
      audio_url: input.audioUrl,
      cover_url: `https://picsum.photos/seed/${encodeURIComponent(input.title)}/300/300`,
      duration: "--:--",
    };

    const { error } = await supabase.from("songs").insert(row);
    if (error) throw error;

    return {
      id,
      title: input.title,
      artist: input.artist,
      album: input.album,
      audioUrl: input.audioUrl,
      cover: row.cover_url,
      duration: "--:--",
      source: "upload" as const,
    };
  }

  const uploads = await readUploads();
  const song: Song = {
    id: randomUUID(),
    title: input.title,
    artist: input.artist,
    album: input.album,
    audioUrl: input.audioUrl,
    cover: `https://picsum.photos/seed/${encodeURIComponent(input.title)}/300/300`,
    duration: "--:--",
    source: "upload",
  };

  uploads.unshift(song);
  await writeUploads(uploads);
  return song;
}
