import { S3Client, PutObjectCommand, GetObjectCommand, HeadObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { eq } from 'drizzle-orm';
import { db } from '../database';
import { projects } from '../database/schema';
import { imagePaths } from './projects';

const s3 = new S3Client({region:'auto',endpoint:process.env.S3_ENDPOINT,credentials:{ accessKeyId:process.env.S3_ACCESS_KEY_ID!,secretAccessKey:process.env.S3_SECRET_ACCESS_KEY! },requestChecksumCalculation:'WHEN_REQUIRED', responseChecksumValidation:'WHEN_REQUIRED'});
const Bucket = process.env.S3_BUCKET!;
export const imageMimes = ['image/jpeg','image/png','image/webp','image/avif'] as const;
export const maxImageSize = 15 * 1024 * 1024;
const uid = '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}';
const mediaPattern = new RegExp(`^/api/project-media/([a-z0-9-]{1,140})/(${uid})$`);
export const localMedia = /^\/atelier\/[0-9a-f]+\.webp$/;
export const mediaKey = (path:string, slug:string) => {
  const m = mediaPattern.exec(path);
  return m?.[1]===slug ? `atelier-projects/${slug}/${m[2]}` : undefined;
};
export async function signUpload(slug:string,type:string, size:number) {
  const path = `/api/project-media/${slug}/${crypto.randomUUID()}`;
  const Key = mediaKey(path,slug)!;
  const url = await getSignedUrl(s3,new PutObjectCommand({Bucket,Key,ContentType:type,ContentLength:size}),{expiresIn:300,signableHeaders:new Set(['content-type','content-length'])});
  const preview = await getSignedUrl(s3,new GetObjectCommand({Bucket,Key}),{expiresIn:3600});
  return {path,url,preview};
}
export async function getPreview(path:string,slug:string) {
  const Key = mediaKey(path,slug);
  return Key ? [path,await getSignedUrl(s3,new GetObjectCommand({Bucket,Key}),{expiresIn:3600})] as const : null;
}
export async function confirmAsset(path:string,slug:string) {
  const Key = mediaKey(path,slug);
  if (!Key) return false;
  const resp = await s3.send(new HeadObjectCommand({Bucket,Key})).catch(()=>null);
  return !!resp?.ContentLength && resp.ContentLength<=maxImageSize && imageMimes.some(m=>m===resp.ContentType);
}
export async function servePublishedImage(slug:string,id:string) {
  const path = `/api/project-media/${slug}/${id}`;
  const Key = mediaKey(path,slug);
  if (!Key) return new Response(null,{status:404});
  const [row] = await db.select({published:projects.published}).from(projects).where(eq(projects.slug,slug)).limit(1);
  if (!row?.published || !imagePaths(row.published).includes(path)) return new Response(null,{status:404,headers:{'Cache-Control':'no-store'}});
  const img = await s3.send(new GetObjectCommand({Bucket,Key})).catch(()=>null);
  if (!img?.Body || !imageMimes.some(m=>m===img.ContentType)) return new Response(null,{status:404});
  return new Response(img.Body.transformToWebStream(),{headers:{'Content-Type':img.ContentType!,'Cache-Control':'public, max-age=300','X-Content-Type-Options':'nosniff'}});
}
