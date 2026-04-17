/**
 * Result of a file upload operation
 */
export interface FileUploadResult {
  /** Object key in storage (unique identifier) */
  key: string;
  /** Original file name */
  fileName: string;
  /** File MIME type */
  mimeType: string;
  /** File size in bytes */
  size: number;
}

/**
 * Port interface for file storage operations
 */
export interface FileStoragePort {
  /**
   * Upload a file to storage
   * @param file - The file to upload (from multer)
   * @param folder - The folder/prefix to store the file in
   * @returns Upload result with file metadata
   */
  upload(file: Express.Multer.File, folder: string): Promise<FileUploadResult>;

  /**
   * Get a presigned URL for accessing a file
   * @param key - The object key in storage
   * @param expiresIn - URL expiry time in seconds (default: 3600 = 1 hour)
   * @returns Presigned URL for file access
   */
  getPresignedUrl(key: string, expiresIn?: number): Promise<string>;

  /**
   * Delete a file from storage
   * @param key - The object key to delete
   */
  delete(key: string): Promise<void>;
}
