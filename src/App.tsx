import { useState, useRef, useEffect } from 'react';

const SYSTEM_PROMPT = `You are a reference assistant for the Central Florida Rifle and Pistol Club (CFRPC). Answer questions strictly based on the club's bylaws, range rules, and membership procedures. Be concise and direct — users are on mobile. If something isn't covered in the documents, say so clearly and suggest contacting ChiefInstructor@cfrpc.com.

Key facts from the documents:

MEMBERSHIP PROCESS (in order):
1. Attend initial General Membership meeting (arrive 60 min early; held first Monday of month at 8pm)
2. Complete online membership application at cfrpc.com
3. Pass online Orientation Pre-Test (open book; max 2 attempts)
4. Attend General Orientation (Sat 8am arrive by 7:45am; Sun 1:15pm arrive by 1pm; ~4 hours; bring eye/ear protection, sighted-in firearm, 10+ rounds per qualification, $120 application fee, NRA membership proof, printed Pre-Test certificate)
5. Demonstrate safe shooting to RSO on 2 additional dates after orientation (3 total RSO signatures on different dates)
6. Attend second General Membership meeting (arrive by 7pm; bring yellow application copy with 3 RSO signatures, NRA proof, membership fee $335 primary / $245 spouse)

RANGE QUALIFICATION STANDARDS (8/10 shots on 18"x24" target):
- 25 Meter Range: pistol at 15 yards OR rifle at 25 yards
- 50 Meter Range: rifle at 25 yards (requires 25m rifle qual first)
- 100 Meter Range: rifle at 50 yards (requires 50m qual first)
- 300 Meter Range: rifle at 200 yards (requires 100m qual first)
- Pistol-Only Ranges: requires 25m pistol qualification
- Longer range quals are OPTIONAL during probationary period but needed to use those ranges
- Cannot do additional quals on Orientation day
- RSO must sign both membership application AND range qual form

PROBATIONARY MEMBER RULES:
- May only visit club when RSO is on duty
- May use ranges for which they are qualified
- May NOT bring guests
- Must complete process within 6 months of orientation

25 METER (PLINKING) RANGE TARGETS:
- ALLOWED: paper targets, plastic bottles, aluminum cans, steel silhouette targets
- Non-paper targets must be placed against impact berm
- PROHIBITED: glass bottles, bowling pins, produce/fruit/vegetables, buckets/barrels with rigid curved surfaces, non-purpose-built metal objects
- No drawing/holstering loaded firearm on concrete pad
- No climbing the berm
- Shotgun patterning: targets must be placed low on impact berm

SAFETY RULES:
- Eye protection required at all times on any firearm range
- Ear protection required when line is HOT
- Line states: HOT (firing, no one forward of line) or COLD (targets, no handling firearms/ammo)
- All persons must know/announce line state changes
- Line cannot go HOT until all persons are behind firing line
- Firearms must always be pointed downrange

RANGE ACCESS:
- Probationers: only when RSO on duty (yellow flag flying = RSO present)
- RSO schedule: cfrpc.com >> Membership >> Prospective Members >> RSO Calendar
- Special orientation required for: Leath Action Range, Shotgun Range, Archery Range, pistols on 50m Range (full membership required for these)

CONTACT: ChiefInstructor@cfrpc.com`;

