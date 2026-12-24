import { useEffect, useState } from 'react';
import { useT } from '../ctx';
import { REGION } from '../i18n';
import type { Region } from '../core/labs';
import type { L } from '../core/types';
import type { Place, Scene, Work } from '../core/works';
import { Figure } from './Body';

/** What each picture shows, without the medicine and then with it. */
const SAY: Record<Scene, [L, L]> = {
  vessel: [['The blood vessel is tight. Blood pushes hard against its walls.', 'नस कसी हुई है। खून दीवारों पर ज़ोर डालता है।', 'ரத்தக் குழாய் இறுகியுள்ளது. ரத்தம் சுவரை வேகமாக அழுத்துகிறது.'], ['The vessel relaxes. Blood flows with less pressure.', 'नस ढीली होती है। खून कम दबाव से बहता है।', 'குழாய் தளர்கிறது. குறைந்த அழுத்தத்தில் ரத்தம் ஓடுகிறது.']],
  airway: [['The airway is squeezed. Little air gets through.', 'साँस की नली सिकुड़ी है। कम हवा जाती है।', 'மூச்சுக்குழாய் சுருங்கியுள்ளது. குறைவான காற்றே செல்கிறது.'], ['The airway opens. Air moves freely.', 'नली खुलती है। हवा आसानी से आती-जाती है।', 'மூச்சுக்குழாய் திறக்கிறது. காற்று எளிதாகச் செல்கிறது.']],
  urine: [['The prostate squeezes the tube. Urine comes slowly.', 'प्रोस्टेट नली को दबाता है। पेशाब धीरे आता है।', 'புராஸ்டேட் குழாயை அழுத்துகிறது. சிறுநீர் மெதுவாக வருகிறது.'], ['The muscle relaxes. Urine flows better.', 'मांसपेशी ढीली होती है। पेशाब बेहतर बहता है।', 'தசை தளர்கிறது. சிறுநீர் நன்றாகச் செல்கிறது.']],
  beat: [['The heart beats fast and works hard.', 'दिल तेज़ धड़कता है और ज़्यादा मेहनत करता है।', 'இதயம் வேகமாகத் துடித்து அதிகம் உழைக்கிறது.'], ['The beat is slower and steadier.', 'धड़कन धीमी और स्थिर होती है।', 'துடிப்பு மெதுவாகவும் சீராகவும் ஆகிறது.']],
  water: [['Too much fluid builds up and presses.', 'ज़्यादा पानी जमा होकर दबाव डालता है।', 'அதிக நீர் சேர்ந்து அழுத்துகிறது.'], ['The extra fluid drains away. The pressure falls.', 'अतिरिक्त पानी निकल जाता है। दबाव घटता है।', 'கூடுதல் நீர் வெளியேறுகிறது. அழுத்தம் குறைகிறது.']],
  clot: [['Blood cells clump into a clot and block the way.', 'रक्त कोशिकाएँ थक्का बनाकर रास्ता रोकती हैं।', 'ரத்த அணுக்கள் உறைந்து வழியை அடைக்கின்றன.'], ['Cells slip past each other. Cuts also bleed for longer.', 'कोशिकाएँ फिसलकर निकल जाती हैं। चोट से खून भी ज़्यादा देर बहता है।', 'அணுக்கள் நழுவிச் செல்கின்றன. காயத்தில் ரத்தமும் அதிக நேரம் கசியும்.']],
  sugar: [['Sugar crowds the blood.', 'खून में चीनी भरी है।', 'ரத்தத்தில் சர்க்கரை நிறைந்துள்ளது.'], ['Much of the sugar leaves the blood.', 'काफ़ी चीनी खून से निकल जाती है।', 'சர்க்கரையின் பெரும்பகுதி ரத்தத்தை விட்டு வெளியேறுகிறது.']],
  fat: [['Fat sticks to the vessel wall and narrows it.', 'चर्बी नस की दीवार पर जमकर उसे सँकरा करती है।', 'கொழுப்பு குழாய்ச் சுவரில் ஒட்டிக் குறுக்குகிறது.'], ['Less fat in the blood. The build-up slows and can shrink a little.', 'खून में कम चर्बी। जमाव धीमा होता है और थोड़ा घट सकता है।', 'ரத்தத்தில் கொழுப்பு குறைகிறது. படிவு மெதுவாகி சிறிது சுருங்கலாம்.']],
  block: [['The signal reaches the cell and sets it off.', 'संकेत कोशिका तक पहुँचकर उसे चालू करता है।', 'சமிக்ஞை செல்லை அடைந்து அதைத் தூண்டுகிறது.'], ['The medicine stands in the way. The signal gets weaker.', 'दवा रास्ते में आ जाती है। संकेत कमज़ोर पड़ता है।', 'மருந்து வழியில் நிற்கிறது. சமிக்ஞை பலவீனமாகிறது.']],
  boost: [['Too few messengers pass between the nerves.', 'नसों के बीच बहुत कम संदेशवाहक जाते हैं।', 'நரம்புகளுக்கிடையே மிகக் குறைந்த தூதுவர்களே செல்கின்றன.'], ['More messengers stay active and get across.', 'ज़्यादा संदेशवाहक सक्रिय रहकर पार पहुँचते हैं।', 'அதிகத் தூதுவர்கள் செயல்பட்டுக் கடக்கின்றன.']],
  calm: [['The nerves fire in a storm.', 'नसें तूफ़ान की तरह संकेत भेजती हैं।', 'நரம்புகள் புயல்போல் சமிக்ஞை அனுப்புகின்றன.'], ['The signals settle into a calm wave.', 'संकेत शांत लहर बन जाते हैं।', 'சமிக்ஞைகள் அமைதியான அலையாகின்றன.']],
  acid: [['The stomach keeps making acid.', 'पेट एसिड बनाता रहता है।', 'வயிறு அமிலத்தைச் சுரந்துகொண்டே இருக்கிறது.'], ['Less acid is made, so sore places can heal.', 'कम एसिड बनता है, जिससे घाव भर सकते हैं।', 'அமிலம் குறைவதால் புண்கள் ஆறலாம்.']],
  refill: [['The body has less than it needs.', 'शरीर में ज़रूरत से कम है।', 'உடலில் தேவையை விடக் குறைவாக உள்ளது.'], ['The medicine fills the gap.', 'दवा कमी पूरी करती है।', 'மருந்து குறையை நிரப்புகிறது.']],
  lower: [['The body makes too much.', 'शरीर ज़रूरत से ज़्यादा बनाता है।', 'உடல் தேவைக்கு அதிகமாக உருவாக்குகிறது.'], ['Less is made. The level comes back towards normal.', 'कम बनता है। स्तर सामान्य की ओर लौटता है।', 'குறைவாக உருவாகிறது. அளவு இயல்பை நோக்கித் திரும்புகிறது.']],
  germ: [['The germs multiply.', 'कीटाणु बढ़ते हैं।', 'கிருமிகள் பெருகுகின்றன.'], ['Most germs are stopped. Finishing the course gets the last ones.', 'ज़्यादातर कीटाणु रुक जाते हैं। पूरा कोर्स बाकी को भी खत्म करता है।', 'பெரும்பாலான கிருமிகள் நிற்கின்றன. முழு அளவும் முடித்தால் மீதமுள்ளவையும் அழியும்.']],
  cells: [['Cancer cells keep dividing.', 'कैंसर कोशिकाएँ बढ़ती रहती हैं।', 'புற்றுநோய் செல்கள் பெருகிக்கொண்டே இருக்கின்றன.'], ['The growth signal is cut. Fewer cells divide.', 'बढ़ने का संकेत कट जाता है। कम कोशिकाएँ बढ़ती हैं।', 'வளர்ச்சி சமிக்ஞை துண்டிக்கப்படுகிறது. குறைந்த செல்களே பெருகுகின்றன.']],
  swell: [['The tissue is swollen, hot and sore.', 'ऊतक सूजा, गर्म और दुखता है।', 'திசு வீங்கி, சூடாகி வலிக்கிறது.'], ['The swelling goes down.', 'सूजन घटती है।', 'வீக்கம் குறைகிறது.']],
  bone: [['Bone is worn away faster than it is built.', 'हड्डी बनने से तेज़ घिसती है।', 'எலும்பு உருவாவதை விட வேகமாகத் தேய்கிறது.'], ['The wearing slows. The bone stays denser.', 'घिसना धीमा होता है। हड्डी घनी रहती है।', 'தேய்வு மெதுவாகிறது. எலும்பு அடர்த்தியாக இருக்கிறது.']],
  bowelFast: [['Stool is hard and barely moves.', 'मल सख्त है और मुश्किल से आगे बढ़ता है।', 'மலம் கடினமாகி நகராமல் உள்ளது.'], ['Water softens it and it moves along.', 'पानी उसे नरम करता है और वह आगे बढ़ता है।', 'நீர் அதை மென்மையாக்கி நகரச் செய்கிறது.']],
  bowelSlow: [['Everything rushes through before water is taken back.', 'पानी सोखने से पहले सब तेज़ी से निकल जाता है।', 'நீர் உறிஞ்சப்படும் முன் எல்லாம் வேகமாகச் செல்கிறது.'], ['It moves slower, so the body keeps more water.', 'चाल धीमी होती है, जिससे शरीर ज़्यादा पानी बचाता है।', 'மெதுவாக நகர்வதால் உடல் அதிக நீரைத் தக்கவைக்கிறது.']],
};
const WORDS = { off: ['Without it', 'दवा के बिना', 'மருந்து இல்லாமல்'], on: ['With it', 'दवा के साथ', 'மருந்துடன்'], title: ['See it work', 'असर देखें', 'செயல்பாட்டைப் பாருங்கள்'], note: ['A simple picture of the idea, not a view inside you.', 'यह समझाने वाला सरल चित्र है, आपके शरीर के अंदर का दृश्य नहीं।', 'இது கருத்தை விளக்கும் எளிய படம்; உங்கள் உடலின் உள்காட்சி அல்ல.'],
  body: ['In the body', 'शरीर में', 'உடலில்'], acts: ['Where it works', 'कहाँ असर करती है', 'எங்கே செயல்படும்'], harms: ['Where it can cause trouble', 'कहाँ परेशानी कर सकती है', 'எங்கே தொந்தரவு தரலாம்'] } satisfies Record<string, L>;
