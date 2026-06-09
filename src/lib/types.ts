export interface Chapter {
  id?: number;
  slug: string;
  title: string;
  content?: string;
  order: number;
  type: "prologue" | "chapter" | "epilogue" | "special";
  created_at?: string;
  updated_at?: string;
}

export interface Manifest {
  title: string;
  subtitle: string;
  totalChapters: number;
  chapters: Chapter[];
}

export interface AdjacentChapters {
  prev: Chapter | null;
  next: Chapter | null;
}
