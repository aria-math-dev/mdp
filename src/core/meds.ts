/**
 * Medicine catalogue and safety checks. NOT YET CLINICALLY REVIEWED - see README.
 * The elderly rules follow the 2023 AGS Beers Criteria (65 and over); cetirizine and levothyroxine follow their US labels.
 */
import { ageYears, today } from './dates';
import { BRANDS } from './brands';
import type { Reading } from './labs';
import { MORE } from './more';
import { ILLNESS, WORKS } from './works';
import type { Allergy, Condition, Food, L, Med, Profile } from './types';

export type Class = 'nsaid' | 'antiplatelet' | 'anticoagulant' | 'potassium' | 'arb' | 'sedating' | 'antibiotic' | 'paracetamol' | 'opioid' | 'penicillin' | 'macrolide'
  | 'warfarin' | 'inr' | 'beta' | 'opener' | 'slow' | 'digoxin' | 'diuretic' | 'statin' | 'steroid' | 'ppi' | 'omeprazole' | 'sulfa' | 'cephalosporin' | 'bind' | 'mineral'
  | 'inducer' | 'artemether' | 'isoniazid' | 'phenytoin' | 'hiv' | 'azole' | 'qt' | 'serotonin' | 'ssri' | 'blocks2d6' | 'benzo' | 'antidopamine' | 'dopamine' | 'lithium'
  | 'colchicine' | 'methotrexate' | 'antifolate' | 'lowsugar' | 'sugarshift' | 'tamoxifen';
export interface Drug {
  id: string; name: L; /** generic first, then common Indian brands, lower case */ names: string[];
  cls: Class[]; food: Food; missed: keyof typeof MISSED;
  use: L; effects: L; skip: L; after: L;
  /** Not for anyone younger than this without a specialist. */ minAge?: number; ageWhy?: L;
  elder?: { level: Level; why: L };
  avoid?: Partial<Record<Condition, Level>>;
  /** Kidney filter rate (eGFR) below which the dose needs a doctor's look. */ egfr?: number;
}
export type Level = 'stop' | 'care';

export const MISSED = {
  usual: ['Take it when you remember. If the next dose is near, skip the missed one. Never take two together.',
    'याद आते ही लें। अगली खुराक का समय पास हो तो छूटी खुराक छोड़ दें। कभी दो साथ न लें।',
    'நினைவு வந்ததும் எடுங்கள். அடுத்த வேளை நெருங்கினால் விட்டதை விடுங்கள். இரண்டை ஒன்றாக எடுக்காதீர்கள்.'],
  meal: ['Take it only with a meal. If the meal is over, skip this dose. Never take two together.',
    'केवल भोजन के साथ लें। भोजन हो चुका हो तो यह खुराक छोड़ दें। कभी दो साथ न लें।',
    'உணவுடன் மட்டும் எடுங்கள். உணவு முடிந்திருந்தால் இந்த வேளையை விடுங்கள். இரண்டை ஒன்றாக எடுக்காதீர்கள்.'],
  blood: ['Take it the same day only. Do not double it the next day. Tell your doctor about every missed dose.',
    'उसी दिन याद आए तभी लें। अगले दिन दोगुनी न लें। हर छूटी खुराक डॉक्टर को बताएँ।',
    'அதே நாளில் மட்டும் எடுங்கள். மறுநாள் இரட்டிப்பாக எடுக்காதீர்கள். விட்ட ஒவ்வொரு வேளையையும் மருத்துவரிடம் சொல்லுங்கள்.'],
  need: ['Take it only when needed. Keep the gap written on the pack.',
    'केवल ज़रूरत पर लें। पैक पर लिखा अंतर रखें।',
    'தேவைப்படும் போது மட்டும் எடுங்கள். பொட்டலத்தில் உள்ள இடைவெளியைப் பின்பற்றுங்கள்.'],
  ask: ['Do not double the next dose. Call your doctor or pharmacist and ask what to do.',
    'अगली खुराक दोगुनी न करें। डॉक्टर या फ़ार्मासिस्ट को फ़ोन करके पूछें।',
    'அடுத்த வேளையை இரட்டிப்பாக்காதீர்கள். மருத்துவர் அல்லது மருந்தாளரை அழைத்துக் கேளுங்கள்.'],
} satisfies Record<string, L>;

const nsaidEffects: L = ['Stomach burning, swelling, higher blood pressure. Black stool or vomiting blood: go to hospital.', 'पेट में जलन, सूजन, बढ़ा ब्लड प्रेशर। काला मल या खून की उल्टी हो तो अस्पताल जाएँ।', 'வயிற்று எரிச்சல், வீக்கம், ரத்த அழுத்தம் உயர்வு. கருப்பு மலம் அல்லது ரத்த வாந்தி: மருத்துவமனை செல்லுங்கள்.'];
const nsaidElder: L = ['Painkillers of this type can cause stomach bleeding and kidney damage after 65.', '65 के बाद इस तरह की दर्द की दवा से पेट में खून बहना और गुर्दे को नुकसान हो सकता है।', '65 வயதுக்குப் பின் இந்த வகை வலி மருந்து வயிற்றில் ரத்தக்கசிவும் சிறுநீரகப் பாதிப்பும் தரலாம்.'];
const nsaidAvoid = { kidney: 'stop', ulcer: 'stop', heartFailure: 'stop', pregnant: 'stop', heart: 'care', stroke: 'care', hypertension: 'care', asthma: 'care', liver: 'care' } as const;
const specialistChild: L = ['Not for children unless a specialist prescribes it.', 'विशेषज्ञ के लिखे बिना बच्चों के लिए नहीं।', 'சிறப்பு மருத்துவர் பரிந்துரைக்காமல் குழந்தைகளுக்கு அல்ல.'];
const clotSkip: L = ['Missing doses raises the risk of a clot, heart attack or stroke.', 'खुराक छूटने से थक्का, हार्ट अटैक या लकवे का खतरा बढ़ता है।', 'வேளை தவறினால் ரத்த உறைவு, மாரடைப்பு, பக்கவாத ஆபத்து உயரும்.'];
const bpSkip: L = ['Pressure can rise again without any feeling of illness.', 'बिना किसी लक्षण के दबाव फिर बढ़ सकता है।', 'எந்த அறிகுறியும் இன்றி அழுத்தம் மீண்டும் உயரலாம்.'];
const sugarSkip: L = ['Sugar rises and slowly harms eyes, kidneys and nerves.', 'शुगर बढ़ती है और धीरे-धीरे आँख, गुर्दे और नसों को नुकसान पहुँचाती है।', 'சர்க்கரை உயர்ந்து கண், சிறுநீரகம், நரம்புகளை மெதுவாகப் பாதிக்கும்.'];
const courseSkip: L = ['Stopping early or missing doses can bring the infection back.', 'बीच में छोड़ने या खुराक छूटने से संक्रमण लौट सकता है।', 'இடையில் நிறுத்தினால் அல்லது தவறினால் தொற்று திரும்பலாம்.'];
const courseAfter: L = ['Finish the full course your doctor wrote. Return if fever continues after 3 days.', 'डॉक्टर का लिखा पूरा कोर्स करें। 3 दिन बाद भी बुखार रहे तो फिर दिखाएँ।', 'மருத்துவர் எழுதிய முழு அளவையும் முடியுங்கள். 3 நாளுக்குப் பின்னும் காய்ச்சல் இருந்தால் மீண்டும் காட்டுங்கள்.'];
const bpAfter: L = ['Measure your pressure weekly. Stand up slowly. Do not stop when you feel well.', 'हर हफ्ते दबाव नापें। धीरे उठें। ठीक लगने पर भी बंद न करें।', 'வாரம் ஒருமுறை அழுத்தம் அளவிடுங்கள். மெதுவாக எழுங்கள். நன்றாக இருந்தாலும் நிறுத்தாதீர்கள்.'];

