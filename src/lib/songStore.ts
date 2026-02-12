import fs from "node:fs/promises";
import path from "node:path";
import { StoredSong } from "@/lib/types";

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

export async function getStoredSongs(): Promise<StoredSong[]> {
  await ensureStore();
  const raw = await fs.readFile(songsFile, "utf8");
  return JSON.parse(raw) as StoredSong[];
}

export async function addStoredSong(song: StoredSong): Promise<void> {
  const songs = await getStoredSongs();
  songs.unshift(song);
  await fs.writeFile(songsFile, JSON.stringify(songs, null, 2), "utf8");
}
