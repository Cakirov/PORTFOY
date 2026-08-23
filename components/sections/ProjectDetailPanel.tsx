"use client";

import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { motion } from "framer-motion";
import { ArrowLeft } from "lucide-react";
import type { Project } from "@/types/project";
import type { SkillGroup } from "@/types/skill";
import { NodeGraphic } from "@/components/ui/NodeGraphic";
import { Tag } from "@/components/ui/Tag";
import { useFocusTrap } from "@/hooks/useFocusTrap";
import { useLockBodyScroll } from "@/hooks/useLockBodyScroll";
import { skillGroups } from "@/data/skills";
import { PROJECT_CATEGORY_CODE } from "@/lib/constants";
import { motionTokens } from "@/lib/motion";

interface ProjectDetailPanelProps {
  project: Project;
  sheetNumber: number;
  onClose: () => void;
  /** See `useLockBodyScroll`'s `restoreY` param — pass the scroll position
      captured *before* opening if the caller might reflow the page the
      moment this mounts (e.g. removing the clicked tile from a CSS grid). */
  restoreScrollY?: number;
}

const DETAIL_BLOCKS: Array<{ key: keyof Project; label: string }> = [
  { key: "challenge", label: "Not 1 — Problem" },
  { key: "solution", label: "Not 2 — Yaklaşım" },
  { key: "outcome", label: "Not 3 — Sonuç" },
];

/** Skill groups (from the Skills section's own data) this project actually
    draws on — matched by exact tech-name overlap, plus the two project
    categories ("AI"/"Product") that share a name with a skill group
    outright, since a project's stack alone can under-represent those two
    (e.g. "Vector DB"/"LLM API" don't string-match "Vector Databases"). */
function getRelatedSkillGroups(project: Project): SkillGroup[] {
  const techNames = new Set(project.technologies.map((tech) => tech.toLowerCase()));
  return skillGroups.filter((group) => {
    const hasTechMatch = group.items.some((item) => techNames.has(item.name.toLowerCase()));
    const categoryMatch =
      (group.key === "ai" && project.category === "AI") ||
      (group.key === "product" && project.category === "Product");
    return hasTechMatch || categoryMatch;
  });
}

