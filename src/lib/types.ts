export interface Chapter {
  title: string;
  slug: string;
  order: number;
  type: "prologue" | "chapter" | "epilogue" | "special";
  file: string;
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