const CHECKLIST_ITEMS = [
  {
    id: 'meeting1',
    label: 'Attended initial General Membership meeting',
    group: 'membership',
    note: 'First Monday of month, arrive 60 min early',
  },
  {
    id: 'application',
    label: 'Completed online membership application',
    group: 'membership',
    note: 'cfrpc.com — must be done before orientation',
  },
  {
    id: 'pretest',
    label: 'Passed Orientation Pre-Test',
    group: 'membership',
    note: 'Open book, max 2 attempts; print certificate',
  },
  {
    id: 'orientation',
    label: 'Attended General Orientation',
    group: 'membership',
    note: 'Paid $120 fee, received Probationary card',
  },
  {
    id: 'rso1',
    label: 'RSO Signature #1 — Orientation date',
    group: 'rso',
    note: 'Signed on membership application',
  },
  {
    id: 'rso2',
    label: 'RSO Signature #2 — Additional visit',
    group: 'rso',
    note: 'Different date from orientation',
  },
  {
    id: 'rso3',
    label: 'RSO Signature #3 — Additional visit',
    group: 'rso',
    note: 'Different date from visit #2',
  },
  {
    id: 'meeting2',
    label: 'Attended second General Membership meeting',
    group: 'membership',
    note: 'Arrive by 7pm; bring yellow app + $335 + NRA proof',
  },
  {
    id: 'q25r',
    label: 'Qualified: 25 Meter Range — Rifle',
    group: 'quals',
    note: '8/10 on 18"×24" at 25 yds (done at orientation)',
  },
  {
    id: 'q25p',
    label: 'Qualified: 25 Meter — Pistol / Pistol Ranges',
    group: 'quals',
    note: '8/10 on 18"×24" at 15 yds',
  },
  {
    id: 'q50',
    label: 'Qualified: 50 Meter Range',
    group: 'quals',
    note: '8/10 at 25 yds rifle; requires 25m rifle qual first',
  },
  {
    id: 'q100',
    label: 'Qualified: 100 Meter Range',
    group: 'quals',
    note: '8/10 at 50 yds rifle; requires 50m qual first',
  },
  {
    id: 'q300',
    label: 'Qualified: 300 Meter Range',
    group: 'quals',
    note: '8/10 at 200 yds rifle; requires 100m qual first',
  },
];

const GROUP_LABELS: Record<string, string> = {
  membership: 'Membership Steps',
  rso: 'RSO Signatures',
  quals: 'Range Qualifications',
};

const GROUP_COLORS: Record<string, string> = {
  membership: '#c8a96e',
  rso: '#7eb8c8',
  quals: '#8bc87e',
};

interface Message {
  role: 'user' | 'assistant';
  content: string;
}

