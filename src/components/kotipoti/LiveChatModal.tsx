import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Headphones, Send, ShieldCheck, X } from 'lucide-react';
import { useKotipoti } from '../../context/KotipotiContext';
import {
  markThreadRead,
  sendSupportMessage,
  subscribeSupportMessages,
  type CloudSupportMessage,
} from '../../firebase/kotipotiSync';

interface LiveChatModalProps {
  open: boolean;
  onClose: () => void;
}

export function LiveChatModal({ open, onClose }: LiveChatModalProps) {
  const { profile, firebaseUser, showToast } = useKotipoti();
  const [messages, setMessages] = useState<CloudSupportMessage[]>([]);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const threadUid = firebaseUser?.uid ?? profile?.uid ?? '';

  useEffect(() => {
    if (!open || !threadUid || !firebaseUser) return;
    void markThreadRead(threadUid, 'user');
    const unsub = subscribeSupportMessages(threadUid, (msgs) => {
      setMessages(msgs);
    });
    return () => unsub();
  }, [open, threadUid, firebaseUser]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, open]);

  if (!open) return null;

  async function handleSend(e: FormEvent) {
    e.preventDefault();
    const clean = text.trim();
    if (!clean || !profile || sending) return;

    if (!firebaseUser) {
      // Friendly local fallback bubble if Firebase Auth isn't active
      setMessages((prev) => [
        ...prev,
        {
          id: `loc_${Date.now()}`,
          ownerId: profile.uid,
          senderRole: 'user',
          senderName: profile.displayName,
          text: clean,
          createdAtIso: new Date().toISOString(),
        },
      ]);
      setText('');
      showToast('অ্যাডমিনের সাথে লাইভ চ্যাট করতে ইন্টারনেট/ক্লাউড লগইন সক্রিয় রাখুন।');
      return;
    }

    setSending(true);
    try {
      await sendSupportMessage({
        threadUserId: firebaseUser.uid,
        userName: profile.displayName,
        userPhone: profile.phone,
        senderRole: 'user',
        senderName: profile.displayName,
        text: clean,
      });
      setText('');
    } catch {
      showToast('মেসেজ পাঠাতে সমস্যা হয়েছে — আবার চেষ্টা করুন।');
    } finally {
      setSending(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-[65] flex items-end justify-center sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="লাইভ চ্যাট সাপোর্ট"
    >
      <div className="absolute inset-0 bg-black/75 backdrop-blur-sm" onClick={onClose} />

      <div className="relative flex h-[82vh] max-h-[640px] w-full max-w-[440px] flex-col overflow-hidden rounded-t-3xl border border-[#22D3EE]/35 bg-[#0D0B1F] shadow-2xl sm:rounded-3xl">
        {/* Header */}
        <header className="flex items-center justify-between border-b border-white/10 bg-gradient-to-r from-[#1A153E] to-[#11233E] px-4 py-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#22D3EE]/20 text-[#22D3EE]">
              <Headphones className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-sm font-extrabold text-white">কোটিপতি লাইভ সাপোর্ট</h2>
              <p className="inline-flex items-center gap-1 text-[10px] text-emerald-300">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                অ্যাডমিনের সাথে সরাসরি চ্যাট করুন
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="চ্যাট বন্ধ করুন"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-slate-200 hover:bg-white/20"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </header>

        {/* Messages */}
        <div className="flex-1 space-y-2.5 overflow-y-auto p-3.5">
          {messages.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center gap-2 px-6 text-center">
              <ShieldCheck className="h-8 w-8 text-[#22D3EE]/70" aria-hidden="true" />
              <p className="text-xs font-bold text-white">আপনার যেকোনো প্রশ্ন লিখুন!</p>
              <p className="text-[11px] leading-relaxed text-slate-400">
                ডিপোজিট, উত্তোলন, রেফারেল বোনাস বা গেম সংক্রান্ত যেকোনো সমস্যায় এখানে সরাসরি অ্যাডমিনের সাথে কথা বলতে পারবেন।
              </p>
            </div>
          ) : (
            messages.map((m) => {
              const isUser = m.senderRole === 'user';
              return (
                <div key={m.id} className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}>
                  <span className="mb-0.5 px-1 text-[9px] font-bold text-slate-400">
                    {isUser ? 'আপনি' : 'অ্যাডমিন সাপোর্ট'}
                  </span>
                  <div
                    className={`max-w-[82%] rounded-2xl px-3.5 py-2 text-xs leading-relaxed ${
                      isUser
                        ? 'rounded-br-sm bg-gradient-to-br from-[#F59E0B] to-[#D97706] font-semibold text-[#090B16]'
                        : 'rounded-bl-sm border border-[#22D3EE]/30 bg-[#16223C] text-slate-100'
                    }`}
                  >
                    {m.text}
                  </div>
                  <span className="mt-0.5 px-1 text-[9px] text-slate-500">
                    {new Date(m.createdAtIso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              );
            })
          )}
          <div ref={bottomRef} />
        </div>

        {/* Composer */}
        <form onSubmit={(e) => void handleSend(e)} className="flex items-center gap-2 border-t border-white/10 bg-[#12102B] p-3">
          <input
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="আপনার মেসেজ লিখুন..."
            maxLength={600}
            className="h-10 flex-1 rounded-full border border-white/15 bg-black/45 px-4 text-xs text-white placeholder:text-slate-400 focus:border-[#22D3EE] focus:outline-none"
          />
          <button
            type="submit"
            disabled={!text.trim() || sending}
            aria-label="মেসেজ পাঠান"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#22D3EE] to-[#0284C7] text-[#06121F] disabled:opacity-45"
          >
            <Send className="h-4 w-4" aria-hidden="true" />
          </button>
        </form>
      </div>
    </div>
  );
}
