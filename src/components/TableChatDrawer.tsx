import { useEffect, useState, type FormEvent } from 'react';
import { Check, MapPin, Send, Share2, Users, X } from 'lucide-react';
import { useOpenSeat } from '../context/OpenSeatContext';

export function TableChatDrawer() {
  const { snapshot, activeChatTableId, closeTableChat, sendMessage } =
    useOpenSeat();
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const [sharedSummary, setSharedSummary] = useState<string | null>(null);

  useEffect(() => {
    setDraft('');
    setChatError(null);
    setSharedSummary(null);
  }, [activeChatTableId]);

  if (!activeChatTableId || !snapshot) return null;

  const table = snapshot.tables.find((t) => t.id === activeChatTableId);
  if (!table) return null;

  const messages = snapshot.messagesByTable[table.id] ?? [];
  const currentUserId = snapshot.profile.id;

  const handleSend = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed || sending) return;

    setChatError(null);
    setSending(true);
    try {
      await sendMessage(table.id, trimmed);
      setDraft('');
    } catch (err) {
      setChatError(
        err instanceof Error ? err.message : 'Could not send message.',
      );
    } finally {
      setSending(false);
    }
  };

  const handleSharePlan = async () => {
    const spot =
      table.venueHint && table.venueHint !== table.neighborhood
        ? `${table.neighborhood} (${table.venueHint})`
        : table.neighborhood;
    const summary = `OpenSeat plan: ${table.title} · ${table.dateTimeLabel} · ${spot}${
      table.publicVenue ? ' · Public venue' : ''
    }`;
    try {
      await navigator.clipboard?.writeText(summary);
    } catch {
      // Clipboard may be restricted; still display summary inline
    }
    setSharedSummary(summary);
  };

  const handleHereCheckIn = async () => {
    if (sending) return;
    setChatError(null);
    setSending(true);
    try {
      await sendMessage(table.id, "I'm here! Just pulled up to the table.");
    } catch (err) {
      setChatError(
        err instanceof Error ? err.message : 'Could not send check-in.',
      );
    } finally {
      setSending(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-charcoal/45 backdrop-blur-xs sm:items-center sm:p-4"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) closeTableChat();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="table-chat-heading"
        className="flex h-[84vh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl border border-sand bg-card shadow-2xl sm:h-[660px] sm:rounded-3xl"
      >
        {/* Header */}
        <div className="border-b border-sand bg-cream px-5 py-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-sage">
                <span className="h-1.5 w-1.5 rounded-full bg-sage" />
                {table.isPrivateOneOnOne
                  ? "You're in · Mutual 1-on-1 Chat"
                  : "You're in · Table Group Chat"}
              </span>
              <h2
                id="table-chat-heading"
                className="mt-1 text-lg font-bold text-charcoal"
              >
                {table.title}
              </h2>
              <p className="text-xs text-charcoal-muted">
                {table.dateTimeLabel} · {table.neighborhood}
                {table.venueHint && table.venueHint !== table.neighborhood
                  ? ` (${table.venueHint})`
                  : ''}
                {table.publicVenue ? ' · Public venue' : ''}
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={() => void handleSharePlan()}
                aria-label="Share plan"
                className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-sand bg-card px-3 py-1.5 text-xs font-semibold text-charcoal transition-colors hover:bg-paper"
              >
                {sharedSummary ? (
                  <Check className="h-3.5 w-3.5 text-sage" />
                ) : (
                  <Share2 className="h-3.5 w-3.5 text-terracotta" />
                )}
                <span>{sharedSummary ? 'Copied' : 'Share plan'}</span>
              </button>
              <button
                type="button"
                onClick={closeTableChat}
                aria-label="Close chat"
                className="rounded-full p-1.5 text-charcoal-muted transition-colors hover:bg-sand-soft hover:text-charcoal"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>

          {sharedSummary && (
            <div className="mt-3 rounded-xl bg-sage-soft/70 px-3 py-2 text-xs text-charcoal">
              <span className="font-semibold text-sage">Ready to send to a friend: </span>
              <span>{sharedSummary}</span>
            </div>
          )}

          {/* Seated Participants */}
          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            <Users className="mr-1 h-3.5 w-3.5 text-charcoal-muted" />
            {table.participants.map((p) => (
              <span
                key={p.id}
                className="inline-flex items-center gap-1.5 rounded-full border border-sand/80 bg-card px-2.5 py-0.5 text-[11px] font-semibold text-charcoal"
              >
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: p.avatarColor }}
                />
                {p.name.split(' ')[0]}
                {p.role === 'host' ? ' (Host)' : ''}
                {p.plusOne ? ` + ${p.plusOne}` : ''}
              </span>
            ))}
          </div>
        </div>

        {/* Message Thread */}
        <div className="flex-1 space-y-3 overflow-y-auto bg-cream/50 px-5 py-4">
          {messages.length === 0 ? (
            <p className="py-8 text-center text-sm text-charcoal-muted">
              Say hello and coordinate where to meet at the table.
            </p>
          ) : (
            messages.map((msg) => {
              if (msg.isSystem) {
                return (
                  <div key={msg.id} className="flex justify-center">
                    <span className="rounded-full bg-sand-soft px-3 py-1 text-center text-[11px] font-semibold text-charcoal-muted">
                      {msg.text}
                    </span>
                  </div>
                );
              }

              const isMe = msg.senderId === currentUserId;
              return (
                <div
                  key={msg.id}
                  className={`flex items-end gap-2 ${
                    isMe ? 'flex-row-reverse' : ''
                  }`}
                >
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-charcoal-surface text-[10px] font-bold text-cream">
                    {msg.avatarInitials}
                  </div>
                  <div
                    className={`max-w-[78%] rounded-2xl px-3.5 py-2.5 text-sm ${
                      isMe
                        ? 'rounded-br-xs bg-terracotta text-white'
                        : 'rounded-bl-xs border border-sand bg-card text-charcoal'
                    }`}
                  >
                    {!isMe && (
                      <p className="mb-0.5 text-[11px] font-bold text-charcoal-muted">
                        {msg.senderName}
                      </p>
                    )}
                    <p className="leading-relaxed">{msg.text}</p>
                    <p
                      className={`mt-1 text-[10px] ${
                        isMe ? 'text-white/80' : 'text-charcoal-muted'
                      }`}
                    >
                      {msg.timestampLabel}
                    </p>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Composer + Quick Check-in */}
        {chatError && (
          <p
            role="alert"
            className="border-t border-sand bg-terracotta-soft px-4 py-2 text-xs font-semibold text-terracotta-dark"
          >
            {chatError}
          </p>
        )}
        <div className="border-t border-sand bg-card px-4 py-3">
          <div className="mb-2 flex items-center justify-between">
            <button
              type="button"
              disabled={sending}
              onClick={() => void handleHereCheckIn()}
              className="inline-flex items-center gap-1.5 rounded-full bg-paper px-3 py-1 text-xs font-semibold text-charcoal transition-colors hover:bg-sand-soft disabled:opacity-50"
            >
              <MapPin className="h-3 w-3 text-terracotta" />
              <span>I&apos;m here</span>
            </button>
          </div>
          <form onSubmit={handleSend} className="flex items-center gap-2">
            <input
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Message the table..."
              className="flex-1 rounded-full border border-sand bg-cream px-4 py-2.5 text-sm text-charcoal placeholder:text-charcoal-muted/60 focus:border-terracotta focus:outline-none"
            />
            <button
              type="submit"
              disabled={sending}
              aria-label="Send"
              className="inline-flex items-center gap-1.5 rounded-full bg-terracotta px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-terracotta-dark disabled:opacity-60"
            >
              <Send className="h-4 w-4" />
              <span>Send</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