export function ProjectDetailPanel({ project, sheetNumber, onClose, restoreScrollY }: ProjectDetailPanelProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const relatedSkills = getRelatedSkillGroups(project);

  useFocusTrap(panelRef, true);
  useLockBodyScroll(true, restoreScrollY);

  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  // Portaled straight to `document.body`: this panel renders inside
  // `ProjectGrid`'s pinned `position: sticky` stack, and sticky elements
  // always establish their own stacking context — which trapped this
  // panel's `z-[60]` underneath the fixed navbar's `z-40` (the comparison
  // that matters happens one level up, at the sticky wrapper's own, unset
  // stacking position, not here) and made the close button unclickable.
  // Rendering into `body` escapes any ancestor's stacking context
  // entirely — the standard fix for this exact class of bug in any
  // fixed-position overlay/dialog.
  return createPortal(
    <motion.div
      layoutId={`project-card-${project.slug}`}
      // Overrides the global `MotionConfig` default (a fixed-duration
      // tween) for this one shared-layout morph: a spring adapts to however
      // large the size/position jump actually is instead of forcing every
      // card→panel transition through the same duration regardless of
      // distance — most noticeable on mobile, where the jump from a small
      // card to a full-screen sheet is the biggest anywhere on the site.
      transition={motionTokens.spring.soft}
      id={`project-panel-${project.slug}`}
      role="dialog"
      aria-modal="true"
      aria-label={`${project.title} detayları`}
      ref={panelRef}
      className="fixed inset-0 z-[60] h-[100dvh] overflow-y-auto overscroll-contain border border-border-strong bg-bg-elevated"
    >
      <div className="flex items-center justify-between border-b border-border-strong px-5 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3 text-label-sm tracking-wide text-text-tertiary uppercase">
        {/* Was absolutely positioned over the diagram band below (a common
            "back button over a hero image" pattern) — moved in-flow here
            once the diagram's own content was made to fill more of that
            band's height (see NodeGraphic's columnYs), since on narrow
            viewports the tightened diagram and the floating button now
            competed for the same top-left corner. `normal-case`/`tracking-
            normal` undo this row's own uppercase/letter-spacing so the
            button's label reads exactly as it did floating over the image. */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Geri dön"
          className="inline-flex min-h-10 items-center gap-2 border border-border-strong bg-bg/80 px-4 py-2 font-mono-ui text-small normal-case tracking-normal text-text-primary backdrop-blur-md transition-colors hover:border-accent hover:text-accent"
        >
          <ArrowLeft className="h-4 w-4" />
          Geri Dön
        </button>
        <span>
          Sheet {String(sheetNumber).padStart(2, "0")} <span className="text-accent">Detail</span>
        </span>
      </div>

      <div className="bg-panel-2">
        {/* The diagram's own SVG viewBox is a square (see NodeGraphic).
            Letting this band stay full panel width while capping the square
            itself just moved the emptiness rather than removing it — a
            narrow square with huge side gutters *and* its own vertical
            padding read as a mostly-empty slab. Capping the band itself at
            `container-max` (the same width every other row in this panel
            uses) and letting the square fill most of *that* narrower width
            removes the excess gutter on every side at once, so the block
            reads as sized on purpose instead of empty padding around a small
            icon. */}
        <motion.div
          layoutId={`project-image-${project.slug}`}
          transition={motionTokens.spring.soft}
          className="container-max flex items-center justify-center overflow-hidden px-(--section-px) py-6 md:py-8"
        >
          <div className="aspect-square w-full max-w-[300px] opacity-90 sm:max-w-[420px] md:max-w-[480px]">
            <NodeGraphic
              slug={project.slug}
              techLabels={project.technologies}
              hubLabel={PROJECT_CATEGORY_CODE[project.category]}
              accent={project.visual.accent ?? "primary"}
            />
          </div>
        </motion.div>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.15, duration: 0.5 }}
        // container-max caps this at the site's usual 1240px, same as every
        // other section — without it, on very wide screens (2000px+) this
        // grid stretches edge-to-edge and the text column's lines run
        // uncomfortably long (this panel is the one place on the site that
        // wasn't already capped this way).
        className="container-max grid grid-cols-1 gap-10 p-8 sm:p-12 lg:grid-cols-12"
      >
        <div className="lg:col-span-7">
          <div className="mb-4 flex items-center gap-3">
            <Tag variant="accent">{project.category}</Tag>
            <span className="text-small font-mono-ui text-text-tertiary">
              {project.year} · {project.role}
            </span>
          </div>

          <h3 ref={headingRef} tabIndex={-1} className="text-h1 font-display font-bold text-text-primary outline-none">
            {project.title}
          </h3>

          <div className="mt-5 border-l-2 border-accent bg-accent-soft py-3 pr-4 pl-4">
            <h4 className="mb-1 font-mono-ui text-label text-accent">Amaç</h4>
            <p className="text-body text-text-primary">{project.purpose}</p>
          </div>

          <p className="text-body mt-5 text-text-secondary">{project.longDescription}</p>

          <div className="mt-10 flex flex-col gap-8">
            {DETAIL_BLOCKS.map(({ key, label }) => (
              <div key={key}>
                <h4 className="mb-2 font-mono-ui text-label text-accent">{label}</h4>
                <p className="text-body text-text-secondary">{project[key] as string}</p>
              </div>
            ))}

            {project.learnings ? (
              <div>
                <h4 className="mb-2 font-mono-ui text-label text-accent">Not 4 — Öğrenilenler</h4>
                <p className="text-body text-text-secondary">{project.learnings}</p>
              </div>
            ) : null}
          </div>
        </div>

        <div className="flex flex-col gap-8 lg:col-span-5">
          <div className="border border-border-strong">
            <div className="grid grid-cols-[2.5rem_1fr] border-b border-border-strong px-3 py-2 text-label-sm tracking-wide text-text-tertiary uppercase">
              <span>No</span>
              <span>Parça / Teknoloji</span>
            </div>
            <ul>
              {project.technologies.map((tech, i) => (
                <li
                  key={tech}
                  className="grid grid-cols-[2.5rem_1fr] border-b border-dashed border-border px-3 py-2 text-small text-text-primary last:border-b-0"
                >
                  <span className="font-mono-ui text-text-tertiary">{String(i + 1).padStart(2, "0")}</span>
                  <span>{tech}</span>
                </li>
              ))}
            </ul>
          </div>

          {relatedSkills.length > 0 ? (
            <div>
              <h4 className="mb-3 font-mono-ui text-label text-text-tertiary">İlgili Yetkinlikler</h4>
              <div className="flex flex-wrap gap-1.5">
                {relatedSkills.map((group) => (
                  <Tag key={group.key}>
                    <span lang="en">{group.label}</span>
                  </Tag>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      </motion.div>
    </motion.div>,
    document.body,
  );
}
