/** How each medicine works, what it is taken for, and who it suits by age. NOT YET CLINICALLY REVIEWED - see README. */
import type { Drug, Level } from './meds';
import type { Region } from './labs';
import { MORE_WORKS } from './more';
import type { L } from './types';

export type Illness = 'sugar' | 'pressure' | 'heart' | 'failure' | 'rhythm' | 'clots' | 'fat' | 'kidney' | 'swelling' | 'asthma' | 'copd' | 'allergy' | 'stomach' | 'vomiting' | 'diarrhoea' | 'constipation' | 'pain' | 'infection' | 'urine' | 'tb' | 'malaria' | 'hiv' | 'herpes' | 'flu' | 'fungus' | 'worms' | 'fits' | 'depression' | 'anxiety' | 'psychosis' | 'bipolar' | 'parkinson' | 'memory' | 'migraine' | 'nerve' | 'gout' | 'joints' | 'weakbones' | 'anaemia' | 'thyroid' | 'overthyroid' | 'prostate' | 'glaucoma' | 'cancer';
/** Parts drawn on the figure, plus those only named. */ export type Place = Region | 'stomach' | 'gut' | 'bladder' | 'eyes' | 'skin';
/** Which moving picture shows the action. */
export type Scene = 'vessel' | 'airway' | 'urine' | 'beat' | 'water' | 'clot' | 'sugar' | 'fat' | 'block' | 'boost' | 'calm' | 'acid' | 'refill' | 'lower' | 'germ' | 'cells' | 'swell' | 'bone' | 'bowelFast' | 'bowelSlow';
export interface Work { for: Illness[]; how: L; scene: Scene; acts: Place[]; harms: Place[] }
export const ILLNESS: Record<Illness, L> = {
  sugar: ['Diabetes', 'मधुमेह', 'நீரிழிவு'],
  pressure: ['High blood pressure', 'हाई ब्लड प्रेशर', 'உயர் ரத்த அழுத்தம்'],
  heart: ['Heart disease', 'दिल की बीमारी', 'இதய நோய்'],
  failure: ['Weak heart (heart failure)', 'कमज़ोर दिल (हार्ट फ़ेलियर)', 'பலவீன இதயம் (இதயச் செயலிழப்பு)'],
  rhythm: ['Uneven heartbeat', 'अनियमित धड़कन', 'ஒழுங்கற்ற இதயத்துடிப்பு'],
  clots: ['Clots and stroke', 'खून के थक्के और स्ट्रोक (लकवा)', 'உறைவும் பக்கவாதமும்'],
  fat: ['High cholesterol', 'बढ़ा कोलेस्ट्रॉल', 'அதிகக் கொலஸ்ட்ரால்'],
  kidney: ['Kidney disease', 'गुर्दे की बीमारी', 'சிறுநீரக நோய்'],
  swelling: ['Swelling from water', 'पानी से सूजन', 'நீர் வீக்கம்'],
  asthma: ['Asthma', 'दमा', 'ஆஸ்துமா'],
  copd: ['COPD (smoker’s lung)', 'सीओपीडी (फेफड़ों की पुरानी बीमारी)', 'சிஓபிடி (நாள்பட்ட நுரையீரல் நோய்)'],
  allergy: ['Allergy', 'एलर्जी', 'ஒவ்வாமை'],
  stomach: ['Stomach acid and ulcers', 'पेट का एसिड और अल्सर', 'வயிற்று அமிலம், புண்'],
  vomiting: ['Vomiting', 'उल्टी', 'வாந்தி'],
  diarrhoea: ['Diarrhoea', 'दस्त', 'வயிற்றுப்போக்கு'],
  constipation: ['Constipation', 'कब्ज़', 'மலச்சிக்கல்'],
  pain: ['Pain and fever', 'दर्द और बुखार', 'வலியும் காய்ச்சலும்'],
  infection: ['Bacterial infection', 'बैक्टीरिया का संक्रमण', 'பாக்டீரியா தொற்று'],
  urine: ['Urine infection', 'पेशाब का संक्रमण', 'சிறுநீர்த் தொற்று'],
  tb: ['Tuberculosis (TB)', 'टीबी', 'காசநோய்'],
  malaria: ['Malaria', 'मलेरिया', 'மலேரியா'],
  hiv: ['HIV', 'एचआईवी', 'எச்ஐவி'],
  herpes: ['Herpes and shingles', 'हर्पीज़ और शिंगल्स', 'ஹெர்பிஸ், அக்கி'],
  flu: ['Flu', 'फ्लू', 'ஃப்ளூ காய்ச்சல்'],
  fungus: ['Fungal infection', 'फंगल संक्रमण', 'பூஞ்சைத் தொற்று'],
  worms: ['Worms', 'पेट के कीड़े', 'குடல் புழு'],
  fits: ['Epilepsy', 'मिर्गी', 'வலிப்பு நோய்'],
  depression: ['Depression', 'अवसाद', 'மனச்சோர்வு'],
  anxiety: ['Anxiety', 'घबराहट', 'பதற்றம்'],
  psychosis: ['Schizophrenia', 'स्किज़ोफ्रेनिया', 'மனச்சிதைவு'],
  bipolar: ['Bipolar disorder', 'बाइपोलर', 'இருமுனைக் கோளாறு'],
  parkinson: ['Parkinson’s disease', 'पार्किंसन', 'பார்கின்சன் நோய்'],
  memory: ['Alzheimer’s disease', 'अल्ज़ाइमर', 'அல்சைமர் நோய்'],
  migraine: ['Migraine', 'माइग्रेन', 'ஒற்றைத் தலைவலி'],
  nerve: ['Nerve pain', 'नसों का दर्द', 'நரம்பு வலி'],
  gout: ['Gout', 'यूरिक एसिड का गठिया', 'கீல்வாதம் (யூரிக் அமிலம்)'],
  joints: ['Rheumatoid arthritis', 'रूमेटॉइड गठिया', 'முடக்குவாதம்'],
  weakbones: ['Weak bones (osteoporosis)', 'कमज़ोर हड्डियाँ', 'எலும்புப்புரை (பலவீன எலும்பு)'],
  anaemia: ['Anaemia', 'खून की कमी', 'ரத்தசோகை'],
  thyroid: ['Low thyroid', 'कम थायरॉइड', 'குறைந்த தைராய்டு'],
  overthyroid: ['High thyroid', 'ज़्यादा थायरॉइड', 'அதிகத் தைராய்டு'],
  prostate: ['Enlarged prostate', 'बढ़ा प्रोस्टेट', 'புராஸ்டேட் வீக்கம்'],
  glaucoma: ['Glaucoma', 'काला मोतिया', 'கண் அழுத்த நோய்'],
  cancer: ['Cancer', 'कैंसर', 'புற்றுநோய்'],
};

