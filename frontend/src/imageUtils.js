// Reads an image file, resizes it and returns a compressed data URL.
// This keeps uploaded product images small enough for the JSON API.
export function readImageFile(file, maxDimension = 1200) {
  return new Promise((resolve, reject) => {
    if (!file) {
      reject(new Error("Please choose an image file."));
      return;
    }

    if (!file.type.startsWith("image/")) {
      reject(new Error("Please choose a valid image file."));
      return;
    }

    if (file.size > 8 * 1024 * 1024) {
      reject(new Error("Image must be smaller than 8 MB."));
      return;
    }

    const reader = new FileReader();

    reader.onerror = () => {
      reject(new Error("Unable to read the selected image."));
    };

    reader.onload = () => {
      const img = new Image();

      img.onerror = () => {
        reject(new Error("Unable to load the selected image."));
      };

      img.onload = () => {
        const scale = Math.min(
          1,
          maxDimension / Math.max(img.width, img.height)
        );

        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));

        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;

        const context = canvas.getContext("2d");
        context.drawImage(img, 0, 0, width, height);

        resolve(canvas.toDataURL("image/jpeg", 0.85));
      };

      img.src = reader.result;
    };

    reader.readAsDataURL(file);
  });
}