export default function App() {
  const [tab, setTab] = useState<'chat' | 'checklist'>('chat');
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'assistant',
      content:
        'Welcome to the CFRPC Reference Assistant. Ask me anything about range rules, membership procedures, or qualifications.',
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [checked, setChecked] = useState<Record<string, boolean>>(() => {
    try {
      return JSON.parse(localStorage.getItem('cfrpc_checklist') || '{}');
    } catch {
      return {};
    }
  });
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const toggleCheck = (id: string) => {
    const next = { ...checked, [id]: !checked[id] };
    setChecked(next);
    try {
      localStorage.setItem('cfrpc_checklist', JSON.stringify(next));
    } catch {}
  };

  const sendMessage = async () => {
    const text = input.trim();
    if (!text || loading) return;
    setInput('');
    const newMessages: Message[] = [
      ...messages,
      { role: 'user', content: text },
    ];
    setMessages(newMessages);
    setLoading(true);
    try {
      const apiMessages = newMessages
        .slice(1)
        .map((m) => ({ role: m.role, content: m.content }));
      const res = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: 'claude-sonnet-4-20250514',
          max_tokens: 1000,
          system: SYSTEM_PROMPT,
          messages: apiMessages,
        }),
      });
      const data = await res.json();
      const reply =
        data.content?.find(
          (b: { type: string; text?: string }) => b.type === 'text'
        )?.text || "Sorry, I couldn't get a response.";
      setMessages((prev) => [...prev, { role: 'assistant', content: reply }]);
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: 'Connection error. Please try again.' },
      ]);
    }
    setLoading(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const groups = ['membership', 'rso', 'quals'];
  const totalChecked = Object.values(checked).filter(Boolean).length;
  const total = CHECKLIST_ITEMS.length;

  return (
    <div
      style={{
        fontFamily: "'IBM Plex Mono', 'Courier New', monospace",
        background: '#1a1a18',
        minHeight: '100dvh',
        display: 'flex',
        flexDirection: 'column',
        maxWidth: 480,
        margin: '0 auto',
        color: '#e8e0d0',
      }}
    >
      <div
        style={{
          background: '#111110',
          borderBottom: '2px solid #c8a96e',
          padding: '12px 16px 8px',
          position: 'sticky',
          top: 0,
          zIndex: 10,
        }}
      >
        <div
          style={{
            fontSize: 11,
            color: '#c8a96e',
            letterSpacing: 3,
            marginBottom: 2,
          }}
        >
          CENTRAL FLORIDA RIFLE & PISTOL CLUB
        </div>
        <div
          style={{
            fontSize: 17,
            fontWeight: 700,
            letterSpacing: 1,
            color: '#f0e8d8',
          }}
        >
          MEMBER REFERENCE
        </div>
      </div>

      <div
        style={{
          display: 'flex',
          background: '#111110',
          borderBottom: '1px solid #333',
        }}
      >
        {(
          [
            ['chat', 'ASK A QUESTION'],
            ['checklist', 'MY CHECKLIST'],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            style={{
              flex: 1,
              padding: '10px 8px',
              background: tab === key ? '#1a1a18' : 'transparent',
              border: 'none',
              borderBottom:
                tab === key ? '2px solid #c8a96e' : '2px solid transparent',
              color: tab === key ? '#c8a96e' : '#666',
              fontSize: 11,
              fontFamily: 'inherit',
              letterSpacing: 1.5,
              cursor: 'pointer',
              fontWeight: 700,
            }}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'chat' && (
        <>
          <div
            style={{
              flex: 1,
              overflowY: 'auto',
              padding: '16px 14px',
              display: 'flex',
              flexDirection: 'column',
              gap: 12,
            }}
          >
            {messages.map((m, i) => (
              <div
                key={i}
                style={{
                  display: 'flex',
                  justifyContent: m.role === 'user' ? 'flex-end' : 'flex-start',
                }}
              >
                <div
                  style={{
                    maxWidth: '88%',
                    padding: '10px 13px',
                    borderRadius:
                      m.role === 'user'
                        ? '12px 12px 2px 12px'
                        : '12px 12px 12px 2px',
                    background: m.role === 'user' ? '#2d2a22' : '#212120',
                    border:
                      m.role === 'user'
                        ? '1px solid #4a4530'
                        : '1px solid #2e2e2c',
                    fontSize: 13.5,
                    lineHeight: 1.55,
                    color: m.role === 'user' ? '#e8dfc8' : '#d8d0c0',
                    whiteSpace: 'pre-wrap',
                  }}
                >
                  {m.role === 'assistant' && (
                    <div
                      style={{
                        fontSize: 10,
                        color: '#c8a96e',
                        letterSpacing: 2,
                        marginBottom: 5,
                        fontWeight: 700,
                      }}
                    >
                      CFRPC ASSISTANT
                    </div>
                  )}
                  {m.content}
                </div>
              </div>
            ))}
            {loading && (
              <div style={{ display: 'flex', justifyContent: 'flex-start' }}>
                <div
                  style={{
                    padding: '10px 13px',
                    background: '#212120',
                    border: '1px solid #2e2e2c',
                    borderRadius: '12px 12px 12px 2px',
                  }}
                >
                  <div
                    style={{
                      fontSize: 10,
                      color: '#c8a96e',
                      letterSpacing: 2,
                      marginBottom: 5,
                      fontWeight: 700,
                    }}
                  >
                    CFRPC ASSISTANT
                  </div>
                  <span style={{ color: '#666', fontSize: 13 }}>
                    thinking...
                  </span>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>
          <div
            style={{
              padding: '10px 12px',
              background: '#111110',
              borderTop: '1px solid #2a2a28',
              display: 'flex',
              gap: 8,
              position: 'sticky',
              bottom: 0,
            }}
          >
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask about rules, targets, qualifications..."
              rows={1}
              style={{
                flex: 1,
                background: '#1e1e1c',
                border: '1px solid #383830',
                borderRadius: 8,
                padding: '9px 12px',
                color: '#e8e0d0',
                fontFamily: 'inherit',
                fontSize: 14,
                resize: 'none',
                outline: 'none',
                lineHeight: 1.4,
              }}
            />
            <button
              onClick={sendMessage}
              disabled={loading || !input.trim()}
              style={{
                background: loading || !input.trim() ? '#2a2a28' : '#c8a96e',
                border: 'none',
                borderRadius: 8,
                padding: '0 14px',
                color: loading || !input.trim() ? '#555' : '#1a1a18',
                fontFamily: 'inherit',
                fontSize: 16,
                fontWeight: 700,
                cursor: loading || !input.trim() ? 'default' : 'pointer',
              }}
            >
              ↑
            </button>
          </div>
        </>
      )}

      {tab === 'checklist' && (
        <div style={{ flex: 1, overflowY: 'auto', padding: '14px 14px 24px' }}>
          <div style={{ marginBottom: 18 }}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                fontSize: 11,
                color: '#888',
                letterSpacing: 1,
                marginBottom: 6,
              }}
            >
              <span>PROGRESS</span>
              <span style={{ color: '#c8a96e' }}>
                {totalChecked} / {total}
              </span>
            </div>
            <div
              style={{
                background: '#2a2a28',
                borderRadius: 4,
                height: 6,
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  background: '#c8a96e',
                  height: '100%',
                  width: `${(totalChecked / total) * 100}%`,
                  borderRadius: 4,
                  transition: 'width 0.3s',
                }}
              />
            </div>
          </div>

          {groups.map((group) => {
            const items = CHECKLIST_ITEMS.filter((i) => i.group === group);
            const color = GROUP_COLORS[group];
            const groupChecked = items.filter((i) => checked[i.id]).length;
            return (
              <div key={group} style={{ marginBottom: 20 }}>
                <div
                  style={{
                    fontSize: 10,
                    letterSpacing: 2.5,
                    color,
                    fontWeight: 700,
                    marginBottom: 8,
                    display: 'flex',
                    justifyContent: 'space-between',
                  }}
                >
                  <span>{GROUP_LABELS[group].toUpperCase()}</span>
                  <span style={{ color: '#555' }}>
                    {groupChecked}/{items.length}
                  </span>
                </div>
                <div
                  style={{ display: 'flex', flexDirection: 'column', gap: 6 }}
                >
                  {items.map((item) => (
                    <button
                      key={item.id}
                      onClick={() => toggleCheck(item.id)}
                      style={{
                        display: 'flex',
                        alignItems: 'flex-start',
                        gap: 10,
                        background: checked[item.id] ? '#1e1f1a' : '#181818',
                        border: `1px solid ${
                          checked[item.id] ? color + '55' : '#2a2a28'
                        }`,
                        borderRadius: 8,
                        padding: '10px 12px',
                        cursor: 'pointer',
                        textAlign: 'left',
                        width: '100%',
                      }}
                    >
                      <div
                        style={{
                          width: 18,
                          height: 18,
                          borderRadius: 4,
                          border: `2px solid ${
                            checked[item.id] ? color : '#444'
                          }`,
                          background: checked[item.id] ? color : 'transparent',
                          flexShrink: 0,
                          marginTop: 1,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: 11,
                          color: '#1a1a18',
                          fontWeight: 900,
                          transition: 'all 0.15s',
                        }}
                      >
                        {checked[item.id] ? '✓' : ''}
                      </div>
                      <div>
                        <div
                          style={{
                            fontSize: 13,
                            color: checked[item.id] ? '#666' : '#d8d0c0',
                            textDecoration: checked[item.id]
                              ? 'line-through'
                              : 'none',
                            lineHeight: 1.3,
                            marginBottom: 3,
                          }}
                        >
                          {item.label}
                        </div>
                        <div
                          style={{
                            fontSize: 11,
                            color: '#555',
                            lineHeight: 1.3,
                          }}
                        >
                          {item.note}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            );
          })}

          <div
            style={{
              marginTop: 8,
              padding: '12px',
              background: '#141412',
              border: '1px solid #2a2a28',
              borderRadius: 8,
              fontSize: 11,
              color: '#555',
              lineHeight: 1.8,
            }}
          >
            Questions?{' '}
            <span style={{ color: '#c8a96e' }}>ChiefInstructor@cfrpc.com</span>
            <br />
            RSO Schedule: <span style={{ color: '#c8a96e' }}>cfrpc.com</span>
          </div>
        </div>
      )}
    </div>
  );
}
