import { Check, Clock, Warning } from "@phosphor-icons/react";
import type { SkillStatus } from "./api";

const STATUS_LABEL: Record<SkillStatus, string> = {
  verified: "Verified",
  pending: "Pending review",
  flagged: "Flagged",
};

export function StatusBadge({ status }: { status: SkillStatus }) {
  return (
    <span className={`badge ${status}`}>
      {status === "verified" && <Check size={12} weight="bold" aria-hidden="true" />}
      {status === "pending" && <Clock size={12} aria-hidden="true" />}
      {status === "flagged" && <Warning size={12} aria-hidden="true" />}
      {STATUS_LABEL[status]}
    </span>
  );
}