const nsaid: L = ['Blocks the body’s signals for pain and swelling. The same signals protect the stomach and kidneys, which is why it can harm them.', 'दर्द और सूजन के संकेत रोकती है। यही संकेत पेट और गुर्दे को बचाते हैं, इसलिए उन्हें नुकसान हो सकता है।', 'வலி, வீக்க சமிக்ஞைகளைத் தடுக்கும். அதே சமிக்ஞைகள் வயிறு, சிறுநீரகத்தைக் காப்பதால் அவற்றுக்குத் தீங்கு வரலாம்.'];
const platelets: L = ['Stops tiny blood cells called platelets from sticking together into a clot.', 'प्लेटलेट नाम की छोटी रक्त कोशिकाओं को चिपककर थक्का बनाने से रोकती है।', 'பிளேட்லெட் எனும் சிறு ரத்த அணுக்கள் ஒட்டி உறைவதைத் தடுக்கும்.'];
const wall: L = ['Breaks the wall that bacteria need to live. Viruses have no such wall.', 'बैक्टीरिया की ज़रूरी दीवार तोड़ती है। वायरस में ऐसी दीवार नहीं होती।', 'பாக்டீரியாவுக்குத் தேவையான சுவரை உடைக்கும். வைரஸுக்கு அந்தச் சுவர் இல்லை.'];

