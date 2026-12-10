/** Sube el archivo directo a Drive con una sesión que abre nuestro servidor. Devuelve el id. */
export function uploadToDrive(
  uploadUrl: string,
  file: File,
  mime: string,
  onProgress: (pct: number) => void,
) {
  return new Promise<string>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", uploadUrl);
    xhr.setRequestHeader("Content-Type", mime);
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress(Math.round((event.loaded / event.total) * 100));
    };
    xhr.onload = () => {
      try {
        const id = JSON.parse(xhr.responseText)?.id;
        if (xhr.status >= 200 && xhr.status < 300 && typeof id === "string") resolve(id);
        else reject(new Error("upload"));
      } catch {
        reject(new Error("upload"));
      }
    };
    xhr.onerror = () => reject(new Error("upload"));
    xhr.send(file);
  });
}
