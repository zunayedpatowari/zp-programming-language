import React from 'react';
import {ExternalLink} from 'lucide-react';

interface FounderLinks {
  github?: string;
  linkedin?: string;
  portfolio?: string;
}

// Only populate real, verified URLs when provided.
const FOUNDER_LINKS: FounderLinks = {};

const FOUNDER_PHOTO_URL =
  '/assets/aistudio/911033627_122141612637273715_87240894775204088_n_3f8f5867.jpg';

export const FounderSection: React.FC = () => {
  const activeLinks = [
    FOUNDER_LINKS.github ? {label: 'GitHub', href: FOUNDER_LINKS.github} : null,
    FOUNDER_LINKS.linkedin ? {label: 'LinkedIn', href: FOUNDER_LINKS.linkedin} : null,
    FOUNDER_LINKS.portfolio
      ? {label: 'Personal Portfolio', href: FOUNDER_LINKS.portfolio}
      : null,
  ].filter((item): item is {label: string; href: string} => item !== null);

  return (
    <section
      id="founder"
      aria-labelledby="founder-heading"
      className="pt-6 sm:pt-8 border-t border-[var(--border-subtle)] space-y-6 sm:space-y-8 scroll-mt-6"
    >
      {/* Section Header */}
      <div className="space-y-1.5">
        <div className="flex items-center gap-2 text-xs font-medium text-[var(--accent-text)]">
          <span className="inline-block w-4 h-[2px] bg-[var(--accent-green)]" aria-hidden="true" />
          <span>Founder</span>
        </div>
        <h2
          id="founder-heading"
          className="text-xl sm:text-2xl font-semibold tracking-tight text-[#071D35] dark:text-[var(--text-primary)]"
        >
          Meet the Creator
        </h2>
        <p className="text-sm text-[var(--text-secondary)]">
          The mind behind ZP. Meet the creator behind ZP, an experimental programming language
          project born from curiosity, creativity, and a passion for understanding how
          programming languages work.
        </p>
      </div>

      {/* Desktop Two-Column / Mobile Stacked Profile */}
      <div className="flex flex-col md:flex-row md:items-start gap-6 md:gap-9">
        {/* Left: Official Uploaded Founder Portrait */}
        <div className="w-full max-w-[220px] sm:max-w-[260px] md:w-64 lg:w-72 mx-auto md:mx-0 shrink-0">
          <div className="rounded-lg p-1.5 bg-[var(--bg-soft-green)] border border-[var(--accent-green)]/25">
            <img
              src={FOUNDER_PHOTO_URL}
              width={899}
              height={895}
              alt="Md Zunayed Hossain Patowari, Founder and Creator of ZP"
              loading="eager"
              decoding="async"
              draggable={false}
              className="w-full aspect-[899/895] rounded-md object-cover object-[58%_15%] block select-none"
            />
          </div>
        </div>

        {/* Right: Founder Identity, Bio & Vision */}
        <div className="flex-1 min-w-0 space-y-5">
          <div className="space-y-1.5">
            <div className="text-xs font-medium text-[var(--accent-deep-green)] dark:text-[var(--accent-text)]">
              Founder &amp; Creator of ZP
            </div>
            <h3 className="text-xl font-semibold tracking-tight text-[#071D35] dark:text-[var(--text-primary)]">
              Md Zunayed Hossain Patowari
            </h3>
            <p className="text-xs font-mono text-[var(--text-muted)]">
              ZP — The Programming Language · Your Logic. Your Language.
            </p>
          </div>

          <div className="space-y-3 text-sm leading-6 text-[var(--text-secondary)]">
            <p>
              Md Zunayed Hossain Patowari is the creator of ZP, an experimental programming
              language project focused on exploring language design, interpreters, and
              developer tools.
            </p>
            <p>
              ZP began with a simple idea: to understand how programming languages work by
              building one.
            </p>
            <p>
              Through experimentation, learning, and AI-assisted development, the project aims
              to make programming more approachable, creative, and enjoyable.
            </p>
          </div>

          {/* Vision Statement */}
          <blockquote className="pl-4 border-l-2 border-[var(--accent-green)] space-y-1">
            <div className="text-xs font-medium text-[#071D35] dark:text-[var(--text-primary)]">
              Vision
            </div>
            <p className="text-sm leading-6 text-[var(--text-primary)]">
              &ldquo;To build an accessible programming language and learning environment where
              curiosity meets creativity.&rdquo;
            </p>
          </blockquote>

          {/* Optional Verified Links (Rendered only if real URLs are configured) */}
          {activeLinks.length > 0 && (
            <div className="flex flex-wrap items-center gap-4 pt-1">
              {activeLinks.map((link) => (
                <a
                  key={link.label}
                  href={link.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--accent-text)] hover:underline"
                >
                  <span>{link.label}</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Why I Created ZP */}
      <div className="pt-6 border-t border-[var(--border-subtle)] space-y-2.5">
        <h3 className="text-sm font-semibold text-[#071D35] dark:text-[var(--text-primary)]">
          Why I Created ZP
        </h3>
        <p className="text-sm leading-6 text-[var(--text-secondary)]">
          ZP started as a personal challenge to understand programming languages beyond simply
          writing code. The goal is to explore how source code is interpreted, how programming
          syntax works, and how developer tools are built.
        </p>
      </div>
    </section>
  );
};
