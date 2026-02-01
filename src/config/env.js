import 'dotenv/config';
import { z } from 'zod';

const envSchema = z.object({
  PORT: z.coerce.number().default(5000),
  MONGODB_URI: z.string().default('mongodb+srv://shyamsardhara_db_user:shyam1112@cluster0.mq2fdfp.mongodb.net/rentwear?appName=Cluster0'),
  JWT_SECRET: z.string().default('rentwear_dev_jwt_secret_2024'),
  JWT_REFRESH_SECRET: z.string().default('rentwear_dev_refresh_secret_2024'),
  CLIENT_URL: z.string().default('http://localhost:5173'),
  AWS_ACCESS_KEY_ID: z.string().default('AKIA5UAUCT3UOTXTKT5E'),
  AWS_SECRET_ACCESS_KEY: z.string().default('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'),
  AWS_REGION: z.string().default('ap-south-1'),
  AWS_S3_BUCKET: z.string().default('rentwear-uploads-CHANGE-ME'), // change to real bucket name to enable S3
});

export const env = envSchema.parse(process.env);
