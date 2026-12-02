
import Link from "next/link";
import { adminApiFetch } from "@/lib/admin-api";

type BlogPost = {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  cover_image_url: string | null;
  category: string | null;
  tags: string[];
  author_name: string;
  status: "draft" | "published";
  published_at: string | null;
  created_at: string;
  updated_at: string;
};

function formatDate(date: string | null) {
  if (!date) return "Not published";

  return new Date(date).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default async function AdminBlogPage() {
  let posts: BlogPost[] = [];
  let errorMessage = "";

  try {
    const response = await adminApiFetch("/api/v1/admin/blog");

    if (!response.ok) {
      throw new Error(
        `Unable to load blog articles. Server returned ${response.status}.`
      );
    }

    posts = await response.json();
  } catch (error) {
    errorMessage =
      error instanceof Error
        ? error.message
        : "Something went wrong while loading blog articles.";
  }

  const totalPosts = posts.length;
  const publishedPosts = posts.filter(
    (post) => post.status === "published"
  ).length;
  const draftPosts = totalPosts - publishedPosts;

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-sm font-medium text-[#8b5368]">
            STORE CONTENT
          </p>

          <h1 className="mt-1 text-3xl font-bold text-gray-900">
            Blog Management
          </h1>

          <p className="mt-2 text-sm text-gray-500">
            Create, edit and publish articles for your customers.
          </p>
        </div>

        <Link
          href="/admin/blog/new"
          className="inline-flex items-center justify-center rounded-lg bg-[#5a0f2a] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#741b3c]"
        >
          + Write an article
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-gray-200 bg-white p-5">
          <p className="text-sm text-gray-500">Total articles</p>
          <p className="mt-2 text-3xl font-bold text-gray-900">
            {totalPosts}
          </p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5">
          <p className="text-sm text-gray-500">Published articles</p>
          <p className="mt-2 text-3xl font-bold text-green-700">
            {publishedPosts}
          </p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5">
          <p className="text-sm text-gray-500">Draft articles</p>
          <p className="mt-2 text-3xl font-bold text-gray-700">
            {draftPosts}
          </p>
        </div>
      </div>

      <div className="rounded-xl border border-gray-200 bg-white">
        <div className="border-b border-gray-100 p-5">
          <h2 className="font-semibold text-gray-900">
            All articles
          </h2>

          <p className="mt-1 text-sm text-gray-500">
            Browse and manage your blog content.
          </p>
        </div>

        {errorMessage ? (
          <div className="p-8 text-center">
            <p className="font-medium text-red-600">
              Could not load articles
            </p>

            <p className="mt-2 text-sm text-gray-500">
              {errorMessage}
            </p>
          </div>
        ) : posts.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <h3 className="text-lg font-semibold text-gray-900">
              No articles yet
            </h3>

            <p className="mt-2 text-sm text-gray-500">
              Start sharing useful content with your customers by writing
              your first article.
            </p>

            <Link
              href="/admin/blog/new"
              className="mt-5 inline-flex rounded-lg bg-[#5a0f2a] px-5 py-3 text-sm font-semibold text-white hover:bg-[#741b3c]"
            >
              Write your first article
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                <tr>
                  <th className="px-5 py-4">Article</th>
                  <th className="px-5 py-4">Category</th>
                  <th className="px-5 py-4">Author</th>
                  <th className="px-5 py-4">Status</th>
                  <th className="px-5 py-4">Date</th>
                  <th className="px-5 py-4">Action</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-100">
                {posts.map((post) => (
                  <tr
                    key={post.id}
                    className="transition hover:bg-gray-50"
                  >
                    <td className="px-5 py-4">
                      <div className="flex min-w-[260px] items-center gap-3">
                        {post.cover_image_url ? (
                          <img
                            src={post.cover_image_url}
                            alt={post.title}
                            className="h-16 w-24 rounded-lg border border-gray-200 object-cover"
                          />
                        ) : (
                          <div className="flex h-16 w-24 items-center justify-center rounded-lg border border-gray-200 bg-gray-50 text-xs text-gray-400">
                            No image
                          </div>
                        )}

                        <div className="min-w-0">
                          <p className="font-semibold text-gray-900">
                            {post.title}
                          </p>

                          <p className="mt-1 text-xs text-gray-500">
                            /blog/{post.slug}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-5 py-4 text-gray-700">
                      {post.category || "Uncategorised"}
                    </td>

                    <td className="px-5 py-4 text-gray-700">
                      {post.author_name}
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-medium ${
                          post.status === "published"
                            ? "bg-green-50 text-green-700"
                            : "bg-gray-100 text-gray-600"
                        }`}
                      >
                        {post.status === "published" ? "Published" : "Draft"}
                      </span>
                    </td>

                    <td className="whitespace-nowrap px-5 py-4 text-gray-600">
                      {formatDate(
                        post.published_at || post.created_at
                      )}
                    </td>

                    <td className="whitespace-nowrap px-5 py-4">
                      <Link
                        href={`/admin/blog/${post.id}`}
                        className="font-medium text-[#5a0f2a] hover:underline"
                      >
                        Edit article
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
