import { useEffect, useMemo, useState, type ReactNode } from "react";
import { useSearchParams } from "react-router-dom";
import { groupLeads } from "@/lib/leadGrouping.mjs";
import { LEAD_SORT_OPTIONS, sortLeads } from "@/lib/leadSorting.mjs";
import { supabase } from "@/integrations/supabase/client";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { format } from "date-fns";
import { Loader2, Search, Mail, Phone, UserRoundCheck, Megaphone, CalendarClock } from "lucide-react";
import { StatusBadge } from "./Dashboard";
import { toast } from "sonner";
import { describeAnswers, type AssessmentAnswers } from "../../../supabase/functions/_shared/assessment";
import { formatCallTime } from "../../../supabase/functions/_shared/schedule";

type LeadType = "real_lead" | "solicitation" | "needs_review";
type LeadFilter = "main" | "all" | LeadType;

type Lead = {
  id: string;
  full_name: string;
  email: string;
  phone: string;
  status: string;
  created_at: string;
  updated_at: string;
  inquiry_for_community: string | null;
  inquiry_for_community_id: string | null;
  inquiry_for_city: string | null;
  care_type: string | null;
  move_in_timeline: string | null;
  budget_range: string | null;
  relationship: string | null;
  message: string | null;
  source_page: string | null;
  internal_notes: string | null;
  assigned_to: string | null;
  lead_type: LeadType;
  classified_by: "auto" | "manual";
  classification_reason: string | null;
};

type Followup = {
  lead_id: string;
  call_at: string | null;
  assessment: AssessmentAnswers | null;
  next_day_sent_at: string | null;
  final_sent_at: string | null;
  stopped_at: string | null;
  stop_reason: string | null;
};

const STOP_LABELS: Record<string, string> = {
  booked: "They booked a call",
  contacted: "Marked as contacted",
  replied: "They replied",
  unsubscribed: "They asked to stop emails",
  duplicate: "A newer inquiry from the same person took over",
  not_a_lead: "Marked as marketing",
  manual: "Stopped by your team",
};

type LeadGroup = Lead & { inquiries: Lead[]; first_inquiry_at: string };

type ClassificationFields = Pick<Lead, "lead_type" | "classified_by" | "classification_reason">;

const STATUSES = ["new", "contacted", "qualified", "placed", "closed"];
const TYPE_LABELS: Record<LeadType, string> = {
  real_lead: "Real Lead",
  solicitation: "Marketing",
  needs_review: "Needs Review",
};
const FILTERS: Array<{ value: LeadFilter; label: string }> = [
  { value: "main", label: "Main (Real + Review)" },
  { value: "all", label: "All" },
  { value: "real_lead", label: "Real Leads" },
  { value: "solicitation", label: "Marketing & Promotions" },
  { value: "needs_review", label: "Needs Review" },
];

const CLASSIFICATION_SETUP_MESSAGE = "Lead sorting needs its one-time database setup. Open docs/external-supabase-lead-classification.sql in the project files, copy all of its contents into your separate database's SQL Editor, and click Run. Then reload this page. No classification change was saved.";

function classificationErrorMessage(message: string) {
  const mentionsClassificationColumn = /classification_reason|classified_by|lead_type/i.test(message);
  const isMissingColumn = /schema cache|column.*does not exist|does not exist.*column/i.test(message);
  return mentionsClassificationColumn && isMissingColumn ? CLASSIFICATION_SETUP_MESSAGE : message;
}