const FIRST: Drug[] = [
  { id: 'paracetamol', name: ['Paracetamol', 'पैरासिटामोल', 'பாராசிட்டமால்'], names: ['paracetamol', 'acetaminophen', 'dolo', 'crocin', 'calpol'], cls: ['paracetamol'], food: 'any', missed: 'need',
    use: ['Fever and mild pain.', 'बुखार और हल्का दर्द।', 'காய்ச்சல், லேசான வலி.'],
    effects: ['Safe at the right dose. Too much harms the liver. Many cold medicines also contain it.', 'सही मात्रा में सुरक्षित। ज़्यादा लेने से लिवर को नुकसान। सर्दी की कई दवाओं में भी यह होता है।', 'சரியான அளவில் பாதுகாப்பானது. அதிகமானால் கல்லீரல் பாதிக்கும். பல சளி மருந்துகளிலும் இது உள்ளது.'],
    skip: ['No harm in missing it if the fever or pain is gone.', 'बुखार या दर्द न हो तो न लेने से नुकसान नहीं।', 'காய்ச்சல், வலி இல்லையெனில் எடுக்காததால் பாதிப்பு இல்லை.'],
    after: ['Drink water and rest. See a doctor if fever lasts more than 3 days.', 'पानी पिएँ और आराम करें। 3 दिन से ज़्यादा बुखार रहे तो डॉक्टर से मिलें।', 'தண்ணீர் குடித்து ஓய்வெடுங்கள். காய்ச்சல் 3 நாளுக்கு மேல் நீடித்தால் மருத்துவரைப் பாருங்கள்.'], avoid: { liver: 'care' } },
  { id: 'ibuprofen', name: ['Ibuprofen', 'आइबुप्रोफेन', 'இபுபுரூஃபன்'], names: ['ibuprofen', 'brufen', 'combiflam', 'ibugesic'], cls: ['nsaid'], food: 'after', missed: 'need',
    use: ['Pain, swelling and fever.', 'दर्द, सूजन और बुखार।', 'வலி, வீக்கம், காய்ச்சல்.'], effects: nsaidEffects,
    skip: ['Pain may return. Do not take extra to catch up.', 'दर्द लौट सकता है। भरपाई के लिए ज़्यादा न लें।', 'வலி திரும்பலாம். ஈடுகட்ட அதிகம் எடுக்காதீர்கள்.'],
    after: ['Take after food with water. Use for the fewest days possible.', 'भोजन के बाद पानी के साथ लें। कम से कम दिन लें।', 'உணவுக்குப் பின் தண்ணீருடன் எடுங்கள். குறைந்த நாட்கள் மட்டும்.'],
    minAge: 1, ageWhy: ['Babies need a doctor’s advice first.', 'शिशुओं के लिए पहले डॉक्टर की सलाह ज़रूरी है।', 'கைக்குழந்தைகளுக்கு முதலில் மருத்துவர் ஆலோசனை தேவை.'], elder: { level: 'stop', why: nsaidElder }, avoid: nsaidAvoid },
  { id: 'diclofenac', name: ['Diclofenac', 'डाइक्लोफेनाक', 'டைக்ளோஃபெனாக்'], names: ['diclofenac', 'voveran', 'diclogesic'], cls: ['nsaid'], food: 'after', missed: 'need',
    use: ['Joint, back and muscle pain.', 'जोड़ों, कमर और मांसपेशी का दर्द।', 'மூட்டு, முதுகு, தசை வலி.'], effects: nsaidEffects,
    skip: ['Pain may return. Do not take extra to catch up.', 'दर्द लौट सकता है। भरपाई के लिए ज़्यादा न लें।', 'வலி திரும்பலாம். ஈடுகட்ட அதிகம் எடுக்காதீர்கள்.'],
    after: ['Take after food with water. Use for the fewest days possible.', 'भोजन के बाद पानी के साथ लें। कम से कम दिन लें।', 'உணவுக்குப் பின் தண்ணீருடன் எடுங்கள். குறைந்த நாட்கள் மட்டும்.'],
    minAge: 14, ageWhy: specialistChild, elder: { level: 'stop', why: nsaidElder }, avoid: { ...nsaidAvoid, heart: 'stop', stroke: 'stop' } },
  { id: 'naproxen', name: ['Naproxen', 'नेप्रोक्सेन', 'நாப்ராக்சன்'], names: ['naproxen', 'naprosyn', 'xenobid'], cls: ['nsaid'], food: 'after', missed: 'need',
    use: ['Pain, swelling and fever.', 'दर्द, सूजन और बुखार।', 'வலி, வீக்கம், காய்ச்சல்.'], effects: nsaidEffects,
    skip: ['Pain may return. Do not take extra to catch up.', 'दर्द लौट सकता है। भरपाई के लिए ज़्यादा न लें।', 'வலி திரும்பலாம். ஈடுகட்ட அதிகம் எடுக்காதீர்கள்.'],
    after: ['Take after food with water. Use for the fewest days possible.', 'भोजन के बाद पानी के साथ लें। कम से कम दिन लें।', 'உணவுக்குப் பின் தண்ணீருடன் எடுங்கள். முடிந்த அளவு குறைந்த நாட்கள் மட்டும்.'],
    minAge: 12, ageWhy: specialistChild, elder: { level: 'stop', why: nsaidElder }, avoid: nsaidAvoid },
  { id: 'aspirin', name: ['Aspirin', 'एस्पिरिन', 'ஆஸ்பிரின்'], names: ['aspirin', 'ecosprin', 'disprin', 'acetylsalicylic'], cls: ['antiplatelet'], food: 'after', missed: 'usual',
    use: ['Low dose: prevents another heart attack or stroke.', 'कम मात्रा: दोबारा हार्ट अटैक या लकवा रोकती है।', 'குறைந்த அளவு: மீண்டும் மாரடைப்பு, பக்கவாதம் வராமல் தடுக்கும்.'],
    effects: ['Stomach burning, easy bruising. Black stool: go to hospital.', 'पेट में जलन, जल्दी नील पड़ना। काला मल हो तो अस्पताल जाएँ।', 'வயிற்று எரிச்சல், எளிதில் கன்றுதல். கருப்பு மலம்: மருத்துவமனை செல்லுங்கள்.'], skip: clotSkip,
    after: ['Tell every doctor and dentist that you take it. Do not stop suddenly.', 'हर डॉक्टर और दंत चिकित्सक को बताएँ। अचानक बंद न करें।', 'எல்லா மருத்துவர், பல் மருத்துவரிடமும் சொல்லுங்கள். திடீரென நிறுத்தாதீர்கள்.'],
    minAge: 16, ageWhy: ['Can cause a rare, dangerous brain and liver illness (Reye’s syndrome) in children.', 'बच्चों में दिमाग और लिवर की दुर्लभ, खतरनाक बीमारी (रेये सिंड्रोम) हो सकती है।', 'குழந்தைகளில் அரிதான, ஆபத்தான மூளை-கல்லீரல் நோய் (ரேய்ஸ்) வரலாம்.'],
    elder: { level: 'care', why: ['After 65, starting aspirin without a past heart attack or stroke can do more harm than good.', '65 के बाद, पहले हार्ट अटैक या लकवा न हुआ हो तो एस्पिरिन शुरू करना नुकसान कर सकता है।', '65க்குப் பின், முன்பு மாரடைப்பு, பக்கவாதம் இல்லாமல் ஆஸ்பிரின் தொடங்குவது தீங்கு தரலாம்.'] }, avoid: { ulcer: 'stop', asthma: 'care', pregnant: 'care', kidney: 'care' } },
  { id: 'clopidogrel', name: ['Clopidogrel', 'क्लोपिडोग्रेल', 'க்ளோபிடோக்ரெல்'], names: ['clopidogrel', 'clopilet', 'plavix', 'deplatt'], cls: ['antiplatelet'], food: 'any', missed: 'usual',
    use: ['Prevents clots after a stroke, heart attack or stent.', 'लकवा, हार्ट अटैक या स्टेंट के बाद थक्का रोकती है।', 'பக்கவாதம், மாரடைப்பு, ஸ்டென்ட் பின் உறைவைத் தடுக்கும்.'],
    effects: ['Easy bruising, nose bleeds. Heavy bleeding: go to hospital.', 'जल्दी नील पड़ना, नाक से खून। ज़्यादा खून बहे तो अस्पताल जाएँ।', 'எளிதில் கன்றுதல், மூக்கில் ரத்தம். அதிக ரத்தக்கசிவு: மருத்துவமனை செல்லுங்கள்.'], skip: clotSkip,
    after: ['Never stop on your own after a stent. Tell your dentist and surgeon.', 'स्टेंट के बाद खुद कभी बंद न करें। दंत चिकित्सक और सर्जन को बताएँ।', 'ஸ்டென்ட் பின் நீங்களே நிறுத்தாதீர்கள். பல் மருத்துவர், அறுவை மருத்துவரிடம் சொல்லுங்கள்.'], minAge: 18, ageWhy: specialistChild, avoid: { ulcer: 'stop' } },
  { id: 'warfarin', name: ['Warfarin', 'वारफेरिन', 'வார்ஃபரின்'], names: ['warfarin', 'warf', 'coumadin'], cls: ['anticoagulant', 'warfarin'], food: 'any', missed: 'blood',
    use: ['Thins the blood to stop clots.', 'खून पतला कर थक्के रोकती है।', 'ரத்தத்தை இளக்கி உறைவைத் தடுக்கும்.'],
    effects: ['Bleeding. Get help at once for a head injury, black stool or bleeding that will not stop.', 'खून बहना। सिर में चोट, काला मल या न रुकने वाला खून हो तो तुरंत मदद लें।', 'ரத்தக்கசிவு. தலையில் அடி, கருப்பு மலம், நிற்காத ரத்தம் இருந்தால் உடனே உதவி பெறுங்கள்.'], skip: clotSkip,
    after: ['Get the INR blood test on time. Keep the amount of green leafy vegetables steady.', 'INR खून की जाँच समय पर कराएँ। हरी पत्तेदार सब्ज़ी की मात्रा एक जैसी रखें।', 'INR ரத்தப் பரிசோதனையை உரிய நேரத்தில் செய்யுங்கள். கீரை அளவை ஒரே மாதிரி வையுங்கள்.'], minAge: 18, ageWhy: specialistChild,
    elder: { level: 'care', why: ['Bleeding risk is higher after 65. Ask whether a newer blood thinner suits you better.', '65 के बाद खून बहने का खतरा ज़्यादा है। पूछें कि क्या नई दवा बेहतर रहेगी।', '65க்குப் பின் ரத்தக்கசிவு ஆபத்து அதிகம். புதிய மருந்து பொருந்துமா எனக் கேளுங்கள்.'] }, avoid: { pregnant: 'stop', ulcer: 'stop', liver: 'care' } },
  { id: 'metformin', name: ['Metformin', 'मेटफॉर्मिन', 'மெட்ஃபார்மின்'], names: ['metformin', 'glycomet', 'glucophage', 'obimet'], cls: [], food: 'after', missed: 'meal',
    use: ['Controls blood sugar in type 2 diabetes.', 'टाइप 2 मधुमेह में शुगर नियंत्रित करती है।', 'வகை 2 நீரிழிவில் சர்க்கரையைக் கட்டுப்படுத்தும்.'],
    effects: ['Loose stools or nausea at first. Long use can lower vitamin B12.', 'शुरू में दस्त या मितली। लंबे समय में विटामिन B12 कम हो सकता है।', 'ஆரம்பத்தில் வயிற்றுப்போக்கு, குமட்டல். நீண்ட காலத்தில் B12 குறையலாம்.'], skip: sugarSkip,
    after: ['Check sugar as advised, and kidney function and B12 once a year.', 'सलाह के अनुसार शुगर, और साल में एक बार गुर्दे व B12 की जाँच कराएँ।', 'அறிவுரைப்படி சர்க்கரை, ஆண்டுக்கு ஒருமுறை சிறுநீரகம், B12 பரிசோதியுங்கள்.'], minAge: 10, ageWhy: specialistChild, egfr: 45, avoid: { kidney: 'care', liver: 'care', heartFailure: 'care' } },
  { id: 'glimepiride', name: ['Glimepiride', 'ग्लिमेपिराइड', 'க்ளிமெபிரைடு'], names: ['glimepiride', 'amaryl', 'glimisave', 'zoryl'], cls: ['lowsugar'], food: 'before', missed: 'meal',
    use: ['Makes the body release more insulin in diabetes.', 'मधुमेह में शरीर से ज़्यादा इंसुलिन निकलवाती है।', 'நீரிழிவில் அதிக இன்சுலின் சுரக்க வைக்கும்.'],
    effects: ['Low sugar: shaking, sweating, confusion. Keep sugar or biscuits with you.', 'शुगर कम होना: कंपन, पसीना, उलझन। पास में चीनी या बिस्कुट रखें।', 'சர்க்கரை குறைதல்: நடுக்கம், வியர்வை, குழப்பம். சர்க்கரை, பிஸ்கட் வைத்திருங்கள்.'], skip: sugarSkip,
    after: ['Eat within minutes of taking it. Never take it and skip the meal.', 'लेने के कुछ मिनटों में खाएँ। लेकर भोजन कभी न छोड़ें।', 'எடுத்த சில நிமிடங்களில் சாப்பிடுங்கள். எடுத்துவிட்டு உணவைத் தவிர்க்காதீர்கள்.'], minAge: 18, ageWhy: specialistChild,
    elder: { level: 'stop', why: ['After 65 it can cause dangerous low sugar, falls and confusion. Ask about a safer choice.', '65 के बाद इससे खतरनाक रूप से शुगर गिरना, गिरना और उलझन हो सकती है। सुरक्षित विकल्प पूछें।', '65க்குப் பின் ஆபத்தான குறை சர்க்கரை, விழுதல், குழப்பம் வரலாம். பாதுகாப்பான மாற்றைக் கேளுங்கள்.'] }, avoid: { kidney: 'care', liver: 'care', pregnant: 'stop' } },
  { id: 'amlodipine', name: ['Amlodipine', 'एम्लोडिपिन', 'அம்லோடிபின்'], names: ['amlodipine', 'amlong', 'amlokind', 'stamlo'], cls: [], food: 'any', missed: 'usual',
    use: ['Lowers blood pressure.', 'ब्लड प्रेशर कम करती है।', 'ரத்த அழுத்தத்தைக் குறைக்கும்.'],
    effects: ['Swollen ankles, headache, flushing.', 'टखनों में सूजन, सिरदर्द, चेहरा लाल होना।', 'கணுக்கால் வீக்கம், தலைவலி, முகம் சிவத்தல்.'], skip: bpSkip, after: bpAfter, minAge: 6, ageWhy: specialistChild, avoid: { heartFailure: 'care', liver: 'care', pregnant: 'care' } },
  { id: 'telmisartan', name: ['Telmisartan', 'टेल्मिसार्टन', 'டெல்மிசார்டன்'], names: ['telmisartan', 'telma', 'telmikind'], cls: ['arb'], food: 'any', missed: 'usual',
    use: ['Lowers blood pressure and protects the heart.', 'ब्लड प्रेशर कम करती है और दिल की रक्षा करती है।', 'ரத்த அழுத்தம் குறைத்து இதயத்தைப் பாதுகாக்கும்.'],
    effects: ['Dizziness, high potassium.', 'चक्कर, पोटैशियम बढ़ना।', 'தலைச்சுற்றல், பொட்டாசியம் உயர்வு.'], skip: bpSkip, after: bpAfter, minAge: 18, ageWhy: specialistChild, avoid: { pregnant: 'stop', kidney: 'care', liver: 'care' } },
  { id: 'spironolactone', name: ['Spironolactone', 'स्पाइरोनोलैक्टोन', 'ஸ்பைரோனோலாக்டோன்'], names: ['spironolactone', 'aldactone'], cls: ['potassium'], food: 'after', missed: 'usual',
    use: ['Removes extra water in heart or liver disease.', 'दिल या लिवर की बीमारी में अतिरिक्त पानी निकालती है।', 'இதயம், கல்லீரல் நோயில் கூடுதல் நீரை நீக்கும்.'],
    effects: ['High potassium, breast tenderness in men, more urine.', 'पोटैशियम बढ़ना, पुरुषों में छाती में दर्द, ज़्यादा पेशाब।', 'பொட்டாசியம் உயர்வு, ஆண்களுக்கு மார்பு வலி, அதிக சிறுநீர்.'],
    skip: ['Water can build up again and cause swelling or breathlessness.', 'पानी फिर जमा होकर सूजन या साँस फूलना कर सकता है।', 'நீர் மீண்டும் சேர்ந்து வீக்கம், மூச்சுத் திணறல் தரலாம்.'],
    after: ['Get potassium and kidney tests as advised. Do not use salt substitutes.', 'सलाह के अनुसार पोटैशियम और गुर्दे की जाँच कराएँ। नमक का विकल्प न लें।', 'அறிவுரைப்படி பொட்டாசியம், சிறுநீரகப் பரிசோதனை செய்யுங்கள். உப்புக்கு மாற்றுகளைப் பயன்படுத்தாதீர்கள்.'], minAge: 18, ageWhy: specialistChild, avoid: { kidney: 'stop', pregnant: 'stop' } },
  { id: 'atorvastatin', name: ['Atorvastatin', 'एटोरवास्टेटिन', 'அட்டோர்வாஸ்டாடின்'], names: ['atorvastatin', 'atorva', 'lipitor', 'storvas'], cls: ['statin'], food: 'any', missed: 'usual',
    use: ['Lowers bad cholesterol.', 'खराब कोलेस्ट्रॉल कम करती है।', 'கெட்ட கொலஸ்ட்ராலைக் குறைக்கும்.'],
    effects: ['Muscle ache. Severe pain or dark urine: see a doctor.', 'मांसपेशियों में दर्द। तेज़ दर्द या गहरा पेशाब हो तो डॉक्टर से मिलें।', 'தசை வலி. கடும் வலி, கருத்த சிறுநீர்: மருத்துவரைப் பாருங்கள்.'],
    skip: ['Cholesterol slowly rises again.', 'कोलेस्ट्रॉल धीरे-धीरे फिर बढ़ता है।', 'கொலஸ்ட்ரால் மெதுவாக மீண்டும் உயரும்.'],
    after: ['Repeat the cholesterol test as advised. Avoid large amounts of grapefruit.', 'सलाह के अनुसार कोलेस्ट्रॉल की जाँच दोहराएँ। ज़्यादा चकोतरा न खाएँ।', 'அறிவுரைப்படி கொலஸ்ட்ரால் பரிசோதனை செய்யுங்கள். பம்ப்ளிமாஸ் வகைப் பழம் அதிகம் வேண்டாம்.'], minAge: 10, ageWhy: specialistChild, avoid: { liver: 'stop', pregnant: 'stop' } },
  { id: 'pantoprazole', name: ['Pantoprazole', 'पैंटोप्राज़ोल', 'பான்டோப்ரசோல்'], names: ['pantoprazole', 'pantocid', 'pantop', 'pan 40'], cls: ['ppi'], food: 'before', missed: 'usual',
    use: ['Reduces stomach acid.', 'पेट का एसिड कम करती है।', 'வயிற்று அமிலத்தைக் குறைக்கும்.'],
    effects: ['Headache, loose stools. Long use can weaken bones and lower B12.', 'सिरदर्द, दस्त। लंबे समय में हड्डियाँ कमज़ोर और B12 कम हो सकता है।', 'தலைவலி, வயிற்றுப்போக்கு. நீண்ட காலத்தில் எலும்பு பலவீனம், B12 குறைவு.'],
    skip: ['Burning may return.', 'जलन लौट सकती है।', 'எரிச்சல் திரும்பலாம்.'],
    after: ['Eat about 30 minutes later. Ask when to stop it.', 'लगभग 30 मिनट बाद खाएँ। कब बंद करनी है, पूछें।', '30 நிமிடம் கழித்துச் சாப்பிடுங்கள். எப்போது நிறுத்துவது எனக் கேளுங்கள்.'], minAge: 5, ageWhy: specialistChild,
    elder: { level: 'care', why: ['After 65, use beyond 8 weeks needs a clear reason from your doctor.', '65 के बाद 8 हफ्ते से ज़्यादा लेने के लिए डॉक्टर से स्पष्ट कारण पूछें।', '65க்குப் பின் 8 வாரத்துக்கு மேல் எடுக்க மருத்துவரின் தெளிவான காரணம் தேவை.'] } },
  { id: 'levothyroxine', name: ['Levothyroxine', 'लेवोथायरोक्सिन', 'லெவோதைராக்சின்'], names: ['levothyroxine', 'thyroxine', 'eltroxin', 'thyronorm'], cls: ['bind', 'inr'], food: 'before', missed: 'usual',
    use: ['Replaces missing thyroid hormone.', 'थायरॉइड हार्मोन की कमी पूरी करती है।', 'குறைந்த தைராய்டு ஹார்மோனை ஈடுசெய்யும்.'],
    effects: ['If the dose is high: fast heartbeat, sweating, poor sleep.', 'मात्रा ज़्यादा हो तो: तेज़ धड़कन, पसीना, कम नींद।', 'அளவு அதிகமானால்: வேகத் துடிப்பு, வியர்வை, தூக்கமின்மை.'],
    skip: ['Tiredness and weight gain slowly return.', 'थकान और वज़न धीरे-धीरे लौटते हैं।', 'சோர்வு, எடை மெதுவாகத் திரும்பும்.'],
    after: ['Wait 30-60 minutes before tea, coffee or food. Keep 4 hours from calcium or iron tablets.', 'चाय, कॉफी या भोजन से पहले 30-60 मिनट रुकें। कैल्शियम या आयरन से 4 घंटे दूर रखें।', 'டீ, காபி, உணவுக்கு முன் 30-60 நிமிடம் காத்திருங்கள். கால்சியம், இரும்பு மாத்திரையிலிருந்து 4 மணி இடைவெளி.'], elder: { level: 'care', why: ['After 65 doctors start with a lower dose. Too much can upset the heartbeat.', '65 के बाद डॉक्टर कम खुराक से शुरू करते हैं। ज़्यादा होने पर धड़कन बिगड़ सकती है।', '65 வயதுக்குப் பின் மருத்துவர்கள் குறைந்த அளவில் தொடங்குவார்கள். அதிகமானால் இதயத்துடிப்பு பாதிக்கலாம்.'] }, avoid: { heart: 'care' } },
  { id: 'amoxicillin', name: ['Amoxicillin', 'एमोक्सिसिलिन', 'அமோக்ஸிசிலின்'], names: ['amoxicillin', 'amoxycillin', 'augmentin', 'mox 500', 'novamox'], cls: ['antibiotic', 'penicillin'], food: 'any', missed: 'usual',
    use: ['Bacterial infections. It does not work for colds.', 'बैक्टीरिया का संक्रमण। सर्दी-ज़ुकाम में काम नहीं करती।', 'பாக்டீரியா தொற்று. சளிக்கு வேலை செய்யாது.'],
    effects: ['Loose stools, rash. Swollen face or trouble breathing: go to hospital.', 'दस्त, चकत्ते। चेहरा सूजे या साँस में दिक्कत हो तो अस्पताल जाएँ।', 'வயிற்றுப்போக்கு, தடிப்பு. முக வீக்கம், மூச்சுத் திணறல்: மருத்துவமனை செல்லுங்கள்.'], skip: courseSkip, after: courseAfter, avoid: { kidney: 'care' } },
  { id: 'azithromycin', name: ['Azithromycin', 'एज़िथ्रोमाइसिन', 'அசித்ரோமைசின்'], names: ['azithromycin', 'azithral', 'azee'], cls: ['antibiotic', 'macrolide', 'qt'], food: 'any', missed: 'usual',
    use: ['Bacterial infections. It does not work for colds.', 'बैक्टीरिया का संक्रमण। सर्दी-ज़ुकाम में काम नहीं करती।', 'பாக்டீரியா தொற்று. சளிக்கு வேலை செய்யாது.'],
    effects: ['Loose stools, stomach pain. Fainting or irregular heartbeat: get help.', 'दस्त, पेट दर्द। बेहोशी या अनियमित धड़कन हो तो मदद लें।', 'வயிற்றுப்போக்கு, வயிற்று வலி. மயக்கம், சீரற்ற துடிப்பு: உதவி பெறுங்கள்.'], skip: courseSkip, after: courseAfter, avoid: { heart: 'care', heartFailure: 'care', liver: 'care' } },
  { id: 'cetirizine', name: ['Cetirizine', 'सेटिरिज़िन', 'செடிரிசின்'], names: ['cetirizine', 'cetzine', 'okacet', 'alerid'], cls: ['sedating'], food: 'any', missed: 'need',
    use: ['Allergy, sneezing and itching.', 'एलर्जी, छींक और खुजली।', 'ஒவ்வாமை, தும்மல், அரிப்பு.'],
    effects: ['Sleepiness, dry mouth.', 'नींद, मुँह सूखना।', 'தூக்கம், வாய் வறட்சி.'], skip: ['Itching or sneezing may return.', 'खुजली या छींक लौट सकती है।', 'அரிப்பு, தும்மல் திரும்பலாம்.'],
    after: ['Do not drive if you feel sleepy. Avoid alcohol.', 'नींद आए तो गाड़ी न चलाएँ। शराब से बचें।', 'தூக்கம் வந்தால் வண்டி ஓட்டாதீர்கள். மது வேண்டாம்.'], minAge: 2, ageWhy: ['Children under 2 need a doctor’s advice first.', '2 साल से छोटे बच्चों के लिए पहले डॉक्टर की सलाह लें।', '2 வயதுக்குட்பட்டவர்களுக்கு முதலில் மருத்துவர் ஆலோசனை தேவை.'], elder: { level: 'care', why: ['After 65, ask a doctor about a lower dose. It stays in the body longer.', '65 के बाद कम खुराक के बारे में डॉक्टर से पूछें। यह शरीर में ज़्यादा देर रहती है।', '65 வயதுக்குப் பின் குறைந்த அளவு பற்றி மருத்துவரிடம் கேளுங்கள். இது உடலில் அதிக நேரம் தங்கும்.'] }, avoid: { kidney: 'care' } },
  { id: 'chlorpheniramine', name: ['Chlorpheniramine', 'क्लोरफेनिरामाइन', 'குளோர்பெனிரமைன்'], names: ['chlorpheniramine', 'chlorphenamine', 'cheston'], cls: ['sedating'], food: 'any', missed: 'need',
    use: ['Cold and allergy. Found in many cold tablets.', 'सर्दी और एलर्जी। सर्दी की कई गोलियों में होती है।', 'சளி, ஒவ்வாமை. பல சளி மாத்திரைகளில் உள்ளது.'],
    effects: ['Strong sleepiness, dry mouth, trouble passing urine.', 'तेज़ नींद, मुँह सूखना, पेशाब में दिक्कत।', 'அதிக தூக்கம், வாய் வறட்சி, சிறுநீர் சிரமம்.'], skip: ['Sneezing or a runny nose may return.', 'छींक या बहती नाक लौट सकती है।', 'தும்மல், மூக்கு ஒழுகுதல் திரும்பலாம்.'],
    after: ['Do not drive. Avoid alcohol.', 'गाड़ी न चलाएँ। शराब से बचें।', 'வண்டி ஓட்டாதீர்கள். மது வேண்டாம்.'], minAge: 6, ageWhy: ['Cold medicines are not advised for young children.', 'छोटे बच्चों के लिए सर्दी की दवा की सलाह नहीं है।', 'சிறு குழந்தைகளுக்கு சளி மருந்து பரிந்துரைக்கப்படுவதில்லை.'],
    elder: { level: 'stop', why: ['After 65 it can cause confusion, falls and blocked urine.', '65 के बाद इससे उलझन, गिरना और पेशाब रुकना हो सकता है।', '65க்குப் பின் குழப்பம், விழுதல், சிறுநீர் அடைப்பு வரலாம்.'] } },
  { id: 'tramadol', name: ['Tramadol', 'ट्रामाडोल', 'டிராமடால்'], names: ['tramadol', 'ultracet', 'contramal', 'tramazac'], cls: ['opioid', 'sedating', 'serotonin'], food: 'any', missed: 'need',
    use: ['Strong pain, for a short time.', 'तेज़ दर्द, थोड़े समय के लिए।', 'கடும் வலி, குறுகிய காலத்துக்கு.'],
    effects: ['Sleepiness, vomiting, constipation. It can be habit-forming.', 'नींद, उल्टी, कब्ज। आदत पड़ सकती है।', 'தூக்கம், வாந்தி, மலச்சிக்கல். பழக்கமாகலாம்.'], skip: ['Pain may return. After long use, do not stop suddenly.', 'दर्द लौट सकता है। लंबे समय बाद अचानक बंद न करें।', 'வலி திரும்பலாம். நீண்ட காலம் எடுத்தபின் திடீரென நிறுத்தாதீர்கள்.'],
    after: ['Do not drive or drink alcohol. Keep it away from children.', 'गाड़ी न चलाएँ, शराब न पिएँ। बच्चों से दूर रखें।', 'வண்டி ஓட்டாதீர்கள், மது அருந்தாதீர்கள். குழந்தைகளிடமிருந்து விலக்கி வையுங்கள்.'], minAge: 18, ageWhy: ['Can stop a child’s breathing.', 'बच्चे की साँस रुक सकती है।', 'குழந்தையின் மூச்சை நிறுத்தலாம்.'],
    elder: { level: 'care', why: ['After 65 it raises the risk of falls and low sodium.', '65 के बाद गिरने और सोडियम कम होने का खतरा बढ़ता है।', '65க்குப் பின் விழுதல், சோடியம் குறைவு ஆபத்து உயரும்.'] }, avoid: { pregnant: 'stop', asthma: 'care', kidney: 'care', liver: 'care' } },
];
export const DRUGS: Drug[] = [...FIRST, ...MORE.map(d => ({ ...d, use: [0, 1, 2].map(i => WORKS[d.id].for.map(k => ILLNESS[k][i]).join(', ')) as unknown as L }))]
  .map(d => ({ ...d, names: [...d.names, ...BRANDS[d.id] ?? []] }));
