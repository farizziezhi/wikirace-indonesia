import { getAllArticleSummaries } from "@/lib/blog-data";
import BlogListClient from "@/components/blog/BlogListClient";

export default function BlogPage() {
  const allArticles = getAllArticleSummaries();
  return <BlogListClient allArticles={allArticles} />;
}
