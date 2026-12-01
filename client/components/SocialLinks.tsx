import { Code, Github, Linkedin } from "lucide-react";
import { cn } from "@/lib/utils";

const LINKS = [
  { label: "GitHub", href: "https://github.com/guth01", icon: Github },
  {
    label: "LinkedIn",
    href: "https://www.linkedin.com/in/gautham-praveen-63109328b/",
    icon: Linkedin,
  },
  { label: "LeetCode", href: "https://leetcode.com/gauth_am", icon: Code },
];

export function SocialLinks({ className }: { className?: string }) {
  return (
    <div className={cn("flex", className)}>
      {LINKS.map(({ label, href, icon: Icon }) => (
        <a
          key={label}
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={label}
          className="flex h-10 w-10 items-center justify-center text-portfolio-muted transition-colors duration-150 hover:text-portfolio-white"
        >
          <Icon size={18} strokeWidth={1.5} aria-hidden />
        </a>
      ))}
    </div>
  );
}
