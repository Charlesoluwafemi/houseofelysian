

"use client";

import { useEffect, useRef } from "react";

export type SelectedProductImage = {
  id: string;
  file?: File;
  previewUrl: string;
  imageUrl?: string;
  storagePath?: string | null;
  altText: string;
  isPrimary: boolean;
};

type ProductImageUploaderProps = {
  images: SelectedProductImage[];
  onChange: (images: SelectedProductImage[]) => void;
  disabled?: boolean;
  title?: string;
  description?: string;
  uploadLabel?: string;
};

const MAX_FILE_SIZE = 5 * 1024 * 1024;

const ALLOWED_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/avif",
];

export default function ProductImageUploader({
  images,
  onChange,
  disabled = false,
  title = "Product Images",
  description = "Upload multiple images to showcase your product. The primary image will be used as the main product image.",
  uploadLabel = "Click to upload product images",
}: ProductImageUploaderProps) {
  const objectUrls = useRef(new Set<string>());

  useEffect(() => {
    return () => {
      objectUrls.current.forEach((url) => {
        URL.revokeObjectURL(url);
      });

      objectUrls.current.clear();
    };
  }, []);

  function handleFileChange(
    event: React.ChangeEvent<HTMLInputElement>
  ) {
    const files = Array.from(event.target.files || []);

    const newImages: SelectedProductImage[] = [];

    for (const file of files) {
      if (!ALLOWED_TYPES.includes(file.type)) {
        alert(`${file.name}: Unsupported image format.`);
        continue;
      }

      if (file.size > MAX_FILE_SIZE) {
        alert(`${file.name}: Image must not exceed 5MB.`);
        continue;
      }

      const previewUrl = URL.createObjectURL(file);
      objectUrls.current.add(previewUrl);

      newImages.push({
        id: crypto.randomUUID(),
        file,
        previewUrl,
        altText: file.name.replace(/\.[^/.]+$/, ""),
        isPrimary: images.length === 0 && newImages.length === 0,
      });
    }

    if (newImages.length > 0) {
      onChange([...images, ...newImages]);
    }

    event.target.value = "";
  }

  function handleRemove(id: string) {
    const imageToRemove = images.find(
      (image) => image.id === id
    );

    if (imageToRemove?.previewUrl.startsWith("blob:")) {
      URL.revokeObjectURL(imageToRemove.previewUrl);
      objectUrls.current.delete(imageToRemove.previewUrl);
    }

    const remainingImages = images.filter(
      (image) => image.id !== id
    );

    if (
      imageToRemove?.isPrimary &&
      remainingImages.length > 0
    ) {
      remainingImages[0] = {
        ...remainingImages[0],
        isPrimary: true,
      };
    }

    onChange(remainingImages);
  }

  function handlePrimaryChange(id: string) {
    onChange(
      images.map((image) => ({
        ...image,
        isPrimary: image.id === id,
      }))
    );
  }

  function handleAltTextChange(id: string, value: string) {
    onChange(
      images.map((image) =>
        image.id === id
          ? { ...image, altText: value }
          : image
      )
    );
  }

  return (
    <section className="rounded-xl border border-gray-200 bg-white p-4 sm:p-6">
      <div>
        <h2 className="text-lg font-semibold text-gray-900">
          {title}
        </h2>

        <p className="mt-1 text-sm leading-5 text-gray-500">
          {description}
        </p>
      </div>

      <div className="mt-5">
        <label
          className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-gray-300 px-5 py-8 text-center transition ${
            disabled
              ? "cursor-not-allowed bg-gray-100 opacity-60"
              : "hover:border-[#5a0f2a] hover:bg-gray-50"
          }`}
        >
          <span className="text-3xl text-gray-400">+</span>

          <span className="mt-2 text-sm font-semibold text-gray-800">
            {uploadLabel}
          </span>

          <span className="mt-1 text-xs text-gray-500">
            JPEG, PNG, WebP, GIF or AVIF. Maximum 5MB per image.
          </span>

          <input
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
            multiple
            disabled={disabled}
            onChange={handleFileChange}
            className="hidden"
          />
        </label>
      </div>

      {images.length > 0 && (
        <div className="mt-6">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-gray-800">
              Selected Images ({images.length})
            </h3>
          </div>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {images.map((image) => (
              <div
                key={image.id}
                className="min-w-0 overflow-hidden rounded-lg border border-gray-200"
              >
                <div className="relative aspect-square bg-gray-100">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={image.previewUrl}
                    alt={image.altText}
                    className="h-full w-full object-cover"
                  />

                  <button
                    type="button"
                    onClick={() => handleRemove(image.id)}
                    disabled={disabled}
                    aria-label="Remove image"
                    className="absolute right-2 top-2 rounded-full bg-black/70 px-2.5 py-1 text-xs font-medium text-white hover:bg-red-600 disabled:opacity-50"
                  >
                    Remove
                  </button>

                  {image.isPrimary && (
                    <span className="absolute bottom-2 left-2 rounded-md bg-[#5a0f2a] px-2 py-1 text-xs font-medium text-white">
                      Primary
                    </span>
                  )}
                </div>

                <div className="space-y-3 p-3">
                  <label className="block">
                    <span className="mb-1 block text-xs font-medium text-gray-600">
                      Alt Text
                    </span>

                    <input
                      type="text"
                      value={image.altText}
                      onChange={(event) =>
                        handleAltTextChange(
                          image.id,
                          event.target.value
                        )
                      }
                      disabled={disabled}
                      placeholder="Describe this image"
                      className="w-full min-w-0 rounded-md border border-gray-300 px-2 py-2 text-sm outline-none focus:border-[#5a0f2a] disabled:bg-gray-100"
                    />
                  </label>

                  <button
                    type="button"
                    onClick={() => handlePrimaryChange(image.id)}
                    disabled={disabled || image.isPrimary}
                    className="w-full rounded-md border border-[#5a0f2a] px-2 py-2 text-xs font-medium text-[#5a0f2a] hover:bg-[#5a0f2a] hover:text-white disabled:cursor-not-allowed disabled:border-gray-200 disabled:text-gray-400"
                  >
                    {image.isPrimary
                      ? "Primary Image"
                      : "Set as Primary"}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
