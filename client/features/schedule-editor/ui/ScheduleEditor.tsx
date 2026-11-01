import { useLocale, useTranslations } from "next-intl";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/dialog";
import { formatMonthLabel } from "@/shared/lib/format";
import { useUnsavedChangesGuard } from "../model/useUnsavedChangesGuard";
import { ScheduleEditorBody } from "./ScheduleEditorBody";
import { UnsavedChangesDialog } from "./UnsavedChangesDialog";

interface Props {
  month: string;
  canUseLeave: boolean;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ScheduleEditor({
  month,
  canUseLeave,
  open,
  onOpenChange,
}: Props) {
  const t = useTranslations("schedule");
  const locale = useLocale();
  const {
    isConfirmOpen,
    handleDirtyChange,
    handleOpenChange,
    handleKeepEditing,
    handleDiscard,
    handleSaved,
  } = useUnsavedChangesGuard(onOpenChange);

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent placement="top">
        <DialogHeader>
          <DialogTitle>
            {t("editorTitle", { month: formatMonthLabel(month, locale) })}
          </DialogTitle>
        </DialogHeader>
        <ScheduleEditorBody
          month={month}
          canUseLeave={canUseLeave}
          onSaved={handleSaved}
          onDirtyChange={handleDirtyChange}
        />
        <UnsavedChangesDialog
          open={isConfirmOpen}
          onKeepEditing={handleKeepEditing}
          onDiscard={handleDiscard}
        />
      </DialogContent>
    </Dialog>
  );
}
