import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlarmClock,
  Bell,
  Check,
  ChevronRight,
  Clock,
  Copy,
  Leaf,
  MessageSquare,
  Moon,
  Shield,
  Sparkles,
  Users,
  Zap,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";

type AvailabilityStatus = "available" | "focus" | "resting" | "offline";

type StatusConfig = {
  id: AvailabilityStatus;
  title: string;
  tone: string;
  icon: React.ReactNode;
  gradient: string;
  chip: string;
  defaultMessage: string;
  defaultReplyWindow: ReplyWindow;
};

type ReplyWindow = "ASAP" | "In 30 min" | "In 2 hours" | "Today" | "Tomorrow";

type Contact = {
  id: string;
  name: string;
  tag: string;
  priority: boolean;
};

type Notification = {
  id: string;
  from: string;
  preview: string;
  channel: "Message" | "Email" | "Social";
  urgent: boolean;
  timestamp: string;
};

const STATUS: StatusConfig[] = [
  {
    id: "available",
    title: "Available",
    tone: "Open for messages",
    icon: <Sparkles className="h-5 w-5" aria-hidden="true" />,
    gradient: "from-indigo-500/18 via-sky-500/10 to-transparent",
    chip: "bg-indigo-500/10 text-indigo-700 dark:text-indigo-200 border-indigo-500/20",
    defaultMessage: "Happy to chat—send it over.",
    defaultReplyWindow: "ASAP",
  },
  {
    id: "focus",
    title: "Focus Mode",
    tone: "Deep work time",
    icon: <Zap className="h-5 w-5" aria-hidden="true" />,
    gradient: "from-fuchsia-500/14 via-indigo-500/10 to-transparent",
    chip: "bg-fuchsia-500/10 text-fuchsia-700 dark:text-fuchsia-200 border-fuchsia-500/20",
    defaultMessage: "In focus—I'll reply soon.",
    defaultReplyWindow: "In 2 hours",
  },
  {
    id: "resting",
    title: "Resting",
    tone: "Taking a breather",
    icon: <Moon className="h-5 w-5" aria-hidden="true" />,
    gradient: "from-emerald-500/14 via-teal-500/10 to-transparent",
    chip: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-200 border-emerald-500/20",
    defaultMessage: "Resting for a bit—thanks for understanding.",
    defaultReplyWindow: "Today",
  },
  {
    id: "offline",
    title: "Offline (Healthy)",
    tone: "Intentional time away",
    icon: <Leaf className="h-5 w-5" aria-hidden="true" />,
    gradient: "from-amber-500/14 via-rose-500/10 to-transparent",
    chip: "bg-amber-500/10 text-amber-800 dark:text-amber-200 border-amber-500/20",
    defaultMessage: "Offline for self-care—I'll get back later.",
    defaultReplyWindow: "Tomorrow",
  },
];

const REPLY_WINDOWS: ReplyWindow[] = ["ASAP", "In 30 min", "In 2 hours", "Today", "Tomorrow"];

const CONTACTS: Contact[] = [
  { id: "c1", name: "Mom", tag: "Family", priority: true },
  { id: "c2", name: "Noel", tag: "Team", priority: true },
  { id: "c3", name: "Mathew", tag: "Team", priority: false },
  { id: "c4", name: "Devadathan", tag: "Team", priority: false },
  { id: "c5", name: "Sam (Client)", tag: "Work", priority: true },
];

const INBOX: Notification[] = [
  { id: "n1", from: "Noel", preview: "Can you review the UI screens?", channel: "Message", urgent: true, timestamp: "2m" },
  { id: "n2", from: "Mathew", preview: "Updated the prototype interactions.", channel: "Message", urgent: false, timestamp: "12m" },
  { id: "n3", from: "Sam (Client)", preview: "Quick question about the timeline.", channel: "Email", urgent: true, timestamp: "25m" },
  { id: "n4", from: "Campus Group", preview: "Tonight's meetup moved to 7pm.", channel: "Social", urgent: false, timestamp: "1h" },
];