export const DRUG = Object.fromEntries(DRUGS.map(d => [d.id, d])) as Record<string, Drug>;

const NAMED = DRUGS.map(d => ({ d, re: new RegExp(`\\b(?:${d.names.map(n => n.replace(/[-\s]/g, '[-\\s]?')).join('|')})(?![a-z])`, 'i') }));
/** Every medicine named anywhere in a text. */
export const findDrugs = (text: string) => NAMED.filter(({ d, re }) => re.test(text) || d.name.slice(1).some(n => text.includes(n))).map(({ d }) => d.id);

/** The medicine a typed name starts with, as a whole word: "Dolonex" is not Dolo. */
export function findDrug(q: string): Drug | undefined {
  const s = q.trim().toLowerCase();
  return s ? DRUGS.find(d => d.names.some(n => s.startsWith(n) && !/^\p{L}/u.test(s.slice(n.length))) || d.name.some(n => n.toLowerCase() === s)) : undefined;
}

const WHY = {
  bleed: ['Together they can cause serious bleeding.', 'साथ लेने से गंभीर रूप से खून बह सकता है।', 'சேர்ந்து எடுத்தால் கடும் ரத்தக்கசிவு வரலாம்.'],
  twoNsaid: ['Two painkillers of the same type. More harm, no extra relief.', 'एक ही तरह की दो दर्द की दवाएँ। नुकसान ज़्यादा, आराम नहीं।', 'ஒரே வகை இரண்டு வலி மருந்துகள். தீங்கு அதிகம், நிவாரணம் இல்லை.'],
  dual: ['Doctors sometimes give both on purpose, for example after a stent. Bleeding risk is higher.', 'डॉक्टर कभी-कभी जानबूझकर दोनों देते हैं, जैसे स्टेंट के बाद। खून बहने का खतरा ज़्यादा है।', 'ஸ்டென்ட் பின் போன்ற நேரங்களில் மருத்துவர் வேண்டுமென்றே இரண்டும் தரலாம். ரத்தக்கசிவு ஆபத்து அதிகம்.'],
  potassium: ['Together they can push potassium dangerously high. Regular blood tests are needed.', 'साथ लेने से पोटैशियम खतरनाक रूप से बढ़ सकता है। नियमित खून की जाँच ज़रूरी है।', 'சேர்ந்து எடுத்தால் பொட்டாசியம் ஆபத்தாக உயரலாம். தொடர் ரத்தப் பரிசோதனை தேவை.'],
  kidney: ['Together they can hurt the kidneys and raise blood pressure.', 'साथ लेने से गुर्दे को नुकसान और ब्लड प्रेशर बढ़ सकता है।', 'சேர்ந்து எடுத்தால் சிறுநீரகம் பாதித்து அழுத்தம் உயரலாம்.'],
  inr: ['This can make warfarin stronger. An extra INR test is needed.', 'इससे वारफेरिन का असर बढ़ सकता है। अतिरिक्त INR जाँच चाहिए।', 'இது வார்ஃபரினின் வலிமையைக் கூட்டலாம். கூடுதல் INR பரிசோதனை தேவை.'],
  sleepy: ['Together they cause strong sleepiness and falls.', 'साथ लेने से तेज़ नींद आती है और गिरने का खतरा है।', 'சேர்ந்து எடுத்தால் அதிக தூக்கம், விழும் ஆபத்து.'],
  same: ['This medicine is already on the list. Taking it twice is an overdose risk.', 'यह दवा पहले से सूची में है। दो बार लेना ओवरडोज़ का खतरा है।', 'இந்த மருந்து ஏற்கனவே பட்டியலில் உள்ளது. இருமுறை எடுப்பது அளவு மீறும் ஆபத்து.'],
  allergy: ['You are allergic to this type of medicine.', 'आपको इस तरह की दवा से एलर्जी है।', 'இந்த வகை மருந்துக்கு உங்களுக்கு ஒவ்வாமை உள்ளது.'],
  labKidney: ['Your latest kidney test is not good enough for this medicine.', 'आपकी पिछली गुर्दे की जाँच इस दवा के लिए ठीक नहीं है।', 'உங்கள் சமீபத்திய சிறுநீரகப் பரிசோதனை இந்த மருந்துக்குப் போதுமானதல்ல.'],
  labPotassium: ['Your latest potassium is high and this medicine raises it further.', 'आपका पोटैशियम बढ़ा हुआ है और यह दवा उसे और बढ़ाती है।', 'உங்கள் பொட்டாசியம் அதிகம்; இந்த மருந்து மேலும் உயர்த்தும்.'],
  labPlatelet: ['Your latest platelets are low, so this medicine can cause bleeding.', 'आपके प्लेटलेट्स कम हैं, इसलिए इस दवा से खून बह सकता है।', 'உங்கள் பிளேட்லெட் குறைவு; இந்த மருந்தால் ரத்தம் கசியலாம்.'],
  sugar: ['Together they can drop sugar too low. Check it more often.', 'साथ लेने से शुगर बहुत गिर सकती है। ज़्यादा बार जाँचें।', 'சேர்ந்து எடுத்தால் சர்க்கரை மிகவும் குறையலாம். அடிக்கடி பாருங்கள்.'],
  hides: ['Low sugar is harder to notice with this. Check it more often.', 'इसके साथ कम शुगर का पता मुश्किल से चलता है। ज़्यादा बार जाँचें।', 'இதனுடன் குறைந்த சர்க்கரையை உணர்வது கடினம். அடிக்கடி பாருங்கள்.'],
  weaker: ['One of them makes the other much weaker, so it may fail.', 'एक दवा दूसरी को बहुत कमज़ोर कर देती है, जिससे वह बेअसर हो सकती है।', 'ஒன்று மற்றொன்றை மிகவும் பலவீனமாக்கும்; அது பயனற்றுப் போகலாம்.'],
  stronger: ['One of them makes the other build up in the blood. The dose may need to change.', 'एक दवा दूसरी को खून में जमा कर देती है। खुराक बदलनी पड़ सकती है।', 'ஒன்று மற்றொன்றை ரத்தத்தில் சேரச் செய்யும். அளவை மாற்ற வேண்டியிருக்கலாம்.'],
  toxic: ['Together the level can become poisonous.', 'साथ लेने से खून में मात्रा ज़हरीली हो सकती है।', 'சேர்ந்து எடுத்தால் ரத்த அளவு நச்சாகலாம்.'],
  rhythm: ['Both can upset the heart’s rhythm.', 'दोनों दिल की धड़कन बिगाड़ सकती हैं।', 'இரண்டும் இதயத்துடிப்பைப் பாதிக்கலாம்.'],
  slow: ['Together they can make the pulse too slow.', 'साथ लेने से नब्ज़ बहुत धीमी हो सकती है।', 'சேர்ந்து எடுத்தால் நாடி மிகவும் மெதுவாகலாம்.'],
  salts: ['Water tablets can lower potassium, which makes digoxin dangerous.', 'पानी निकालने वाली गोली पोटैशियम घटाती है, जिससे डिगॉक्सिन खतरनाक हो जाती है।', 'நீர் மாத்திரை பொட்டாசியத்தைக் குறைப்பதால் டிகாக்சின் ஆபத்தாகும்.'],
  serotonin: ['Together serotonin can rise too high: shaking, fever, confusion.', 'साथ लेने से सेरोटोनिन बहुत बढ़ सकता है: काँपना, बुखार, भ्रम।', 'சேர்ந்து எடுத்தால் செரோடோனின் மிகவும் உயரலாம்: நடுக்கம், காய்ச்சல், குழப்பம்.'],
  breath: ['Together they can stop your breathing.', 'साथ लेने से साँस रुक सकती है।', 'சேர்ந்து எடுத்தால் மூச்சு நிற்கலாம்.'],
  opposite: ['They work against each other.', 'ये एक-दूसरे का असर काटती हैं।', 'இவை ஒன்றுக்கொன்று எதிராகச் செயல்படும்.'],
  apart: ['Iron blocks this medicine. Ask how many hours apart to take them.', 'आयरन इस दवा को रोकता है। पूछें कि कितने घंटे के अंतर पर लें।', 'இரும்புச்சத்து இம்மருந்தைத் தடுக்கும். எத்தனை மணி நேர இடைவெளி எனக் கேளுங்கள்.'],
  ulcer: ['Together they can cause a stomach ulcer or bleeding.', 'साथ लेने से पेट में अल्सर या खून बह सकता है।', 'சேர்ந்து எடுத்தால் வயிற்றுப்புண், ரத்தக்கசிவு வரலாம்.'],
  muscle: ['Together they can damage muscles. Report muscle pain at once.', 'साथ लेने से मांसपेशियाँ खराब हो सकती हैं। दर्द हो तो तुरंत बताएँ।', 'சேர்ந்து எடுத்தால் தசை பாதிக்கலாம். தசை வலியை உடனே சொல்லுங்கள்.'],
  twin: ['Two medicines of the same type. Usually only one is needed.', 'एक ही तरह की दो दवाएँ। आमतौर पर एक ही चाहिए।', 'ஒரே வகை இரண்டு மருந்துகள். பொதுவாக ஒன்றே போதும்.'],
  cousin: ['It is related to penicillin. Tell the doctor about your allergy first.', 'यह पेनिसिलिन से मिलती-जुलती है। पहले डॉक्टर को एलर्जी बताएँ।', 'இது பெனிசிலினுக்கு நெருங்கியது. முதலில் ஒவ்வாமையை மருத்துவரிடம் சொல்லுங்கள்.'],
  condition: ['This can be harmful with your health condition:', 'आपकी इस बीमारी में यह नुकसान कर सकती है:', 'உங்கள் இந்த நோயுடன் இது தீங்கு தரலாம்:'],
} satisfies Record<string, L>;

