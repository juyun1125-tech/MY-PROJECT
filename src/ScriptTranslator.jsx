import { useState, useEffect } from 'react';
import { Play, Save, Sparkles, Volume2, BookMarked, Trash2, Theater, Wand2, Turtle, Rabbit } from 'lucide-react';

const TONE_COLORS = {
  1: '#D94A4A', // 1성 - 빨강 (평평)
  2: '#E8A52B', // 2성 - 주황/노랑 (올라감)
  3: '#4FA85E', // 3성 - 초록 (내렸다 올라감)
  4: '#3C7DC4', // 4성 - 파랑 (내려감)
  0: '#8E8575', // 경성 - 회색
};

const TONE_NAMES = {
  1: '1성',
  2: '2성',
  3: '3성',
  4: '4성',
  0: '경성',
};

const EMOTIONS = [
  { id: 'normal', label: '평범하게', emoji: '🙂' },
  { id: 'happy',  label: '기쁘게',   emoji: '🥳' },
  { id: 'sad',    label: '슬프게',   emoji: '😢' },
  { id: 'angry',  label: '화나게',   emoji: '😠' },
  { id: 'surprised', label: '놀라서', emoji: '😲' },
  { id: 'shy',    label: '수줍게',   emoji: '☺️' },
];

const DIFFICULTY_STYLE = {
  '쉬움':   { bg: '#E8F5E9', fg: '#2E7D32', label: '🌱 쉬움' },
  '보통':   { bg: '#FFF4E5', fg: '#B87333', label: '🌿 보통' },
  '어려움': { bg: '#FCE8E6', fg: '#B52E2E', label: '🌳 어려움' },
};

