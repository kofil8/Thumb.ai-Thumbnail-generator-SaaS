export interface StyleOption {
  key: string;
  display_name: string;
  description: string;
  preview_label: string;
}

export interface Thumbnail {
  id: string;
  style_name: string;
  style_display_name?: string;
  style_description?: string;
  status: string;
  url?: string;
  error_message?: string;
  variants?: Record<string, string>;
}

export interface Job {
  id: string;
  prompt: string;
  topic: string;
  title_text?: string | null;
  audience?: string | null;
  emotion?: string | null;
  color_mood?: string | null;
  platform: string;
  selected_styles: string[];
  status: string;
  headshot_url: string;
  num_thumbnails?: number;
  created_at: string;
  thumbnails: Thumbnail[];
}

export interface StudioBrief {
  topic: string;
  title_text: string;
  audience: string;
  emotion: string;
  color_mood: string;
  platform: string;
  selected_styles: string[];
  headshot_url: string;
}
