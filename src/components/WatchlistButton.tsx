import { Bookmark } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  getWatchlist,
  toggleWatchlistItem,
  trackItemInteraction,
} from "@/lib/personalization";
import type { HarvestItem } from "@/services/apiClient";

interface WatchlistButtonProps {
  item: HarvestItem;
  className?: string;
  /** "button" renders a full-width labelled button; "icon" matches the journal bookmark. */
  appearance?: "button" | "icon";
}

const isSavedInWatchlist = (id: string) =>
  getWatchlist().some((entry) => entry.id === id);

/**
 * Saves a harvested listing to the shared watchlist so it shows up in the
 * home "For you" feed, the quick panel and User Hub.
 */
const WatchlistButton = ({
  item,
  className,
  appearance = "button",
}: WatchlistButtonProps) => {
  const [saved, setSaved] = useState(() => isSavedInWatchlist(item.id));

  useEffect(() => {
    setSaved(isSavedInWatchlist(item.id));
  }, [item.id]);

  const toggle = () => {
    const wasSaved = saved;
    const updated = toggleWatchlistItem(item);
    setSaved(updated.some((entry) => entry.id === item.id));

    if (!wasSaved) {
      trackItemInteraction(item, "save");
    }
  };

  const label = saved
    ? `Remove ${item.title} from watchlist`
    : `Save ${item.title} to watchlist`;

  if (appearance === "icon") {
    return (
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-pressed={saved}
        aria-label={label}
        title={saved ? "Saved to your watchlist" : "Save to your watchlist"}
        onClick={toggle}
        className={cn(
          "-mr-2 -mt-1 h-10 w-10 shrink-0 rounded-full text-muted-foreground hover:bg-muted hover:text-foreground [&_svg]:size-5",
          className,
        )}
      >
        <Bookmark className={cn(saved && "fill-primary text-primary")} />
      </Button>
    );
  }

  return (
    <Button
      type="button"
      variant="outline"
      aria-pressed={saved}
      aria-label={label}
      title={saved ? "Saved to your watchlist" : "Save to your watchlist"}
      onClick={toggle}
      className={cn(
        "h-11 rounded-xl text-sm font-medium",
        saved &&
          "border-primary/40 bg-primary/5 text-primary hover:bg-primary/10 hover:text-primary",
        className,
      )}
    >
      <Bookmark className={cn("mr-2 h-4 w-4", saved && "fill-current")} />
      {saved ? "Saved to watchlist" : "Save to watchlist"}
    </Button>
  );
};

export default WatchlistButton;
