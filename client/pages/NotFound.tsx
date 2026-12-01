import { Link } from "react-router-dom";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col">
      <Header />

      <main className="page-container flex flex-1 flex-col items-start justify-center pb-16 pt-32">
        <p className="tabular-nums text-sm text-portfolio-muted">404</p>
        <h1 className="mt-4 text-4xl font-bold">Page not found</h1>
        <p className="mt-4 text-portfolio-muted">
          The page you're looking for doesn't exist
        </p>
        <Link to="/" className="btn btn-primary btn-lg mt-8">
          Back to home
        </Link>
      </main>

      <Footer />
    </div>
  );
}
