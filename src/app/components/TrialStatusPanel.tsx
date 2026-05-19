type TrialStatusPanelProps = {
  messagesUsed?: number;
  messageLimit?: number;
  daysUsed?: number;
  dayLimit?: number;
  compact?: boolean;
};

export function TrialStatusPanel({
  messagesUsed = 12,
  messageLimit = 30,
  daysUsed = 2,
  dayLimit = 7,
  compact = false,
}: TrialStatusPanelProps) {
  const messagesRemaining = Math.max(messageLimit - messagesUsed, 0);
  const daysRemaining = Math.max(dayLimit - daysUsed, 0);
  const messagePercent = percent(messagesUsed, messageLimit);
  const dayPercent = percent(daysUsed, dayLimit);
  const isBlocked = messagesRemaining === 0 || daysRemaining === 0;

  return (
    <section className="rounded-lg border border-slate-200 bg-white p-4" aria-label="Estado do trial">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-sm font-medium text-river">Trial</p>
          <h3 className="mt-1 text-lg font-semibold text-slate-950">
            {isBlocked ? "Trial encerrado" : "7 dias ou 30 mensagens"}
          </h3>
        </div>
        <span
          className={`w-fit rounded-full px-3 py-1 text-xs font-semibold ${
            isBlocked ? "bg-rose-50 text-rose-700" : "bg-emerald-50 text-emerald-700"
          }`}
        >
          {isBlocked ? "Bloqueio clinico" : "Ativo local"}
        </span>
      </div>

      <div className="mt-4 grid gap-4">
        <ProgressRow
          label="Mensagens consumidas"
          value={`${messagesUsed}/${messageLimit}`}
          percent={messagePercent}
          tone="river"
        />
        <ProgressRow
          label="Dias usados"
          value={`${daysUsed}/${dayLimit}`}
          percent={dayPercent}
          tone="moss"
        />
      </div>

      {!compact ? (
        <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-3">
          <p className="text-sm leading-6 text-amber-950">
            O trial termina no primeiro limite atingido. Mensagens, audios, imagens, PDFs e
            interacoes relevantes do usuario contam; respostas do assistente nao contam no MVP.
          </p>
        </div>
      ) : null}
    </section>
  );
}

type ProgressRowProps = {
  label: string;
  value: string;
  percent: number;
  tone: "moss" | "river";
};

function ProgressRow({ label, value, percent: progress, tone }: ProgressRowProps) {
  const barColor = tone === "moss" ? "bg-moss" : "bg-river";

  return (
    <div>
      <div className="flex items-center justify-between gap-3 text-sm">
        <span className="font-medium text-slate-600">{label}</span>
        <span className="font-semibold text-slate-950 mono-tabular">{value}</span>
      </div>
      <div className="mt-2 h-2 rounded-full bg-slate-200">
        <div className={`h-2 rounded-full ${barColor}`} style={{ width: `${progress}%` }} />
      </div>
    </div>
  );
}

function percent(used: number, limit: number) {
  if (limit <= 0) {
    return 100;
  }

  return Math.min(100, Math.max(0, Math.round((used / limit) * 100)));
}
