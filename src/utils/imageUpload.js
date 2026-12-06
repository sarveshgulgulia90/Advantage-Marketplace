/**
 * Compresses an image File via Canvas (keeps crisp 1000px HD at ~60-120KB so it
 * never hits localStorage quota), or uploads directly to Cloudinary if Admin
 * configured an unsigned upload preset in Store Settings.
 */
export function compressImageFile(file, { maxWidth = 1000, quality = 0.82 } = {}) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read file"));
    reader.onload = ev => {
      const img = new Image();
      img.onerror = () => resolve(ev.target.result);
      img.onload = () => {
        let w = img.width;
        let h = img.height;
        if (w > maxWidth) {
          h = Math.round((h * maxWidth) / w);
          w = maxWidth;
        }
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  });
}

export async function uploadOrCompressImage(file, settings = {}) {
  const cloudName = (settings.cloudinaryCloudName || "").trim();
  const preset = (settings.cloudinaryUploadPreset || "").trim();
  if (cloudName && preset) {
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("upload_preset", preset);
      const res = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
        method: "POST",
        body: fd,
      });
      const d = await res.json();
      if (res.ok && d.secure_url) return d.secure_url;
    } catch {
      // Fall back to compressed local data URL
    }
  }
  return compressImageFile(file);
}
