/**
 * S3 Storage Service for CV file uploads
 *
 * Uploads files to S3 bucket with local fallback to ai-service/uploads folder
 */

import { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { writeFile, mkdir, unlink, readFile } from "fs/promises";
import { existsSync } from "fs";
import path from "path";

// S3 Configuration
const S3_BUCKET = process.env.AWS_S3_BUCKET || "";
const S3_REGION = process.env.AWS_S3_REGION || "us-east-1";
const AWS_ACCESS_KEY = process.env.AWS_ACCESS_KEY_ID || "";
const AWS_SECRET_KEY = process.env.AWS_SECRET_ACCESS_KEY || "";

// Local fallback directory (relative to project root)
const LOCAL_UPLOAD_DIR = process.env.LOCAL_UPLOAD_DIR || path.join(process.cwd(), "ai-service", "uploads");

// Check if S3 is configured
const isS3Configured = !!(S3_BUCKET && AWS_ACCESS_KEY && AWS_SECRET_KEY);

// Initialize S3 client only if configured
let s3Client: S3Client | null = null;
if (isS3Configured) {
  s3Client = new S3Client({
    region: S3_REGION,
    credentials: {
      accessKeyId: AWS_ACCESS_KEY,
      secretAccessKey: AWS_SECRET_KEY,
    },
  });
}

export interface UploadResult {
  success: boolean;
  location: "s3" | "local";
  url: string;
  key: string;
  error?: string;
}

export interface StorageService {
  uploadFile: (buffer: Buffer, fileName: string, mimeType: string, userId: string) => Promise<UploadResult>;
  getFileUrl: (key: string) => Promise<string>;
  deleteFile: (key: string) => Promise<boolean>;
  getFile: (key: string) => Promise<Buffer | null>;
}

/**
 * Generate a unique file key for storage
 */
function generateFileKey(userId: string, fileName: string): string {
  const timestamp = Date.now();
  const sanitizedFileName = fileName.replace(/[^a-zA-Z0-9.-]/g, "_");
  return `cvs/${userId}/${timestamp}_${sanitizedFileName}`;
}

/**
 * Upload file to S3 bucket
 */
async function uploadToS3(
  buffer: Buffer,
  key: string,
  mimeType: string
): Promise<UploadResult> {
  if (!s3Client || !S3_BUCKET) {
    throw new Error("S3 is not configured");
  }

  try {
    const command = new PutObjectCommand({
      Bucket: S3_BUCKET,
      Key: key,
      Body: buffer,
      ContentType: mimeType,
    });

    await s3Client.send(command);

    const url = `https://${S3_BUCKET}.s3.${S3_REGION}.amazonaws.com/${key}`;

    console.log(`[Storage] Uploaded to S3: ${key}`);
    return {
      success: true,
      location: "s3",
      url,
      key,
    };
  } catch (error: any) {
    console.error(`[Storage] S3 upload failed: ${error.message}`);
    throw error;
  }
}

/**
 * Upload file to local filesystem (fallback)
 */
async function uploadToLocal(
  buffer: Buffer,
  key: string
): Promise<UploadResult> {
  try {
    const filePath = path.join(LOCAL_UPLOAD_DIR, key);
    const fileDir = path.dirname(filePath);

    // Ensure directory exists
    if (!existsSync(fileDir)) {
      await mkdir(fileDir, { recursive: true });
    }

    await writeFile(filePath, buffer);

    console.log(`[Storage] Uploaded to local: ${filePath}`);
    return {
      success: true,
      location: "local",
      url: `local://${key}`,
      key,
    };
  } catch (error: any) {
    console.error(`[Storage] Local upload failed: ${error.message}`);
    throw error;
  }
}

/**
 * Main upload function - tries S3 first, falls back to local
 */
export async function uploadFile(
  buffer: Buffer,
  fileName: string,
  mimeType: string,
  userId: string
): Promise<UploadResult> {
  const key = generateFileKey(userId, fileName);

  // Try S3 first if configured
  if (isS3Configured) {
    try {
      return await uploadToS3(buffer, key, mimeType);
    } catch (error: any) {
      console.warn(`[Storage] S3 upload failed, falling back to local: ${error.message}`);
    }
  }

  // Fallback to local storage
  try {
    return await uploadToLocal(buffer, key);
  } catch (error: any) {
    return {
      success: false,
      location: "local",
      url: "",
      key,
      error: error.message,
    };
  }
}

/**
 * Get a signed URL for accessing a file (S3) or local path
 */
export async function getFileUrl(key: string): Promise<string> {
  // Check if it's an S3 key
  if (isS3Configured && s3Client && !key.startsWith("local://")) {
    try {
      const command = new GetObjectCommand({
        Bucket: S3_BUCKET,
        Key: key,
      });
      // Generate a signed URL valid for 1 hour
      return await getSignedUrl(s3Client, command, { expiresIn: 3600 });
    } catch (error) {
      console.error(`[Storage] Failed to get S3 signed URL: ${error}`);
    }
  }

  // Return local path
  const localKey = key.replace("local://", "");
  return path.join(LOCAL_UPLOAD_DIR, localKey);
}

/**
 * Get file content
 */
export async function getFile(key: string): Promise<Buffer | null> {
  // Try S3 first
  if (isS3Configured && s3Client && !key.startsWith("local://")) {
    try {
      const command = new GetObjectCommand({
        Bucket: S3_BUCKET,
        Key: key,
      });
      const response = await s3Client.send(command);
      if (response.Body) {
        const chunks: Uint8Array[] = [];
        // @ts-ignore - Body is a readable stream
        for await (const chunk of response.Body) {
          chunks.push(chunk);
        }
        return Buffer.concat(chunks);
      }
    } catch (error) {
      console.warn(`[Storage] S3 get failed, trying local: ${error}`);
    }
  }

  // Try local
  try {
    const localKey = key.replace("local://", "");
    const filePath = path.join(LOCAL_UPLOAD_DIR, localKey);
    return await readFile(filePath);
  } catch (error) {
    console.error(`[Storage] Failed to get file: ${error}`);
    return null;
  }
}

/**
 * Delete a file from storage
 */
export async function deleteFile(key: string): Promise<boolean> {
  // Try S3 first
  if (isS3Configured && s3Client && !key.startsWith("local://")) {
    try {
      const command = new DeleteObjectCommand({
        Bucket: S3_BUCKET,
        Key: key,
      });
      await s3Client.send(command);
      console.log(`[Storage] Deleted from S3: ${key}`);
      return true;
    } catch (error) {
      console.warn(`[Storage] S3 delete failed: ${error}`);
    }
  }

  // Try local
  try {
    const localKey = key.replace("local://", "");
    const filePath = path.join(LOCAL_UPLOAD_DIR, localKey);
    await unlink(filePath);
    console.log(`[Storage] Deleted from local: ${filePath}`);
    return true;
  } catch (error) {
    console.error(`[Storage] Failed to delete file: ${error}`);
    return false;
  }
}

/**
 * Check storage configuration status
 */
export function getStorageStatus(): { s3Configured: boolean; localPath: string } {
  return {
    s3Configured: isS3Configured,
    localPath: LOCAL_UPLOAD_DIR,
  };
}

// Export default storage service
const storageService: StorageService = {
  uploadFile,
  getFileUrl,
  deleteFile,
  getFile,
};

export default storageService;