const PAIRS: [Class, Class, Level, L][] = [
  ['nsaid', 'anticoagulant', 'stop', WHY.bleed], ['antiplatelet', 'anticoagulant', 'stop', WHY.bleed],
  ['nsaid', 'antiplatelet', 'stop', WHY.bleed], ['nsaid', 'nsaid', 'stop', WHY.twoNsaid],
  ['antiplatelet', 'antiplatelet', 'care', WHY.dual], ['arb', 'potassium', 'stop', WHY.potassium],
  ['nsaid', 'arb', 'care', WHY.kidney], ['nsaid', 'potassium', 'care', WHY.kidney],
  ['anticoagulant', 'anticoagulant', 'stop', WHY.bleed], ['ssri', 'anticoagulant', 'care', WHY.bleed], ['ssri', 'antiplatelet', 'care', WHY.bleed], ['ssri', 'nsaid', 'care', WHY.bleed],
  ['tamoxifen', 'warfarin', 'stop', WHY.bleed], ['arb', 'arb', 'stop', WHY.potassium], ['potassium', 'potassium', 'stop', WHY.potassium],
  ['antibiotic', 'warfarin', 'care', WHY.inr], ['opioid', 'warfarin', 'care', WHY.inr], ['paracetamol', 'warfarin', 'care', WHY.inr], ['inr', 'warfarin', 'care', WHY.inr], ['statin', 'warfarin', 'care', WHY.inr],
  ['inducer', 'anticoagulant', 'stop', WHY.weaker], ['inducer', 'hiv', 'stop', WHY.weaker], ['inducer', 'artemether', 'stop', WHY.weaker], ['inducer', 'steroid', 'care', WHY.weaker], ['inducer', 'statin', 'care', WHY.weaker],
  ['inducer', 'antiplatelet', 'care', WHY.weaker], ['inducer', 'azole', 'care', WHY.weaker], ['inducer', 'tamoxifen', 'care', WHY.weaker], ['inducer', 'inducer', 'care', WHY.weaker], ['inducer', 'beta', 'care', WHY.weaker],
  ['blocks2d6', 'tamoxifen', 'stop', WHY.weaker], ['azole', 'phenytoin', 'care', WHY.stronger], ['isoniazid', 'phenytoin', 'care', WHY.stronger], ['isoniazid', 'inducer', 'care', WHY.stronger], ['blocks2d6', 'phenytoin', 'care', WHY.stronger],
  ['lithium', 'nsaid', 'stop', WHY.toxic], ['lithium', 'arb', 'stop', WHY.toxic], ['lithium', 'diuretic', 'stop', WHY.toxic], ['methotrexate', 'nsaid', 'stop', WHY.toxic], ['methotrexate', 'antifolate', 'stop', WHY.toxic],
  ['methotrexate', 'ppi', 'care', WHY.toxic], ['methotrexate', 'penicillin', 'care', WHY.toxic], ['colchicine', 'azole', 'care', WHY.toxic], ['colchicine', 'macrolide', 'care', WHY.toxic],
  ['opioid', 'benzo', 'stop', WHY.breath], ['opioid', 'opioid', 'stop', WHY.breath], ['serotonin', 'serotonin', 'care', WHY.serotonin], ['antidopamine', 'dopamine', 'stop', WHY.opposite], ['beta', 'opener', 'care', WHY.opposite],
  ['digoxin', 'diuretic', 'care', WHY.salts], ['slow', 'slow', 'care', WHY.slow], ['qt', 'qt', 'care', WHY.rhythm], ['steroid', 'nsaid', 'care', WHY.ulcer],
  ['lowsugar', 'lowsugar', 'care', WHY.sugar], ['lowsugar', 'sugarshift', 'care', WHY.sugar], ['lowsugar', 'beta', 'care', WHY.hides], ['bind', 'mineral', 'care', WHY.apart],
  ['statin', 'statin', 'stop', WHY.twin], ['beta', 'beta', 'stop', WHY.twin], ['ppi', 'ppi', 'care', WHY.twin], ['statin', 'colchicine', 'care', WHY.muscle], ['statin', 'azole', 'care', WHY.muscle], ['nsaid', 'diuretic', 'care', WHY.kidney], ['sedating', 'sedating', 'care', WHY.sleepy],
];