export const WORKS: Record<string, Work> = {
  paracetamol: { scene: 'block', acts: ['brain'], harms: ['liver'], for: ['pain'], how: ['Acts mostly in the brain to turn down pain and fever. It does little for swelling.', 'ज़्यादातर दिमाग में असर करके दर्द और बुखार घटाती है। सूजन पर असर कम है।', 'பெரும்பாலும் மூளையில் செயல்பட்டு வலி, காய்ச்சலைக் குறைக்கும். வீக்கத்துக்கு அதிகம் உதவாது.'] },
  ibuprofen: { scene: 'block', acts: ['bones'], harms: ['stomach', 'kidneys', 'heart'], for: ['pain'], how: nsaid }, diclofenac: { scene: 'block', acts: ['bones'], harms: ['stomach', 'kidneys', 'heart'], for: ['pain'], how: nsaid },
  naproxen: { scene: 'block', acts: ['bones'], harms: ['stomach', 'kidneys', 'heart'], for: ['pain'], how: nsaid },
  aspirin: { scene: 'clot', acts: ['blood'], harms: ['stomach'], for: ['heart', 'clots'], how: platelets }, clopidogrel: { scene: 'clot', acts: ['blood'], harms: ['stomach'], for: ['heart', 'clots'], how: platelets },
  warfarin: { scene: 'clot', acts: ['blood', 'liver'], harms: ['stomach', 'brain'], for: ['clots'], how: ['Blocks vitamin K, which the liver needs to make clotting proteins.', 'विटामिन K का असर रोकती है। लिवर को थक्का जमाने वाले प्रोटीन बनाने के लिए यही विटामिन चाहिए।', 'ரத்த உறைவுப் புரதங்களை உருவாக்கக் கல்லீரலுக்குத் தேவையான வைட்டமின் K-ஐத் தடுக்கும்.'] },
  metformin: { scene: 'sugar', acts: ['liver', 'blood'], harms: ['gut'], for: ['sugar'], how: ['Makes the liver release less sugar and helps the body use its own insulin.', 'लिवर से कम चीनी निकलने देती है और शरीर को अपना इंसुलिन बेहतर इस्तेमाल करने में मदद करती है।', 'கல்லீரல் வெளியிடும் சர்க்கரையைக் குறைத்து, உடல் தன் இன்சுலினைப் பயன்படுத்த உதவும்.'] },
  glimepiride: { scene: 'sugar', acts: ['pancreas'], harms: ['brain'], for: ['sugar'], how: ['Pushes the pancreas to release insulin, even if you have not eaten. That is how sugar can fall too low.', 'अग्न्याशय से इंसुलिन निकलवाती है, भले आपने खाना न खाया हो। इसी से चीनी बहुत गिर सकती है।', 'நீங்கள் சாப்பிடாவிட்டாலும் கணையத்தை இன்சுலின் சுரக்க வைக்கும். அதனால் சர்க்கரை மிகவும் குறையலாம்.'] },
  amlodipine: { scene: 'vessel', acts: ['blood', 'heart'], harms: ['skin'], for: ['pressure', 'heart'], how: ['Relaxes the muscle in blood vessel walls, so they widen and pressure falls.', 'रक्त नलियों की मांसपेशी ढीली करती है, नलियाँ चौड़ी होती हैं और प्रेशर घटता है।', 'ரத்தக் குழாய்ச் சுவரின் தசையைத் தளர்த்தி விரிவாக்கும்; அழுத்தம் குறையும்.'] },
  telmisartan: { scene: 'vessel', acts: ['blood', 'heart'], harms: ['kidneys'], for: ['pressure'], how: ['Blocks a hormone that tightens blood vessels.', 'रक्त नलियों को कसने वाले हार्मोन को रोकती है।', 'ரத்தக் குழாய்களை இறுக்கும் ஹார்மோனைத் தடுக்கும்.'] },
  spironolactone: { scene: 'water', acts: ['kidneys', 'heart'], harms: ['kidneys'], for: ['failure', 'pressure', 'swelling'], how: ['Blocks a hormone that holds salt and water. The body loses water but keeps potassium.', 'नमक और पानी रोकने वाले हार्मोन को रोकती है। पानी निकलता है, पर पोटैशियम रुक जाता है।', 'உப்பு, நீரைத் தேக்கும் ஹார்மோனைத் தடுக்கும். நீர் வெளியேறும், பொட்டாசியம் தங்கும்.'] },
  atorvastatin: { scene: 'fat', acts: ['liver', 'blood'], harms: ['liver', 'bones'], for: ['fat', 'heart'], how: ['Slows cholesterol making in the liver, so the liver pulls more of it out of the blood.', 'लिवर में कोलेस्ट्रॉल बनना धीमा करती है, इसलिए लिवर खून से ज़्यादा कोलेस्ट्रॉल खींचता है।', 'கல்லீரலில் கொலஸ்ட்ரால் உருவாவதைக் குறைக்கும்; கல்லீரல் ரத்தத்திலிருந்து அதிகக் கொலஸ்ட்ராலை எடுக்கும்.'] },
  pantoprazole: { scene: 'acid', acts: ['stomach'], harms: ['bones'], for: ['stomach'], how: ['Switches off the tiny pumps that make stomach acid.', 'पेट में एसिड बनाने वाले छोटे पंप बंद करती है।', 'வயிற்றில் அமிலம் உருவாக்கும் சிறு பம்புகளை நிறுத்தும்.'] },
  levothyroxine: { scene: 'refill', acts: ['thyroid', 'blood'], harms: ['heart', 'bones'], for: ['thyroid'], how: ['Is a copy of the hormone that the thyroid gland should make.', 'यह उसी हार्मोन की नकल है जो थायरॉइड ग्रंथि को बनाना चाहिए।', 'தைராய்டு சுரப்பி உருவாக்க வேண்டிய ஹார்மோனின் நகல் இது.'] },
  amoxicillin: { scene: 'germ', acts: ['blood'], harms: ['gut', 'skin'], for: ['infection'], how: wall },
  azithromycin: { scene: 'germ', acts: ['lungs', 'blood'], harms: ['heart', 'gut'], for: ['infection'], how: ['Stops bacteria from making the proteins they need to grow.', 'बैक्टीरिया को बढ़ने के लिए ज़रूरी प्रोटीन बनाने से रोकती है।', 'பாக்டீரியா வளரத் தேவையான புரதங்களை உருவாக்குவதைத் தடுக்கும்.'] },
  cetirizine: { scene: 'block', acts: ['skin'], harms: ['brain'], for: ['allergy'], how: ['Blocks histamine, the signal behind itching and sneezing. Little of it reaches the brain.', 'खुजली और छींक के संकेत हिस्टामिन को रोकती है। दिमाग तक कम पहुँचती है।', 'அரிப்பு, தும்மலுக்குக் காரணமான ஹிஸ்டமினைத் தடுக்கும். மூளையைக் குறைவாகவே அடையும்.'] },
  chlorpheniramine: { scene: 'block', acts: ['skin'], harms: ['brain'], for: ['allergy'], how: ['Blocks histamine too, but reaches the brain easily, so it makes you sleepy.', 'यह भी हिस्टामिन रोकती है, पर दिमाग तक आसानी से पहुँचती है, इसलिए नींद लाती है।', 'இதுவும் ஹிஸ்டமினைத் தடுக்கும்; மூளையை எளிதில் அடைவதால் தூக்கம் வரும்.'] },
  tramadol: { scene: 'block', acts: ['brain'], harms: ['lungs'], for: ['pain'], how: ['Acts on the same brain switches as morphine to dull pain. It can also slow breathing.', 'दिमाग में मॉर्फिन वाली जगहों पर असर कर दर्द घटाती है। साँस भी धीमी कर सकती है।', 'மூளையில் மார்ஃபின் செயல்படும் இடங்களில் செயல்பட்டு வலியைக் குறைக்கும். சுவாசத்தையும் மெதுவாக்கலாம்.'] },
  ...MORE_WORKS,
};

