import { useCallback, useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { CalendarCheck, CheckCircle2, Loader2 } from 'lucide-react';
import Header from '../components/Header';
import Footer from '../components/Footer';
import SEO from '../components/SEO';
import { supabase } from '@/integrations/supabase/client';
import {
  DIRECTORY_PHONE,
  SITE_URL,
  formatPhoneForDisplay,
  formatPhoneForTel,
} from '../lib/constants';
import {
  ASSESSMENT_QUESTIONS,
  type AssessmentAnswers,
  type AssessmentQuestion,
} from '../../supabase/functions/_shared/assessment';
import { formatCallTime, type SlotDay } from '../../supabase/functions/_shared/schedule';

/**
 * Where a family lands after sending an inquiry, from the thank-you message or
 * an email: pick a call time, answer a few optional questions, or stop the
 * follow-up emails (?step=stop). Private to one family, so it is noindex and
 * is not linked from anywhere public.
 */

interface NextStepsState {
  first_name: string | null;
  topic: string | null;
  call_at: string | null;
  answers: AssessmentAnswers;
  answered: boolean;
  days: SlotDay[];
}

type ApiResult<T> = ({ ok: true } & T) | { ok: false; error: string; days?: SlotDay[] };

async function api<T = unknown>(body: Record<string, unknown>): Promise<ApiResult<T>> {
  try {
    const { data, error } = await supabase.functions.invoke('lead-next-step', { body });
    if (error || !data) throw error ?? new Error('empty response');
    return data as ApiResult<T>;
  } catch (err) {
    console.error('lead-next-step failed:', err);
    return { ok: false, error: 'network' };
  }
}

const card = 'bg-white border border-neutral-200 rounded-2xl shadow-sm p-6 md:p-8';
const primaryButton =
  'inline-flex items-center justify-center gap-2 bg-coral-700 hover:bg-coral-800 disabled:opacity-60 disabled:cursor-not-allowed text-white font-semibold rounded-lg px-6 py-3 min-h-[48px] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-teal-600';
const choice = (selected: boolean) =>
  `min-h-[48px] rounded-lg border px-4 py-2 text-left font-medium cursor-pointer transition-colors ${
    selected
      ? 'border-teal-700 bg-teal-700 text-white'
      : 'border-neutral-300 bg-white text-neutral-800 hover:border-teal-600'
  }`;

const dayLabel = (date: string) =>
  new Date(`${date}T12:00:00Z`).toLocaleDateString('en-US', {
    timeZone: 'UTC', weekday: 'short', month: 'short', day: 'numeric',
  });
const timeLabel = (iso: string) =>
  new Date(iso).toLocaleTimeString('en-US', {
    timeZone: 'America/Los_Angeles', hour: 'numeric', minute: '2-digit',
  });

const CallUs = () =>
  DIRECTORY_PHONE ? (
    <>
      {' '}You can also call us at{' '}
      <a className="font-semibold text-teal-800 underline" href={formatPhoneForTel(DIRECTORY_PHONE)}>
        {formatPhoneForDisplay(DIRECTORY_PHONE)}
      </a>.
    </>
  ) : null;

const ErrorNote = ({ children }: { children: ReactNode }) => (
  <p role="alert" className="mt-4 text-rose-700 font-medium">{children}</p>
);

const NextSteps = () => {
  const { leadId } = useParams<{ leadId: string }>();
  const [params] = useSearchParams();
  const step = params.get('step');
  const [state, setState] = useState<NextStepsState | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    setState(null);
    const res = await api<NextStepsState>({ action: 'state', lead: leadId });
    if ('error' in res) setError(res.error);
    else setState(res);
  }, [leadId]);

  useEffect(() => { void load(); }, [load]);

  let content: ReactNode;
  if (error) {
    content = (
      <div className={card}>
        <h1 className="font-serif text-2xl font-bold text-neutral-800">
          {error === 'not_found' ? 'This link has expired' : "We couldn't load this page"}
        </h1>
        <p className="mt-3 text-neutral-700">
          {error === 'not_found' ? (
            <>
              If you still need help, <Link to="/contact" className="text-teal-800 underline">send us a new request</Link>.
              <CallUs />
            </>
          ) : (
            <>Please check your connection and try again. We still have your request.<CallUs /></>
          )}
        </p>
        {error !== 'not_found' && (
          <button type="button" onClick={() => void load()} className={`${primaryButton} mt-5`}>Try again</button>
        )}
      </div>
    );
  } else if (!state) {
    content = (
      <div className="flex justify-center py-24" role="status">
        <Loader2 className="w-8 h-8 animate-spin text-teal-700" aria-hidden="true" />
        <span className="sr-only">Loading</span>
      </div>
    );
  } else if (step === 'stop') {
    content = <StopEmails leadId={leadId!} />;
  } else {
    const call = <CallPicker key="call" leadId={leadId!} state={state} />;
    const questions = <QuickQuestions key="questions" leadId={leadId!} state={state} />;
    content = (
      <>
        <div>
          <h1 className="font-serif text-3xl font-bold text-neutral-800">
            {state.first_name ? `Thank you, ${state.first_name}.` : 'Thank you.'} We have your request.
          </h1>
          <p className="mt-3 text-lg text-neutral-700">
            {state.topic ? `You asked us about ${state.topic}. ` : ''}Our help is free for families.
          </p>
        </div>
        {step === 'questions' ? [questions, call] : [call, questions]}
      </>
    );
  }

  return (
    <div className="flex flex-col min-h-screen">
      <SEO
        title="Your next steps"
        description="Pick a time for a free 15-minute call about senior care in the Sacramento area."
        canonical={`${SITE_URL}/next-steps/${leadId}`}
        noindex
      />
      <Header />
      <main className="flex-grow bg-neutral-50">
        <div className="container-custom py-10 md:py-14">
          <div className="max-w-2xl mx-auto space-y-6">{content}</div>
        </div>
      </main>
      <Footer />
    </div>
  );
};

