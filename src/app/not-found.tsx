import { ArrowLeft, FolderOpen } from "lucide-react";
import Link from "next/link";
export default function NotFound() {
  return (
    <section className="recovery-state">
      <span className="recovery-icon">
        <FolderOpen size={24} />
      </span>
      <h1>This page isn’t available</h1>
      <p>
        The link may have changed. Head back to your projects to find your work.
      </p>
      <div>
        <Link href="/">
          <ArrowLeft size={15} />
          Back to projects
        </Link>
      </div>
    </section>
  );
}
