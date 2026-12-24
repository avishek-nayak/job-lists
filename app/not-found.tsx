import Link from "next/link";

export default function NotFound() {
  return (
    <div className="empty">
      <h1>This page isn’t here</h1>
      <p>The entry may be under review, or the link may be wrong.</p>
      <Link className="btn" href="/">See all jobs</Link>
    </div>
  );
}
