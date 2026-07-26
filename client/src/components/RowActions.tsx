import { Button } from "@/components/ui";
import { Pencil, Trash2 } from "lucide-react";

export function RowActions({
  onEdit,
  onDelete,
  showDelete = true,
}: {
  onEdit: () => void;
  onDelete?: () => void;
  showDelete?: boolean;
}) {
  return (
    <div className="flex flex-wrap gap-1">
      <Button size="sm" variant="secondary" onClick={onEdit}>
        <Pencil className="h-3.5 w-3.5" /> Edit
      </Button>
      {showDelete && onDelete && (
        <Button size="sm" variant="danger" onClick={onDelete}>
          <Trash2 className="h-3.5 w-3.5" /> Remove
        </Button>
      )}
    </div>
  );
}
