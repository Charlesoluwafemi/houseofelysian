
"use client";

import { useState } from "react";
import ProductImageUploader, {
  type SelectedProductImage,
} from "./ProductImageUploader";

export type ProductOptionValueDraft = {
  id: string;
  value: string;
  images: SelectedProductImage[];
};

export type ProductOptionDraft = {
  id: string;
  name: string;
  isImageOption: boolean;
  values: ProductOptionValueDraft[];
};

type ProductOptionsEditorProps = {
  options: ProductOptionDraft[];
  onChange: (options: ProductOptionDraft[]) => void;
};

export default function ProductOptionsEditor({
  options,
  onChange,
}: ProductOptionsEditorProps) {
  function addOption() {
    onChange([
      ...options,
      {
        id: crypto.randomUUID(),
        name: "",
        isImageOption: false,
        values: [],
      },
    ]);
  }

  function updateOptionName(id: string, name: string) {
    onChange(
      options.map((option) =>
        option.id === id ? { ...option, name } : option
      )
    );
  }

  function toggleImageOption(id: string, enabled: boolean) {
    onChange(
      options.map((option) => ({
        ...option,
        isImageOption: option.id === id ? enabled : false,
      }))
    );
  }

  function removeOption(id: string) {
    onChange(options.filter((option) => option.id !== id));
  }

  function addValue(id: string, value: string) {
    const trimmedValue = value.trim();

    if (!trimmedValue) return;

    onChange(
      options.map((option) => {
        if (option.id !== id) return option;

        const alreadyExists = option.values.some(
          (existing) =>
            existing.value.toLowerCase() ===
            trimmedValue.toLowerCase()
        );

        if (alreadyExists) return option;

        return {
          ...option,
          values: [
            ...option.values,
            {
              id: crypto.randomUUID(),
              value: trimmedValue,
              images: [],
            },
          ],
        };
      })
    );
  }

  function removeValue(optionId: string, valueId: string) {
    onChange(
      options.map((option) =>
        option.id === optionId
          ? {
              ...option,
              values: option.values.filter(
                (item) => item.id !== valueId
              ),
            }
          : option
      )
    );
  }

  function updateValueImages(
    optionId: string,
    valueId: string,
    images: SelectedProductImage[]
  ) {
    onChange(
      options.map((option) =>
        option.id === optionId
          ? {
              ...option,
              values: option.values.map((item) =>
                item.id === valueId
                  ? { ...item, images }
                  : item
              ),
            }
          : option
      )
    );
  }

  return (
    <section className="rounded-xl border border-gray-200 bg-white p-4 sm:p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-gray-900">
            Product Options
          </h2>

          <p className="mt-1 text-sm leading-5 text-gray-500">
            Add variations customers can choose, such as length,
            texture or colour.
          </p>
        </div>

        <button
          type="button"
          onClick={addOption}
          className="w-full rounded-lg border border-[#5a0f2a] px-4 py-3 text-sm font-medium text-[#5a0f2a] transition hover:bg-[#5a0f2a] hover:text-white sm:w-auto sm:py-2"
        >
          + Add Option
        </button>
      </div>

      {options.length === 0 ? (
        <div className="mt-5 rounded-lg border border-dashed border-gray-300 bg-gray-50 px-4 py-8 text-center">
          <p className="text-sm font-medium text-gray-700">
            No product options added
          </p>

          <p className="mt-1 text-xs leading-5 text-gray-500">
            You can leave this empty if the product has no variations.
          </p>
        </div>
      ) : (
        <div className="mt-5 space-y-5">
          {options.map((option, index) => (
            <OptionCard
              key={option.id}
              option={option}
              index={index}
              onNameChange={updateOptionName}
              onToggleImageOption={toggleImageOption}
              onAddValue={addValue}
              onRemoveValue={removeValue}
              onUpdateValueImages={updateValueImages}
              onRemove={removeOption}
            />
          ))}
        </div>
      )}
    </section>
  );
}

type OptionCardProps = {
  option: ProductOptionDraft;
  index: number;
  onNameChange: (id: string, name: string) => void;
  onToggleImageOption: (id: string, enabled: boolean) => void;
  onAddValue: (id: string, value: string) => void;
  onRemoveValue: (optionId: string, valueId: string) => void;
  onUpdateValueImages: (
    optionId: string,
    valueId: string,
    images: SelectedProductImage[]
  ) => void;
  onRemove: (id: string) => void;
};

