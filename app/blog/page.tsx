
import Link from "next/link";
import Header from "../../components/Header";
import Footer from "../../components/Footer";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "The Journal | House Of Elysian",
  description:
    "Discover style inspiration, fashion stories, elegant dressing ideas and the latest from House Of Elysian.",
};

type BlogPost = {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  cover_image_url: string | null;
  cover_image_alt: string | null;
  category: string | null;
  author_name: string;
  published_at: string | null;
  created_at: string;
};

async function getBlogPosts(): Promise<BlogPost[]> {
  const apiBaseUrl = process.env.API_BASE_URL;

  if (!apiBaseUrl) {
    console.error("API_BASE_URL is not configured.");
    return [];
  }

  try {
    const response = await fetch(
      `${apiBaseUrl.replace(/\/+$/, "")}/api/v1/blog`,
      { cache: "no-store" }
    );

    if (!response.ok) {
      console.error("Unable to fetch blog posts:", response.status);
      return [];
    }

    const data = await response.json();

    return Array.isArray(data) ? data : [];
  } catch (error) {
    console.error("Error fetching blog posts:", error);
    return [];
  }
}

function formatDate(date: string | null, fallback: string) {
  const value = date ?? fallback;

  return new Date(value).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export default async function BlogPage() {
  const posts = await getBlogPosts();

  return (
    <main className="min-h-screen w-full overflow-x-hidden bg-[#FFF8EF] text-[#4B2E1E]">
      <Header />

      {/* Journal introduction */}
      <section className="bg-[#4B2E1E] px-5 py-16 text-center sm:px-8 sm:py-20">
        <p className="text-xs font-semibold tracking-[0.3em] text-[#D6B477]">
          HOUSE OF ELYSIAN
        </p>

        <h1 className="mt-4 text-4xl font-semibold tracking-wide text-[#FFF8EF] sm:text-5xl">
          THE JOURNAL
        </h1>

        <p className="mx-auto mt-5 max-w-2xl text-base leading-7 text-[#FFF8EF]/85 sm:text-lg">
          A world of style, inspiration and thoughtful elegance.
          Discover stories that celebrate individuality and the art
          of dressing beautifully.
        </p>

        <div className="mx-auto mt-7 h-[2px] w-16 bg-[#D6B477]" />
      </section>

      {/* Articles */}
      <section className="bg-[#FFF8EF] px-5 py-14 sm:px-8 sm:py-20">
        <div className="mx-auto max-w-7xl">
          <div className="mb-10">
            <p className="text-xs font-semibold tracking-[0.25em] text-[#B18B50]">
              STYLE. STORIES. INSPIRATION.
            </p>

            <h2 className="mt-3 text-2xl font-semibold text-[#4B2E1E] sm:text-3xl">
              Latest Stories
            </h2>

            <div className="mt-4 h-[2px] w-12 bg-[#D6B477]" />
          </div>

          {posts.length > 0 ? (
            <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
              {posts.map((post) => (
                <article
                  key={post.id}
                  className="group overflow-hidden border border-[#D6B477]/30 bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-lg"
                >
                  <Link
                    href={`/blog/${post.slug}`}
                    className="block"
                  >
                    <div className="aspect-[16/10] overflow-hidden bg-[#F3EADF]">
                      {post.cover_image_url ? (
                        <img
                          src={post.cover_image_url}
                          alt={post.cover_image_alt || post.title}
                          className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center text-[#B18B50]">
                          <span className="text-5xl">✦</span>
                        </div>
                      )}
                    </div>

                    <div className="p-6">
                      {post.category && (
                        <span className="inline-block bg-[#F3EADF] px-3 py-1 text-xs font-semibold uppercase tracking-wider text-[#4B2E1E]">
                          {post.category}
                        </span>
                      )}

                      <h3 className="mt-4 text-xl font-semibold leading-snug text-[#4B2E1E] transition group-hover:text-[#0B3D2E]">
                        {post.title}
                      </h3>

                      {post.excerpt && (
                        <p className="mt-3 line-clamp-3 text-sm leading-6 text-[#4B2E1E]/70">
                          {post.excerpt}
                        </p>
                      )}

                      <div className="mt-6 border-t border-[#D6B477]/30 pt-4">
                        <p className="text-xs text-[#4B2E1E]/80">
                          By {post.author_name}
                        </p>

                        <p className="mt-1 text-xs text-[#4B2E1E]/55">
                          {formatDate(
                            post.published_at,
                            post.created_at
                          )}
                        </p>
                      </div>

                      <span className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-[#0B3D2E]">
                        Read story
                        <span aria-hidden="true">→</span>
                      </span>
                    </div>
                  </Link>
                </article>
              ))}
            </div>
          ) : (
            <div className="border border-dashed border-[#D6B477] bg-white px-6 py-16 text-center">
              <h3 className="text-xl font-semibold text-[#4B2E1E]">
                Something beautiful is coming.
              </h3>

              <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-[#4B2E1E]/70">
                We're preparing stories, style inspiration and
                beautiful ideas for you. Check back soon.
              </p>
            </div>
          )}
        </div>
      </section>

      <Footer />
    </main>
  );
}