export default function Leads() {
  const [leads, setLeads] = useState<Lead[] | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [typeFilter, setTypeFilter] = useState<LeadFilter>("main");
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedSort = searchParams.get("sort");
  const sort = LEAD_SORT_OPTIONS.some((option) => option.value === requestedSort) ? requestedSort : "date_desc";
  const [selected, setSelected] = useState<Lead | null>(null);
  const [followups, setFollowups] = useState<Record<string, Followup>>({});
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());
  const [classificationSetupNeeded, setClassificationSetupNeeded] = useState(false);

  const load = async () => {
    const { data, error } = await supabase
      .from("leads")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) toast.error(error.message);
    const rows = (data as Lead[]) ?? [];
    const firstRow = rows[0] as Record<string, unknown> | undefined;
    setClassificationSetupNeeded(Boolean(firstRow && (
      !("lead_type" in firstRow) ||
      !("classified_by" in firstRow) ||
      !("classification_reason" in firstRow)
    )));
    const loaded = rows.map((lead) => ({
      ...lead,
      lead_type: lead.lead_type ?? "needs_review",
      classified_by: lead.classified_by ?? "auto",
    }));
    setLeads(loaded);
    // Team emails link straight to one lead: /admin/leads?lead=<id>
    const linkedId = searchParams.get("lead");
    if (linkedId) setSelected(loaded.find((lead) => lead.id === linkedId) ?? null);

    const { data: followupRows, error: followupError } = await supabase.from("lead_followups").select("*");
    if (followupError) console.error("Lead follow-ups could not be loaded:", followupError.message);
    setFollowups(Object.fromEntries(((followupRows ?? []) as Followup[]).map((row) => [row.lead_id, row])));
  };

  const closeLead = () => {
    setSelected(null);
    setSearchParams((current) => {
      const next = new URLSearchParams(current);
      next.delete("lead");
      return next;
    }, { replace: true });
  };

  const stopFollowups = async (leadId: string, reason: "replied" | "manual") => {
    const { data, error } = await supabase
      .from("lead_followups")
      .update({ stopped_at: new Date().toISOString(), stop_reason: reason })
      .eq("lead_id", leadId)
      .select()
      .single();
    if (error) { toast.error(error.message); return; }
    setFollowups((prev) => ({ ...prev, [leadId]: data as Followup }));
    toast.success("Automatic emails stopped");
  };

  useEffect(() => { load(); }, []);

  const grouped = useMemo(() => groupLeads(leads ?? []) as LeadGroup[], [leads]);

  const counts = useMemo(() => {
    const all = grouped;
    return {
      all: all.length,
      main: all.filter((l) => l.lead_type !== "solicitation").length,
      real_lead: all.filter((l) => l.lead_type === "real_lead").length,
      solicitation: all.filter((l) => l.lead_type === "solicitation").length,
      needs_review: all.filter((l) => l.lead_type === "needs_review").length,
    };
  }, [grouped]);

  const filtered = useMemo(() => {
    if (!leads) return [];
    const q = search.trim().toLowerCase();
    const out = grouped.filter((group) => group.inquiries.some((l) => {
      if (typeFilter === "main" && l.lead_type === "solicitation") return false;
      if (typeFilter !== "main" && typeFilter !== "all" && l.lead_type !== typeFilter) return false;
      if (statusFilter !== "all" && l.status !== statusFilter) return false;
      if (!q) return true;
      return (
        l.full_name.toLowerCase().includes(q) ||
        l.email.toLowerCase().includes(q) ||
        (l.inquiry_for_community ?? "").toLowerCase().includes(q) ||
        (l.inquiry_for_city ?? "").toLowerCase().includes(q)
      );
    }));
    return sortLeads(out, sort) as LeadGroup[];
  }, [leads, grouped, search, statusFilter, typeFilter, sort]);

  const updateLocalLead = (updated: Lead) => {
    setLeads((prev) => prev?.map((p) => (p.id === updated.id ? updated : p)) ?? null);
    setSelected((prev) => (prev?.id === updated.id ? updated : prev));
  };

  const saveClassification = async (lead: Lead, fields: ClassificationFields) => {
    const optimistic = { ...lead, ...fields };
    updateLocalLead(optimistic);
    const { data, error } = await supabase
      .from("leads")
      .update(fields as never)
      .eq("id", lead.id)
      .select()
      .single();

    if (error) {
      updateLocalLead(lead);
      if (classificationErrorMessage(error.message) === CLASSIFICATION_SETUP_MESSAGE) {
        setClassificationSetupNeeded(true);
      }
      toast.error(classificationErrorMessage(error.message), { duration: 12000 });
      return null;
    }
    const saved = { ...optimistic, ...(data as object) } as Lead;
    updateLocalLead(saved);
    return saved;
  };

  const restoreClassification = async (snapshot: Lead) => {
    const current = leads?.find((l) => l.id === snapshot.id) ?? snapshot;
    const restored = await saveClassification(current, {
      lead_type: snapshot.lead_type,
      classified_by: snapshot.classified_by,
      classification_reason: snapshot.classification_reason,
    });
    if (restored) toast.success("Previous classification restored");
  };

  const classifyLead = async (lead: Lead, leadType: LeadType) => {
    const fields: ClassificationFields = {
      lead_type: leadType,
      classified_by: "manual",
      classification_reason: `Manually marked as ${TYPE_LABELS[leadType]}`,
    };
    // Optimistic update: the row, active tab, and all count badges react immediately.
    updateLocalLead({ ...lead, ...fields });
    const saved = await saveClassification(lead, fields);
    if (!saved) return;
    toast.success(`${lead.full_name} marked as ${TYPE_LABELS[leadType]}`, {
      action: { label: "Undo", onClick: () => void restoreClassification(lead) },
      duration: 7000,
    });
  };

  const classifySelected = async (leadType: LeadType) => {
    if (!leads || selectedIds.size === 0) return;
    const ids = [...selectedIds];
    const previous = leads;
    const fields: ClassificationFields = {
      lead_type: leadType,
      classified_by: "manual",
      classification_reason: `Manually marked as ${TYPE_LABELS[leadType]}`,
    };
    setLeads(leads.map((lead) => selectedIds.has(lead.id) ? { ...lead, ...fields } : lead));
    setSelectedIds(new Set());

    const { data, error } = await supabase
      .from("leads")
      .update(fields as never)
      .in("id", ids)
      .select();
    if (error) {
      setLeads(previous);
      if (classificationErrorMessage(error.message) === CLASSIFICATION_SETUP_MESSAGE) {
        setClassificationSetupNeeded(true);
      }
      toast.error(classificationErrorMessage(error.message), { duration: 12000 });
      return;
    }
    const savedRows = (data as Lead[]) ?? [];
    if (savedRows.length) {
      setLeads((current) => current?.map((lead) => {
        const saved = savedRows.find((row) => row.id === lead.id);
        return saved ? { ...lead, ...saved } : lead;
      }) ?? null);
    }
    if (selected && selectedIds.has(selected.id)) {
      setSelected((current) => current ? { ...current, ...fields } : current);
    }
    toast.success(`${ids.length} lead${ids.length === 1 ? "" : "s"} marked as ${TYPE_LABELS[leadType]}`);
  };

  const toggleSelected = (id: string, checked: boolean) => {
    setSelectedIds((current) => {
      const next = new Set(current);
      if (checked) next.add(id); else next.delete(id);
      return next;
    });
  };

  const visibleInquiries = filtered.flatMap((group) => group.inquiries);
  const allVisibleSelected = visibleInquiries.length > 0 && visibleInquiries.every((lead) => selectedIds.has(lead.id));
  const someVisibleSelected = visibleInquiries.some((lead) => selectedIds.has(lead.id));

  if (!leads) {
    return <div className="flex items-center justify-center py-20"><Loader2 className="w-6 h-6 animate-spin text-coral-500" /></div>;
  }

  return (
    <TooltipProvider delayDuration={250}>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-serif text-white">Leads</h1>
          <p className="text-sm text-neutral-400">Real family inquiries stay in Main. Repeat real inquiries with the same email or phone count once; expand to see each location. Marketing stays separate.</p>
        </div>

        {classificationSetupNeeded && (
          <div role="alert" className="rounded-lg border border-amber-500/50 bg-amber-500/10 px-4 py-3">
            <p className="font-medium text-amber-200">Lead sorting needs one-time database setup</p>
            <p className="mt-1 text-sm leading-relaxed text-neutral-300">
              Open <code className="rounded bg-neutral-800 px-1.5 py-0.5 text-xs text-amber-100">docs/external-supabase-lead-classification.sql</code> in the project files, copy all of its contents into your separate database's SQL Editor, and click Run. Then reload this page. Your leads are safe, but classification changes cannot be saved until this is done.
            </p>
          </div>
        )}

        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Lead type">
          {FILTERS.map((filter) => (
            <button
              key={filter.value}
              type="button"
              role="tab"
              aria-selected={typeFilter === filter.value}
              onClick={() => { setTypeFilter(filter.value); setSelectedIds(new Set()); }}
              className={`inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium transition-colors ${
                typeFilter === filter.value
                  ? "border-coral-500 bg-coral-500/15 text-white"
                  : "border-teal-800 bg-teal-900/60 text-neutral-300 hover:bg-teal-800 hover:text-white"
              }`}
            >
              {filter.label}
              <span className="rounded-full bg-teal-800 px-2 py-0.5 text-xs text-neutral-200">{counts[filter.value]}</span>
            </button>
          ))}
        </div>

        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-500" />
            <Input
              placeholder="Search name, email, community, city…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 bg-teal-900/60 border-teal-800 text-white placeholder:text-neutral-500"
            />
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-full md:w-48 bg-teal-900/60 border-teal-800 text-white">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              {STATUSES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={sort} onValueChange={(value) => {
            setSearchParams((current) => {
              const next = new URLSearchParams(current);
              next.set("sort", value);
              return next;
            });
          }}>
            <SelectTrigger aria-label="Sort leads" className="w-full md:w-64 bg-teal-900/60 border-teal-800 text-white">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {LEAD_SORT_OPTIONS.map((option) => <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>

        {selectedIds.size > 0 && (
          <div className="flex flex-col sm:flex-row sm:items-center gap-3 rounded-lg border border-coral-500/50 bg-teal-900 px-4 py-3">
            <span className="flex-1 text-sm text-white">{selectedIds.size} inquiries selected</span>
            <Button size="sm" onClick={() => void classifySelected("real_lead")} className="bg-teal-600 hover:bg-teal-500 text-white">
              <UserRoundCheck className="mr-2 h-4 w-4" /> Mark as Real Lead
            </Button>
            <Button size="sm" variant="outline" onClick={() => void classifySelected("solicitation")} className="border-neutral-600 bg-neutral-800 text-white hover:bg-neutral-700 hover:text-white">
              <Megaphone className="mr-2 h-4 w-4" /> Mark as Marketing
            </Button>
          </div>
        )}

        <div className="bg-teal-900/60 border border-teal-800 rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-teal-900 text-neutral-400 text-xs uppercase tracking-wider">
                <tr>
                  <th className="w-12 px-4 py-3">
                    <Checkbox
                      aria-label="Select all visible leads"
                      checked={allVisibleSelected ? true : someVisibleSelected ? "indeterminate" : false}
                      onCheckedChange={(checked) => {
                        setSelectedIds((current) => {
                          const next = new Set(current);
                          visibleInquiries.forEach((lead) => checked === true ? next.add(lead.id) : next.delete(lead.id));
                          return next;
                        });
                      }}
                      className="border-neutral-500 data-[state=checked]:bg-coral-500 data-[state=indeterminate]:bg-coral-500"
                    />
                  </th>
                  <th className="text-left px-4 py-3 font-medium">Date</th>
                  <th className="text-left px-4 py-3 font-medium">Name</th>
                  <th className="text-left px-4 py-3 font-medium">Type</th>
                  <th className="text-left px-4 py-3 font-medium">Contact</th>
                  <th className="text-left px-4 py-3 font-medium">Inquiry</th>
                  <th className="hidden 2xl:table-cell text-left px-4 py-3 font-medium">Care type</th>
                  <th className="text-left px-4 py-3 font-medium">Timeline</th>
                  <th className="text-left px-4 py-3 font-medium">Budget</th>
                  <th className="text-left px-4 py-3 font-medium">Status</th>
                  <th className="text-right px-4 py-3 font-medium">Sort</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-teal-800">
                {filtered.length === 0 && (
                  <tr><td colSpan={11} className="text-center text-neutral-400 py-10">No leads match the current filters.</td></tr>
                )}
                {filtered.map((lead) => ([
                  <tr key={lead.id}
                    onClick={() => setSelected(lead)}
                    className="hover:bg-teal-800/40 cursor-pointer text-neutral-200"
                  >
                    <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                      <Checkbox
                        aria-label={`Select ${lead.full_name}`}
                        checked={lead.inquiries.every((item) => selectedIds.has(item.id)) ? true : lead.inquiries.some((item) => selectedIds.has(item.id)) ? "indeterminate" : false}
                        onCheckedChange={(checked) => lead.inquiries.forEach((item) => toggleSelected(item.id, checked === true))}
                        className="border-neutral-500 data-[state=checked]:bg-coral-500"
                      />
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-neutral-400">{format(new Date(lead.created_at), "MMM d, yyyy")}</td>
                    <td className="px-4 py-3 text-white">{lead.full_name}
                      {lead.inquiries.length > 1 && <button type="button" aria-label={`Show inquiries for ${lead.full_name}`} aria-expanded={expandedIds.has(lead.id)} onClick={(e) => {
                        e.stopPropagation();
                        setExpandedIds((current) => { const next = new Set(current); if (next.has(lead.id)) next.delete(lead.id); else next.add(lead.id); return next; });
                      }} className="mt-1 block whitespace-nowrap text-xs text-coral-300 underline">{expandedIds.has(lead.id) ? "Hide" : "Show"} {lead.inquiries.length} inquiries</button>}
                    </td>
                    <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}><LeadTypeBadge lead={lead} /></td>
                    <td className="px-4 py-3">
                      <div className="flex flex-col gap-1">
                        <a href={`mailto:${lead.email}`} onClick={(e) => e.stopPropagation()} className="flex items-center gap-1 text-coral-300 hover:text-coral-200">
                          <Mail className="w-3 h-3" /><span className="truncate max-w-[180px]">{lead.email}</span>
                        </a>
                        <a href={`tel:${lead.phone}`} onClick={(e) => e.stopPropagation()} className="flex items-center gap-1 text-neutral-300 hover:text-white">
                          <Phone className="w-3 h-3" /><span>{lead.phone}</span></a>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-neutral-300">
                      {lead.inquiry_for_community || lead.inquiry_for_city || <span className="text-neutral-500">—</span>}
                    </td>
                    <td className="hidden 2xl:table-cell px-4 py-3 text-neutral-300">{lead.care_type ?? <span className="text-neutral-500">—</span>}</td>
                    <td className="px-4 py-3 whitespace-nowrap text-neutral-300">{lead.move_in_timeline || <span className="text-neutral-500">—</span>}</td>
                    <td className="px-4 py-3 whitespace-nowrap text-neutral-300">{lead.budget_range || <span className="text-neutral-500">—</span>}</td>
                    <td className="px-4 py-3">
                      <StatusBadge status={lead.status} />
                      <CallBadge followups={lead.inquiries.map((item) => followups[item.id])} />
                    </td>
                    <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                      <ClassificationIconActions lead={lead} onClassify={classifyLead} />
                    </td>
                  </tr>,
                  expandedIds.has(lead.id) && <tr key={`${lead.id}-inquiries`}><td colSpan={11} className="px-6 py-4 bg-teal-900">
                    <div className="max-w-[calc(100vw-6rem)] md:max-w-[calc(100vw-22rem)]">
                    <div className="mb-3 text-sm text-neutral-300">Each inquiry is retained separately. Row actions above apply to the latest inquiry; select the group checkbox to update all inquiries.</div>
                    <div className="space-y-3">{lead.inquiries.map((inquiry) => <div key={inquiry.id} className="rounded border border-teal-800 p-3 text-neutral-200">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <strong>{inquiry.inquiry_for_community || inquiry.inquiry_for_city || "General inquiry"}</strong>
                        <Button size="sm" variant="outline" onClick={() => setSelected(inquiry)} className="border-teal-700 bg-teal-800 text-white">Open inquiry for {inquiry.inquiry_for_community || inquiry.inquiry_for_city || "General inquiry"}</Button>
                      </div>
                      <p className="mt-2 text-xs text-neutral-400">{format(new Date(inquiry.created_at), "MMM d, yyyy 'at' h:mm a")} · {inquiry.status} · {inquiry.move_in_timeline || "Timeline not stated"} · {inquiry.budget_range || "Budget not stated"}</p>
                      <p className="mt-2 whitespace-pre-wrap text-sm">{inquiry.message || "No message provided"}</p>
                    </div>)}</div>
                    </div>
                  </td></tr>
                ]))}
              </tbody>
            </table>
          </div>
        </div>

        <LeadDetailDrawer
          lead={selected}
          followup={selected ? followups[selected.id] : undefined}
          onStopFollowups={stopFollowups}
          onClose={closeLead}
          onSaved={updateLocalLead}
          onClassify={classifyLead}
        />
      </div>
    </TooltipProvider>
  );
}