function OptionCard({
  option,
  index,
  onNameChange,
  onToggleImageOption,
  onAddValue,
  onRemoveValue,
  onUpdateValueImages,
  onRemove,
}: OptionCardProps) {
  const [value, setValue] = useState("");

  function handleAddValue() {
    onAddValue(option.id, value);
    setValue("");
  }

  return (
    <div className="rounded-lg border border-gray-200 p-4">
      <div className="flex items-start justify-between gap-3">
        <h3 className="text-sm font-semibold text-gray-800">
          Option {index + 1}
        </h3>

        <button
          type="button"
          onClick={() => onRemove(option.id)}
          className="text-xs font-medium text-red-600 hover:text-red-800"
        >
          Remove Option
        </button>
      </div>

      <div className="mt-4">
        <label className="mb-2 block text-sm font-medium text-gray-700">
          Option Name
        </label>

        <input
          type="text"
          value={option.name}
          onChange={(event) =>
            onNameChange(option.id, event.target.value)
          }
          placeholder="e.g. Length, Texture, Colour"
          className="w-full rounded-lg border border-gray-300 px-4 py-3 text-base outline-none focus:border-[#5a0f2a] sm:text-sm"
        />
      </div>

      <div className="mt-4">
        <label className="mb-2 block text-sm font-medium text-gray-700">
          Option Values
        </label>

        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            type="text"
            value={value}
            onChange={(event) => setValue(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                handleAddValue();
              }
            }}
            placeholder="e.g. 12 inches"
            className="min-w-0 flex-1 rounded-lg border border-gray-300 px-4 py-3 text-base outline-none focus:border-[#5a0f2a] sm:text-sm"
          />

          <button
            type="button"
            onClick={handleAddValue}
            disabled={!value.trim()}
            className="rounded-lg bg-[#5a0f2a] px-5 py-3 text-sm font-medium text-white hover:bg-[#451020] disabled:cursor-not-allowed disabled:opacity-50"
          >
            Add Value
          </button>
        </div>

        <p className="mt-2 text-xs text-gray-500">
          Add each available value separately.
        </p>
      </div>

      <div className="mt-5 rounded-lg border border-gray-200 bg-gray-50 p-3">
        <label className="flex cursor-pointer items-start gap-3">
          <input
            type="checkbox"
            checked={option.isImageOption}
            onChange={(event) =>
              onToggleImageOption(option.id, event.target.checked)
            }
            className="mt-1 h-4 w-4 accent-[#5a0f2a]"
          />

          <span>
            <span className="block text-sm font-medium text-gray-800">
              Use values to control product gallery
            </span>

            <span className="mt-1 block text-xs leading-5 text-gray-500">
              Enable this for Texture, Colour or another option whose
              selection should change the product images. Only one
              option can control the gallery.
            </span>
          </span>
        </label>
      </div>

      {option.values.length > 0 && (
        <div className="mt-4 space-y-4">
          {option.values.map((item) => (
            <div
              key={item.id}
              className="rounded-lg border border-gray-200 p-3 sm:p-4"
            >
              <div className="flex items-center justify-between gap-3">
                <span className="text-sm font-semibold text-gray-800">
                  {item.value}
                </span>

                <button
                  type="button"
                  onClick={() =>
                    onRemoveValue(option.id, item.id)
                  }
                  aria-label={`Remove ${item.value}`}
                  className="text-xs font-medium text-red-600 hover:text-red-800"
                >
                  Remove
                </button>
              </div>

              {option.isImageOption && (
                <div className="mt-3">
                  <p className="mb-2 text-xs leading-5 text-gray-500">
                    Images displayed when customers select{" "}
                    <strong>{item.value}</strong>.
                  </p>

            <ProductImageUploader
                title={`${item.value} Images`}
                description={`Upload images displayed when customers select ${item.value}.`}
                uploadLabel={`Upload ${item.value} images`}
                images={item.images}
                onChange={(images) =>
                    onUpdateValueImages(
                    option.id,
                    item.id,
                    images
                    )
                }
                />
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
