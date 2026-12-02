
"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  EditorContent,
  useEditor,
  type Editor,
} from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Image from "@tiptap/extension-image";
import Link from "@tiptap/extension-link";
import Underline from "@tiptap/extension-underline";
import TextAlign from "@tiptap/extension-text-align";
import Color from "@tiptap/extension-color";
import Highlight from "@tiptap/extension-highlight";
import { DOMParser as ProseMirrorDOMParser } from "@tiptap/pm/model";
import { TextStyle } from "@tiptap/extension-text-style";
import {
  Table,
  TableRow,
  TableHeader,
  TableCell,
} from "@tiptap/extension-table";
import Placeholder from "@tiptap/extension-placeholder";

import { createClient } from "@/lib/supabase/client";

type BlogPost = {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  content: Record<string, unknown>;
  cover_image_url: string | null;
  cover_image_storage_path: string | null;
  cover_image_alt: string | null;
  category: string | null;
  tags: string[];
  author_name: string;
  status: "draft" | "published";
  seo_title: string | null;
  meta_description: string | null;
  canonical_url: string | null;
};

type BlogEditorProps = {
  initialPost?: BlogPost;
};

const EMPTY_CONTENT = {
  type: "doc",
  content: [
    {
      type: "paragraph",
    },
  ],
};

function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

function ToolbarButton({
  editor,
  label,
  title,
  active = false,
  onClick,
}: {
  editor: Editor;
  label: string;
  title: string;
  active?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      onMouseDown={(event) => event.preventDefault()}
      onClick={onClick}
      className={`rounded-md border px-3 py-2 text-sm font-medium transition ${
        active
          ? "border-[#5a0f2a] bg-[#5a0f2a] text-white"
          : "border-gray-200 bg-white text-gray-700 hover:bg-gray-100"
      }`}
    >
      {label}
    </button>
  );
}