const CallPicker = ({ leadId, state }: { leadId: string; state: NextStepsState }) => {
  const [days, setDays] = useState(state.days);
  const [date, setDate] = useState<string | null>(state.days[0]?.date ?? null);
  const [slot, setSlot] = useState<string | null>(null);
  const [callAt, setCallAt] = useState(
    state.call_at && Date.parse(state.call_at) > Date.now() ? state.call_at : null,
  );
  const [emailed, setEmailed] = useState(true);
  const [changing, setChanging] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const doneRef = useRef<HTMLHeadingElement>(null);
  const justBooked = useRef(false);

  useEffect(() => {
    if (justBooked.current && callAt && !changing) doneRef.current?.focus();
  }, [callAt, changing]);

  const book = async () => {
    if (!slot) return;
    setSaving(true);
    setError(null);
    const res = await api<{ call_at: string; emailed: boolean }>({ action: 'book', lead: leadId, slot });
    setSaving(false);
    if (!('error' in res)) {
      justBooked.current = true;
      setCallAt(res.call_at);
      setEmailed(res.emailed);
      setChanging(false);
      setSlot(null);
      return;
    }
    if (res.error === 'slot_taken' && res.days) {
      setDays(res.days);
      setSlot(null);
      if (!res.days.some((d) => d.date === date)) setDate(res.days[0]?.date ?? null);
      setError('That time was just taken. Please pick another one.');
    } else if (res.error === 'too_many_changes') {
      setError('This call has been changed several times. Please reply to our email and we will sort out a time.');
    } else {
      setError("We couldn't save that time. Please try again.");
    }
  };

  if (callAt && !changing) {
    return (
      <section className={card} aria-labelledby="call-heading">
        <CalendarCheck size={36} className="text-teal-700" aria-hidden="true" />
        <h2 id="call-heading" ref={doneRef} tabIndex={-1} className="mt-3 font-serif text-2xl font-bold text-neutral-800 focus:outline-none">
          Your call is set
        </h2>
        <p className="mt-2 text-lg text-neutral-800 font-semibold">{formatCallTime(callAt)}</p>
        <p className="mt-2 text-neutral-700">
          A senior advisor will call you at the number you gave us. The call takes about 15 minutes.
          {emailed ? ' We also sent the details to your email.' : ''}
        </p>
        {days.length > 0 && (
          <button type="button" onClick={() => setChanging(true)} className="mt-4 min-h-[44px] text-teal-800 underline font-medium">
            Change the time
          </button>
        )}
      </section>
    );
  }

  if (!days.length) {
    return (
      <section className={card} aria-labelledby="call-heading">
        <h2 id="call-heading" className="font-serif text-2xl font-bold text-neutral-800">We'll call you</h2>
        <p className="mt-2 text-neutral-700">
          A senior advisor will call as soon as possible at the number you gave us.<CallUs />
        </p>
      </section>
    );
  }

  const day = days.find((d) => d.date === date) ?? days[0];
  return (
    <section className={card} aria-labelledby="call-heading">
      <h2 id="call-heading" className="font-serif text-2xl font-bold text-neutral-800">
        Pick a time for a 15-minute call
      </h2>
      <p className="mt-2 text-neutral-700">
        Tell us what's going on, ask your questions, and talk through which homes may fit.
      </p>

      <fieldset className="mt-5">
        <legend className="font-semibold text-neutral-800 mb-2">Day</legend>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {days.map((d) => (
            <button
              key={d.date}
              type="button"
              aria-pressed={d.date === day.date}
              onClick={() => { setDate(d.date); setSlot(null); }}
              className={`${choice(d.date === day.date)} text-center`}
            >
              {dayLabel(d.date)}
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset className="mt-5">
        <legend className="font-semibold text-neutral-800 mb-2">Time (Pacific)</legend>
        <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
          {day.slots.map((s) => (
            <button
              key={s}
              type="button"
              aria-pressed={s === slot}
              onClick={() => setSlot(s)}
              className={`${choice(s === slot)} !px-2 text-center whitespace-nowrap`}
            >
              {timeLabel(s)}
            </button>
          ))}
        </div>
      </fieldset>

      {error && <ErrorNote>{error}</ErrorNote>}
      <button type="button" onClick={() => void book()} disabled={!slot || saving} className={`${primaryButton} mt-6 w-full`}>
        {saving && <Loader2 size={16} className="animate-spin" aria-hidden="true" />}
        {slot ? `Book ${formatCallTime(slot).replace(' Pacific time', '')}` : 'Choose a time above'}
      </button>
      <p className="mt-4 text-sm text-neutral-600">
        You don't have to book. A senior advisor will still call you as soon as possible.
      </p>
    </section>
  );
};

const QuickQuestions = ({ leadId, state }: { leadId: string; state: NextStepsState }) => {
  const [answers, setAnswers] = useState<AssessmentAnswers>(state.answers);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(state.answered);
  const [error, setError] = useState<string | null>(null);
  const savedRef = useRef<HTMLHeadingElement>(null);
  const justSaved = useRef(false);

  useEffect(() => {
    if (justSaved.current && saved) savedRef.current?.focus();
  }, [saved]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    const res = await api({ action: 'answers', lead: leadId, answers });
    setSaving(false);
    if (!('error' in res)) {
      justSaved.current = true;
      setSaved(true);
    } else {
      setError(res.error === 'no_answers'
        ? 'Please answer at least one question first.'
        : "We couldn't save your answers. Please try again.");
    }
  };

  if (saved) {
    return (
      <section className={card} aria-labelledby="questions-heading">
        <CheckCircle2 size={36} className="text-teal-700" aria-hidden="true" />
        <h2 id="questions-heading" ref={savedRef} tabIndex={-1} className="mt-3 font-serif text-2xl font-bold text-neutral-800 focus:outline-none">
          Thank you. We have your answers.
        </h2>
        <p className="mt-2 text-neutral-700">We'll read them before we talk, so you won't have to repeat yourself.</p>
        <button type="button" onClick={() => setSaved(false)} className="mt-4 min-h-[44px] text-teal-800 underline font-medium">
          Change my answers
        </button>
      </section>
    );
  }

  return (
    <section className={card} aria-labelledby="questions-heading">
      <h2 id="questions-heading" className="font-serif text-2xl font-bold text-neutral-800">
        Have 2 minutes? Tell us a little more
      </h2>
      <p className="mt-2 text-neutral-700">
        This is optional. Skip anything you'd rather talk about by phone. Only our senior advisors see your answers.
      </p>
      <form onSubmit={submit} className="mt-6 space-y-7">
        {ASSESSMENT_QUESTIONS.map((q) => (
          <Question
            key={q.id}
            question={q}
            value={answers[q.id]}
            carriedOver={!state.answered && q.id in state.answers && answers[q.id] === state.answers[q.id]}
            onChange={(value) => setAnswers((prev) => ({ ...prev, [q.id]: value }))}
          />
        ))}
        {error && <ErrorNote>{error}</ErrorNote>}
        <button type="submit" disabled={saving} className={`${primaryButton} w-full`}>
          {saving && <Loader2 size={16} className="animate-spin" aria-hidden="true" />}
          Send my answers
        </button>
      </form>
    </section>
  );
};

const Question = ({ question: q, value, carriedOver, onChange }: {
  question: AssessmentQuestion;
  /** Filled in from the first form, and not changed since. */
  carriedOver: boolean;
  value: string | string[] | undefined;
  onChange: (value: string | string[]) => void;
}) => {
  const helpText = carriedOver
    ? "Filled in from your request. Change it if it's not right."
    : q.help;
  const helpId = helpText ? `q-${q.id}-help` : undefined;
  const help = helpText && (
    <p id={helpId} className={`text-sm mb-2 ${carriedOver ? 'text-teal-800 font-medium' : 'text-neutral-600'}`}>
      {helpText}
    </p>
  );

  if (q.type === 'text') {
    return (
      <div>
        <label htmlFor={`q-${q.id}`} className="block font-semibold text-neutral-800 mb-1">{q.label}</label>
        {help}
        <input
          id={`q-${q.id}`}
          type="text"
          maxLength={200}
          value={(value as string) ?? ''}
          onChange={(e) => onChange(e.target.value)}
          aria-describedby={helpId}
          className="w-full border border-neutral-300 rounded-lg px-3 py-3 text-neutral-800 bg-white focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500"
        />
      </div>
    );
  }

  const many = q.type === 'many';
  const picked = Array.isArray(value) ? value : value ? [value] : [];
  return (
    <fieldset aria-describedby={helpId}>
      <legend className="font-semibold text-neutral-800 mb-1">{q.label}</legend>
      {help}
      <div className="grid sm:grid-cols-2 gap-2 mt-2">
        {q.options!.map((option) => {
          const selected = picked.includes(option);
          return (
            <label
              key={option}
              className={`${choice(selected)} flex items-center gap-3 focus-within:ring-2 focus-within:ring-offset-2 focus-within:ring-teal-600`}
            >
              <input
                type={many ? 'checkbox' : 'radio'}
                name={`q-${q.id}`}
                checked={selected}
                onChange={() => onChange(
                  many ? (selected ? picked.filter((p) => p !== option) : [...picked, option]) : option,
                )}
                className="h-4 w-4 shrink-0 accent-teal-500"
              />
              {option}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
};

const StopEmails = ({ leadId }: { leadId: string }) => {
  const [status, setStatus] = useState<'idle' | 'saving' | 'done' | 'error'>('idle');
  const stop = async () => {
    setStatus('saving');
    const res = await api({ action: 'stop', lead: leadId });
    setStatus(res.ok ? 'done' : 'error');
  };
  return (
    <div className={card} aria-live="polite">
      <h1 className="font-serif text-2xl font-bold text-neutral-800">
        {status === 'done' ? "You won't get more follow-up emails" : 'Stop follow-up emails?'}
      </h1>
      {status === 'done' ? (
        <p className="mt-3 text-neutral-700">If you need help later, you can <Link to="/contact" className="text-teal-800 underline">send us a new request</Link> any time.</p>
      ) : (
        <>
          <p className="mt-3 text-neutral-700">
            We'll stop sending automatic emails about your request. An advisor may still call you once about it.
          </p>
          {status === 'error' && <ErrorNote>We couldn't save that. Please try again.</ErrorNote>}
          <button type="button" onClick={() => void stop()} disabled={status === 'saving'} className={`${primaryButton} mt-5`}>
            Stop these emails
          </button>
        </>
      )}
    </div>
  );
};

export default NextSteps;
