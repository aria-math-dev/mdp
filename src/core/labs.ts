/**
 * Lab test catalogue and the three-tier rule.
 *
 * Every tier comes from a number in this file, so it can be checked by a clinician line
 * by line. NOT YET CLINICALLY REVIEWED - see README.
 */
import { ageYears } from './dates';
import type { L, Profile, Report, Result } from './types';

export type Region = 'brain' | 'thyroid' | 'lungs' | 'heart' | 'liver' | 'pancreas' | 'kidneys' | 'blood' | 'bones';
export type Tier = 'ok' | 'improve' | 'urgent';
export type Range = readonly [number | null, number | null];

export interface LabTest {
  id: string; region: Region; unit: string; name: L; what: L; lo?: L; hi?: L;
  /** Healthy adult range, inclusive; [F, M] when it differs by sex. null = no limit on that side. */
  ok: Range | { F: Range; M: Range };
  /** At or beyond these the result is "act now". */
  crit: Range;
  /** The critical limits are also dangerous in children. */
  critChild?: boolean;
  /** Anything outside is a misread, not a result. */
  plausible: readonly [number, number];
  match: RegExp;
  /** Units seen on reports; value × factor = value in `unit`. First entry is `unit` itself. */
  units: readonly (readonly [RegExp, number])[];
}

const mgdl = /mg\s*\/?\s*dl|mg\s*%/i, mmol = /mmol/i, umol = /[uµμ]mol/i, meq = /m(eq|mol)\s*\/?\s*l/i, ul = /i?u\s*\/\s*l/i;
const perUl = [
  [/^\s*(cells?|per)?\s*\/?\s*(cu\.?\s*mm|cumm|mm3|mm³|[uµμ]l|mcl)/i, 1],
  [/(10\s*[\^*]?\s*3|10³|x\s*10\s*3|thou|\bk\s*\/)/i, 1000],
  [/(10\s*[\^*]?\s*9|10⁹)/i, 1000],
] as const;

const sugarLo: L = [
  'Low sugar can cause shaking, sweating and fainting. If you feel this now, take sugar or juice at once.',
  'शुगर कम होने से कंपन, पसीना और बेहोशी हो सकती है। अभी ऐसा लगे तो तुरंत चीनी या जूस लें।',
  'சர்க்கரை குறைந்தால் நடுக்கம், வியர்வை, மயக்கம் வரலாம். இப்போது அப்படி இருந்தால் உடனே சர்க்கரை அல்லது பழச்சாறு எடுங்கள்.'];
const sugarHi: L = [
  'Cut down sweets, sugary drinks and large portions of rice. Walk 30 minutes a day. Ask your doctor about a diabetes check.',
  'मिठाई, मीठे पेय और ज़्यादा चावल कम करें। रोज़ 30 मिनट टहलें। डॉक्टर से मधुमेह की जाँच के बारे में पूछें।',
  'இனிப்பு, சர்க்கரை பானம், அதிக சாதம் குறையுங்கள். தினமும் 30 நிமிடம் நடங்கள். நீரிழிவு பரிசோதனை பற்றி மருத்துவரிடம் கேளுங்கள்.'];
const kidneyHi: L = [
  'Your kidneys may be working slower. Drink water as advised, avoid painkillers like ibuprofen, and see your doctor.',
  'गुर्दे धीमे काम कर रहे हो सकते हैं। सलाह के अनुसार पानी पिएँ, आइबुप्रोफेन जैसी दर्द की दवा से बचें, डॉक्टर से मिलें।',
  'சிறுநீரகம் மெதுவாக வேலை செய்யலாம். அறிவுரைப்படி தண்ணீர் குடியுங்கள், இபுபுரூஃபன் போன்ற வலி மருந்தைத் தவிருங்கள், மருத்துவரைப் பாருங்கள்.'];
const liverHi: L = [
  'The liver looks irritated. Avoid alcohol and oily food, and tell your doctor every medicine you take.',
  'लिवर पर असर दिख रहा है। शराब और तले भोजन से बचें, और अपनी सभी दवाएँ डॉक्टर को बताएँ।',
  'கல்லீரல் பாதிக்கப்பட்டிருக்கலாம். மது, எண்ணெய் உணவைத் தவிருங்கள்; எடுக்கும் எல்லா மருந்துகளையும் மருத்துவரிடம் சொல்லுங்கள்.'];
