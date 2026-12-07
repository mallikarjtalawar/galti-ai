export interface AIRequest {
  system: string;
  text: string;
  /** Optional audio input (base64). Only providers with supportsAudio can take it. */
  audio?: { data: string; mimeType: string };
  /** JSON Schema the answer must follow. */
  schema: Record<string, unknown>;
  temperature?: number;
}

export interface Provider {
  name: string;
  supportsAudio: boolean;
  enabled: () => boolean;
  models: () => string[];
  generate: (req: AIRequest, model: string) => Promise<string>;
}