export interface Alert { level: Level; kind: 'interaction' | 'age' | 'condition' | 'allergy' | 'lab'; why: L; withMed?: string; condition?: Condition }

export const isActive = (m: Med, on = today()) => m.start <= on && (!m.end || m.end >= on);
/** Still relevant to a new prescription: running now or starting later. */
export const isCurrent = (m: Med, on = today()) => !m.end || m.end >= on;

export function pairAlert(a: Drug, b: Drug): { level: Level; why: L } | null {
  if (a.id === b.id) return { level: 'stop', why: WHY.same };
  if ([a, b].some(d => d.id === 'clopidogrel') && [a, b].some(d => d.cls.includes('omeprazole'))) return { level: 'care', why: WHY.weaker };
  const hits = PAIRS.filter(([x, y]) => (a.cls.includes(x) && b.cls.includes(y)) || (a.cls.includes(y) && b.cls.includes(x)));
  const h = hits.find(p => p[2] === 'stop') ?? hits[0];
  return h ? { level: h[2], why: h[3] } : null;
}

const ALLERGY: Record<Allergy, (d: Drug) => boolean> = {
  penicillin: d => d.cls.includes('penicillin'),
  nsaid: d => d.cls.includes('nsaid') || d.id === 'aspirin',
  macrolide: d => d.cls.includes('macrolide'),
  sulfa: d => d.cls.includes('sulfa'),
};