function CallBadge({ followups }: { followups: Array<Followup | undefined> }) {
  const next = followups
    .map((f) => f?.call_at)
    .filter((at): at is string => Boolean(at) && Date.parse(at!) > Date.now())
    .sort((a, b) => Date.parse(a) - Date.parse(b))[0];
  if (!next) return null;
  return (
    <span className="mt-1 flex items-center gap-1 whitespace-nowrap text-xs text-amber-200">
      <CalendarClock className="h-3 w-3" aria-hidden="true" /> Call {format(new Date(next), "MMM d, h:mm a")}
    </span>
  );
}

function LeadTypeBadge({ lead }: { lead: Lead }) {
  const type = lead.lead_type ?? "needs_review";
  const styles: Record<LeadType, string> = {
    real_lead: "border-teal-500/40 bg-teal-500/15 text-teal-200",
    solicitation: "border-neutral-600 bg-neutral-700/60 text-neutral-300",
    needs_review: "border-amber-500/40 bg-amber-500/15 text-amber-200",
  };
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button type="button" className={`whitespace-nowrap rounded-full border px-2.5 py-1 text-xs font-medium ${styles[type]}`}>
          {TYPE_LABELS[type]}
        </button>
      </TooltipTrigger>
      <TooltipContent side="top" className="max-w-xs">
        {lead.classification_reason || "No classification reason recorded"}
      </TooltipContent>
    </Tooltip>
  );
}