const fatHi: L = [
  'Eat less fried food, ghee and bakery items; add vegetables and dal; walk daily. Discuss with your doctor.',
  'तला भोजन, घी और बेकरी की चीज़ें कम करें; सब्ज़ी और दाल बढ़ाएँ; रोज़ टहलें। डॉक्टर से बात करें।',
  'பொரித்த உணவு, நெய், பேக்கரி பொருட்களைக் குறையுங்கள்; காய்கறி, பருப்பு சேருங்கள்; தினமும் நடங்கள். மருத்துவரிடம் பேசுங்கள்.'];
const saltsOff: L = [
  'The body salts are out of balance. A medicine or illness is often the cause. Show this to your doctor.',
  'शरीर के लवण असंतुलित हैं। अक्सर कोई दवा या बीमारी कारण होती है। डॉक्टर को दिखाएँ।',
  'உடலின் உப்புச் சமநிலை மாறியுள்ளது. பெரும்பாலும் மருந்து அல்லது நோய் காரணம். மருத்துவரிடம் காட்டுங்கள்.'];
const bpHi: L = [
  'Use less salt, pickle and papad. Walk daily, sleep well, and measure again on another day.',
  'नमक, अचार और पापड़ कम करें। रोज़ टहलें, अच्छी नींद लें और किसी और दिन फिर नापें।',
  'உப்பு, ஊறுகாய், அப்பளம் குறையுங்கள். தினமும் நடங்கள், நன்றாகத் தூங்குங்கள், வேறொரு நாள் மீண்டும் அளவிடுங்கள்.'];
const bpLo: L = [
  'Low pressure can make you dizzy. Stand up slowly, drink enough water, and tell your doctor if you feel faint.',
  'कम दबाव से चक्कर आ सकता है। धीरे उठें, पर्याप्त पानी पिएँ, और बेहोशी लगे तो डॉक्टर को बताएँ।',
  'குறைந்த அழுத்தம் தலைச்சுற்றல் தரலாம். மெதுவாக எழுங்கள், போதிய தண்ணீர் குடியுங்கள், மயக்கம் வந்தால் மருத்துவரிடம் சொல்லுங்கள்.'];