function clampMessage(s: string, max = 72) {
  const trimmed = s.trim();
  if (trimmed.length <= max) return trimmed;
  return trimmed.slice(0, max - 1).trimEnd() + "…";
}

function formatStatusLabel(s: AvailabilityStatus) {
  if (s === "available") return "Available";
  if (s === "focus") return "Focus Mode";
  if (s === "resting") return "Resting";
  return "Offline (Healthy)";
}

function PrimaryPill({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        "inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium",
        "bg-white/70 text-foreground border-border/70 dark:bg-white/5",
        className,
      )}
      data-testid="pill-primary"
    >
      {children}
    </div>
  );
}

function PhoneShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="app-shell px-4 py-5" data-testid="container-app">
      <div className="mx-auto w-full max-w-[420px]">
        <div className="relative overflow-hidden rounded-[28px] border border-border/70 bg-background shadow-[0_30px_90px_rgba(15,23,42,.18)]">
          <div className="relative noise">
            <div className="px-5 pb-5 pt-6">{children}</div>
          </div>
        </div>
      </div>
    </div>
  );
}

function StatusCard({
  status,
  message,
  replyWindow,
  onChangeStatus,
  onChangeMessage,
  onChangeReplyWindow,
  onQuickApply,
}: {
  status: AvailabilityStatus;
  message: string;
  replyWindow: ReplyWindow;
  onChangeStatus: (s: AvailabilityStatus) => void;
  onChangeMessage: (v: string) => void;
  onChangeReplyWindow: (v: ReplyWindow) => void;
  onQuickApply: () => void;
}) {
  const active = useMemo(() => STATUS.find((s) => s.id === status)!, [status]);

  return (
    <Card className="glass relative overflow-hidden rounded-3xl p-4" data-testid="card-status">
      <div className={cn("pointer-events-none absolute inset-0 bg-gradient-to-b", active.gradient)} />
      <div className="relative">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <div
                className={cn(
                  "grid h-9 w-9 place-items-center rounded-2xl border",
                  "bg-white/60 border-border/70 text-foreground dark:bg-white/5",
                )}
                data-testid="icon-status"
              >
                {active.icon}
              </div>
              <div className="min-w-0">
                <div className="font-serif text-[18px] leading-tight" data-testid="text-app-title">
                  Boundaries
                </div>
                <div className="text-xs text-muted-foreground" data-testid="text-status-tone">
                  {active.tone}
                </div>
              </div>
            </div>
          </div>

          <PrimaryPill className={cn("border", active.chip)}>
            <span className="h-1.5 w-1.5 rounded-full bg-current opacity-70" aria-hidden="true" />
            <span data-testid="text-current-status">{active.title}</span>
          </PrimaryPill>
        </div>

        <div className="mt-4">
          <div className="grid grid-cols-2 gap-2" data-testid="grid-status-buttons">
            {STATUS.map((s) => {
              const selected = s.id === status;
              return (
                <button
                  key={s.id}
                  type="button"
                  className={cn(
                    "tap group relative flex items-center gap-2 rounded-2xl border px-3 py-3 text-left",
                    "bg-white/70 border-border/70 dark:bg-white/5",
                    selected && "ring-2 ring-primary/40 border-primary/30",
                  )}
                  onClick={() => onChangeStatus(s.id)}
                  data-testid={`button-status-${s.id}`}
                >
                  <div
                    className={cn(
                      "grid h-8 w-8 place-items-center rounded-xl border",
                      "bg-white/70 border-border/70 dark:bg-white/5",
                    )}
                    aria-hidden="true"
                  >
                    {s.icon}
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-medium leading-tight" data-testid={`text-status-title-${s.id}`}>
                      {s.title}
                    </div>
                    <div className="text-xs text-muted-foreground" data-testid={`text-status-tone-${s.id}`}>
                      {s.tone}
                    </div>
                  </div>
                  <div className="ml-auto opacity-0 transition-opacity group-hover:opacity-100" aria-hidden="true">
                    <ChevronRight className="h-4 w-4 text-muted-foreground" />
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-4 space-y-3">
          <div>
            <div className="mb-1 flex items-center justify-between">
              <div className="text-xs font-medium text-foreground" data-testid="text-message-label">
                Message (optional)
              </div>
              <div className="text-[11px] text-muted-foreground" data-testid="text-message-count">
                {Math.min(message.length, 72)}/72
              </div>
            </div>
            <Input
              value={message}
              onChange={(e) => onChangeMessage(clampMessage(e.target.value, 72))}
              placeholder={active.defaultMessage}
              className="h-11 rounded-2xl"
              data-testid="input-message"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <div className="mb-1 text-xs font-medium" data-testid="text-reply-label">
                Expected reply
              </div>
              <Select value={replyWindow} onValueChange={(v) => onChangeReplyWindow(v as ReplyWindow)}>
                <SelectTrigger className="h-11 rounded-2xl" data-testid="select-reply-window">
                  <SelectValue placeholder="Choose" />
                </SelectTrigger>
                <SelectContent>
                  {REPLY_WINDOWS.map((w) => (
                    <SelectItem key={w} value={w} data-testid={`option-reply-${w.replaceAll(" ", "-")}`}>
                      {w}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-end">
              <Button
                className="h-11 w-full rounded-2xl tap"
                onClick={onQuickApply}
                data-testid="button-apply-status"
              >
                Apply
              </Button>
            </div>
          </div>

          <div className="rounded-2xl border border-border/70 bg-white/60 p-3 text-xs text-muted-foreground dark:bg-white/5" data-testid="text-speed-hint">
            Change status in under <span className="font-medium text-foreground">3 seconds</span>—tap, tweak, apply.
          </div>
        </div>
      </div>
    </Card>
  );
}

function AvailabilityCard({
  status,
  message,
  replyWindow,
}: {
  status: AvailabilityStatus;
  message: string;
  replyWindow: ReplyWindow;
}) {
  const active = useMemo(() => STATUS.find((s) => s.id === status)!, [status]);
  const finalMessage = message.trim().length ? message.trim() : active.defaultMessage;

  return (
    <div className="glass relative overflow-hidden rounded-3xl p-4" data-testid="card-share">
      <div className={cn("pointer-events-none absolute inset-0 bg-gradient-to-b", active.gradient)} />
      <div className="relative">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <div
              className={cn(
                "grid h-10 w-10 place-items-center rounded-2xl border",
                "bg-white/60 border-border/70 dark:bg-white/5",
              )}
              data-testid="icon-share"
            >
              {active.icon}
            </div>
            <div className="min-w-0">
              <div className="text-sm font-medium" data-testid="text-share-status">
                {active.title}
              </div>
              <div className="text-xs text-muted-foreground" data-testid="text-share-window">
                Reply: {replyWindow}
              </div>
            </div>
          </div>
          <div className={cn("rounded-full border px-2.5 py-1 text-[11px]", active.chip)} data-testid="badge-share">
            boundary
          </div>
        </div>

        <div className="mt-3 rounded-2xl border border-border/70 bg-white/70 p-3 text-sm leading-snug dark:bg-white/5" data-testid="text-share-message">
          “{finalMessage}”
        </div>

        <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground">
          <div className="inline-flex items-center gap-2" data-testid="text-share-time">
            <Clock className="h-4 w-4" aria-hidden="true" />
            <span>Shared just now</span>
          </div>
          <div className="inline-flex items-center gap-2" data-testid="text-share-hint">
            <Shield className="h-4 w-4" aria-hidden="true" />
            <span>Clear expectations</span>
          </div>
        </div>
      </div>
    </div>
  );
}

function SmartHandling({
  status,
  priorityContacts,
  batching,
  autoReply,
  onTogglePriority,
  onChangeBatching,
  onChangeAutoReply,
}: {
  status: AvailabilityStatus;
  priorityContacts: Record<string, boolean>;
  batching: boolean;
  autoReply: boolean;
  onTogglePriority: (id: string) => void;
  onChangeBatching: (v: boolean) => void;
  onChangeAutoReply: (v: boolean) => void;
}) {
  const active = useMemo(() => STATUS.find((s) => s.id === status)!, [status]);
  const blockedCount = useMemo(() => {
    if (status === "available") return 0;
    return INBOX.filter((n) => !n.urgent).length;
  }, [status]);

  return (
    <Card className="glass rounded-3xl p-4" data-testid="card-smart">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Bell className="h-5 w-5 text-muted-foreground" aria-hidden="true" />
            <div className="text-sm font-medium" data-testid="text-smart-title">
              Smart notification handling
            </div>
          </div>
          <div className="mt-1 text-xs text-muted-foreground" data-testid="text-smart-subtitle">
            Keeps urgent things reachable while protecting your attention.
          </div>
        </div>
        <div className={cn("rounded-full border px-2.5 py-1 text-[11px]", active.chip)} data-testid="badge-smart-status">
          {formatStatusLabel(status)}
        </div>
      </div>

      <div className="mt-4 space-y-3">
        <div className="flex items-center justify-between rounded-2xl border border-border/70 bg-white/60 p-3 dark:bg-white/5">
          <div className="min-w-0">
            <div className="text-sm font-medium" data-testid="text-toggle-batching">
              Batch non-urgent
            </div>
            <div className="text-xs text-muted-foreground" data-testid="text-toggle-batching-desc">
              Deliver {blockedCount} non-urgent items later.
            </div>
          </div>
          <Switch
            checked={batching}
            onCheckedChange={onChangeBatching}
            data-testid="switch-batching"
          />
        </div>

        <div className="flex items-center justify-between rounded-2xl border border-border/70 bg-white/60 p-3 dark:bg-white/5">
          <div className="min-w-0">
            <div className="text-sm font-medium" data-testid="text-toggle-autoreply">
              Polite auto-reply
            </div>
            <div className="text-xs text-muted-foreground" data-testid="text-toggle-autoreply-desc">
              Sends context + expected reply time.
            </div>
          </div>
          <Switch
            checked={autoReply}
            onCheckedChange={onChangeAutoReply}
            data-testid="switch-autoreply"
          />
        </div>

        <div className="rounded-2xl border border-border/70 bg-white/60 p-3 dark:bg-white/5" data-testid="section-priority">
          <div className="flex items-center gap-2">
            <Users className="h-5 w-5 text-muted-foreground" aria-hidden="true" />
            <div className="text-sm font-medium" data-testid="text-priority-title">
              Priority contacts
            </div>
          </div>
          <div className="mt-1 text-xs text-muted-foreground" data-testid="text-priority-desc">
            Priority contacts can always reach you.
          </div>

          <div className="mt-3 space-y-2" data-testid="list-contacts">
            {CONTACTS.map((c) => {
              const checked = !!priorityContacts[c.id];
              return (
                <button
                  key={c.id}
                  type="button"
                  className={cn(
                    "tap flex w-full items-center justify-between rounded-2xl border px-3 py-2.5 text-left",
                    "bg-white/70 border-border/70 dark:bg-white/5",
                    checked && "ring-2 ring-primary/30 border-primary/30",
                  )}
                  onClick={() => onTogglePriority(c.id)}
                  data-testid={`button-priority-${c.id}`}
                >
                  <div className="min-w-0">
                    <div className="text-sm font-medium" data-testid={`text-contact-${c.id}`}>
                      {c.name}
                    </div>
                    <div className="text-xs text-muted-foreground" data-testid={`text-contact-tag-${c.id}`}>
                      {c.tag}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {checked ? (
                      <span
                        className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-1 text-[11px] font-medium text-primary"
                        data-testid={`badge-priority-${c.id}`}
                      >
                        <Check className="h-3.5 w-3.5" aria-hidden="true" /> Priority
                      </span>
                    ) : (
                      <span className="text-[11px] text-muted-foreground" data-testid={`badge-nonpriority-${c.id}`}>
                        Normal
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </Card>
  );
}

function SocialNormalization({ status }: { status: AvailabilityStatus }) {
  const copy = useMemo(() => {
    if (status === "available") {
      return {
        headline: "You’re not alone.",
        body: "Boundaries work best when they’re normal. Many people step away to focus or rest—no guilt needed.",
        stat: "3 of 7",
        statLabel: "friends currently focusing",
      };
    }

    if (status === "focus") {
      return {
        headline: "Others are focusing too.",
        body: "3 people in your circle are in Focus Mode right now. It’s normal to be unavailable.",
        stat: "3",
        statLabel: "in focus",
      };
    }

    if (status === "resting") {
      return {
        headline: "Rest is normal.",
        body: "2 people in your circle are resting. You’re allowed to take a break.",
        stat: "2",
        statLabel: "resting",
      };
    }

    return {
      headline: "Healthy offline time.",
      body: "4 people in your circle are offline for self-care. You’re in good company.",
      stat: "4",
      statLabel: "offline",
    };
  }, [status]);

  return (
    <Card className="glass rounded-3xl p-4" data-testid="card-normalization">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <MessageSquare className="h-5 w-5 text-muted-foreground" aria-hidden="true" />
            <div className="text-sm font-medium" data-testid="text-norm-title">
              {copy.headline}
            </div>
          </div>
          <div className="mt-1 text-xs text-muted-foreground" data-testid="text-norm-body">
            {copy.body}
          </div>
        </div>
        <div className="rounded-2xl border border-border/70 bg-white/60 px-3 py-2 text-right dark:bg-white/5">
          <div className="font-serif text-lg leading-none" data-testid="text-norm-stat">
            {copy.stat}
          </div>
          <div className="text-[11px] text-muted-foreground" data-testid="text-norm-label">
            {copy.statLabel}
          </div>
        </div>
      </div>
    </Card>
  );
}

function PreviewInbox({ status, batching }: { status: AvailabilityStatus; batching: boolean }) {
  const items = useMemo(() => {
    if (status === "available") return INBOX;

    return INBOX.map((n) => {
      if (n.urgent) return n;
      if (!batching) return n;
      return { ...n, preview: "(batched) We’ll deliver this later.", urgent: false };
    });
  }, [status, batching]);

  return (
    <Card className="glass rounded-3xl p-4" data-testid="card-inbox">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <AlarmClock className="h-5 w-5 text-muted-foreground" aria-hidden="true" />
            <div className="text-sm font-medium" data-testid="text-inbox-title">
              What you’ll see
            </div>
          </div>
          <div className="mt-1 text-xs text-muted-foreground" data-testid="text-inbox-subtitle">
            A preview of how your inbox behaves with your boundary.
          </div>
        </div>
      </div>

      <div className="mt-3 space-y-2" data-testid="list-inbox">
        {items.map((n) => (
          <div
            key={n.id}
            className={cn(
              "flex items-start justify-between gap-3 rounded-2xl border px-3 py-2.5",
              "bg-white/70 border-border/70 dark:bg-white/5",
            )}
            data-testid={`row-inbox-${n.id}`}
          >
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <div className="text-sm font-medium" data-testid={`text-inbox-from-${n.id}`}>
                  {n.from}
                </div>
                {n.urgent ? (
                  <span
                    className="rounded-full bg-destructive/10 px-2 py-0.5 text-[11px] font-medium text-destructive"
                    data-testid={`badge-urgent-${n.id}`}
                  >
                    urgent
                  </span>
                ) : (
                  <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] text-muted-foreground" data-testid={`badge-normal-${n.id}`}>
                    {n.channel}
                  </span>
                )}
              </div>
              <div className="mt-0.5 text-xs text-muted-foreground" data-testid={`text-inbox-preview-${n.id}`}>
                {n.preview}
              </div>
            </div>
            <div className="text-xs text-muted-foreground" data-testid={`text-inbox-time-${n.id}`}>
              {n.timestamp}
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}

export default function Home() {
  const { toast } = useToast();

  const [status, setStatus] = useState<AvailabilityStatus>("focus");
  const [message, setMessage] = useState<string>("");
  const [replyWindow, setReplyWindow] = useState<ReplyWindow>("In 2 hours");

  const [batching, setBatching] = useState(true);
  const [autoReply, setAutoReply] = useState(true);
  const [priorityContacts, setPriorityContacts] = useState<Record<string, boolean>>(() => {
    const base: Record<string, boolean> = {};
    for (const c of CONTACTS) base[c.id] = c.priority;
    return base;
  });

  const [applied, setApplied] = useState<{
    status: AvailabilityStatus;
    message: string;
    replyWindow: ReplyWindow;
  } | null>(null);

  const [tab, setTab] = useState<"setup" | "share">("setup");

  const active = useMemo(() => STATUS.find((s) => s.id === status)!, [status]);

  const shareText = useMemo(() => {
    const msg = (message.trim().length ? message.trim() : active.defaultMessage).trim();
    return `Status: ${formatStatusLabel(status)}\nMessage: ${msg}\nExpected reply: ${replyWindow}\n— Shared from Boundaries`;
  }, [status, message, replyWindow, active.defaultMessage]);

  const autoReplyPreview = useMemo(() => {
    const msg = (message.trim().length ? message.trim() : active.defaultMessage).trim();
    return `Hey! I’m currently ${formatStatusLabel(status).toLowerCase()}. ${msg} (Reply: ${replyWindow})`;
  }, [status, message, replyWindow, active.defaultMessage]);

  const handleQuickApply = () => {
    const start = performance.now();
    const appliedMessage = message.trim().length ? message.trim() : "";

    setApplied({ status, message: appliedMessage, replyWindow });

    const took = Math.round(performance.now() - start);
    toast({
      title: "Boundary set",
      description: `Updated in ${took}ms. You’re in ${active.title}.`,
    });
  };

  const copyShare = async () => {
    try {
      await navigator.clipboard.writeText(shareText);
      toast({ title: "Copied", description: "Your availability card text is ready to paste." });
    } catch {
      toast({ title: "Copy failed", description: "Your browser blocked clipboard access." });
    }
  };

  const sendAutoReplyDemo = () => {
    toast({
      title: "Auto-reply sent (demo)",
      description: autoReplyPreview,
    });
  };

  return (
    <PhoneShell>
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <div className="font-serif text-[22px] leading-tight" data-testid="text-heading">
            Set a boundary.
          </div>
          <div className="text-sm text-muted-foreground" data-testid="text-subheading">
            Stay kind, clear, and in control.
          </div>
        </div>
        <div className="rounded-2xl border border-border/70 bg-white/60 px-3 py-2 text-right dark:bg-white/5" data-testid="badge-today">
          <div className="text-[11px] text-muted-foreground">Today</div>
          <div className="text-sm font-medium">Fri</div>
        </div>
      </div>

      <div className="mt-4" />

      <Tabs value={tab} onValueChange={(v) => setTab(v as typeof tab)}>
        <TabsList className="grid w-full grid-cols-2 rounded-2xl bg-white/60 p-1 dark:bg-white/5" data-testid="tabs-root">
          <TabsTrigger value="setup" className="rounded-xl" data-testid="tab-setup">
            Setup
          </TabsTrigger>
          <TabsTrigger value="share" className="rounded-xl" data-testid="tab-share">
            Share
          </TabsTrigger>
        </TabsList>

        <TabsContent value="setup" className="mt-3 space-y-3">
          <StatusCard
            status={status}
            message={message}
            replyWindow={replyWindow}
            onChangeStatus={(s) => {
              setStatus(s);
              const cfg = STATUS.find((x) => x.id === s)!;
              setReplyWindow(cfg.defaultReplyWindow);
            }}
            onChangeMessage={setMessage}
            onChangeReplyWindow={setReplyWindow}
            onQuickApply={() => {
              handleQuickApply();
              setTab("share");
            }}
          />

          <SocialNormalization status={status} />

          <SmartHandling
            status={status}
            priorityContacts={priorityContacts}
            batching={batching}
            autoReply={autoReply}
            onTogglePriority={(id) => setPriorityContacts((p) => ({ ...p, [id]: !p[id] }))}
            onChangeBatching={setBatching}
            onChangeAutoReply={setAutoReply}
          />

          <PreviewInbox status={status} batching={batching} />
        </TabsContent>

        <TabsContent value="share" className="mt-3 space-y-3">
          <AvailabilityCard status={status} message={message} replyWindow={replyWindow} />

          <Card className="glass rounded-3xl p-4" data-testid="card-share-actions">
            <div className="text-sm font-medium" data-testid="text-share-actions-title">
              Share your availability
            </div>
            <div className="mt-1 text-xs text-muted-foreground" data-testid="text-share-actions-sub">
              Copy a compact card you can paste into chats.
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2">
              <Button
                variant="secondary"
                className="h-11 rounded-2xl tap"
                onClick={copyShare}
                data-testid="button-copy-card"
              >
                <Copy className="mr-2 h-4 w-4" aria-hidden="true" />
                Copy
              </Button>
              <Button
                className="h-11 rounded-2xl tap"
                onClick={() => toast({ title: "Shared (demo)", description: "Imagine a share sheet here." })}
                data-testid="button-share-card"
              >
                Share
              </Button>
            </div>

            <div className="mt-3 rounded-2xl border border-border/70 bg-white/60 p-3 text-xs text-muted-foreground dark:bg-white/5" data-testid="text-share-preview">
              <div className="mb-1 font-medium text-foreground">Preview text</div>
              <div className="whitespace-pre-line">{shareText}</div>
            </div>
          </Card>

          <AnimatePresence initial={false}>
            {autoReply && (
              <motion.div
                key="autoreply"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 10 }}
                transition={{ duration: 0.2 }}
              >
                <Card className="glass rounded-3xl p-4" data-testid="card-autoreply">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <MessageSquare className="h-5 w-5 text-muted-foreground" aria-hidden="true" />
                        <div className="text-sm font-medium" data-testid="text-autoreply-title">
                          Polite auto-reply (demo)
                        </div>
                      </div>
                      <div className="mt-1 text-xs text-muted-foreground" data-testid="text-autoreply-sub">
                        This is what someone receives when they message you.
                      </div>
                    </div>
                    <Button
                      variant="secondary"
                      className="h-9 rounded-2xl px-3"
                      onClick={sendAutoReplyDemo}
                      data-testid="button-send-autoreply"
                    >
                      Send
                    </Button>
                  </div>

                  <div className="mt-3 rounded-2xl border border-border/70 bg-white/70 p-3 text-sm dark:bg-white/5" data-testid="text-autoreply-preview">
                    {autoReplyPreview}
                  </div>
                </Card>
              </motion.div>
            )}
          </AnimatePresence>

          {applied ? (
            <div
              className="rounded-3xl border border-border/70 bg-white/70 p-4 text-sm text-muted-foreground dark:bg-white/5"
              data-testid="status-applied"
            >
              <div className="flex items-center gap-2">
                <Check className="h-4 w-4 text-primary" aria-hidden="true" />
                <div className="font-medium text-foreground">Active boundary</div>
              </div>
              <div className="mt-2 grid grid-cols-2 gap-2">
                <div className="rounded-2xl border border-border/70 bg-white/70 p-3 dark:bg-white/5">
                  <div className="text-[11px] text-muted-foreground">Status</div>
                  <div className="font-medium text-foreground" data-testid="text-applied-status">
                    {formatStatusLabel(applied.status)}
                  </div>
                </div>
                <div className="rounded-2xl border border-border/70 bg-white/70 p-3 dark:bg-white/5">
                  <div className="text-[11px] text-muted-foreground">Reply</div>
                  <div className="font-medium text-foreground" data-testid="text-applied-reply">
                    {applied.replyWindow}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div
              className="rounded-3xl border border-border/70 bg-white/70 p-4 text-sm text-muted-foreground dark:bg-white/5"
              data-testid="status-not-applied"
            >
              Set a boundary from the Setup tab to see it here.
            </div>
          )}
        </TabsContent>
      </Tabs>

      <div className="mt-4 text-center text-[11px] text-muted-foreground" data-testid="text-footer">
        Built for healthy availability—no backend, just better defaults.
      </div>
    </PhoneShell>
  );
}
