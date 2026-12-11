import {
  ArrowUpRight,
  Briefcase,
  BookOpen,
  Lightbulb,
  Trophy,
  Users,
  Palette,
  Code,
  Heart,
  Sprout,
} from "lucide-react";
import { Link } from "react-router-dom";
import type { Category } from "../data/types";
import { usesPublicFeed } from "../lib/publicFeed";
const icons = [
  BookOpen,
  Briefcase,
  Code,
  Lightbulb,
  Trophy,
  Users,
  Palette,
  Sprout,
  Heart,
];
export function CategoryCard({
  category,
  count,
  headingLevel = "h3",
}: {
  category: Category;
  count: number;
  headingLevel?: "h2" | "h3";
}) {
  const Icon = usesPublicFeed ? BookOpen : (icons[category.id - 1] ?? BookOpen);
  const Heading = headingLevel;
  return (
    <Link to={`/categories/${category.slug}`} className="category-card">
      <div className="category-top">
        <Icon size={27} strokeWidth={1.4} />
        <ArrowUpRight size={21} />
      </div>
      <div>
        <Heading>{category.name}</Heading>
        <span>
          {count} {count === 1 ? "event" : "events"}
        </span>
      </div>
    </Link>
  );
}
