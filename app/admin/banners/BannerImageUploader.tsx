
"use client";

import { useEffect } from "react";

export type SelectedBannerImage = {
  file: File;
  previewUrl: string;
};

type BannerImageUploaderProps = {
  desktopImage: SelectedBannerImage | null;
  mobileImage: SelectedBannerImage | null;

  existingDesktopUrl?: string | null;
  existingMobileUrl?: string | null;

  onDesktopChange: (image: SelectedBannerImage | null) => void;
  onMobileChange: (image: SelectedBannerImage | null) => void;

  onRemoveExistingMobile?: () => void;

  disabled?: boolean;
};

const MAX_FILE_SIZE = 5 * 1024 * 1024;

const ALLOWED_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/avif",
];

export default function BannerImageUploader({
  desktopImage,
  mobileImage,
  existingDesktopUrl,
  existingMobileUrl,
  onDesktopChange,
  onMobileChange,
  onRemoveExistingMobile,
  disabled = false,
}: BannerImageUploaderProps) {
  useEffect(() => {
    return () => {
      if (desktopImage) {
        URL.revokeObjectURL(desktopImage.previewUrl);
      }

      if (mobileImage) {
        URL.revokeObjectURL(mobileImage.previewUrl);
      }
    };
  }, [desktopImage, mobileImage]);

  function handleFileChange(
    event: React.ChangeEvent<HTMLInputElement>,
    type: "desktop" | "mobile"
  ) {
    const file = event.target.files?.[0];

    if (!file) return;

    if (!ALLOWED_TYPES.includes(file.type)) {
      alert("Unsupported image format.");
      event.target.value = "";
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      alert("Image must not exceed 5MB.");
      event.target.value = "";
      return;
    }

    const image: SelectedBannerImage = {
      file,
      previewUrl: URL.createObjectURL(file),
    };

    if (type === "desktop") {
      onDesktopChange(image);
    } else {
      onMobileChange(image);
    }

    event.target.value = "";
  }

  function handleRemoveSelected(type: "desktop" | "mobile") {
    if (type === "desktop") {
      onDesktopChange(null);
    } else {
      onMobileChange(null);
    }
  }

  return (
    <section className="rounded-xl border border-gray-200 bg-white p-4 sm:p-6">
      <div>
        <h2 className="text-lg font-semibold text-gray-900">
          Banner Images
        </h2>

        <p className="mt-1 text-sm text-gray-500">
          Existing images are preserved unless you replace or remove them.
        </p>
      </div>

      <div className="mt-5 grid gap-6 md:grid-cols-2">
        {(
          [
            {
              type: "desktop",
              title: "Desktop Image",
              selectedImage: desktopImage,
              existingUrl: existingDesktopUrl,
              required: true,
            },
            {
              type: "mobile",
              title: "Mobile Image",
              selectedImage: mobileImage,
              existingUrl: existingMobileUrl,
              required: false,
            },
          ] as const
        ).map((item) => {
          const imageUrl =
            item.selectedImage?.previewUrl || item.existingUrl;

          return (
            <div key={item.type}>
              <div className="mb-2 flex items-center justify-between">
                <h3 className="text-sm font-semibold text-gray-800">
                  {item.title}
                </h3>

                <span className="text-xs text-gray-500">
                  {item.required ? "Required" : "Optional"}
                </span>
              </div>

              {imageUrl ? (
                <div className="overflow-hidden rounded-lg border border-gray-200">
                  <div className="relative bg-gray-100">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={imageUrl}
                      alt={`${item.title} preview`}
                      className="max-h-64 w-full object-contain"
                    />

                    {item.selectedImage && (
                      <button
                        type="button"
                        onClick={() =>
                          handleRemoveSelected(item.type)
                        }
                        disabled={disabled}
                        className="absolute right-2 top-2 rounded-lg bg-black/70 px-3 py-2 text-xs font-medium text-white hover:bg-red-600 disabled:opacity-50"
                      >
                        Cancel replacement
                      </button>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 p-3">
                    <p className="text-xs text-gray-500">
                      {item.selectedImage
                        ? item.selectedImage.file.name
                        : "Current Supabase image"}
                    </p>

                    <label
                      className={`cursor-pointer rounded-lg border border-gray-300 px-3 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50 ${
                        disabled
                          ? "pointer-events-none opacity-50"
                          : ""
                      }`}
                    >
                      Replace image

                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
                        disabled={disabled}
                        onChange={(event) =>
                          handleFileChange(event, item.type)
                        }
                        className="hidden"
                      />
                    </label>

                    {item.type === "mobile" &&
                      item.existingUrl &&
                      !item.selectedImage && (
                        <button
                          type="button"
                          onClick={onRemoveExistingMobile}
                          disabled={disabled}
                          className="text-xs font-semibold text-red-600 hover:underline disabled:opacity-50"
                        >
                          Remove mobile image
                        </button>
                      )}
                  </div>
                </div>
              ) : (
                <label
                  className={`flex min-h-48 cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-gray-300 px-5 py-8 text-center transition ${
                    disabled
                      ? "cursor-not-allowed bg-gray-100 opacity-60"
                      : "hover:border-[#5a0f2a] hover:bg-gray-50"
                  }`}
                >
                  <span className="text-3xl text-gray-400">+</span>

                  <span className="mt-2 text-sm font-semibold text-gray-800">
                    Upload {item.title}
                  </span>

                  <span className="mt-1 text-xs text-gray-500">
                    JPEG, PNG, WebP, GIF or AVIF. Maximum 5MB.
                  </span>

                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
                    disabled={disabled}
                    onChange={(event) =>
                      handleFileChange(event, item.type)
                    }
                    className="hidden"
                  />
                </label>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
