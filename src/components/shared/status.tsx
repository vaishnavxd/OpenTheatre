import type { ReactNode } from "react";
import {
  RxArchive,
  RxBookmark,
  RxClock,
  RxExclamationTriangle,
  RxLayers,
  RxLightningBolt,
  RxScissors,
} from "react-icons/rx";
import { Badge } from "@/components/ui";
import type { BadgeVariant } from "@/components/ui";
import {
  CASE_STATUS_LABELS,
  DOC_STATUS_LABELS,
  EVENT_CATEGORY_LABELS,
  EVENT_STATUS_LABELS,
} from "@/types";
import type {
  AllergySeverity,
  CaseStatus,
  DocumentationStatus,
  DocumentStatus,
  EventCategory,
  EventStatus,
  PatientStatus,
} from "@/types";

export function CaseStatusBadge({ status }: { status: CaseStatus }) {
  const variants: Record<CaseStatus, BadgeVariant> = {
    scheduled: "neutral",
    in_progress: "navy",
    completed: "success",
    cancelled: "danger",
  };
  return (
    <Badge variant={variants[status]} dot>
      {CASE_STATUS_LABELS[status]}
    </Badge>
  );
}

export function EventStatusBadge({ status }: { status: EventStatus }) {
  const variants: Record<EventStatus, BadgeVariant> = {
    pending: "warning",
    confirmed: "success",
    rejected: "danger",
  };
  return (
    <Badge variant={variants[status]} dot>
      {EVENT_STATUS_LABELS[status]}
    </Badge>
  );
}

export function DocStatusBadge({ status }: { status: DocumentationStatus }) {
  const variants: Record<DocumentationStatus, BadgeVariant> = {
    draft: "warning",
    in_review: "teal",
    approved: "success",
  };
  return (
    <Badge variant={variants[status]} dot>
      {DOC_STATUS_LABELS[status]}
    </Badge>
  );
}

export function DocumentStatusBadge({ status }: { status: DocumentStatus }) {
  const variants: Record<DocumentStatus, BadgeVariant> = {
    uploaded: "neutral",
    extracted: "teal",
    verified: "success",
  };
  const labels: Record<DocumentStatus, string> = {
    uploaded: "Uploaded",
    extracted: "AI Extracted",
    verified: "Verified",
  };
  return <Badge variant={variants[status]}>{labels[status]}</Badge>;
}

export function PatientStatusBadge({ status }: { status: PatientStatus }) {
  const variants: Record<PatientStatus, BadgeVariant> = {
    active: "teal",
    admitted: "navy",
    inactive: "neutral",
  };
  return <Badge variant={variants[status]}>{status[0].toUpperCase() + status.slice(1)}</Badge>;
}

export function SeverityBadge({ severity }: { severity: AllergySeverity }) {
  const variants: Record<AllergySeverity, BadgeVariant> = {
    mild: "neutral",
    moderate: "warning",
    severe: "danger",
  };
  return <Badge variant={variants[severity]}>{severity[0].toUpperCase() + severity.slice(1)}</Badge>;
}

export function CategoryBadge({ category }: { category: EventCategory }) {
  const icons: Record<EventCategory, ReactNode> = {
    instrument_request: <RxScissors className="h-3 w-3" />,
    instrument_usage: <RxScissors className="h-3 w-3" />,
    medication: <RxLayers className="h-3 w-3" />,
    medication_administered: <RxLayers className="h-3 w-3" />,
    implant: <RxArchive className="h-3 w-3" />,
    implant_placed: <RxArchive className="h-3 w-3" />,
    milestone: <RxBookmark className="h-3 w-3" />,
    surgical_milestone: <RxBookmark className="h-3 w-3" />,
    deviation: <RxExclamationTriangle className="h-3 w-3" />,
    protocol_deviation: <RxExclamationTriangle className="h-3 w-3" />,
    unexpected: <RxLightningBolt className="h-3 w-3" />,
    duration: <RxClock className="h-3 w-3" />,
    device: <RxScissors className="h-3 w-3" />,
    note: <RxBookmark className="h-3 w-3" />,
  };

  const variants: Record<EventCategory, BadgeVariant> = {
    instrument_request: "teal",
    instrument_usage: "teal",
    medication: "navy",
    medication_administered: "navy",
    implant: "navy",
    implant_placed: "navy",
    milestone: "teal",
    surgical_milestone: "teal",
    deviation: "warning",
    protocol_deviation: "warning",
    unexpected: "danger",
    duration: "neutral",
    device: "teal",
    note: "neutral",
  };

  return (
    <Badge variant={variants[category] ?? "neutral"} className="gap-1.5 font-mono">
      {icons[category]}
      {EVENT_CATEGORY_LABELS[category] ?? category}
    </Badge>
  );
}

export const EventCategoryBadge = CategoryBadge;
