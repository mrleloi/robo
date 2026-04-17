export interface FileAttachmentData {
  key: string;
  fileName: string;
  mimeType: string;
  size: number;
  data: string; // base64
}

export abstract class FileAttachmentRepository {
  abstract save(attachment: FileAttachmentData): Promise<void>;
  abstract findByKey(key: string): Promise<FileAttachmentData | null>;
  abstract deleteByKey(key: string): Promise<void>;
}