export default function BlogEditor({
  initialPost,
}: BlogEditorProps) {
  const router = useRouter();

  const coverInputRef = useRef<HTMLInputElement>(null);
  const contentImageInputRef = useRef<HTMLInputElement>(null);
  const selectionRef = useRef<{ from: number; to: number } | null>(null);

  const [title, setTitle] = useState(initialPost?.title ?? "");
  const [slug, setSlug] = useState(initialPost?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(
    Boolean(initialPost?.slug)
  );
  const [excerpt, setExcerpt] = useState(
    initialPost?.excerpt ?? ""
  );
  const [category, setCategory] = useState(
    initialPost?.category ?? ""
  );
  const [tags, setTags] = useState(
    initialPost?.tags?.join(", ") ?? ""
  );
  const [authorName, setAuthorName] = useState(
    initialPost?.author_name ?? "Everything Hair & Co."
  );

  const [coverImageUrl, setCoverImageUrl] = useState(
    initialPost?.cover_image_url ?? ""
  );
  const [coverImagePath, setCoverImagePath] = useState(
    initialPost?.cover_image_storage_path ?? ""
  );
  const [coverImageAlt, setCoverImageAlt] = useState(
    initialPost?.cover_image_alt ?? ""
  );

  const [seoTitle, setSeoTitle] = useState(
    initialPost?.seo_title ?? ""
  );
  const [metaDescription, setMetaDescription] = useState(
    initialPost?.meta_description ?? ""
  );
  const [canonicalUrl, setCanonicalUrl] = useState(
    initialPost?.canonical_url ?? ""
  );

  const [isSaving, setIsSaving] = useState(false);
  const [isUploadingCover, setIsUploadingCover] = useState(false);
  const [isUploadingContentImage, setIsUploadingContentImage] =
    useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

    const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        link: false,
        underline: false,
      }),
      Underline,
      Link.configure({
        openOnClick: false,
        HTMLAttributes: {
          class: "underline",
          rel: "noopener noreferrer",
        },
      }),
      Image.configure({
        inline: false,
        allowBase64: false,
        HTMLAttributes: {
          class: "my-6 max-w-full rounded-xl",
        },
      }),
      TextStyle,
      Color,
      Highlight.configure({
        multicolor: true,
      }),
      TextAlign.configure({
        types: ["heading", "paragraph"],
      }),
      Table.configure({
        resizable: true,
      }),
      TableRow,
      TableHeader,
      TableCell,
      Placeholder.configure({
        placeholder: "Start writing your article here...",
      }),
    ],
    content: initialPost?.content ?? EMPTY_CONTENT,

    onSelectionUpdate: ({ editor }) => {
      selectionRef.current = {
        from: editor.state.selection.from,
        to: editor.state.selection.to,
      };
    },

    editorProps: {
  attributes: {
    class:
      "max-w-none min-h-[400px] px-5 py-6 bg-[#9B7BC1] text-white focus:outline-none [&_p]:text-white [&_h1]:text-white [&_h2]:text-white [&_h3]:text-white [&_h4]:text-white [&_strong]:text-white [&_em]:text-white [&_a]:text-white [&_blockquote]:border-white [&_blockquote]:text-white [&_li]:text-white [&_ul]:list-disc [&_ol]:list-decimal [&_ul]:list-outside [&_ol]:list-outside [&_li]:pl-1 [&_li_p]:my-0 [&_table]:border-collapse [&_td]:border [&_td]:border-white/50 [&_th]:border [&_th]:border-white/50 [&_th]:p-2 [&_td]:p-2",
  },

      handlePaste: (view, event) => {
        const text = event.clipboardData?.getData("text/plain");

        if (!text) return false;

        const lines = text.replace(/\r\n?/g, "\n").split("\n");

        const hasList = lines.some((line) =>
          /^\s*(?:[-*•]|\d+[.)])\s+/.test(line)
        );

        if (!hasList) return false;

        const container = document.createElement("div");

        let currentList: HTMLOListElement | HTMLUListElement | null =
          null;

        let currentListType: "bullet" | "ordered" | null = null;

        for (const line of lines) {
          const trimmed = line.trim();

          if (!trimmed) {
            currentList = null;
            currentListType = null;
            continue;
          }

          const match = trimmed.match(
            /^(?:([-*•])|(\d+[.)]))\s+(.*)$/
          );

          if (match) {
            const listType = match[2] ? "ordered" : "bullet";

            if (!currentList || currentListType !== listType) {
              currentList =
                listType === "ordered"
                  ? document.createElement("ol")
                  : document.createElement("ul");

              container.appendChild(currentList);
              currentListType = listType;
            }

            const item = document.createElement("li");
            item.textContent = match[3];
            currentList.appendChild(item);
          } else {
            currentList = null;
            currentListType = null;

            const paragraph = document.createElement("p");
            paragraph.textContent = trimmed;
            container.appendChild(paragraph);
          }
        }

        const slice = ProseMirrorDOMParser.fromSchema(
          view.state.schema
        ).parseSlice(container);

        view.dispatch(
          view.state.tr.replaceSelection(slice).scrollIntoView()
        );

        return true;
      },
    },
  });

  useEffect(() => {
    return () => {
      editor?.destroy();
    };
  }, [editor]);

  async function uploadImage(file: File) {
    const supabase = createClient();

    const {
      data: { session },
      error: sessionError,
    } = await supabase.auth.getSession();

    if (sessionError || !session?.access_token) {
      throw new Error("Your session has expired. Please sign in again.");
    }

    const tokenResponse = await fetch(
      "/api/admin/storage/blog-image-upload-url",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          content_type: file.type,
        }),
      }
    );

    const uploadData = await tokenResponse.json().catch(() => ({}));

    if (!tokenResponse.ok) {
      throw new Error(
        uploadData.detail || "Unable to prepare image upload."
      );
    }

    const { bucket, path, token } = uploadData;

    const { error: uploadError } = await supabase.storage
      .from(bucket)
      .uploadToSignedUrl(path, token, file, {
        contentType: file.type,
        upsert: false,
      });

    if (uploadError) {
      throw new Error(uploadError.message);
    }

    const {
      data: { publicUrl },
    } = supabase.storage.from(bucket).getPublicUrl(path);

    return {
      url: publicUrl,
      path,
    };
  }

  async function handleCoverUpload(file?: File) {
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setErrorMessage("Please select a valid image.");
      return;
    }

    setErrorMessage("");
    setSuccessMessage("");
    setIsUploadingCover(true);

    try {
      const uploaded = await uploadImage(file);

      setCoverImageUrl(uploaded.url);
      setCoverImagePath(uploaded.path);
      setSuccessMessage("Cover image uploaded successfully.");
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Cover image upload failed."
      );
    } finally {
      setIsUploadingCover(false);

      if (coverInputRef.current) {
        coverInputRef.current.value = "";
      }
    }
  }

  async function handleContentImageUpload(file?: File) {
    if (!file || !editor) return;

    if (!file.type.startsWith("image/")) {
      setErrorMessage("Please select a valid image.");
      return;
    }

    setErrorMessage("");
    setSuccessMessage("");
    setIsUploadingContentImage(true);

    try {
      const uploaded = await uploadImage(file);

      editor
        .chain()
        .focus()
        .setImage({
          src: uploaded.url,
          alt: file.name.replace(/\.[^/.]+$/, ""),
        })
        .run();

      setSuccessMessage("Image inserted into your article.");
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Image upload failed."
      );
    } finally {
      setIsUploadingContentImage(false);

      if (contentImageInputRef.current) {
        contentImageInputRef.current.value = "";
      }
    }
  }

  function addLink() {
    if (!editor) return;

    const previousUrl = editor.getAttributes("link").href;
    const url = window.prompt("Enter the link URL", previousUrl || "");

    if (url === null) return;

    if (!url.trim()) {
      editor.chain().focus().extendMarkRange("link").unsetLink().run();
      return;
    }

    editor
      .chain()
      .focus()
      .extendMarkRange("link")
      .setLink({ href: url.trim() })
      .run();
  }

  async function handleSave(
    articleStatus: "draft" | "published"
  ) {
    setErrorMessage("");
    setSuccessMessage("");

    if (!title.trim()) {
      setErrorMessage("Please enter an article title.");
      return;
    }

    if (!slug.trim()) {
      setErrorMessage("Please enter an article URL slug.");
      return;
    }

    if (!editor) {
      setErrorMessage("The article editor is not ready.");
      return;
    }

    if (isSaving) return;

    setIsSaving(true);

    try {
      const supabase = createClient();

      const {
        data: { session },
        error: sessionError,
      } = await supabase.auth.getSession();

      if (sessionError || !session?.access_token) {
        throw new Error(
          "Your session has expired. Please sign in again."
        );
      }

      const payload = {
        title: title.trim(),
        slug: slug.trim(),
        excerpt: excerpt.trim() || null,
        content: editor.getJSON(),
        cover_image_url: coverImageUrl || null,
        cover_image_storage_path: coverImagePath || null,
        cover_image_alt: coverImageAlt.trim() || null,
        category: category.trim() || null,
        tags: tags
          .split(",")
          .map((tag) => tag.trim())
          .filter(Boolean),
        author_name: authorName.trim(),
        status: articleStatus,
        seo_title: seoTitle.trim() || null,
        meta_description: metaDescription.trim() || null,
        canonical_url: canonicalUrl.trim() || null,
      };

      const isEditing = Boolean(initialPost?.id);

      const response = await fetch(
        isEditing
          ? `/api/admin/blog/${initialPost!.id}`
          : "/api/admin/blog",
        {
          method: isEditing ? "PATCH" : "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${session.access_token}`,
          },
          body: JSON.stringify(payload),
        }
      );

      const responseData = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          responseData.detail ||
            "Unable to save your article. Please try again."
        );
      }

      setSuccessMessage(
        articleStatus === "published"
          ? "Your article has been published."
          : "Your article has been saved as a draft."
      );

      router.push(`/admin/blog/${responseData.id}`);
      router.refresh();
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Something went wrong while saving your article."
      );
    } finally {
      setIsSaving(false);
    }
  }

  if (!editor) {
    return (
      <div className="rounded-xl border border-gray-200 bg-white p-8 text-center text-gray-500">
        Loading article editor...
      </div>
    );
  }

  return (
    <form
  onSubmit={(event) => {
    event.preventDefault();
    void handleSave("published");
  }}
  className="space-y-6"
>
  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
    <div>
      <p className="text-sm font-medium text-[#8b5368]">
        STORE CONTENT
      </p>

      <h1 className="mt-1 text-3xl font-bold text-gray-900">
        {initialPost ? "Edit article" : "Write an article"}
      </h1>

      <p className="mt-2 text-sm text-gray-500">
        Create and format your Everything Hair & Co. blog content.
      </p>
    </div>

    <div className="flex flex-wrap gap-2">
      <button
        type="button"
        disabled={isSaving}
        onClick={() => void handleSave("draft")}
        className="rounded-lg border border-gray-300 bg-white px-5 py-3 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50"
      >
        {isSaving ? "Saving..." : "Save draft"}
      </button>

      <button
        type="submit"
        disabled={isSaving}
        className="rounded-lg bg-[#5B2E91] px-5 py-3 text-sm font-semibold text-white hover:bg-[#492477] disabled:opacity-50"
      >
        {isSaving ? "Saving..." : "Publish article"}
      </button>
    </div>
  </div>

  {errorMessage && (
    <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
      {errorMessage}
    </div>
  )}

  {successMessage && (
    <div className="rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-700">
      {successMessage}
    </div>
  )}

  <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
    <div className="space-y-6">
      <section className="space-y-5 rounded-xl border border-gray-200 bg-white p-5">
        <div>
          <label className="mb-2 block text-sm font-semibold text-gray-800">
            Article title
          </label>

          <input
            type="text"
            value={title}
            onChange={(event) => {
              const value = event.target.value;
              setTitle(value);

              if (!slugTouched) {
                setSlug(slugify(value));
              }
            }}
            maxLength={250}
            placeholder="Enter your article title"
            className="w-full rounded-lg border border-gray-300 px-4 py-3 text-lg text-gray-900 outline-none focus:border-[#8b5368] focus:ring-2 focus:ring-[#8b5368]/10"
            required
          />
        </div>

        <div>
          <label className="mb-2 block text-sm font-semibold text-gray-800">
            URL slug
          </label>

          <div className="flex items-center rounded-lg border border-gray-300 focus-within:border-[#8b5368]">
            <span className="whitespace-nowrap border-r border-gray-200 bg-gray-50 px-3 py-3 text-sm text-gray-500">
              /blog/
            </span>

            <input
              type="text"
              value={slug}
              onChange={(event) => {
                setSlug(slugify(event.target.value));
                setSlugTouched(true);
              }}
              maxLength={300}
              placeholder="your-article-url"
              className="min-w-0 flex-1 rounded-r-lg px-3 py-3 text-sm text-gray-900 outline-none"
              required
            />
          </div>
        </div>

        <div>
          <label className="mb-2 block text-sm font-semibold text-gray-800">
            Article excerpt
          </label>

          <textarea
            value={excerpt}
            onChange={(event) => setExcerpt(event.target.value)}
            rows={3}
            placeholder="Write a short introduction for your article..."
            className="w-full rounded-lg border border-gray-300 px-4 py-3 text-sm text-gray-900 outline-none focus:border-[#8b5368]"
          />
        </div>
      </section>

      <section className="overflow-hidden rounded-xl border border-gray-200 bg-white">
        <div className="border-b border-gray-200 p-5">
          <h2 className="font-semibold text-gray-900">
            Article content
          </h2>

          <p className="mt-1 text-sm text-gray-500">
            Format your article just like a document editor.
          </p>
        </div>

        <div className="flex flex-wrap gap-2 border-b border-gray-200 bg-gray-50 p-3">
          <ToolbarButton
            editor={editor}
            label="B"
            title="Bold"
            active={editor.isActive("bold")}
            onClick={() =>
              editor.chain().focus().toggleBold().run()
            }
          />

          <ToolbarButton
            editor={editor}
            label="I"
            title="Italic"
            active={editor.isActive("italic")}
            onClick={() =>
              editor.chain().focus().toggleItalic().run()
            }
          />

          <ToolbarButton
            editor={editor}
            label="U"
            title="Underline"
            active={editor.isActive("underline")}
            onClick={() =>
              editor.chain().focus().toggleUnderline().run()
            }
          />

          <ToolbarButton
            editor={editor}
            label="S"
            title="Strikethrough"
            active={editor.isActive("strike")}
            onClick={() =>
              editor.chain().focus().toggleStrike().run()
            }
          />

          {/* Heading selector */}
          <select
            aria-label="Text heading"
            defaultValue="paragraph"
            onMouseDown={() => {
              const { from, to } = editor.state.selection;
              selectionRef.current = { from, to };
            }}
            onChange={(event) => {
              const value = event.target.value;
              const savedSelection = selectionRef.current;

              let chain = editor.chain().focus();

              if (savedSelection) {
                chain = chain.setTextSelection(savedSelection);
              }

              if (value === "paragraph") {
                chain.setParagraph().run();
              } else {
                chain
                  .setHeading({
                    level: Number(value) as 1 | 2 | 3,
                  })
                  .run();
              }

              selectionRef.current = null;
            }}
            className="rounded-md border border-gray-200 bg-white px-3 py-2 text-sm text-gray-700"
          >
            <option value="paragraph">Paragraph</option>
            <option value="1">Heading 1</option>
            <option value="2">Heading 2</option>
            <option value="3">Heading 3</option>
          </select>

          {/* Text colour */}
          <label className="flex cursor-pointer items-center gap-2 rounded-md border border-gray-200 bg-white px-3 py-2 text-sm text-gray-700">
            Text colour

            <input
              type="color"
              aria-label="Text colour"
              defaultValue="#5B2E91"
              onMouseDown={() => {
                const { from, to } = editor.state.selection;
                selectionRef.current = { from, to };
              }}
              onChange={(event) => {
                const savedSelection = selectionRef.current;
                let chain = editor.chain().focus();

                if (savedSelection) {
                  chain = chain.setTextSelection(savedSelection);
                }

                chain.setColor(event.target.value).run();
                selectionRef.current = null;
              }}
              className="h-5 w-6 cursor-pointer border-0 bg-transparent p-0"
            />
          </label>

          {/* Highlight */}
          <label className="flex cursor-pointer items-center gap-2 rounded-md border border-gray-200 bg-white px-3 py-2 text-sm text-gray-700">
            Highlight

            <input
              type="color"
              aria-label="Highlight colour"
              defaultValue="#FFF0B3"
              onMouseDown={() => {
                const { from, to } = editor.state.selection;
                selectionRef.current = { from, to };
              }}
              onChange={(event) => {
                const savedSelection = selectionRef.current;
                let chain = editor.chain().focus();

                if (savedSelection) {
                  chain = chain.setTextSelection(savedSelection);
                }

                chain
                  .setHighlight({ color: event.target.value })
                  .run();

                selectionRef.current = null;
              }}
              className="h-5 w-6 cursor-pointer border-0 bg-transparent p-0"
            />
          </label>

          <ToolbarButton
            editor={editor}
            label="• List"
            title="Bullet list"
            active={editor.isActive("bulletList")}
            onClick={() =>
              editor.chain().focus().toggleBulletList().run()
            }
          />

          <ToolbarButton
            editor={editor}
            label="1. List"
            title="Numbered list"
            active={editor.isActive("orderedList")}
            onClick={() =>
              editor.chain().focus().toggleOrderedList().run()
            }
          />

          <ToolbarButton
            editor={editor}
            label="❝"
            title="Blockquote"
            active={editor.isActive("blockquote")}
            onClick={() =>
              editor.chain().focus().toggleBlockquote().run()
            }
          />

          <ToolbarButton
            editor={editor}
            label="↗"
            title="Add link"
            active={editor.isActive("link")}
            onClick={addLink}
          />

          <ToolbarButton
            editor={editor}
            label="←"
            title="Align left"
            active={editor.isActive({ textAlign: "left" })}
            onClick={() =>
              editor.chain().focus().setTextAlign("left").run()
            }
          />

          <ToolbarButton
            editor={editor}
            label="↔"
            title="Align centre"
            active={editor.isActive({ textAlign: "center" })}
            onClick={() =>
              editor.chain().focus().setTextAlign("center").run()
            }
          />

          <ToolbarButton
            editor={editor}
            label="→"
            title="Align right"
            active={editor.isActive({ textAlign: "right" })}
            onClick={() =>
              editor.chain().focus().setTextAlign("right").run()
            }
          />

          <ToolbarButton
            editor={editor}
            label="⊞"
            title="Insert table"
            onClick={() =>
              editor
                .chain()
                .focus()
                .insertTable({
                  rows: 3,
                  cols: 3,
                  withHeaderRow: true,
                })
                .run()
            }
          />

          <ToolbarButton
            editor={editor}
            label="—"
            title="Horizontal divider"
            onClick={() =>
              editor.chain().focus().setHorizontalRule().run()
            }
          />

          <button
            type="button"
            onClick={() => contentImageInputRef.current?.click()}
            disabled={isUploadingContentImage}
            className="rounded-md border border-gray-200 bg-white px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100 disabled:opacity-50"
          >
            {isUploadingContentImage ? "Uploading..." : "Insert image"}
          </button>

          <input
            ref={contentImageInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
            className="hidden"
            onChange={(event) =>
              void handleContentImageUpload(event.target.files?.[0])
            }
          />

          <ToolbarButton
            editor={editor}
            label="↶"
            title="Undo"
            onClick={() => editor.chain().focus().undo().run()}
          />

          <ToolbarButton
            editor={editor}
            label="↷"
            title="Redo"
            onClick={() => editor.chain().focus().redo().run()}
          />
        </div>

        <EditorContent editor={editor} />

        <div className="border-t border-gray-100 px-5 py-3 text-xs text-gray-400">
          Your article content is saved as rich-text JSON.
        </div>
      </section>

      <section className="space-y-5 rounded-xl border border-gray-200 bg-white p-5">
        <div>
          <h2 className="font-semibold text-gray-900">
            Search engine optimisation
          </h2>

          <p className="mt-1 text-sm text-gray-500">
            Control how this article appears in search results.
          </p>
        </div>

        <div>
          <label className="mb-2 block text-sm font-semibold text-gray-800">
            SEO title
          </label>

          <input
            type="text"
            value={seoTitle}
            onChange={(event) => setSeoTitle(event.target.value)}
            maxLength={200}
            placeholder="SEO title (optional)"
            className="w-full rounded-lg border border-gray-300 px-4 py-3 text-sm text-gray-900 outline-none focus:border-[#8b5368]"
          />

          <p className="mt-1 text-right text-xs text-gray-400">
            {seoTitle.length}/200
          </p>
        </div>

        <div>
          <label className="mb-2 block text-sm font-semibold text-gray-800">
            Meta description
          </label>

          <textarea
            value={metaDescription}
            onChange={(event) =>
              setMetaDescription(event.target.value)
            }
            maxLength={320}
            rows={3}
            placeholder="Describe this article for search engines..."
            className="w-full rounded-lg border border-gray-300 px-4 py-3 text-sm text-gray-900 outline-none focus:border-[#8b5368]"
          />

          <p className="mt-1 text-right text-xs text-gray-400">
            {metaDescription.length}/320
          </p>
        </div>

        <div>
          <label className="mb-2 block text-sm font-semibold text-gray-800">
            Canonical URL
          </label>

          <input
            type="url"
            value={canonicalUrl}
            onChange={(event) =>
              setCanonicalUrl(event.target.value)
            }
            maxLength={1000}
            placeholder="https://example.com/blog/article"
            className="w-full rounded-lg border border-gray-300 px-4 py-3 text-sm text-gray-900 outline-none focus:border-[#8b5368]"
          />
        </div>
      </section>
    </div>

    <aside className="space-y-6">
      <section className="space-y-4 rounded-xl border border-gray-200 bg-white p-5">
        <h2 className="font-semibold text-gray-900">
          Article settings
        </h2>

        <div>
          <label className="mb-2 block text-sm font-semibold text-gray-800">
            Category
          </label>

          <input
            type="text"
            value={category}
            onChange={(event) => setCategory(event.target.value)}
            maxLength={100}
            placeholder="e.g. Hair Care"
            className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm text-gray-900 outline-none focus:border-[#8b5368]"
          />
        </div>

        <div>
          <label className="mb-2 block text-sm font-semibold text-gray-800">
            Tags
          </label>

          <input
            type="text"
            value={tags}
            onChange={(event) => setTags(event.target.value)}
            placeholder="Wigs, Hair care, Beauty"
            className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm text-gray-900 outline-none focus:border-[#8b5368]"
          />

          <p className="mt-1 text-xs text-gray-400">
            Separate tags with commas.
          </p>
        </div>

        <div>
          <label className="mb-2 block text-sm font-semibold text-gray-800">
            Author
          </label>

          <input
            type="text"
            value={authorName}
            onChange={(event) =>
              setAuthorName(event.target.value)
            }
            maxLength={150}
            required
            className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm text-gray-900 outline-none focus:border-[#8b5368]"
          />
        </div>
      </section>

      <section className="space-y-4 rounded-xl border border-gray-200 bg-white p-5">
        <div>
          <h2 className="font-semibold text-gray-900">
            Cover image
          </h2>

          <p className="mt-1 text-sm text-gray-500">
            Choose the main image for your article.
          </p>
        </div>

        {coverImageUrl ? (
          <img
            src={coverImageUrl}
            alt={coverImageAlt || "Article cover"}
            className="aspect-video w-full rounded-lg border border-gray-200 object-cover"
          />
        ) : (
          <div className="flex aspect-video items-center justify-center rounded-lg border-2 border-dashed border-gray-200 bg-gray-50 text-sm text-gray-400">
            No cover image selected
          </div>
        )}

        <button
          type="button"
          disabled={isUploadingCover}
          onClick={() => coverInputRef.current?.click()}
          className="w-full rounded-lg border border-gray-300 px-4 py-3 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50"
        >
          {isUploadingCover
            ? "Uploading image..."
            : coverImageUrl
              ? "Change cover image"
              : "Upload cover image"}
        </button>

        <input
          ref={coverInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
          className="hidden"
          onChange={(event) =>
            void handleCoverUpload(event.target.files?.[0])
          }
        />

        <div>
          <label className="mb-2 block text-sm font-semibold text-gray-800">
            Image alt text
          </label>

          <input
            type="text"
            value={coverImageAlt}
            onChange={(event) =>
              setCoverImageAlt(event.target.value)
            }
            maxLength={300}
            placeholder="Describe the cover image"
            className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm text-gray-900 outline-none focus:border-[#8b5368]"
          />
        </div>

        {coverImageUrl && (
          <button
            type="button"
            onClick={() => {
              setCoverImageUrl("");
              setCoverImagePath("");
              setCoverImageAlt("");
            }}
            className="text-sm font-medium text-red-600 hover:underline"
          >
            Remove cover image
          </button>
        )}
      </section>

      <section className="rounded-xl border border-gray-200 bg-white p-5">
        <h2 className="font-semibold text-gray-900">
          Publishing
        </h2>

        <p className="mt-2 text-sm text-gray-500">
          {initialPost?.status === "published"
            ? "This article is currently published."
            : "This article is currently a draft."}
        </p>

        <div className="mt-4 space-y-2">
          <button
            type="button"
            disabled={isSaving}
            onClick={() => void handleSave("draft")}
            className="w-full rounded-lg border border-gray-300 px-4 py-3 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50"
          >
            Save as draft
          </button>

          <button
            type="button"
            disabled={isSaving}
            onClick={() => void handleSave("published")}
            className="w-full rounded-lg bg-[#5B2E91] px-4 py-3 text-sm font-semibold text-white hover:bg-[#492477] disabled:opacity-50"
          >
            Publish article
          </button>
        </div>
      </section>
    </aside>
  </div>
</form>
)}