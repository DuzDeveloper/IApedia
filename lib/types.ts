export type Subcategory = {
  id: string;
  name: string;
  slug: string;
};

export type Category = {
  id: string;
  name: string;
  slug: string;
  subcategories: Subcategory[];
};

export type MediaKind = "image" | "video";

export type Tag = {
  id: string;
  name: string;
  slug: string;
  /** Color hex, ej. #0078D7 (elegido por el admin) */
  color: string;
};

export type MediaItem = {
  id: string;
  type: MediaKind;
  url?: string;
  posterUrl?: string;
  caption?: string;
};

export type Skill = {
  id: string;
  slug: string;
  name: string;
  shortDescription: string;
  longDescription?: string;
  categoryId: string;
  subcategoryId?: string;
  tags: Tag[];
  repoUrl?: string;
  coverUrl?: string;
  media: MediaItem[];
  status: "draft" | "published";
  createdAt: string;
};

export type SectionType =
  | "text"
  | "image"
  | "video"
  | "code"
  | "note"
  | "example"
  | "links";

export type Section = {
  id: string;
  type: SectionType;
  title?: string;
  order: number;
  data: Record<string, unknown>;
};
