export type Song = {
  id: string;
  title: string;
  artist: string;
  album: string;
  cover: string;
  audioUrl: string;
  duration: string;
  source?: "seed" | "upload";
};

export type StoredSong = {
  id: string;
  title: string;
  artist: string;
  album: string;
  audioUrl: string;
  cover?: string;
  duration?: string;
  createdAt: string;
};
