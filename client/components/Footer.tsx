import { Logo } from "./Logo";
import { SocialLinks } from "./SocialLinks";

export function Footer() {
  return (
    <footer className="tone-navy border-t border-portfolio-line bg-portfolio-bg">
      <div className="page-container flex flex-col justify-between gap-8 py-12 sm:flex-row">
        <div>
          <div className="flex items-center gap-2">
            <Logo size={16} />
            <span className="font-display font-semibold">Gautham</span>
          </div>
          <p className="mt-2 text-sm text-portfolio-muted">
            AI agents, computer vision and full-stack apps
          </p>
          <div className="mt-4 flex flex-col items-start gap-2 text-sm text-portfolio-muted">
            <a href="mailto:gauthampraveen76@gmail.com" className="text-link">
              gauthampraveen76@gmail.com
            </a>
            <a href="tel:+919400722621" className="text-link">
              +91 9400722621
            </a>
          </div>
        </div>

        <SocialLinks className="-ml-3 sm:-mr-3 sm:ml-0" />
      </div>
    </footer>
  );
}
