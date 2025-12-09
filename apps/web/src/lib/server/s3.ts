import { S3Client } from "@aws-sdk/client-s3";

export type S3Env = {
  endpoint: string;
  bucket: string;
  accessKey: string;
  secretKey: string;
  cdnUrl?: string;
};

function loadEnv(): S3Env {
  const endpoint = process.env.S3_ENDPOINT;
  const bucket = process.env.S3_BUCKET;
  const accessKey = process.env.S3_ACCESS_KEY;
  const secretKey = process.env.S3_SECRET_KEY;
  const cdnUrl = process.env.CDN_URL;

  if (!endpoint || !bucket || !accessKey || !secretKey) {
    throw new Error("S3 configuration is missing (S3_ENDPOINT, S3_BUCKET, S3_ACCESS_KEY, S3_SECRET_KEY)");
  }

  return { endpoint, bucket, accessKey, secretKey, cdnUrl };
}

export function getS3Client(): S3Client {
  const env = loadEnv();
  return new S3Client({
    region: "auto",
    endpoint: env.endpoint,
    forcePathStyle: true,
    credentials: {
      accessKeyId: env.accessKey,
      secretAccessKey: env.secretKey
    }
  });
}

export function getBucket(): string {
  return loadEnv().bucket;
}

export function buildPublicUrl(key: string): string {
  const { cdnUrl, endpoint, bucket } = loadEnv();
  if (cdnUrl) {
    return `${cdnUrl.replace(/\/$/, "")}/${key}`;
  }
  return `${endpoint.replace(/\/$/, "")}/${bucket}/${key}`;
}