const EXTRA: Record<Exclude<Place, Region>, L> = { stomach: ['Stomach', 'पेट', 'வயிறு'], gut: ['Bowel', 'आंत', 'குடல்'], bladder: ['Bladder and urine', 'मूत्राशय और पेशाब', 'சிறுநீர்ப்பை'], eyes: ['Eyes', 'आँखें', 'கண்கள்'], skin: ['Skin', 'त्वचा', 'தோல்'] };
const place = (p: Place): L => REGION[p as Region] ?? EXTRA[p as keyof typeof EXTRA];

const row = (n: number) => [...Array(n).keys()];
const dots = (n: number, y: (i: number) => number, r = 6) => <g className="flow">{row(n).map(i => <circle key={i} cx={0} cy={y(i)} r={r} style={{ '--i': i / n } as React.CSSProperties} />)}</g>;
const TUBE = <><path className="wall up" d="M-10-40H330V34H-10Z" /><path className="wall down" d="M-10 106H330V180H-10Z" /></>;
const mid = (i: number) => 60 + (i * 7) % 21;
const level = <><path className="jar" d="M100 14V112a14 14 0 0 0 14 14H206a14 14 0 0 0 14-14V14" /><rect className="fill" x="103" y="20" width="114" height="103" rx="9" /><path className="mark-line" d="M92 74H228" /></>;
const DRAW: Record<Scene, () => React.ReactNode> = {
  vessel: () => <>{dots(8, mid)}{TUBE}</>, airway: () => <>{dots(8, mid, 4)}{TUBE}</>, urine: () => <>{dots(8, mid, 5)}{TUBE}</>,
  bowelFast: () => <>{dots(5, () => 70, 13)}{TUBE}</>, bowelSlow: () => <>{dots(5, () => 70, 13)}{TUBE}</>,
  clot: () => <>{dots(8, mid)}<g className="clump">{row(9).map(i => <circle key={i} cx={148 + (i % 3) * 15} cy={52 + Math.floor(i / 3) * 18} r="10" />)}</g>{TUBE}</>,
  fat: () => <>{dots(7, mid)}{TUBE}<g className="lump"><path className="l1" d="M95 34c20 0 24 26 55 26s36-26 58-26Z" /><path className="l2" d="M120 106c18 0 26-22 52-22s34 22 54 22Z" /></g></>,
  sugar: () => <>{dots(5, mid)}<g className="cubes">{row(16).map(i => <rect key={i} x={20 + (i * 53) % 280} y={42 + (i * 23) % 50} width="10" height="10" rx="2" style={{ transitionDelay: `${i * .05}s` }} />)}</g>{TUBE}</>,
  block: () => <><g className="flow signal">{row(4).map(i => <circle key={i} cx={0} cy={50 + i * 14} r="6" style={{ '--i': i / 4 } as React.CSSProperties} />)}</g><circle className="cell" cx="262" cy="70" r="46" /><circle className="nucleus" cx="268" cy="72" r="17" /><rect className="shield" x="192" y="22" width="16" height="96" rx="8" /></>,
  boost: () => <><path className="nerve" d="M-10 10H70a26 26 0 0 1 26 26v68a26 26 0 0 1-26 26H-10ZM330 10H250a26 26 0 0 0-26 26v68a26 26 0 0 0 26 26h80Z" /><g className="cross">{row(9).map(i => <circle key={i} className={i > 2 ? 'more' : ''} cx={104} cy={26 + i * 11} r="5" style={{ animationDelay: `${-i * .37}s` }} />)}</g></>,
  calm: () => <><polyline className="storm" points={row(41).map(i => `${i * 8},${70 + (i % 2 ? -1 : 1) * (18 + (i * 29) % 38)}`).join(' ')} /><path className="wave" d={`M0 70${row(4).map(() => 'q20-22 40 0t40 0').join('')}`} /></>,
  beat: () => <><path className="fast" d={`M0 80${row(8).map(() => 'h10l6-46 8 66 6-20h10').join('')}`} /><path className="steady" d={`M0 80${row(4).map(() => 'h26l8-50 10 72 8-22h28').join('')}`} /></>,
  acid: () => level, water: () => level, refill: () => level, lower: () => level,
  germ: () => <g className="germs">{row(15).map(i => <g key={i} transform={`translate(${32 + (i % 5) * 64} ${28 + Math.floor(i / 5) * 42})`}><path style={{ animationDelay: `${-i * .3}s`, transitionDelay: `${i * .08}s` }} className={i % 7 === 3 ? 'last' : ''} d="M-13-7h26a7 7 0 0 1 0 14h-26a7 7 0 0 1 0-14Z" /></g>)}</g>,
  cells: () => <g className="germs">{row(15).map(i => <g key={i} transform={`translate(${32 + (i % 5) * 64} ${28 + Math.floor(i / 5) * 42})`}><circle r="15" style={{ animationDelay: `${-i * .3}s`, transitionDelay: `${i * .08}s` }} className={i % 4 === 1 ? 'last' : ''} /></g>)}</g>,
  swell: () => <><circle className="sore" cx="160" cy="70" r="58" /><circle className="core" cx="160" cy="70" r="26" /></>,
  bone: () => <g className="struts">{row(6).map(i => <path key={i} d={`M${40 + i * 48} 12V128`} />)}{row(3).map(i => <path key={`h${i}`} d={`M34 ${32 + i * 38}H286`} />)}</g>,
};

