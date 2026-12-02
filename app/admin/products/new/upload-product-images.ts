
import { createClient } from "@/lib/supabase/client";
import type { SelectedProductImage } from "./ProductImageUploader";

export type UploadedProductImage = {
  id?: string;
  image_url: string;
  storage_path: string | null;
  alt_text: string | null;
  is_primary: boolean;
  sort_order: number;
};

export async function uploadProductImages(
  images: SelectedProductImage[]
): Promise<UploadedProductImage[]> {
  const supabase = createClient();

  const uploadedImages: UploadedProductImage[] = [];

  for (let index = 0; index < images.length; index++) {
    const image = images[index];

    // Existing Supabase image: preserve its URL, path and database ID.
    if (!image.file) {
      const imageUrl = image.imageUrl || image.previewUrl;

      if (!imageUrl) {
        throw new Error(
          "An existing product image is missing its image URL."
        );
      }

      uploadedImages.push({
        id: image.id,
        image_url: imageUrl,
        storage_path: image.storagePath ?? null,
        alt_text: image.altText.trim() || null,
        is_primary: image.isPrimary,
        sort_order: index,
      });

      continue;
    }

    // New image: request permission from the authenticated backend.
    const permissionResponse = await fetch(
      "/api/admin/storage/product-image-upload-url",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          content_type: image.file.type,
        }),
      }
    );

    const permissionData = await permissionResponse.json();

    if (!permissionResponse.ok) {
      throw new Error(
        permissionData.detail ||
          `Unable to prepare upload for ${image.file.name}.`
      );
    }

    const { bucket, path, token } = permissionData;

    // Upload directly from the browser to Supabase Storage.
    const { error: uploadError } = await supabase.storage
      .from(bucket)
      .uploadToSignedUrl(path, token, image.file, {
        contentType: image.file.type,
        upsert: false,
      });

    if (uploadError) {
      throw new Error(
        `Unable to upload ${image.file.name}: ${uploadError.message}`
      );
    }

    // Generate the public URL for the uploaded image.
    const { data } = supabase.storage
      .from(bucket)
      .getPublicUrl(path);

    uploadedImages.push({
      image_url: data.publicUrl,
      storage_path: path,
      alt_text: image.altText.trim() || null,
      is_primary: image.isPrimary,
      sort_order: index,
    });
  }

  return uploadedImages;
}