/** What a typed allergy note names: medicines on the list, and the groups that can be ticked. */
function noted(note: string) {
  const drugs = findDrugs(note), named = { penicillin: /penicillin/i, nsaid: /nsaid/i, macrolide: /macrolide/i, sulfa: /\bsul(f|ph)a\b/i };
  return { drugs, groups: (Object.keys(ALLERGY) as Allergy[]).filter(a => named[a].test(note) || drugs.some(id => ALLERGY[a](DRUG[id]))) };
}
/** The parts of the note that name nothing this app knows, so no medicine was checked against them. */
export const noteLeft = (note: string) => note.split(/[,;&/\n]|\band\b/i).map(s => s.trim()).filter(s => { const n = noted(s); return s && !n.drugs.length && !n.groups.length; }).join(', ');

/** Everything worth knowing before this person takes this medicine, worst first. */
export function checkDrug(d: Drug, p: Profile, others: Med[], labs: Reading[]): Alert[] {
  const out: Alert[] = [], age = ageYears(p.dob);
  const note = noted(p.allergyNote), allergies = [...new Set([...p.allergies, ...note.groups])];
  if (note.drugs.includes(d.id) || allergies.some(a => ALLERGY[a](d))) out.push({ level: 'stop', kind: 'allergy', why: WHY.allergy });
  if (allergies.includes('penicillin') && d.cls.includes('cephalosporin')) out.push({ level: 'care', kind: 'allergy', why: WHY.cousin });
  if (d.minAge && age < d.minAge) out.push({ level: 'stop', kind: 'age', why: d.ageWhy! });
  if (d.elder && age >= 65) out.push({ level: d.elder.level, kind: 'age', why: d.elder.why });
  for (const c of p.conditions) { const level = d.avoid?.[c]; if (level) out.push({ level, kind: 'condition', why: WHY.condition, condition: c }); }
  for (const m of others) {
    const o = m.drug ? DRUG[m.drug] : undefined, hit = o && isCurrent(m) && pairAlert(d, o);
    if (hit) out.push({ ...hit, kind: 'interaction', withMed: m.name });
  }
  const lab = (id: string) => labs.find(l => l.test === id)?.value;
  const egfr = lab('egfr'), k = lab('k'), plt = lab('plt'), creat = labs.find(l => l.test === 'creat');
  const add = (level: Level, why: L) => out.push({ level, kind: 'lab', why });
  if (d.egfr && egfr != null && egfr < d.egfr) add(egfr < 30 ? 'stop' : 'care', WHY.labKidney);
  if (d.cls.includes('nsaid') && ((egfr != null && egfr < 60) || (creat?.dir === 'hi'))) add((egfr ?? 59) < 30 || creat?.tier === 'urgent' ? 'stop' : 'care', WHY.labKidney);
  if ((d.cls.includes('arb') || d.cls.includes('potassium')) && k != null && k > 5.1) add(k > 5.5 ? 'stop' : 'care', WHY.labPotassium);
  if (d.cls.some(c => c === 'nsaid' || c === 'antiplatelet' || c === 'anticoagulant') && plt != null && plt < 100000) add(plt < 50000 ? 'stop' : 'care', WHY.labPlatelet);
  return out.sort((a, b) => (a.level === 'stop' ? 0 : 1) - (b.level === 'stop' ? 0 : 1));
}
