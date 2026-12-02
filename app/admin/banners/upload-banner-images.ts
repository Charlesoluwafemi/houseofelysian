
import { createClient } from "@/lib/supabase/client";
import type { SelectedBannerImage } from "./BannerImageUploader";

export type UploadedBannerImages = {
  image_url: string;
  storage_path: string;
  mobile_image_url: string | null;
  mobile_storage_path: string | null;
};

export async function uploadSingleBannerImage(
  image: SelectedBannerImage
): Promise<{ image_url: string; storage_path: string }> {
  const supabase = createClient();

  const permissionResponse = await fetch(
    "/api/admin/storage/banner-image-upload-url",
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
      permissionData.detail || "Unable to prepare banner image upload."
    );
  }

  const { bucket, path, token } = permissionData;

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

  const { data } = supabase.storage
    .from(bucket)
    .getPublicUrl(path);

  return {
    image_url: data.publicUrl,
    storage_path: path,
  };
}

export async function uploadBannerImages(
  desktopImage: SelectedBannerImage,
  mobileImage: SelectedBannerImage | null
): Promise<UploadedBannerImages> {
  const desktop = await uploadSingleBannerImage(desktopImage);

  const mobile = mobileImage
    ? await uploadSingleBannerImage(mobileImage)
    : null;

  return {
    image_url: desktop.image_url,
    storage_path: desktop.storage_path,
    mobile_image_url: mobile?.image_url ?? null,
    mobile_storage_path: mobile?.storage_path ?? null,
  };
}
