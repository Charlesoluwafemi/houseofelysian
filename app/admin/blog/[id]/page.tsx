
import { notFound } from "next/navigation";
import { adminApiFetch } from "@/lib/admin-api";
import BlogEditor from "../BlogEditor";

type EditBlogPostPageProps = {
  params: Promise<{
    id: string;
  }>;
};

export default async function EditBlogPostPage({
  params,
}: EditBlogPostPageProps) {
  const { id } = await params;

  const response = await adminApiFetch(
    `/api/v1/admin/blog/${id}`
  );

  if (response.status === 404) {
    notFound();
  }

  if (!response.ok) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-6">
        <h1 className="font-semibold text-red-700">
          Unable to load article
        </h1>

        <p className="mt-2 text-sm text-red-600">
          Server returned {response.status}. Please try again.
        </p>
      </div>
    );
  }

  const post = await response.json();

  return <BlogEditor initialPost={post} />;
}