export const TESTS: LabTest[] = [
  { id: 'hba1c', region: 'pancreas', unit: '%', name: ['HbA1c (3-month sugar)', 'HbA1c (3 महीने की शुगर)', 'HbA1c (3 மாத சர்க்கரை)'],
    what: ['Your average blood sugar over about three months.', 'लगभग तीन महीनों की औसत ब्लड शुगर।', 'சுமார் மூன்று மாதங்களின் சராசரி ரத்த சர்க்கரை.'],
    hi: sugarHi, ok: [null, 5.6], crit: [null, 10], plausible: [3, 20],
    match: /hb\s*a\s*[1lit|!]\s*c|(glyc(ated|osylated)|glyco)\s*h(a)?emoglobin|h(a)?emoglobin\s*a\s*[1lit|!]\s*c/i, units: [[/%/, 1]] },
  { id: 'hb', region: 'blood', unit: 'g/dL', name: ['Haemoglobin', 'हीमोग्लोबिन', 'ஹீமோகுளோபின்'],
    what: ['Carries oxygen in your blood.', 'खून में ऑक्सीजन पहुँचाता है।', 'ரத்தத்தில் ஆக்சிஜனைக் கொண்டு செல்கிறது.'],
    lo: ['This may be anaemia, which causes tiredness. Eat greens, dal, jaggery and eggs or meat, and ask your doctor why it is low.',
      'यह खून की कमी हो सकती है, जिससे थकान होती है। हरी सब्ज़ी, दाल, गुड़, अंडा या मांस खाएँ, और डॉक्टर से कारण पूछें।',
      'இது ரத்தசோகையாக இருக்கலாம்; சோர்வு தரும். கீரை, பருப்பு, வெல்லம், முட்டை அல்லது இறைச்சி சாப்பிடுங்கள்; காரணத்தை மருத்துவரிடம் கேளுங்கள்.'],
    hi: ['Thicker blood than usual. Smoking or lack of water can cause it. Ask your doctor.', 'खून सामान्य से गाढ़ा है। धूम्रपान या पानी की कमी कारण हो सकती है। डॉक्टर से पूछें।', 'ரத்தம் வழக்கத்தை விட அடர்த்தி. புகைபிடித்தல் அல்லது தண்ணீர் குறைவு காரணமாகலாம். மருத்துவரிடம் கேளுங்கள்.'],
    ok: { F: [12, 16], M: [13, 17] }, crit: [7, 20], critChild: true, plausible: [2, 25],
    match: /(?<!corpuscular\s)(?<!cell\s)\bh(a)?emoglobin\b|^\s*hb\b/i, units: [[/g\s*(m|ms)?\s*\/?\s*dl|g\s*%/i, 1], [/g\s*\/\s*l/i, 0.1]] },
  { id: 'wbc', region: 'blood', unit: '/µL', name: ['White blood cells', 'श्वेत रक्त कोशिकाएँ', 'வெள்ளை ரத்த அணுக்கள்'],
    what: ['The cells that fight infection.', 'संक्रमण से लड़ने वाली कोशिकाएँ।', 'தொற்றை எதிர்க்கும் அணுக்கள்.'],
    lo: ['Your defence against infection may be weaker. Tell your doctor quickly if you have fever.', 'संक्रमण से बचाव कमज़ोर हो सकता है। बुखार हो तो जल्दी डॉक्टर को बताएँ।', 'நோய் எதிர்ப்பு குறைந்திருக்கலாம். காய்ச்சல் இருந்தால் உடனே மருத்துவரிடம் சொல்லுங்கள்.'],
    hi: ['Often a sign that the body is fighting an infection. See your doctor if you have fever or feel unwell.', 'अक्सर यह संक्रमण से लड़ने का संकेत है। बुखार या तबीयत खराब हो तो डॉक्टर से मिलें।', 'பெரும்பாலும் உடல் தொற்றை எதிர்க்கிறது என்பதன் அறிகுறி. காய்ச்சல் இருந்தால் மருத்துவரைப் பாருங்கள்.'],
    ok: [4000, 11000], crit: [2000, 30000], plausible: [200, 500000],
    match: /\bw\.?b\.?c\b|white\s*blood|total\s*leu[ck]ocyte|\btlc\b/i, units: perUl },
  { id: 'plt', region: 'blood', unit: '/µL', name: ['Platelets', 'प्लेटलेट्स', 'தட்டணுக்கள் (பிளேட்லெட்)'],
    what: ['Help stop bleeding.', 'खून बहना रोकने में मदद करते हैं।', 'ரத்தக்கசிவை நிறுத்த உதவும்.'],
    lo: ['You may bleed or bruise more easily. Dengue and some medicines can cause this. Avoid aspirin-type painkillers and see a doctor.', 'खून बहना या नील पड़ना आसान हो सकता है। डेंगू या कुछ दवाएँ कारण हो सकती हैं। एस्पिरिन जैसी दर्द की दवा से बचें और डॉक्टर से मिलें।', 'எளிதாக ரத்தம் கசியலாம். டெங்கு அல்லது சில மருந்துகள் காரணமாகலாம். ஆஸ்பிரின் வகை வலி மருந்தைத் தவிர்த்து மருத்துவரைப் பாருங்கள்.'],
    hi: ['Can rise after an infection or with low iron. Ask your doctor whether to repeat the test.', 'संक्रमण के बाद या आयरन की कमी से बढ़ सकते हैं। डॉक्टर से पूछें कि जाँच दोहरानी है या नहीं।', 'தொற்றுக்குப் பின் அல்லது இரும்புச்சத்து குறைவால் உயரலாம். மீண்டும் பரிசோதிக்க வேண்டுமா என மருத்துவரிடம் கேளுங்கள்.'],
    ok: [150000, 450000], crit: [50000, 1000000], critChild: true, plausible: [2000, 3000000],
    match: /platelet/i, units: [[/lakh|lac/i, 100000], ...perUl] },
  { id: 'fbs', region: 'pancreas', unit: 'mg/dL', name: ['Fasting sugar', 'खाली पेट शुगर', 'வெறும் வயிற்று சர்க்கரை'],
    what: ['Blood sugar before eating.', 'खाने से पहले की ब्लड शुगर।', 'சாப்பிடும் முன் ரத்த சர்க்கரை.'],
    lo: sugarLo, hi: sugarHi, ok: [70, 99], crit: [54, 300], critChild: true, plausible: [15, 1200],
    match: /fasting.{0,20}(sugar|glucose)|(sugar|glucose).{0,12}fasting|\bf\.?b\.?s\b/i, units: [[mgdl, 1], [mmol, 18.016]] },
  { id: 'ppbs', region: 'pancreas', unit: 'mg/dL', name: ['Sugar after food', 'खाने के बाद शुगर', 'சாப்பிட்ட பின் சர்க்கரை'],
    what: ['Blood sugar about two hours after eating.', 'खाने के लगभग दो घंटे बाद की शुगर।', 'சாப்பிட்டு இரண்டு மணி நேரம் கழித்து சர்க்கரை.'],
    lo: sugarLo, hi: sugarHi, ok: [70, 139], crit: [54, 300], critChild: true, plausible: [15, 1200],
    match: /post\s*-?\s*(prandial|meal).{0,20}(sugar|glucose)|(sugar|glucose).{0,20}(post\s*-?\s*prandial|\bpp\b)|\bpp\s*b\.?s\b/i, units: [[mgdl, 1], [mmol, 18.016]] },
  { id: 'rbs', region: 'pancreas', unit: 'mg/dL', name: ['Random sugar', 'रैंडम शुगर', 'எந்நேர சர்க்கரை'],
    what: ['Blood sugar at any time of day.', 'दिन के किसी भी समय की शुगर।', 'எந்த நேரத்திலும் எடுத்த சர்க்கரை.'],
    lo: sugarLo, hi: sugarHi, ok: [70, 139], crit: [54, 300], critChild: true, plausible: [15, 1200],
    match: /random.{0,20}(sugar|glucose)|(sugar|glucose).{0,12}random|\br\.?b\.?s\b/i, units: [[mgdl, 1], [mmol, 18.016]] },
  { id: 'egfr', region: 'kidneys', unit: 'mL/min', name: ['Kidney filter rate (eGFR)', 'गुर्दे की छनाई (eGFR)', 'சிறுநீரக வடிகட்டும் வேகம் (eGFR)'],
    what: ['How well your kidneys clean the blood.', 'गुर्दे खून कितना साफ़ करते हैं।', 'சிறுநீரகம் ரத்தத்தை எவ்வளவு சுத்தம் செய்கிறது.'],
    lo: kidneyHi, ok: [60, null], crit: [29.9, null], plausible: [1, 200], match: /\be?\.?gfr\b|glomerular/i, units: [[/ml\s*\/?\s*min/i, 1]] },
  { id: 'creat', region: 'kidneys', unit: 'mg/dL', name: ['Creatinine', 'क्रिएटिनिन', 'கிரியேட்டினின்'],
    what: ['Waste that healthy kidneys remove.', 'कचरा जिसे स्वस्थ गुर्दे निकालते हैं।', 'ஆரோக்கியமான சிறுநீரகம் நீக்கும் கழிவு.'],
    hi: kidneyHi, ok: { F: [null, 1.1], M: [null, 1.3] }, crit: [null, 3], plausible: [0.1, 25],
    match: /creatinine/i, units: [[mgdl, 1], [umol, 1 / 88.42]] },
  { id: 'urea', region: 'kidneys', unit: 'mg/dL', name: ['Urea', 'यूरिया', 'யூரியா'],
    what: ['Waste from protein, removed by the kidneys.', 'प्रोटीन का कचरा, जिसे गुर्दे निकालते हैं।', 'புரதக் கழிவு; சிறுநீரகம் நீக்குகிறது.'],
    hi: kidneyHi, ok: [null, 40], crit: [null, 100], plausible: [2, 500], match: /\b(blood|serum)?\s*urea\b(?!\s*nitrogen)/i, units: [[mgdl, 1], [mmol, 6.006]] },
  { id: 'uric', region: 'bones', unit: 'mg/dL', name: ['Uric acid', 'यूरिक एसिड', 'யூரிக் அமிலம்'],
    what: ['High levels can cause joint pain (gout).', 'अधिक होने पर जोड़ों में दर्द (गाउट) हो सकता है।', 'அதிகமானால் மூட்டு வலி (கௌட்) வரலாம்.'],
    hi: ['Drink more water, limit red meat, organ meat and alcohol. Tell your doctor about any joint pain.', 'पानी ज़्यादा पिएँ, लाल मांस और शराब कम करें। जोड़ों में दर्द हो तो डॉक्टर को बताएँ।', 'தண்ணீர் அதிகம் குடியுங்கள்; சிவப்பு இறைச்சி, மது குறையுங்கள். மூட்டு வலி இருந்தால் மருத்துவரிடம் சொல்லுங்கள்.'],
    ok: { F: [null, 6], M: [null, 7] }, crit: [null, 13], plausible: [0.5, 30], match: /uric\s*acid/i, units: [[mgdl, 1], [umol, 1 / 59.48]] },
  { id: 'na', region: 'brain', unit: 'mmol/L', name: ['Sodium', 'सोडियम', 'சோடியம்'],
    what: ['A body salt your brain and nerves need.', 'दिमाग और नसों के लिए ज़रूरी लवण।', 'மூளை, நரம்புகளுக்குத் தேவையான உப்பு.'],
    lo: saltsOff, hi: saltsOff, ok: [135, 145], crit: [125, 155], critChild: true, plausible: [90, 200], match: /\bsodium\b/i, units: [[meq, 1]] },
  { id: 'k', region: 'heart', unit: 'mmol/L', name: ['Potassium', 'पोटैशियम', 'பொட்டாசியம்'],
    what: ['A body salt that keeps the heartbeat steady.', 'दिल की धड़कन स्थिर रखने वाला लवण।', 'இதயத் துடிப்பைச் சீராக வைக்கும் உப்பு.'],
    lo: saltsOff, hi: saltsOff, ok: [3.5, 5.1], crit: [2.8, 6], critChild: true, plausible: [1, 12], match: /\bpotassium\b/i, units: [[meq, 1]] },
  { id: 'ca', region: 'bones', unit: 'mg/dL', name: ['Calcium', 'कैल्शियम', 'கால்சியம்'],
    what: ['Keeps bones and muscles strong.', 'हड्डियों और मांसपेशियों को मज़बूत रखता है।', 'எலும்பு, தசைகளை வலுவாக வைக்கும்.'],
    lo: ['Have milk, curd, ragi or sesame, and ask your doctor to check vitamin D.', 'दूध, दही, रागी या तिल लें, और डॉक्टर से विटामिन D की जाँच पूछें।', 'பால், தயிர், கேழ்வரகு, எள் சேருங்கள்; வைட்டமின் D பரிசோதனை பற்றி மருத்துவரிடம் கேளுங்கள்.'],
    hi: saltsOff, ok: [8.5, 10.5], crit: [7, 12], plausible: [3, 20], match: /\bcalcium\b/i, units: [[mgdl, 1], [mmol, 4.008]] },
  { id: 'ldl', region: 'heart', unit: 'mg/dL', name: ['Bad cholesterol (LDL)', 'खराब कोलेस्ट्रॉल (LDL)', 'கெட்ட கொலஸ்ட்ரால் (LDL)'],
    what: ['Can block the blood pipes of the heart.', 'दिल की नसें बंद कर सकता है।', 'இதய ரத்தக் குழாய்களை அடைக்கலாம்.'],
    hi: fatHi, ok: [null, 99], crit: [null, 190], plausible: [5, 800], match: /(?<!v\s?)\bldl\b/i, units: [[mgdl, 1], [mmol, 38.67]] },
  { id: 'hdl', region: 'heart', unit: 'mg/dL', name: ['Good cholesterol (HDL)', 'अच्छा कोलेस्ट्रॉल (HDL)', 'நல்ல கொலஸ்ட்ரால் (HDL)'],
    what: ['Protects the heart. Higher is better.', 'दिल की रक्षा करता है। ज़्यादा होना बेहतर है।', 'இதயத்தைப் பாதுகாக்கும். அதிகம் இருப்பது நல்லது.'],
    lo: ['Regular walking, nuts and stopping tobacco help raise it.', 'रोज़ टहलना, मेवे और तंबाकू छोड़ना इसे बढ़ाने में मदद करते हैं।', 'தினசரி நடை, கொட்டைகள், புகையிலை நிறுத்துதல் இதை உயர்த்த உதவும்.'],
    ok: { F: [50, null], M: [40, null] }, crit: [null, null], plausible: [5, 200], match: /\bhdl\b/i, units: [[mgdl, 1], [mmol, 38.67]] },
  { id: 'chol', region: 'heart', unit: 'mg/dL', name: ['Total cholesterol', 'कुल कोलेस्ट्रॉल', 'மொத்த கொலஸ்ட்ரால்'],
    what: ['All the cholesterol in your blood.', 'खून में कुल कोलेस्ट्रॉल।', 'ரத்தத்தில் உள்ள மொத்த கொலஸ்ட்ரால்.'],
    hi: fatHi, ok: [null, 199], crit: [null, null], plausible: [30, 1500], match: /cholesterol/i, units: [[mgdl, 1], [mmol, 38.67]] },
  { id: 'tg', region: 'heart', unit: 'mg/dL', name: ['Triglycerides', 'ट्राइग्लिसराइड', 'டிரைகிளிசரைடு'],
    what: ['Fat in the blood that rises with sugar, fried food and alcohol.', 'खून की चर्बी जो मीठे, तले भोजन और शराब से बढ़ती है।', 'இனிப்பு, பொரித்த உணவு, மதுவால் உயரும் ரத்தக் கொழுப்பு.'],
    hi: fatHi, ok: [null, 149], crit: [null, 500], plausible: [10, 10000], match: /triglyceride/i, units: [[mgdl, 1], [mmol, 88.57]] },
  { id: 'alt', region: 'liver', unit: 'U/L', name: ['Liver enzyme ALT (SGPT)', 'लिवर एंज़ाइम ALT (SGPT)', 'கல்லீரல் நொதி ALT (SGPT)'],
    what: ['Leaks into blood when the liver is irritated.', 'लिवर पर असर होने पर खून में बढ़ता है।', 'கல்லீரல் பாதித்தால் ரத்தத்தில் உயரும்.'],
    hi: liverHi, ok: [null, 45], crit: [null, 400], plausible: [1, 20000], match: /\bsgpt\b|\balt\b|alanine/i, units: [[ul, 1]] },
  { id: 'ast', region: 'liver', unit: 'U/L', name: ['Liver enzyme AST (SGOT)', 'लिवर एंज़ाइम AST (SGOT)', 'கல்லீரல் நொதி AST (SGOT)'],
    what: ['Leaks into blood when the liver or muscles are hurt.', 'लिवर या मांसपेशी को चोट पर बढ़ता है।', 'கல்லீரல் அல்லது தசை பாதித்தால் உயரும்.'],
    hi: liverHi, ok: [null, 40], crit: [null, 400], plausible: [1, 20000], match: /\bsgot\b|\bast\b|aspartate/i, units: [[ul, 1]] },
  { id: 'bili', region: 'liver', unit: 'mg/dL', name: ['Bilirubin (total)', 'बिलीरुबिन (कुल)', 'பிலிரூபின் (மொத்தம்)'],
    what: ['High levels turn eyes and skin yellow (jaundice).', 'अधिक होने पर आँखें और त्वचा पीली होती हैं (पीलिया)।', 'அதிகமானால் கண், தோல் மஞ்சளாகும் (மஞ்சள் காமாலை).'],
    hi: liverHi, ok: [null, 1.2], crit: [null, 5], plausible: [0.05, 60], match: /bilirubin\W{0,4}total|total\W{0,4}bilirubin|t\.?\s*bilirubin/i, units: [[mgdl, 1], [umol, 1 / 17.1]] },
  { id: 'tsh', region: 'thyroid', unit: 'µIU/mL', name: ['Thyroid (TSH)', 'थायरॉइड (TSH)', 'தைராய்டு (TSH)'],
    what: ['Shows whether the thyroid gland is slow or fast.', 'बताता है कि थायरॉइड धीमा है या तेज़।', 'தைராய்டு மெதுவா வேகமா என்பதைக் காட்டும்.'],
    lo: ['The thyroid may be overactive, or your thyroid tablet dose may be high. See your doctor.', 'थायरॉइड तेज़ हो सकता है, या गोली की मात्रा ज़्यादा हो सकती है। डॉक्टर से मिलें।', 'தைராய்டு வேகமாக இருக்கலாம், அல்லது மாத்திரை அளவு அதிகமாகலாம். மருத்துவரைப் பாருங்கள்.'],
    hi: ['The thyroid may be slow, which causes tiredness and weight gain. See your doctor; do not change tablets yourself.', 'थायरॉइड धीमा हो सकता है, जिससे थकान और वज़न बढ़ता है। डॉक्टर से मिलें; गोली खुद न बदलें।', 'தைராய்டு மெதுவாக இருக்கலாம்; சோர்வு, எடை கூடும். மருத்துவரைப் பாருங்கள்; மாத்திரையை நீங்களே மாற்றாதீர்கள்.'],
    ok: [0.4, 4.5], crit: [null, 50], plausible: [0.001, 500], match: /\bt\.?s\.?h\b|thyroid\s*stimulating/i, units: [[/i?u\s*\/\s*ml|mi?u\s*\/\s*l/i, 1]] },
  { id: 'vitd', region: 'bones', unit: 'ng/mL', name: ['Vitamin D', 'विटामिन D', 'வைட்டமின் D'],
    what: ['Helps bones take in calcium.', 'हड्डियों को कैल्शियम लेने में मदद करता है।', 'எலும்பு கால்சியத்தை ஏற்க உதவும்.'],
    lo: ['Get morning or midday sun for 15-20 minutes most days, and ask your doctor about a supplement.', 'ज़्यादातर दिन 15-20 मिनट धूप लें, और डॉक्टर से सप्लीमेंट के बारे में पूछें।', 'பெரும்பாலான நாட்களில் 15-20 நிமிடம் வெயில் படுங்கள்; கூடுதல் மருந்து பற்றி மருத்துவரிடம் கேளுங்கள்.'],
    hi: ['Too much usually comes from supplements. Stop and ask your doctor.', 'ज़्यादा मात्रा अक्सर सप्लीमेंट से होती है। रोकें और डॉक्टर से पूछें।', 'அதிக அளவு பெரும்பாலும் கூடுதல் மருந்தால் வரும். நிறுத்தி மருத்துவரிடம் கேளுங்கள்.'],
    ok: [30, 100], crit: [null, 150], plausible: [1, 500], match: /vit(amin|\.)?\s*-?\s*d\s*3?\b([\s,;:([-]*(total\W*)?25\W{0,3}(oh|hydr)\w*\W?)?|25\W{0,3}(oh|hydroxy)\w*(\W*vit(amin)?\W*d\s*[23]?)?/i, units: [[/ng\s*\/?\s*ml/i, 1], [/nmol/i, 1 / 2.496]] },
  { id: 'b12', region: 'brain', unit: 'pg/mL', name: ['Vitamin B12', 'विटामिन B12', 'வைட்டமின் B12'],
    what: ['Keeps nerves and blood healthy.', 'नसों और खून को स्वस्थ रखता है।', 'நரம்பு, ரத்தத்தை ஆரோக்கியமாக வைக்கும்.'],
    lo: ['Common with vegetarian food and with metformin. Have milk, curd or eggs, and ask about a supplement.', 'शाकाहारी भोजन और मेटफॉर्मिन के साथ आम है। दूध, दही या अंडा लें, और सप्लीमेंट के बारे में पूछें।', 'சைவ உணவு, மெட்ஃபார்மினுடன் பொதுவானது. பால், தயிர், முட்டை சேருங்கள்; கூடுதல் மருந்து பற்றி கேளுங்கள்.'],
    ok: [200, null], crit: [100, null], plausible: [20, 5000], match: /vit(amin|\.)?\s*-?\s*b\s*-?\s*[1li|]2|cobalamin/i, units: [[/pg\s*\/?\s*ml|ng\s*\/\s*l/i, 1], [/pmol/i, 1.355]] },
  { id: 'spo2', region: 'lungs', unit: '%', name: ['Oxygen level (SpO₂)', 'ऑक्सीजन स्तर (SpO₂)', 'ஆக்சிஜன் அளவு (SpO₂)'],
    what: ['How much oxygen your blood carries.', 'खून में कितनी ऑक्सीजन है।', 'ரத்தத்தில் எவ்வளவு ஆக்சிஜன் உள்ளது.'],
    lo: ['Sit upright, warm your fingers and measure again. If it stays low or breathing is hard, get help.', 'सीधे बैठें, उँगलियाँ गर्म करें और फिर नापें। कम ही रहे या साँस लेने में दिक्कत हो तो मदद लें।', 'நேராக உட்காருங்கள், விரல்களைச் சூடாக்கி மீண்டும் அளவிடுங்கள். குறைவாகவே இருந்தால் அல்லது மூச்சுத் திணறல் இருந்தால் உதவி பெறுங்கள்.'],
    ok: [95, null], crit: [90, null], critChild: true, plausible: [40, 100], match: /\bspo\s*2\b|oxygen\s*sat/i, units: [[/%/, 1]] },
  { id: 'sys', region: 'heart', unit: 'mmHg', name: ['Blood pressure, upper', 'ब्लड प्रेशर, ऊपरी', 'ரத்த அழுத்தம், மேல்'],
    what: ['Pressure when the heart beats.', 'दिल धड़कते समय का दबाव।', 'இதயம் துடிக்கும் போது அழுத்தம்.'],
    lo: bpLo, hi: bpHi, ok: [90, 129], crit: [80, 180], plausible: [40, 300], match: /systolic/i, units: [[/mm\s*hg/i, 1]] },
  { id: 'dia', region: 'heart', unit: 'mmHg', name: ['Blood pressure, lower', 'ब्लड प्रेशर, निचला', 'ரத்த அழுத்தம், கீழ்'],
    what: ['Pressure when the heart rests.', 'दिल के आराम के समय का दबाव।', 'இதயம் ஓய்வெடுக்கும் போது அழுத்தம்.'],
    lo: bpLo, hi: bpHi, ok: [60, 84], crit: [40, 120], plausible: [20, 200], match: /diastolic/i, units: [[/mm\s*hg/i, 1]] },
];
export const TEST = Object.fromEntries(TESTS.map(t => [t.id, t])) as Record<string, LabTest>;

export const okRange = (t: LabTest, p: Pick<Profile, 'sex'>): Range => 'F' in t.ok ? t.ok[p.sex] : t.ok;

export interface Verdict { tier: Tier | null; dir: 'lo' | 'hi' | null }

/** Our healthy ranges are for non-pregnant adults. Everyone else needs the lab's own printed range. */
export const needsPrintedRange = (p: Pick<Profile, 'dob' | 'conditions'>, on: string) =>
  ageYears(p.dob, on) < 18 || p.conditions.includes('pregnant');

/** The healthy range used for this reading: the stricter of ours and the one printed on the report. */
export function healthyRange(r: Result, p: Pick<Profile, 'sex' | 'dob' | 'conditions'>, on: string): Range {
  const t = TEST[r.test], [lo, hi] = needsPrintedRange(p, on) ? [null, null] : okRange(t, p);
  // Low creatinine, urea etc. are not a worry even when the lab prints a lower limit.
  const strict = (a: number | null, b: number | undefined, pick: (x: number, y: number) => number) => b == null ? a : a == null ? b : pick(a, b);
  return [t.lo ? strict(lo, r.refLo, Math.max) : lo, t.hi ? strict(hi, r.refHi, Math.min) : hi];
}

/** Where a value sits on a 0-100 bar, and which part of the bar is healthy. Null when there is no usable range. */
export function place(v: number, [lo, hi]: Range): { from: number; to: number; at: number } | null {
  const end = (x: number) => Math.min(98, Math.max(2, x));
  if (lo != null && hi != null) {
    if (lo >= hi) return null;
    return { from: 33, to: 67, at: end(33 + 34 * (v - lo) / (hi - lo)) };
  }
  if (hi != null && hi > 0) return { from: 0, to: 60, at: end(60 * v / hi) };
  if (lo != null && lo > 0) return { from: 40, to: 100, at: end(40 * v / lo) };
  return null;
}

/**
 * The three-tier rule. Two sources can disagree (our range and the one printed on the
 * report); the more cautious one always wins, so a misread range can never turn a bad
 * result green. When nothing applies the tier is null - "ask your doctor", never green.
 */
export function judge(r: Result, p: Pick<Profile, 'sex' | 'dob' | 'conditions'>, on: string): Verdict {
  const t = TEST[r.test], v = r.value;
  const special = needsPrintedRange(p, on), child = ageYears(p.dob, on) < 18;
  if (!child || t.critChild) {
    if (t.crit[0] != null && v <= t.crit[0]) return { tier: 'urgent', dir: 'lo' };
    if (t.crit[1] != null && v >= t.crit[1]) return { tier: 'urgent', dir: 'hi' };
  }
  const [lo, hi] = healthyRange(r, p, on);
  if (lo != null && v < lo) return { tier: 'improve', dir: 'lo' };
  if (hi != null && v > hi) return { tier: 'improve', dir: 'hi' };
  // Half a printed range cannot clear someone: every side that can be a worry needs its own limit.
  if (special && (t.lo && r.refLo == null || t.hi && r.refHi == null)) return { tier: null, dir: null };
  return { tier: 'ok', dir: null };
}

export interface Reading extends Result, Verdict { date: string; reportId: string }

/** Every reading of a person, oldest first. */
export const readings = (reports: Report[], p: Profile): Reading[] =>
  reports.filter(r => r.profileId === p.id)
    .flatMap(r => r.results.filter(x => TEST[x.test]).map(x => ({ ...x, ...judge(x, p, r.date), date: r.date, reportId: r.id })))
    .sort((a, b) => a.date.localeCompare(b.date));

/** Only the newest reading of each test, most serious first. */
export function latest(reports: Report[], p: Profile): Reading[] {
  const m = new Map<string, Reading>();
  for (const r of readings(reports, p)) m.set(r.test, r);
  return [...m.values()].sort((a, b) => rank(b.tier) - rank(a.tier));
}
export const rank = (t: Tier | null) => t === 'urgent' ? 3 : t === 'improve' ? 2 : t === 'ok' ? 1 : 0;
/** The most serious of several. One that could not be judged keeps the whole from being called fine. */
export const worst = (ts: (Tier | null)[]): Tier | null => (['urgent', 'improve'] as const).find(k => ts.includes(k)) ?? (ts.length && !ts.includes(null) ? 'ok' : null);

export type Drift = 'stillGood' | 'nowGood' | 'closer' | 'same' | 'further';
/** The newest value against the one before it: how far each sits outside the healthy range. Changes under 3% of the limit count as the same. */
export function drift(before: number, now: number, [lo, hi]: Range): Drift | null {
  if (lo == null && hi == null) return null;
  const off = (v: number) => lo != null && v < lo ? lo - v : hi != null && v > hi ? v - hi : 0;
  const a = off(before), b = off(now), limit = (lo != null && Math.max(before, now) <= lo ? lo : hi ?? lo)!;
  if (!b) return a ? 'nowGood' : 'stillGood';
  return a && Math.abs(a - b) < limit * .03 ? 'same' : b < a ? 'closer' : 'further';
}
