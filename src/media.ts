import type { MediaLibrary } from "./types";

const DB_NAME = "forge66";
const STORE = "kv";

export function emptyMedia(): MediaLibrary {
  return { stages: {} };
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(STORE)) request.result.createObjectStore(STORE);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function loadMedia(): Promise<MediaLibrary> {
  try {
    const db = await openDb();
    return await new Promise((resolve, reject) => {
      const request = db.transaction(STORE, "readonly").objectStore(STORE).get("media");
      request.onsuccess = () => {
        const value = request.result as MediaLibrary | undefined;
        resolve(value?.stages ? value : emptyMedia());
      };
      request.onerror = () => reject(request.error);
    });
  } catch {
    return emptyMedia();
  }
}

export async function saveMedia(media: MediaLibrary): Promise<void> {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const request = db.transaction(STORE, "readwrite").objectStore(STORE).put(media, "media");
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}

export async function clearMedia(): Promise<void> {
  await saveMedia(emptyMedia());
}

export function fileToDataUrl(file: File, max = 960): Promise<string> {
  if (!file.type.startsWith("image/")) return Promise.reject(new Error("Choose an image file."));
  if (file.size > 15 * 1024 * 1024) return Promise.reject(new Error("That image is over 15MB."));
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      const scale = Math.min(1, max / Math.max(image.width, image.height));
      const width = Math.max(1, Math.round(image.width * scale));
      const height = Math.max(1, Math.round(image.height * scale));
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const context = canvas.getContext("2d");
      if (!context) {
        URL.revokeObjectURL(url);
        reject(new Error("Could not read that image."));
        return;
      }
      context.drawImage(image, 0, 0, width, height);
      const data = canvas.toDataURL("image/jpeg", 0.82);
      URL.revokeObjectURL(url);
      resolve(data);
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Could not read that image."));
    };
    image.src = url;
  });
}
