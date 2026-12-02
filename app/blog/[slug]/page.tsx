
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Header from "../../../components/Header";
import Footer from "../../../components/Footer";
import { Fragment, type ReactNode } from "react";

export const dynamic = "force-dynamic";

type BlogPost = {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  content: Record<string, unknown>;
  cover_image_url: string | null;
  cover_image_alt: string | null;
  category: string | null;
  tags: string[];
  author_name: string;
  status: "draft" | "published";
  published_at: string | null;
  created_at: string;
  seo_title: string | null;
  meta_description: string | null;
  canonical_url: string | null;
};

type JsonMark = {
  type?: string;
  attrs?: Record<string, unknown>;
};

type JsonNode = {
  type?: string;
  text?: string;
  attrs?: Record<string, unknown>;
  marks?: JsonMark[];
  content?: JsonNode[];
};

const SITE_URL = "http://localhost:3000";

async function getBlogPost(slug: string): Promise<BlogPost | null> {
  const apiBaseUrl = process.env.API_BASE_URL;

  if (!apiBaseUrl) {
    console.error("API_BASE_URL is not configured.");
    return null;
  }

  try {
    const response = await fetch(
      `${apiBaseUrl.replace(/\/+$/, "")}/api/v1/blog/${encodeURIComponent(slug)}`,
      { cache: "no-store" }
    );

    if (response.status === 404) {
      return null;
    }

    if (!response.ok) {
      console.error("Unable to fetch article:", response.status);
      return null;
    }

    return await response.json();
  } catch (error) {
    console.error("Error fetching article:", error);
    return null;
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = await getBlogPost(slug);

  if (!post) {
    return {
      title: "Article Not Found | House Of Elysian",
      robots: { index: false, follow: false },
    };
  }

  const title =
    post.seo_title || `${post.title} | House Of Elysian`;

  const description =
    post.meta_description ||
    post.excerpt ||
    "Discover fashion stories, style inspiration and elegant dressing ideas from House Of Elysian.";

  const canonical =
    post.canonical_url || `${SITE_URL}/blog/${post.slug}`;

  return {
    title,
    description,
    alternates: {
      canonical,
    },
    openGraph: {
      type: "article",
      title,
      description,
      url: canonical,
      siteName: "House Of Elysian",
      publishedTime: post.published_at ?? undefined,
      authors: [post.author_name],
      images: post.cover_image_url
        ? [
            {
              url: post.cover_image_url,
              alt: post.cover_image_alt || post.title,
            },
          ]
        : [],
    },
    twitter: {
      card: post.cover_image_url ? "summary_large_image" : "summary",
      title,
      description,
      images: post.cover_image_url
        ? [post.cover_image_url]
        : [],
    },
  };
}

function safeUrl(value: unknown): string | null {
  if (typeof value !== "string") return null;

  const url = value.trim();

  if (url.startsWith("/") && !url.startsWith("//")) {
    return url;
  }

  try {
    const parsed = new URL(url);

    if (
      ["http:", "https:", "mailto:", "tel:"].includes(parsed.protocol)
    ) {
      return url;
    }
  } catch {
    return null;
  }

  return null;
}

function safeColor(value: unknown): string | undefined {
  if (
    typeof value === "string" &&
    /^#[0-9a-f]{3,8}$/i.test(value)
  ) {
    return value;
  }

  return undefined;
}

function renderMarks(
  content: ReactNode,
  marks: JsonMark[] = []
): ReactNode {
  return marks.reduceRight<ReactNode>((child, mark) => {
    switch (mark.type) {
      case "bold":
        return <strong>{child}</strong>;

      case "italic":
        return <em>{child}</em>;

      case "underline":
        return <u>{child}</u>;

      case "strike":
        return <s>{child}</s>;

      case "code":
        return (
          <code className="rounded bg-[#F3EADF] px-1 py-0.5 text-sm !text-[#4B2E1E]">
            {child}
          </code>
        );

      case "link": {
        const href = safeUrl(mark.attrs?.href);

        if (!href) return child;

        return (
          <a
            href={href}
            target={href.startsWith("http") ? "_blank" : undefined}
            rel="noopener noreferrer"
            className="font-medium !text-[#0B3D2E] underline underline-offset-4"
          >
            {child}
          </a>
        );
      }

      case "textStyle":
        return <span className="!text-[#4B2E1E]">{child}</span>;

      case "highlight": {
        const color = safeColor(mark.attrs?.color);

        return (
          <mark
            style={{
              backgroundColor: color || "#F3EADF",
              padding: "0 3px",
            }}
          >
            {child}
          </mark>
        );
      }

      default:
        return child;
    }
  }, content);
}

function renderNode(node: JsonNode, index: number): ReactNode {
  const children = (node.content ?? []).map((child, childIndex) =>
    renderNode(child, childIndex)
  );

  const alignment = ["left", "center", "right", "justify"].includes(
    String(node.attrs?.textAlign)
  )
    ? (node.attrs?.textAlign as
        | "left"
        | "center"
        | "right"
        | "justify")
    : undefined;

  const alignedStyle = alignment
    ? { textAlign: alignment }
    : undefined;

  switch (node.type) {
    case "text":
  return (
    <Fragment key={index}>
      {renderMarks(node.text ?? "", node.marks)}
    </Fragment>
  );

    case "doc":
      return <>{children}</>;

    case "paragraph":
      return (
        <p
          key={index}
          style={alignedStyle}
          className="m-0 min-h-[1em] !text-[#4B2E1E]/85 leading-8"
        >
          {children}
        </p>
      );

    case "heading": {
      const level = Number(node.attrs?.level);

      if (level === 1) {
        return (
          <h2
            key={index}
            style={alignedStyle}
            className="!text-[#4B2E1E]"
          >
            {children}
          </h2>
        );
      }

      if (level === 3) {
        return (
          <h4
            key={index}
            style={alignedStyle}
            className="!text-[#4B2E1E]"
          >
            {children}
          </h4>
        );
      }

      return (
        <h3
          key={index}
          style={alignedStyle}
          className="!text-[#4B2E1E]"
        >
          {children}
        </h3>
      );
    }

    case "bulletList":
      return (
        <ul key={index} className="list-disc pl-5 !text-[#4B2E1E]">
          {children}
        </ul>
      );

    case "orderedList":
      return (
        <ol
          key={index}
          start={
            typeof node.attrs?.start === "number"
              ? node.attrs.start
              : 1
          }
          className="list-decimal pl-5 !text-[#4B2E1E]"
        >
          {children}
        </ol>
      );

    case "listItem":
      return (
        <li key={index} className="!text-[#4B2E1E]">
          {children}
        </li>
      );

    case "blockquote":
      return (
        <blockquote
          key={index}
          className="border-l-4 border-[#D6B477] pl-4 !text-[#4B2E1E]/85"
        >
          {children}
        </blockquote>
      );

    case "horizontalRule":
      return <hr key={index} className="border-[#D6B477]/50" />;

    case "hardBreak":
      return <br key={index} />;

    case "image": {
      const src = safeUrl(node.attrs?.src);

      if (!src) return null;

      return (
        <figure key={index} className="my-8">
          <img
            src={src}
            alt={
              typeof node.attrs?.alt === "string"
                ? node.attrs.alt
                : ""
            }
            className="mx-auto h-auto max-w-full"
            loading="lazy"
          />

          {typeof node.attrs?.title === "string" &&
            node.attrs.title && (
              <figcaption className="mt-3 text-center text-sm !text-[#4B2E1E]/70">
                {node.attrs.title}
              </figcaption>
            )}
        </figure>
      );
    }

    case "table":
      return (
        <div key={index} className="my-8 overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <tbody>{children}</tbody>
          </table>
        </div>
      );

    case "tableRow":
      return <tr key={index}>{children}</tr>;

    case "tableHeader":
      return (
        <th
          key={index}
          className="border border-[#D6B477]/40 bg-[#F3EADF] px-4 py-3 font-semibold !text-[#4B2E1E]"
        >
          {children}
        </th>
      );

    case "tableCell":
      return (
        <td
          key={index}
          className="border border-[#D6B477]/30 px-4 py-3 !text-[#4B2E1E]"
        >
          {children}
        </td>
      );

    default:
      return <>{children}</>;
  }
}

function formatDate(date: string) {
  return new Date(date).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export default async function BlogArticlePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = await getBlogPost(slug);

  if (!post) {
    notFound();
  }

  const canonical =
    post.canonical_url || `${SITE_URL}/blog/${post.slug}`;

  const structuredData = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.meta_description || post.excerpt || "",
    image: post.cover_image_url
      ? [post.cover_image_url]
      : undefined,
    author: {
      "@type": "Person",
      name: post.author_name,
    },
    publisher: {
      "@type": "Organization",
      name: "House Of Elysian",
      url: SITE_URL,
    },
    datePublished: post.published_at || post.created_at,
    dateModified: post.created_at,
    mainEntityOfPage: canonical,
  };

  const structuredDataJson = JSON.stringify(structuredData).replace(
    /</g,
    "\\u003c"
  );

  return (
    <main className="min-h-screen w-full overflow-x-hidden bg-[#FFF8EF] text-[#4B2E1E]">
      <Header />

      <article className="bg-[#FFF8EF] text-[#4B2E1E]">
        {/* Article heading */}
        <header className="mx-auto max-w-4xl px-5 pb-10 pt-12 sm:px-8 sm:pt-16">
          <Link
            href="/blog"
            className="inline-flex items-center gap-2 text-sm font-semibold text-[#0B3D2E] hover:underline"
          >
            ← Back to Journal
          </Link>

          {post.category && (
            <p className="mt-8 text-xs font-semibold uppercase tracking-[0.25em] text-[#B18B50]">
              {post.category}
            </p>
          )}

          <h1 className="mt-4 text-3xl font-semibold leading-tight text-[#4B2E1E] sm:text-4xl lg:text-5xl">
            {post.title}
          </h1>

          {post.excerpt && (
            <p className="mt-6 text-lg leading-8 text-[#4B2E1E]/75">
              {post.excerpt}
            </p>
          )}

          <div className="mt-7 flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-[#D6B477]/30 pb-7 text-sm text-[#4B2E1E]/65">
            <span>By {post.author_name}</span>

            <span aria-hidden="true">•</span>

            <time dateTime={post.published_at || post.created_at}>
              {formatDate(post.published_at || post.created_at)}
            </time>
          </div>
        </header>

        {/* Cover image */}
        {post.cover_image_url && (
          <div className="mx-auto max-w-6xl px-5 sm:px-8">
            <img
              src={post.cover_image_url}
              alt={post.cover_image_alt || post.title}
              className="max-h-[600px] w-full object-cover"
            />
          </div>
        )}

        {/* Article content */}
        <section className="w-full bg-[#FFF8EF]">
          <div className="mx-auto max-w-4xl px-5 py-12 sm:px-8 sm:py-16">
            {renderNode(post.content as JsonNode, 0)}
          </div>
        </section>

        {/* Topics and links */}
        <div className="mx-auto max-w-4xl px-5 sm:px-8">
          {post.tags?.length > 0 && (
            <div className="mt-12 flex flex-wrap items-center gap-2 border-t border-[#D6B477]/30 pt-8">
              <span className="mr-2 text-sm font-semibold text-[#4B2E1E]">
                Topics:
              </span>

              {post.tags.map((tag) => (
                <span
                  key={tag}
                  className="bg-[#F3EADF] px-3 py-1 text-xs font-medium text-[#4B2E1E]"
                >
                  {tag}
                </span>
              ))}
            </div>
          )}

          <div className="mt-12 border-t border-[#D6B477]/30 pt-8">
            <Link
              href="/blog"
              className="inline-flex bg-[#4B2E1E] px-6 py-3 text-sm font-semibold text-[#FFF8EF] transition hover:bg-[#0B3D2E]"
            >
              Explore the Journal
            </Link>
          </div>
        </div>
      </article>

      <Footer />

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: structuredDataJson,
        }}
      />
    </main>
  );
}