function ClassificationIconActions({ lead, onClassify }: { lead: Lead; onClassify: (lead: Lead, type: LeadType) => void }) {
  return (
    <div className="flex justify-end gap-1">
      <Button
        type="button"
        size="icon"
        variant="ghost"
        title="Real Lead"
        aria-label={`Mark ${lead.full_name} as Real Lead`}
        onClick={() => onClassify(lead, "real_lead")}
        className="h-8 w-8 text-teal-300 hover:bg-teal-800 hover:text-teal-100"
      >
        <UserRoundCheck className="h-4 w-4" />
      </Button>
      <Button
        type="button"
        size="icon"
        variant="ghost"
        title="Marketing"
        aria-label={`Mark ${lead.full_name} as Marketing`}
        onClick={() => onClassify(lead, "solicitation")}
        className="h-8 w-8 text-neutral-400 hover:bg-neutral-700 hover:text-white"
      >
        <Megaphone className="h-4 w-4" />
      </Button>
    </div>
  );
}

function LeadDetailDrawer({
  lead, followup, onStopFollowups, onClose, onSaved, onClassify,
}: {
  lead: Lead | null;
  followup?: Followup;
  onStopFollowups: (leadId: string, reason: "replied" | "manual") => Promise<void>;
  onClose: () => void;
  onSaved: (lead: Lead) => void;
  onClassify: (lead: Lead, type: LeadType) => void;
}) {
  const [status, setStatus] = useState("new");
  const [notes, setNotes] = useState("");
  const [assigned, setAssigned] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (lead) {
      setStatus(lead.status);
      setNotes(lead.internal_notes ?? "");
      setAssigned(lead.assigned_to ?? "");
    }
  }, [lead]);

  if (!lead) return null;

  const save = async (newStatus = status) => {
    setSaving(true);
    const { data, error } = await supabase
      .from("leads")
      .update({ status: newStatus, internal_notes: notes || null, assigned_to: assigned || null })
      .eq("id", lead.id)
      .select()
      .single();
    setSaving(false);
    if (error) { toast.error(error.message); return; }
    setStatus(newStatus);
    toast.success("Lead updated");
    onSaved({ ...lead, ...(data as object) } as Lead);
  };

  return (
    <Sheet open={!!lead} onOpenChange={(open) => !open && onClose()}>
      <SheetContent className="bg-neutral-900 border-teal-800 text-neutral-100 w-full sm:max-w-xl overflow-y-auto">
        <SheetHeader>
          <SheetTitle className="text-white font-serif">{lead.full_name}</SheetTitle>
          <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-400">
            <span>Submitted {format(new Date(lead.created_at), "MMM d, yyyy 'at' h:mm a")}</span>
            <span>·</span>
            <StatusBadge status={lead.status} />
          </div>
        </SheetHeader>

        <div className="mt-6 space-y-5">
          <Section title="Lead classification">
            <div className="rounded-lg border border-teal-800 bg-teal-900/60 p-3">
              <LeadTypeBadge lead={lead} />
              <p className="mt-2 text-xs leading-relaxed text-neutral-400">{lead.classification_reason || "No classification reason recorded"}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Button size="sm" onClick={() => onClassify(lead, "real_lead")} className="bg-teal-600 text-white hover:bg-teal-500">
                  <UserRoundCheck className="mr-2 h-4 w-4" /> Real Lead
                </Button>
                <Button size="sm" variant="outline" onClick={() => onClassify(lead, "solicitation")} className="border-neutral-600 bg-neutral-800 text-white hover:bg-neutral-700 hover:text-white">
                  <Megaphone className="mr-2 h-4 w-4" /> Marketing
                </Button>
              </div>
            </div>
          </Section>

          <Section title="Contact">
            <Field label="Email"><a className="text-coral-300 hover:text-coral-200" href={`mailto:${lead.email}`}>{lead.email}</a></Field>
            <Field label="Phone"><a className="text-coral-300 hover:text-coral-200" href={`tel:${lead.phone}`}>{lead.phone}</a></Field>
            {lead.relationship && <Field label="Relationship">{lead.relationship}</Field>}
          </Section>

          <Section title="Inquiry">
            {lead.inquiry_for_community && <Field label="Community">{lead.inquiry_for_community}</Field>}
            {lead.inquiry_for_city && <Field label="City">{lead.inquiry_for_city}</Field>}
            {lead.care_type && <Field label="Care type">{lead.care_type}</Field>}
            {lead.move_in_timeline && <Field label="Timeline">{lead.move_in_timeline}</Field>}
            {lead.budget_range && <Field label="Budget">{lead.budget_range}</Field>}
            {lead.source_page && <Field label="Source page"><span className="font-mono text-xs">{lead.source_page}</span></Field>}
            {lead.message && (
              <Field label="Message">
                <div className="text-sm text-neutral-200 whitespace-pre-wrap bg-teal-900/60 border border-teal-800 rounded p-3">{lead.message}</div>
              </Field>
            )}
          </Section>

          {followup && (
            <FollowupSection
              lead={lead}
              followup={followup}
              saving={saving}
              onContacted={() => void save("contacted")}
              onStop={(reason) => void onStopFollowups(lead.id, reason)}
            />
          )}

          <Section title="Manage">
            <div className="space-y-3">
              <div>
                <Label className="text-neutral-300 text-xs uppercase tracking-wider">Status</Label>
                <Select value={status} onValueChange={setStatus}>
                  <SelectTrigger className="mt-1 bg-teal-900/60 border-teal-800 text-white"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {STATUSES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-neutral-300 text-xs uppercase tracking-wider">Assigned to</Label>
                <Input
                  value={assigned}
                  onChange={(e) => setAssigned(e.target.value)}
                  placeholder="e.g. me, Troy, partner-name"
                  className="mt-1 bg-teal-900/60 border-teal-800 text-white"
                />
              </div>
              <div>
                <Label className="text-neutral-300 text-xs uppercase tracking-wider">Internal notes (private)</Label>
                <Textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={5}
                  placeholder="Call notes, next steps, partner placement details…"
                  className="mt-1 bg-teal-900/60 border-teal-800 text-white"
                />
              </div>
              <div className="flex items-center justify-between pt-2">
                <span className="text-xs text-neutral-500">Last updated {format(new Date(lead.updated_at), "MMM d, h:mm a")}</span>
                <Button onClick={() => void save()} disabled={saving} className="bg-coral-500 hover:bg-coral-600 text-white">
                  {saving && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                  Save changes
                </Button>
              </div>
            </div>
          </Section>
        </div>
      </SheetContent>
    </Sheet>
  );
}

function FollowupSection({ lead, followup, saving, onContacted, onStop }: {
  lead: Lead;
  followup: Followup;
  saving: boolean;
  onContacted: () => void;
  onStop: (reason: "replied" | "manual") => void;
}) {
  const sentOn = (at: string | null) => (at ? `Sent ${format(new Date(at), "MMM d, h:mm a")}` : "Not sent");
  const active = !followup.stopped_at && !followup.final_sent_at && lead.status === "new" && lead.lead_type !== "solicitation";
  const reason = followup.stop_reason
    ? STOP_LABELS[followup.stop_reason] ?? followup.stop_reason
    : lead.status !== "new" ? STOP_LABELS.contacted
    : lead.lead_type === "solicitation" ? STOP_LABELS.not_a_lead
    : "All emails sent";
  const answers = describeAnswers(followup.assessment);
  return (
    <>
      <Section title="Quick questions">
        {answers.length
          ? answers.map(([label, value]) => <Field key={label} label={label}>{value}</Field>)
          : <p className="text-sm text-neutral-400">Not answered yet.</p>}
      </Section>
      <Section title="Follow-up">
        <Field label="Call">{followup.call_at ? formatCallTime(followup.call_at) : "Not booked"}</Field>
        <Field label="Next-day email">{sentOn(followup.next_day_sent_at)}</Field>
        <Field label="Last email">{sentOn(followup.final_sent_at)}</Field>
        <Field label="Automatic emails">{active ? "On" : `Off. ${reason}`}</Field>
        {active && (
          <div className="flex flex-wrap gap-2 pt-1">
            <Button size="sm" disabled={saving} onClick={onContacted} className="bg-teal-600 text-white hover:bg-teal-500">I've talked with them</Button>
            <Button size="sm" variant="outline" onClick={() => onStop("replied")} className="border-neutral-600 bg-neutral-800 text-white hover:bg-neutral-700 hover:text-white">They replied by email</Button>
            <Button size="sm" variant="outline" onClick={() => onStop("manual")} className="border-neutral-600 bg-neutral-800 text-white hover:bg-neutral-700 hover:text-white">Stop emails</Button>
          </div>
        )}
      </Section>
    </>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <div className="text-xs uppercase tracking-wider text-coral-400 font-semibold mb-2">{title}</div>
      <div className="space-y-2">{children}</div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex gap-3 text-sm">
      <div className="w-28 shrink-0 text-neutral-500 text-xs uppercase tracking-wider pt-0.5">{label}</div>
      <div className="flex-1 min-w-0 text-neutral-100">{children}</div>
    </div>
  );
}
