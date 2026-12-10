import { z } from 'zod';

export const presignDocumentUploadSchema = z.object({
  kind: z.string().min(1).max(64),
  fileName: z.string().min(1).max(255),
  contentType: z.string().min(3).max(128),
});

export const confirmDocumentUploadSchema = z.object({
  kind: z.string().min(1).max(64),
  storageKey: z.string().min(3).max(512),
});

export type PresignDocumentUploadInput = z.infer<typeof presignDocumentUploadSchema>;
export type ConfirmDocumentUploadInput = z.infer<typeof confirmDocumentUploadSchema>;