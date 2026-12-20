import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { doc, getDocFromServer, getFirestore } from 'firebase/firestore';
import {
  deleteObject,
  getDownloadURL,
  getStorage,
  ref,
  uploadBytesResumable,
  type UploadTask,
} from 'firebase/storage';
import firebaseConfig from '../../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);

// CRITICAL: pass explicit firestoreDatabaseId from provisioned config
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const storage = getStorage(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export function formatFriendlyError(err: unknown): string {
  if (!err) return 'Something went wrong. Please try again.';
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('Quota exceeded')) {
    return 'Daily database quota exceeded. Quota resets at midnight Pacific time.';
  }
  if (raw.includes('Missing or insufficient permissions') || raw.includes('permission-denied')) {
    return 'You do not have permission to perform this action. Please make sure you are signed in with a verified account.';
  }
  try {
    const parsed = JSON.parse(raw) as { error?: string };
    if (parsed?.error) return formatFriendlyError(parsed.error);
  } catch {
    // Plain error message
  }
  if (raw.includes('popup-closed-by-user')) {
    return 'Sign-in was cancelled before completing.';
  }
  if (raw.includes('auth/unauthorized-domain')) {
    return 'This preview domain is not yet authorized in Firebase Auth.';
  }
  return raw;
}

export async function testConnection(): Promise<boolean> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
      return false;
    }
    // Permission denied on default-deny test path still proves server connectivity
    return true;
  }
}

export interface StorageUploadResult {
  url: string;
  storagePath: string;
}

export function uploadFileWithProgress(
  file: File,
  destinationPath: string,
  onProgress: (percent: number) => void,
  timeoutMs = 18000,
): { promise: Promise<StorageUploadResult>; cancel: () => void } {
  const storageRef = ref(storage, destinationPath);
  let task: UploadTask | null = null;
  let cancelled = false;

  const promise = new Promise<StorageUploadResult>((resolve, reject) => {
    const timer = window.setTimeout(() => {
      if (task) {
        try {
          task.cancel();
        } catch {
          // ignore cancel errors
        }
      }
      reject(
        new Error(
          'Firebase Storage upload timed out or is temporarily unavailable. You can use "ADD PHOTO OR VIDEO USING LINK" right away instead.',
        ),
      );
    }, timeoutMs);

    try {
      task = uploadBytesResumable(storageRef, file, {
        contentType: file.type || 'application/octet-stream',
      });

      task.on(
        'state_changed',
        (snapshot) => {
          const pct = snapshot.totalBytes
            ? Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100)
            : 0;
          onProgress(pct);
        },
        (error) => {
          window.clearTimeout(timer);
          if (cancelled) {
            reject(new Error('Upload cancelled.'));
            return;
          }
          const msg = error.code?.includes('storage/unauthorized')
            ? 'Direct upload permission denied by Storage rules. Ensure Storage is enabled in Firebase Console, or use "ADD PHOTO OR VIDEO USING LINK" instead.'
            : error.code?.includes('storage/bucket-not-found') || error.code?.includes('storage/retry-limit-exceeded')
              ? 'Firebase Storage bucket is not active right now. Use "ADD PHOTO OR VIDEO USING LINK" to continue adding photos and videos immediately.'
              : `Direct upload failed (${error.code || 'unavailable'}). You can retry or switch to "ADD PHOTO OR VIDEO USING LINK".`;
          reject(new Error(msg));
        },
        async () => {
          window.clearTimeout(timer);
          try {
            const url = await getDownloadURL(storageRef);
            onProgress(100);
            resolve({ url, storagePath: destinationPath });
          } catch {
            reject(new Error('Uploaded file could not generate a URL. Try again or use an external link.'));
          }
        },
      );
    } catch {
      window.clearTimeout(timer);
      reject(
        new Error(
          'Firebase Storage could not initialize. Use "ADD PHOTO OR VIDEO USING LINK" so your listing is never blocked.',
        ),
      );
    }
  });

  return {
    promise,
    cancel: () => {
      cancelled = true;
      if (task) task.cancel();
    },
  };
}

export async function deleteStorageFile(storagePath: string): Promise<void> {
  if (!storagePath) return;
  try {
    await deleteObject(ref(storage, storagePath));
  } catch {
    // Gracefully ignore missing Storage objects when Storage is unavailable
  }
}
