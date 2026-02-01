import { PutObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3';
import { randomUUID } from 'crypto';
import { writeFile, mkdir, unlink } from 'fs/promises';
import path from 'path';
import { env } from '../config/env.js';

const USE_S3 = env.AWS_S3_BUCKET && env.AWS_S3_BUCKET !== 'rentwear-uploads-CHANGE-ME';

// --- S3 upload ---
let s3, BUCKET;
if (USE_S3) {
  const { s3: s3Client, BUCKET: bucket } = await import('../config/s3.js');
  s3 = s3Client;
  BUCKET = bucket;
}

async function uploadToS3(fileBuffer, mimetype, folder) {
  const ext = mimetype.split('/')[1] || 'jpg';
  const key = `${folder}/${randomUUID()}.${ext}`;
  await s3.send(new PutObjectCommand({
    Bucket: BUCKET,
    Key: key,
    Body: fileBuffer,
    ContentType: mimetype,
  }));
  return `https://${BUCKET}.s3.${env.AWS_REGION}.amazonaws.com/${key}`;
}

// --- Local upload (fallback for dev/testing) ---
const UPLOAD_DIR = path.resolve('public/uploads');

async function uploadToLocal(fileBuffer, mimetype, folder) {
  const ext = mimetype.split('/')[1] || 'jpg';
  const dir = path.join(UPLOAD_DIR, folder);
  await mkdir(dir, { recursive: true });
  const filename = `${randomUUID()}.${ext}`;
  const filePath = path.join(dir, filename);
  await writeFile(filePath, fileBuffer);
  return `/uploads/${folder}/${filename}`;
}

/**
 * Upload a single file buffer. Returns URL string.
 */
export async function uploadImage(fileBuffer, mimetype, folder = 'listings') {
  if (USE_S3) return uploadToS3(fileBuffer, mimetype, folder);
  return uploadToLocal(fileBuffer, mimetype, folder);
}

/**
 * Upload multiple files (multer files array). Returns array of URLs.
 */
export async function uploadImages(files, folder = 'listings') {
  return Promise.all(
    files.map((file) => uploadImage(file.buffer, file.mimetype, folder))
  );
}

/**
 * Delete an image by URL.
 */
export async function deleteImage(url) {
  try {
    if (USE_S3) {
      const key = url.split('.amazonaws.com/')[1];
      if (!key) return;
      await s3.send(new DeleteObjectCommand({ Bucket: BUCKET, Key: key }));
    } else {
      const filePath = path.join(path.resolve('public'), url);
      await unlink(filePath);
    }
  } catch (err) {
    console.error('Failed to delete image:', err.message);
  }
}