const A = {
  never: ['Only if a specialist prescribes it.', 'केवल विशेषज्ञ के लिखने पर।', 'நிபுணர் எழுதினால் மட்டும்.'],
  child: ['Ask a doctor. A child’s dose is not an adult’s dose.', 'डॉक्टर से पूछें। बच्चे की खुराक बड़ों जैसी नहीं होती।', 'மருத்துவரிடம் கேளுங்கள். குழந்தையின் அளவு பெரியவர்களின் அளவு அல்ல.'],
  adult: ['No age warning here. Other illnesses and medicines still matter.', 'उम्र की कोई चेतावनी नहीं। दूसरी बीमारियाँ और दवाएँ फिर भी मायने रखती हैं।', 'வயது எச்சரிக்கை இல்லை. மற்ற நோய்களும் மருந்துகளும் முக்கியம்.'],
  old: ['No extra age warning here, but ask a doctor. Kidneys slow down with age.', 'उम्र की अलग चेतावनी नहीं, पर डॉक्टर से पूछें। उम्र के साथ गुर्दे धीमे होते हैं।', 'தனி வயது எச்சரிக்கை இல்லை, ஆனால் மருத்துவரிடம் கேளுங்கள். வயதுடன் சிறுநீரகம் மெதுவாகும்.'],
} satisfies Record<string, L>;

export interface AgeRow { from: number; /** first age no longer covered */ to: number | null; level: Level | null; why: L }
/** Every age, youngest first. It never says "safe": age alone cannot clear a medicine for someone. */
export function ageRows(d: Drug): AgeRow[] {
  const m = d.minAge ?? 0, rows: AgeRow[] = [];
  if (m) rows.push({ from: 0, to: m, level: 'stop', why: d.ageWhy ?? A.never });
  if (m < 18) rows.push({ from: m, to: 18, level: 'care', why: A.child });
  rows.push({ from: 18, to: 65, level: null, why: A.adult }, { from: 65, to: null, level: d.elder?.level ?? null, why: d.elder?.why ?? A.old });
  return rows;
}
