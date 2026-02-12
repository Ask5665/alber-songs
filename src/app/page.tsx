"use client";

import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { Song } from "@/lib/types";

const LIKED_KEY = "alber_music_liked";
const RECENT_KEY = "alber_music_recent";

export default function Home() {
  const [songs, setSongs] = useState<Song[]>([]);
  const [activeId, setActiveId] = useState<string>("");
  const [isPlaying, setIsPlaying] = useState(false);
  const [search, setSearch] = useState("");
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState("");
  const [liked, setLiked] = useState<string[]>([]);
  const [recent, setRecent] = useState<string[]>([]);
  const [authed, setAuthed] = useState(false);
  const [authLoading, setAuthLoading] = useState(true);
  const [authError, setAuthError] = useState("");
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const loadSongs = async (q = "") => {
    const res = await fetch(`/api/songs?q=${encodeURIComponent(q)}`);
    const data = await res.json();
    setSongs(data.songs ?? []);
    if (!activeId && data.songs?.length) setActiveId(data.songs[0].id);
  };

  const checkAuth = async () => {
    setAuthLoading(true);
    const res = await fetch("/api/auth/me", { cache: "no-store" });
    const data = await res.json();
    setAuthed(Boolean(data.authenticated));
    setAuthLoading(false);
  };

  useEffect(() => {
    const savedLiked = localStorage.getItem(LIKED_KEY);
    const savedRecent = localStorage.getItem(RECENT_KEY);
    if (savedLiked) setLiked(JSON.parse(savedLiked));
    if (savedRecent) setRecent(JSON.parse(savedRecent));

    loadSongs().catch(() => setMessage("Failed to load songs"));
    checkAuth().catch(() => setAuthLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadSongs(search).catch(() => setMessage("Search failed"));
    }, 220);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => localStorage.setItem(LIKED_KEY, JSON.stringify(liked)), [liked]);
  useEffect(() => localStorage.setItem(RECENT_KEY, JSON.stringify(recent)), [recent]);

  const activeSong = useMemo(() => songs.find((s) => s.id === activeId) ?? songs[0], [songs, activeId]);

  const recommended = useMemo(() => {
    if (!activeSong) return songs.slice(0, 5);
    const byArtist = songs.filter((s) => s.artist === activeSong.artist && s.id !== activeSong.id);
    return byArtist.length >= 3 ? byArtist.slice(0, 5) : songs.filter((s) => s.id !== activeSong.id).slice(0, 5);
  }, [songs, activeSong]);

  const queue = useMemo(() => {
    if (!activeSong) return songs;
    const idx = songs.findIndex((s) => s.id === activeSong.id);
    return idx < 0 ? songs : [...songs.slice(idx + 1), ...songs.slice(0, idx)];
  }, [songs, activeSong]);

  const addRecent = (songId: string) => setRecent((prev) => [songId, ...prev.filter((id) => id !== songId)].slice(0, 10));

  const playSong = async (songId: string) => {
    const selected = songs.find((s) => s.id === songId);
    if (!selected || !audioRef.current) return;
    if (activeId !== songId) {
      setActiveId(songId);
      audioRef.current.src = selected.audioUrl;
    }
    addRecent(songId);
    try {
      await audioRef.current.play();
      setIsPlaying(true);
    } catch {
      setIsPlaying(false);
    }
  };

  const playNext = async () => {
    if (!queue.length) return;
    await playSong(queue[0].id);
  };

  const togglePlayback = async () => {
    if (!audioRef.current || !activeSong) return;
    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
      return;
    }
    if (!audioRef.current.src) audioRef.current.src = activeSong.audioUrl;
    addRecent(activeSong.id);
    try {
      await audioRef.current.play();
      setIsPlaying(true);
    } catch {
      setIsPlaying(false);
    }
  };

  const toggleLike = (songId: string) => {
    setLiked((prev) => (prev.includes(songId) ? prev.filter((id) => id !== songId) : [songId, ...prev]));
  };

  const onUpload = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setUploading(true);
    setMessage("");
    const form = new FormData(e.currentTarget);
    try {
      const res = await fetch("/api/upload", { method: "POST", body: form });
      const data = await res.json();
      if (!res.ok) setMessage(data.error || "Upload failed");
      else {
        setMessage("Upload successful ✅");
        e.currentTarget.reset();
        await loadSongs(search);
      }
    } catch {
      setMessage("Upload failed");
    } finally {
      setUploading(false);
    }
  };

  const onLogin = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setAuthError("");
    const form = new FormData(e.currentTarget);
    const email = String(form.get("email") || "");
    const password = String(form.get("password") || "");

    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });

    if (!res.ok) {
      const data = await res.json();
      setAuthError(data.error || "Login failed");
      return;
    }

    setAuthed(true);
    e.currentTarget.reset();
  };

  const onLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setAuthed(false);
  };

  const recentSongs = recent.map((id) => songs.find((s) => s.id === id)).filter(Boolean) as Song[];

  return (
    <div className="grid min-h-screen grid-rows-[1fr_auto] bg-[#121212] text-zinc-100">
      <div className="grid grid-cols-[280px_1fr] gap-2 p-2">
        <aside className="rounded-xl bg-[#0f0f0f] p-4">
          <h1 className="text-2xl font-bold">Alber Music</h1>
          <p className="mt-1 text-sm text-zinc-400">Production pass: DB + auth gate</p>

          <div className="mt-4 rounded-lg bg-[#181818] p-3 text-xs">
            {authLoading ? (
              <p className="text-zinc-400">Checking login...</p>
            ) : authed ? (
              <div className="space-y-2">
                <p className="text-green-400">Logged in</p>
                <button onClick={onLogout} className="w-full rounded bg-zinc-700 px-3 py-2">Logout</button>
              </div>
            ) : (
              <form onSubmit={onLogin} className="space-y-2">
                <p className="font-semibold">Admin login</p>
                <input name="email" type="email" required placeholder="Email" className="w-full rounded bg-[#101010] px-2 py-2" />
                <input name="password" type="password" required placeholder="Password" className="w-full rounded bg-[#101010] px-2 py-2" />
                <button className="w-full rounded bg-[#1db954] px-3 py-2 font-semibold text-black">Login</button>
                {authError ? <p className="text-red-400">{authError}</p> : null}
              </form>
            )}
          </div>

          <form onSubmit={onUpload} className="mt-4 space-y-2 rounded-lg bg-[#181818] p-3 text-xs">
            <p className="font-semibold text-zinc-100">Upload your song</p>
            <input name="title" required placeholder="Title" className="w-full rounded bg-[#101010] px-2 py-2" />
            <input name="artist" required placeholder="Artist" className="w-full rounded bg-[#101010] px-2 py-2" />
            <input name="album" placeholder="Album" className="w-full rounded bg-[#101010] px-2 py-2" />
            <input name="audio" type="file" accept="audio/*" required className="w-full text-zinc-300" />
            <button disabled={uploading || !authed} className="w-full rounded bg-[#1db954] px-3 py-2 font-semibold text-black disabled:opacity-60">
              {uploading ? "Uploading..." : authed ? "Upload" : "Login to upload"}
            </button>
            {message ? <p className="text-zinc-300">{message}</p> : null}
          </form>
        </aside>

        <main className="rounded-xl bg-gradient-to-b from-[#222] to-[#121212] p-6">
          <div className="mb-6 flex items-center justify-between gap-4">
            <h2 className="text-3xl font-bold">Good morning</h2>
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search songs, artists, albums" className="w-full max-w-md rounded-full border border-zinc-700 bg-[#111] px-4 py-2 text-sm outline-none" />
          </div>

          <section>
            <h3 className="mb-3 text-lg font-semibold">Your Library</h3>
            <div className="overflow-hidden rounded-xl border border-zinc-800">
              {songs.map((song, index) => {
                const isActive = song.id === activeId;
                const isLiked = liked.includes(song.id);
                return (
                  <div key={song.id} className={`grid grid-cols-[40px_1fr_1fr_90px_36px] items-center gap-4 px-4 py-3 ${isActive ? "bg-[#1f1f1f]" : "bg-[#151515] hover:bg-[#1b1b1b]"}`}>
                    <button onClick={() => playSong(song.id)} className="text-left text-zinc-400">{index + 1}</button>
                    <button onClick={() => playSong(song.id)} className="text-left"><p className="font-medium">{song.title}</p><p className="text-sm text-zinc-400">{song.artist}</p></button>
                    <p className="text-sm text-zinc-400">{song.album}</p>
                    <p className="text-xs text-zinc-400">{song.source === "upload" ? "Uploaded" : "Seed"}</p>
                    <button onClick={() => toggleLike(song.id)}>{isLiked ? "💚" : "🤍"}</button>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="mt-6 grid grid-cols-2 gap-4">
            <div className="rounded-xl border border-zinc-800 bg-[#151515] p-4">
              <p className="mb-2 text-sm font-semibold">Up next queue</p>
              {queue.slice(0, 5).map((song) => <button key={song.id} onClick={() => playSong(song.id)} className="block w-full truncate text-left text-sm text-zinc-400 hover:text-zinc-200">{song.title} · {song.artist}</button>)}
            </div>
            <div className="rounded-xl border border-zinc-800 bg-[#151515] p-4">
              <p className="mb-2 text-sm font-semibold">Recommended</p>
              {recommended.map((song) => <button key={song.id} onClick={() => playSong(song.id)} className="block w-full truncate text-left text-sm text-zinc-400 hover:text-zinc-200">{song.title} · {song.artist}</button>)}
            </div>
          </section>

          <section className="mt-6 rounded-xl border border-zinc-800 bg-[#151515] p-4">
            <p className="mb-2 text-sm font-semibold">Recently played</p>
            {recentSongs.slice(0, 6).map((song) => <button key={song.id} onClick={() => playSong(song.id)} className="block w-full truncate text-left text-sm text-zinc-400 hover:text-zinc-200">{song.title} · {song.artist}</button>)}
          </section>
        </main>
      </div>

      <footer className="border-t border-zinc-800 bg-[#0f0f0f] px-6 py-4">
        <div className="grid grid-cols-[1fr_auto_auto] items-center gap-4">
          <div><p className="font-semibold">{activeSong?.title ?? "No song selected"}</p><p className="text-sm text-zinc-400">{activeSong?.artist ?? ""}</p></div>
          <button onClick={playNext} className="rounded-full border border-zinc-600 px-4 py-2 text-sm">Next</button>
          <button onClick={togglePlayback} className="rounded-full bg-[#1db954] px-6 py-2 font-semibold text-black">{isPlaying ? "Pause" : "Play"}</button>
        </div>
        <audio ref={audioRef} src={activeSong?.audioUrl} onEnded={playNext} />
      </footer>
    </div>
  );
}