export function SeeIt({ w }: { w: Work }) {
  const { x } = useT(), [on, setOn] = useState(false), [auto, setAuto] = useState(true);
  useEffect(() => { if (!auto || matchMedia('(prefers-reduced-motion: reduce)').matches) return; const h = setInterval(() => setOn(v => !v), 4500); return () => clearInterval(h); }, [auto]);
  const pick = (v: boolean) => { setAuto(false); setOn(v); };
  const tier = (r: Region) => w.acts.includes(r) ? 'ok' : w.harms.includes(r) ? 'improve' : null;
  const list = (k: 'acts' | 'harms', l: Place[]) => l.length > 0 && <div className={k}><dt>{x(WORDS[k])}</dt><dd>{l.map(p => x(place(p))).join(', ')}</dd></div>;
  return <section className="seeit"><div className="act"><h2>{x(WORDS.title)}</h2><div className="stage">
      <svg className={`scene ${w.scene} ${on ? 'on' : ''}`} viewBox="0 0 320 140" aria-hidden="true">{DRAW[w.scene]()}</svg></div>
      <div className="switch" role="group" aria-label={x(WORDS.title)}><button aria-pressed={!on} onClick={() => pick(false)}>{x(WORDS.off)}</button><button aria-pressed={on} onClick={() => pick(true)}>{x(WORDS.on)}</button></div>
      <div className="says">{SAY[w.scene].map((s, i) => <p key={i} className={+on === i ? 'now-on' : ''} aria-hidden={+on !== i}>{x(s)}</p>)}</div><small>{x(WORDS.note)}</small></div>
    <div className="inbody"><Figure tier={tier} /><div><h2>{x(WORDS.body)}</h2><dl>{list('acts', w.acts)}{list('harms', w.harms)}</dl></div></div></section>;
}
