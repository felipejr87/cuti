import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { supabase } from '../lib/supabaseClient';
import type { Pet } from '../lib/types';
import './ChatScreen.css';

type Message = {
  id: string;
  role: 'owner' | 'pet';
  content: string;
};

export function ChatScreen({ pet, onBack }: { pet: Pet; onBack: () => void }) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    supabase
      .from('conversations')
      .select('id, role, content')
      .eq('pet_id', pet.id)
      .order('created_at', { ascending: true })
      .then(({ data }) => setMessages((data ?? []) as Message[]));
  }, [pet.id]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  async function handleSend(e: FormEvent) {
    e.preventDefault();
    const content = input.trim();
    if (!content || sending) return;

    setSending(true);
    setError(null);
    setInput('');
    setMessages((prev) => [...prev, { id: `local-${Date.now()}`, role: 'owner', content }]);

    const { data, error: invokeError } = await supabase.functions.invoke('chat', {
      body: { pet_id: pet.id, content },
    });

    if (invokeError || !data?.reply) {
      setError('o bichinho tá com sono, tenta de novo daqui a pouco');
    } else {
      setMessages((prev) => [...prev, { id: `local-${Date.now()}-reply`, role: 'pet', content: data.reply }]);
    }

    setSending(false);
  }

  return (
    <div className="chat-screen">
      <div className="chat-header">
        <button type="button" className="chat-back" onClick={onBack}>
          ← Voltar
        </button>
        <span className="chat-pet-name">{pet.name}</span>
      </div>

      <div className="chat-messages">
        {messages.map((m) => (
          <div key={m.id} className={`chat-bubble chat-bubble--${m.role}`}>
            {m.content}
          </div>
        ))}
        {error && <p className="chat-error">{error}</p>}
        <div ref={bottomRef} />
      </div>

      <form className="chat-input-row" onSubmit={handleSend}>
        <input
          type="text"
          className="chat-input"
          placeholder="Escreva uma mensagem…"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          disabled={sending}
        />
        <button type="submit" className="chat-send" disabled={sending || !input.trim()}>
          Enviar
        </button>
      </form>
    </div>
  );
}