export default function ScriptTranslator() {
  const [input, setInput] = useState('');
  const [translation, setTranslation] = useState(null);
  const [loading, setLoading] = useState(false);
  const [savedPhrases, setSavedPhrases] = useState([]);
  const [emotion, setEmotion] = useState('normal');
  const [character, setCharacter] = useState('');
  const [showSimpler, setShowSimpler] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    // 크롬/사파리에서 voiceschanged 이벤트 트리거용
    const trigger = () => window.speechSynthesis.getVoices();
    trigger();
    window.speechSynthesis.onvoiceschanged = trigger;
  }, []);

  const translate = async () => {
    if (!input.trim()) return;
    setLoading(true);
    setTranslation(null);
    setErrorMsg('');
    setShowSimpler(false);

    const emotionLabel = EMOTIONS.find(e => e.id === emotion)?.label || '평범하게';
    const prompt = `You are a warm, creative Chinese language teacher for Korean elementary school students. A student is translating a line from their school play into Chinese.

Student's line (Korean or English): "${input}"
${character ? `Character who speaks this: ${character}` : ''}
Emotion/tone: ${emotionLabel}

TASK:
1. Translate into natural, age-appropriate Chinese (Simplified). Keep it simple enough for a 7–12 year old to actually say and remember.
2. If the original is too long or complex for an elementary student, also provide a SIMPLER alternative version they could use instead.
3. Break the translation into per-character segments with pinyin (WITH tone marks like nǐ, hǎo) and tone number (1, 2, 3, 4, or 0 for neutral).
4. Pick 2–3 key vocabulary words to highlight.
5. Give ONE short Korean tip about pronunciation or how the feeling affects delivery.

Respond with ONLY valid JSON, no markdown, no code fences:
{
  "chinese": "整句中文",
  "segments": [{"char": "你", "pinyin": "nǐ", "tone": 3}],
  "simpler_chinese": "simpler version or null if already simple",
  "simpler_segments": [{"char":"","pinyin":"","tone":0}] or null,
  "vocab": [{"word": "你好", "pinyin": "nǐ hǎo", "meaning": "안녕"}],
  "difficulty": "쉬움" | "보통" | "어려움",
  "tip": "짧은 한국어 팁 (30자 이내)"
}`;

    try {
      const response = await fetch("/api/translate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'API error');
      const raw = (data.text || '').trim();
      const clean = raw.replace(/```json|```/g, "").trim();
      const parsed = JSON.parse(clean);
      setTranslation(parsed);
    } catch (err) {
      console.error(err);
      setErrorMsg('번역 중 문제가 생겼어요. 다시 해볼까요? 🎭');
    }
    setLoading(false);
  };

  const speak = (text, rate = 0.85) => {
    if (!text) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'zh-CN';
    u.rate = rate;
    const voices = window.speechSynthesis.getVoices();
    const zh = voices.find(v => v.lang && v.lang.toLowerCase().startsWith('zh'));
    if (zh) u.voice = zh;
    window.speechSynthesis.speak(u);
  };

  const savePhrase = () => {
    if (!translation) return;
    setSavedPhrases([{
      id: Date.now(),
      original: input,
      character,
      emotion,
      ...translation,
    }, ...savedPhrases]);
  };

  const removePhrase = (id) => {
    setSavedPhrases(savedPhrases.filter(p => p.id !== id));
  };

  const activeSegments = showSimpler && translation?.simpler_segments
    ? translation.simpler_segments
    : translation?.segments;
  const activeChinese = showSimpler && translation?.simpler_chinese
    ? translation.simpler_chinese
    : translation?.chinese;

  return (
    <div style={{
      minHeight: '100vh',
      background: 'radial-gradient(ellipse at top, #FBEFD8 0%, #F5E5C8 40%, #EFD9B4 100%)',
      fontFamily: "'Nunito', 'Noto Sans KR', sans-serif",
      color: '#3A2418',
      paddingBottom: '60px',
    }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,400;9..144,600;9..144,900&family=Nunito:wght@400;600;700;800&family=Noto+Serif+SC:wght@500;700&family=Noto+Sans+KR:wght@400;600;700&display=swap');

        * { box-sizing: border-box; }

        .curtain-top {
          background: linear-gradient(180deg, #8B2635 0%, #6B1D29 50%, #4A1219 100%);
          position: relative;
          overflow: hidden;
        }
        .curtain-top::before {
          content: '';
          position: absolute;
          inset: 0;
          background-image:
            repeating-linear-gradient(90deg,
              rgba(0,0,0,0.18) 0,
              rgba(0,0,0,0.18) 2px,
              transparent 2px,
              transparent 28px);
          pointer-events: none;
        }
        .stage-light {
          position: absolute;
          bottom: -20px;
          width: 80px;
          height: 4px;
          background: #E6B450;
          border-radius: 2px;
          box-shadow: 0 0 40px 20px rgba(230,180,80,0.55);
        }
        .title-font { font-family: 'Fraunces', serif; font-weight: 900; letter-spacing: -0.02em; }
        .hanzi-font { font-family: 'Noto Serif SC', serif; font-weight: 700; }

        .paper-card {
          background: #FFFDF7;
          border: 1px solid #E4D3B2;
          box-shadow:
            0 1px 0 #FFFEFB inset,
            0 2px 12px rgba(74, 40, 20, 0.08),
            0 20px 40px -20px rgba(74, 40, 20, 0.18);
          border-radius: 16px;
        }

        .btn-primary {
          background: linear-gradient(180deg, #A83B2E 0%, #8B2635 100%);
          color: #FFF5E1;
          border: none;
          padding: 14px 28px;
          border-radius: 12px;
          font-family: 'Nunito', sans-serif;
          font-weight: 800;
          font-size: 17px;
          cursor: pointer;
          box-shadow:
            inset 0 1px 0 rgba(255,255,255,0.2),
            0 4px 12px rgba(139,38,53,0.35);
          transition: transform 0.1s, box-shadow 0.2s;
          display: inline-flex;
          align-items: center;
          gap: 8px;
        }
        .btn-primary:hover { transform: translateY(-1px); box-shadow: inset 0 1px 0 rgba(255,255,255,0.2), 0 6px 16px rgba(139,38,53,0.45); }
        .btn-primary:active { transform: translateY(1px); }
        .btn-primary:disabled { opacity: 0.5; cursor: not-allowed; transform: none; }

        .btn-ghost {
          background: #FFFDF7;
          color: #5C3A22;
          border: 1.5px solid #D4B892;
          padding: 10px 16px;
          border-radius: 10px;
          font-family: 'Nunito', sans-serif;
          font-weight: 700;
          font-size: 14px;
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          gap: 6px;
          transition: all 0.15s;
        }
        .btn-ghost:hover { background: #FBF3DE; border-color: #B89670; }

        .chip {
          display: inline-flex;
          align-items: center;
          gap: 4px;
          padding: 8px 14px;
          border-radius: 999px;
          border: 1.5px solid #D4B892;
          background: #FFFDF7;
          font-size: 14px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.15s;
          font-family: 'Nunito', sans-serif;
          color: #5C3A22;
        }
        .chip:hover { background: #FBF3DE; }
        .chip.active { background: #8B2635; color: #FFF5E1; border-color: #8B2635; }

        textarea.script-input {
          width: 100%;
          min-height: 100px;
          padding: 16px 18px;
          font-family: 'Nunito', 'Noto Sans KR', sans-serif;
          font-size: 17px;
          line-height: 1.6;
          border: 2px dashed #C9A875;
          border-radius: 12px;
          background: #FFFBF0;
          color: #3A2418;
          resize: vertical;
          transition: border-color 0.2s;
        }
        textarea.script-input:focus { outline: none; border-color: #8B2635; border-style: solid; background: #FFFDF7; }

        input.char-input {
          padding: 10px 14px;
          border-radius: 10px;
          border: 1.5px solid #D4B892;
          background: #FFFDF7;
          font-family: 'Nunito', sans-serif;
          font-size: 14px;
          color: #3A2418;
          width: 180px;
        }
        input.char-input:focus { outline: none; border-color: #8B2635; }

        .spotlight-reveal {
          animation: spotFade 0.5s ease-out;
        }
        @keyframes spotFade {
          from { opacity: 0; transform: translateY(8px); }
          to { opacity: 1; transform: translateY(0); }
        }

        .char-col {
          display: inline-flex;
          flex-direction: column;
          align-items: center;
          margin: 0 6px 8px 6px;
        }

        .divider-ornament {
          text-align: center;
          color: #B89670;
          letter-spacing: 0.5em;
          font-size: 14px;
          margin: 20px 0;
        }
      `}</style>

      {/* 상단 커튼 */}
      <div className="curtain-top" style={{ padding: '40px 20px 70px', position: 'relative' }}>
        <div style={{ maxWidth: 860, margin: '0 auto', textAlign: 'center', position: 'relative', zIndex: 1 }}>
          <div style={{
            display: 'inline-flex', alignItems: 'center', gap: 10,
            background: 'rgba(255,245,225,0.12)', border: '1px solid rgba(230,180,80,0.4)',
            padding: '6px 16px', borderRadius: 999, color: '#E6B450', fontSize: 12,
            fontWeight: 700, letterSpacing: '0.15em', marginBottom: 18,
          }}>
            <Theater size={14} />  LITTLE  ·  THEATER  ·  TRANSLATOR
          </div>
          <h1 className="title-font" style={{
            color: '#FFF5E1', fontSize: 52, margin: 0, lineHeight: 1.05,
            textShadow: '0 2px 20px rgba(0,0,0,0.25)',
          }}>
            내 대사, <span style={{ fontStyle: 'italic', color: '#E6B450' }}>중국어</span>로!
          </h1>
          <p style={{ color: '#F3DDB8', marginTop: 12, fontSize: 16, fontWeight: 600 }}>
            我的台词,用中文说看看 · My line, in Chinese
          </p>
        </div>
        <div className="stage-light" style={{ left: '15%' }} />
        <div className="stage-light" style={{ left: '42%' }} />
        <div className="stage-light" style={{ left: '70%' }} />
      </div>

      {/* 메인 */}
      <div style={{ maxWidth: 860, margin: '-40px auto 0', padding: '0 20px', position: 'relative', zIndex: 2 }}>

        {/* 입력 카드 */}
        <div className="paper-card" style={{ padding: 28, marginBottom: 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
            <Wand2 size={20} color="#8B2635" />
            <h2 className="title-font" style={{ margin: 0, fontSize: 22, color: '#5C1B22' }}>
              바꾸고 싶은 대사를 적어봐요
            </h2>
          </div>

          <textarea
            className="script-input"
            placeholder="예) 오늘은 정말 특별한 날이야!"
            value={input}
            onChange={(e) => setInput(e.target.value)}
          />

          {/* 등장인물 */}
          <div style={{ marginTop: 18, display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <span style={{ fontSize: 14, fontWeight: 700, color: '#5C3A22' }}>🎭 누가 말해요?</span>
            <input
              className="char-input"
              placeholder="예) 토끼, 공주, 민준…"
              value={character}
              onChange={(e) => setCharacter(e.target.value)}
            />
          </div>

          {/* 감정 */}
          <div style={{ marginTop: 16 }}>
            <div style={{ fontSize: 14, fontWeight: 700, color: '#5C3A22', marginBottom: 8 }}>
              💫 어떤 느낌으로 말해요?
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {EMOTIONS.map(e => (
                <button
                  key={e.id}
                  className={`chip ${emotion === e.id ? 'active' : ''}`}
                  onClick={() => setEmotion(e.id)}
                >
                  <span>{e.emoji}</span>
                  <span>{e.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div style={{ marginTop: 24, display: 'flex', justifyContent: 'center' }}>
            <button
              className="btn-primary"
              onClick={translate}
              disabled={loading || !input.trim()}
            >
              <Sparkles size={18} />
              {loading ? '번역 중이에요…' : '중국어로 바꾸기'}
            </button>
          </div>

          {errorMsg && (
            <div style={{ marginTop: 14, textAlign: 'center', color: '#B52E2E', fontWeight: 600 }}>
              {errorMsg}
            </div>
          )}
        </div>

        {/* 결과 카드 */}
        {translation && (
          <div className="paper-card spotlight-reveal" style={{ padding: 28, marginBottom: 20 }}>
            {/* 난이도 + 쉬운버전 토글 */}
            <div style={{
              display: 'flex', justifyContent: 'space-between', alignItems: 'center',
              flexWrap: 'wrap', gap: 10, marginBottom: 18,
            }}>
              <div style={{
                display: 'inline-flex', alignItems: 'center', gap: 6,
                padding: '6px 14px', borderRadius: 999,
                background: DIFFICULTY_STYLE[translation.difficulty]?.bg,
                color: DIFFICULTY_STYLE[translation.difficulty]?.fg,
                fontSize: 13, fontWeight: 800,
              }}>
                {DIFFICULTY_STYLE[translation.difficulty]?.label || translation.difficulty}
              </div>

              {translation.simpler_chinese && (
                <button
                  className="btn-ghost"
                  onClick={() => setShowSimpler(!showSimpler)}
                  style={{
                    background: showSimpler ? '#8B2635' : '#FFFDF7',
                    color: showSimpler ? '#FFF5E1' : '#5C3A22',
                    borderColor: showSimpler ? '#8B2635' : '#D4B892',
                  }}
                >
                  {showSimpler ? '✨ 원래 번역 보기' : '🌱 더 쉬운 버전 보기'}
                </button>
              )}
            </div>

            {/* 한자 + 병음 */}
            <div style={{ textAlign: 'center', padding: '10px 0 20px' }}>
              <div style={{
                display: 'flex', flexWrap: 'wrap', justifyContent: 'center',
                alignItems: 'flex-end',
              }}>
                {activeSegments?.map((seg, i) => (
                  <div key={i} className="char-col">
                    <div style={{
                      fontSize: 13, fontWeight: 700,
                      color: TONE_COLORS[seg.tone] || TONE_COLORS[0],
                      marginBottom: 4, fontFamily: 'Nunito, sans-serif',
                    }}>
                      {seg.pinyin}
                    </div>
                    <div className="hanzi-font" style={{
                      fontSize: 48,
                      color: TONE_COLORS[seg.tone] || TONE_COLORS[0],
                      lineHeight: 1,
                    }}>
                      {seg.char}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* 성조 범례 */}
            <div style={{
              display: 'flex', justifyContent: 'center', gap: 14, flexWrap: 'wrap',
              fontSize: 11, fontWeight: 700, color: '#8E8575', marginBottom: 18,
            }}>
              {[1,2,3,4,0].map(t => (
                <div key={t} style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                  <span style={{
                    width: 10, height: 10, borderRadius: 3,
                    background: TONE_COLORS[t], display: 'inline-block',
                  }} />
                  {TONE_NAMES[t]}
                </div>
              ))}
            </div>

            {/* 발음 버튼 */}
            <div style={{ display: 'flex', justifyContent: 'center', gap: 12, flexWrap: 'wrap' }}>
              <button className="btn-primary" onClick={() => speak(activeChinese, 0.6)}>
                <Turtle size={18} /> 천천히 듣기
              </button>
              <button className="btn-primary" onClick={() => speak(activeChinese, 1.0)}>
                <Rabbit size={18} /> 정상 속도
              </button>
              <button className="btn-ghost" onClick={savePhrase}>
                <Save size={16} /> 내 대본집에 저장
              </button>
            </div>

            {/* 팁 */}
            {translation.tip && (
              <div style={{
                marginTop: 22, padding: '14px 18px',
                background: 'linear-gradient(135deg, #FFF4E0 0%, #FBEAD0 100%)',
                border: '1px dashed #D4A855', borderRadius: 12,
                fontSize: 14, color: '#5C3A22', fontWeight: 600,
              }}>
                💡 <span style={{ fontWeight: 800 }}>선생님 팁:</span> {translation.tip}
              </div>
            )}

            {/* 핵심 단어 */}
            {translation.vocab && translation.vocab.length > 0 && (
              <div style={{ marginTop: 22 }}>
                <div className="divider-ornament">✦  오늘의 핵심 단어  ✦</div>
                <div style={{
                  display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
                  gap: 12,
                }}>
                  {translation.vocab.map((v, i) => (
                    <div key={i} style={{
                      background: '#FBF3DE', border: '1px solid #E4D3B2',
                      borderRadius: 12, padding: 14, textAlign: 'center',
                      cursor: 'pointer', transition: 'transform 0.15s',
                    }}
                    onClick={() => speak(v.word, 0.7)}
                    onMouseEnter={(e) => e.currentTarget.style.transform = 'translateY(-2px)'}
                    onMouseLeave={(e) => e.currentTarget.style.transform = 'translateY(0)'}
                    >
                      <div style={{ fontSize: 11, color: '#8E8575', marginBottom: 3, fontWeight: 700 }}>
                        {v.pinyin}
                      </div>
                      <div className="hanzi-font" style={{ fontSize: 26, color: '#5C1B22', marginBottom: 4 }}>
                        {v.word}
                      </div>
                      <div style={{ fontSize: 13, color: '#5C3A22', fontWeight: 700 }}>
                        {v.meaning}
                      </div>
                      <div style={{ fontSize: 10, color: '#B89670', marginTop: 6 }}>
                        <Volume2 size={10} style={{ verticalAlign: 'middle' }} /> 눌러서 듣기
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* 내 대본집 */}
        {savedPhrases.length > 0 && (
          <div className="paper-card" style={{ padding: 28 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
              <BookMarked size={20} color="#8B2635" />
              <h2 className="title-font" style={{ margin: 0, fontSize: 22, color: '#5C1B22' }}>
                나의 중국어 대본집 ({savedPhrases.length})
              </h2>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {savedPhrases.map(p => (
                <div key={p.id} style={{
                  background: '#FBF3DE', border: '1px solid #E4D3B2',
                  borderRadius: 12, padding: 16,
                }}>
                  <div style={{
                    display: 'flex', justifyContent: 'space-between',
                    alignItems: 'flex-start', gap: 12, marginBottom: 8, flexWrap: 'wrap',
                  }}>
                    <div style={{ fontSize: 12, color: '#8E8575', fontWeight: 700 }}>
                      {p.character && <>🎭 {p.character} · </>}
                      {EMOTIONS.find(e => e.id === p.emotion)?.emoji}
                      {' '}"{p.original}"
                    </div>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button
                        className="btn-ghost"
                        style={{ padding: '6px 10px', fontSize: 12 }}
                        onClick={() => speak(p.chinese, 0.8)}
                      >
                        <Play size={12} /> 듣기
                      </button>
                      <button
                        className="btn-ghost"
                        style={{ padding: '6px 10px', fontSize: 12, color: '#B52E2E', borderColor: '#E8B5AE' }}
                        onClick={() => removePhrase(p.id)}
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </div>
                  <div className="hanzi-font" style={{ fontSize: 24, color: '#3A2418', marginBottom: 4 }}>
                    {p.chinese}
                  </div>
                  <div style={{ fontSize: 12, color: '#8E8575' }}>
                    {p.segments?.map(s => s.pinyin).join(' ')}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div style={{ textAlign: 'center', marginTop: 40, color: '#B89670', fontSize: 12, fontWeight: 700 }}>
          ·  你 的 故 事 ,  说 给 世 界 听  ·
        </div>
      </div>
    </div>
  );
}
