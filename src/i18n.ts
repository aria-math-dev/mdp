import type { Allergy, Condition, Food, L } from './core/types';
import type { Region, Tier } from './core/labs';

export const UI = {
  tagline: ['Simple records, serious privacy', 'सरल रिकॉर्ड, पक्की गोपनीयता', 'எளிய பதிவுகள், உறுதியான தனியுரிமை'],
  // welcome
  heroTitle: ['Your lab report, in plain words', 'आपकी लैब रिपोर्ट, आसान शब्दों में', 'உங்கள் ஆய்வக அறிக்கை, எளிய சொற்களில்'],
  heroWhy: ['Take a photo. Vitalis sorts the results into three groups and tells you what to do next. Everything stays on your phone.', 'फ़ोटो लें। विटालिस नतीजों को तीन हिस्सों में बाँटता है और बताता है कि आगे क्या करें। सब कुछ आपके फ़ोन पर ही रहता है।', 'புகைப்படம் எடுங்கள். விட்டாலிஸ் முடிவுகளை மூன்று குழுக்களாகப் பிரித்து, அடுத்து என்ன செய்வது என்று சொல்லும். எல்லாம் உங்கள் போனிலேயே இருக்கும்.'],
  begin: ['Start with my family', 'अपने परिवार से शुरू करें', 'என் குடும்பத்துடன் தொடங்கு'],
  tryTitle: ['Move the number, watch the answer change', 'नंबर बदलें, जवाब बदलता देखें', 'எண்ணை நகர்த்துங்கள், பதில் மாறுவதைப் பாருங்கள்'],
  tryWhy: ['These are the same rules the app uses. This example is for an adult woman.', 'ऐप यही नियम इस्तेमाल करता है। यह उदाहरण एक वयस्क महिला का है।', 'செயலி பயன்படுத்தும் அதே விதிகள். இந்த எடுத்துக்காட்டு வயது வந்த பெண்ணுக்கானது.'],
  stepsTitle: ['From paper to answer', 'कागज़ से जवाब तक', 'காகிதத்திலிருந்து பதில் வரை'],
  s1: ['Take a photo', 'फ़ोटो लें', 'புகைப்படம் எடுங்கள்'], s1why: ['A PDF or pasted text works too. It is read on your phone and never uploaded.', 'PDF या चिपकाया हुआ टेक्स्ट भी चलेगा। यह फ़ोन पर ही पढ़ा जाता है, कहीं अपलोड नहीं होता।', 'PDF அல்லது ஒட்டிய உரையும் போதும். இது உங்கள் போனிலேயே படிக்கப்படும், பதிவேற்றப்படாது.'],
  s2why: ['You compare them with the paper before anything is saved.', 'सेव करने से पहले आप उन्हें कागज़ से मिलाते हैं।', 'சேமிக்கும் முன் காகிதத்துடன் ஒப்பிடுகிறீர்கள்.'],
  s3: ['See three groups', 'तीन हिस्से देखें', 'மூன்று குழுக்களைப் பாருங்கள்'], s3why: ['Maintain, improve or act now, each with a next step.', 'बनाए रखें, सुधारें या तुरंत ध्यान दें, हर एक के साथ अगला कदम।', 'தொடருங்கள், மேம்படுத்துங்கள், உடனே கவனியுங்கள்: ஒவ்வொன்றுக்கும் அடுத்த படி.'],
  bodyTitle: ['See where it matters', 'देखें असर कहाँ है', 'எங்கே என்று பாருங்கள்'], bodyShow: ['Each result lights up the part of the body it belongs to.', 'हर नतीजा शरीर के उसी अंग को रोशन करता है।', 'ஒவ்வொரு முடிவும் அதற்குரிய உடல் பகுதியை ஒளிரச் செய்யும்.'],
  medTitle: ['Ask before you take it', 'लेने से पहले पूछें', 'எடுக்கும் முன் கேளுங்கள்'], medShow: ['Raghav is 72, takes clopidogrel and is allergic to penicillin. Tap a medicine to check it for him.', 'राघव 72 साल के हैं, क्लोपिडोग्रेल लेते हैं और उन्हें पेनिसिलिन से एलर्जी है। उनके लिए जाँचने को दवा छुएँ।', 'ராகவ் வயது 72, க்ளோபிடோக்ரெல் எடுக்கிறார், பெனிசிலின் ஒவ்வாமை உண்டு. அவருக்காகச் சரிபார்க்க ஒரு மருந்தைத் தொடுங்கள்.'],
  moreTitle: ['For everyone at home', 'घर के हर सदस्य के लिए', 'வீட்டில் உள்ள அனைவருக்கும்'],
  moreVax: ['A baby’s schedule, with what is due now.', 'शिशु का टीका कार्यक्रम, और अभी कौन सा बाकी है।', 'குழந்தையின் அட்டவணை, இப்போது போட வேண்டியவை.'],
  moreSos: ['A card anyone can scan, with no internet.', 'ऐसा कार्ड जिसे कोई भी बिना इंटरनेट स्कैन कर सके।', 'இணையம் இல்லாமலே யாரும் ஸ்கேன் செய்யக்கூடிய அட்டை.'],
  moreDoctor: ['One person’s records only, and it locks by itself.', 'केवल एक व्यक्ति के रिकॉर्ड, और यह अपने आप बंद हो जाता है।', 'ஒருவரின் பதிவுகள் மட்டும், தானாகவே பூட்டிக்கொள்ளும்.'],
  morePrivate: ['Locked with your passphrase', 'आपके पासफ़्रेज़ से बंद', 'உங்கள் கடவுச்சொற்றொடரால் பூட்டப்பட்டது'], morePrivateWhy: ['No account and no server. Even we cannot open it.', 'न खाता, न सर्वर। हम भी इसे नहीं खोल सकते।', 'கணக்கும் இல்லை, சர்வரும் இல்லை. எங்களாலும் திறக்க முடியாது.'],
  // lock
  createTitle: ['Choose a passphrase', 'एक पासफ़्रेज़ चुनें', 'கடவுச்சொற்றொடரைத் தேர்ந்தெடுங்கள்'],
  createWhy: ['It locks your family’s records on this device. Nobody can recover it for you, so write it down somewhere safe.', 'यह आपके परिवार के रिकॉर्ड इसी फ़ोन पर बंद रखता है। इसे कोई वापस नहीं दिला सकता, इसलिए सुरक्षित जगह लिख लें।', 'இது உங்கள் குடும்பப் பதிவுகளை இந்தக் கருவியிலேயே பூட்டும். இதை யாராலும் மீட்டுத் தர முடியாது; பத்திரமாக எழுதி வையுங்கள்.'],
  pass: ['Passphrase (8 or more characters)', 'पासफ़्रेज़ (8 या ज़्यादा अक्षर)', 'கடவுச்சொற்றொடர் (8+ எழுத்துகள்)'],
  pass2: ['Type it again', 'दोबारा लिखें', 'மீண்டும் எழுதுங்கள்'],
  passShort: ['Use at least 8 characters.', 'कम से कम 8 अक्षर लिखें।', 'குறைந்தது 8 எழுத்துகள் தேவை.'],
  passDiffer: ['The two do not match.', 'दोनों मेल नहीं खाते।', 'இரண்டும் பொருந்தவில்லை.'],
  start: ['Create my vault', 'मेरी तिजोरी बनाएँ', 'என் பெட்டகத்தை உருவாக்கு'],
  demo: ['Try it with a sample family', 'नमूना परिवार के साथ देखें', 'மாதிரிக் குடும்பத்துடன் பார்க்க'],
  demoPass: ['Its passphrase is: sample family', 'इसका पासफ़्रेज़: sample family', 'இதன் கடவுச்சொற்றொடர்: sample family'],
  unlockTitle: ['Welcome back', 'फिर से स्वागत है', 'மீண்டும் வரவேற்கிறோம்'],
  unlock: ['Unlock', 'खोलें', 'திற'],
  unlockBio: ['Use fingerprint or face', 'उँगली या चेहरे से खोलें', 'கைரேகை அல்லது முகத்தால் திற'],
  wrong: ['That did not open it. Check the passphrase and try again.', 'नहीं खुला। पासफ़्रेज़ जाँचकर फिर कोशिश करें।', 'திறக்கவில்லை. சரிபார்த்து மீண்டும் முயலுங்கள்.'],
  bioFail: ['That did not work. Use your passphrase.', 'काम नहीं किया। पासफ़्रेज़ से खोलें।', 'வேலை செய்யவில்லை. கடவுச்சொற்றொடரைப் பயன்படுத்துங்கள்.'],
  restore: ['Restore a backup', 'बैकअप वापस लाएँ', 'காப்புப் பிரதியை மீட்டெடு'],
  restoreHint: ['Choose the file, then type the passphrase it was made with.', 'फ़ाइल चुनें, फिर उसी समय का पासफ़्रेज़ लिखें।', 'கோப்பைத் தேர்ந்து, அதை உருவாக்கிய கடவுச்சொற்றொடரை எழுதுங்கள்.'],
  restoreBad: ['This file and passphrase do not go together. Nothing was changed.', 'यह फ़ाइल और पासफ़्रेज़ मेल नहीं खाते। कुछ नहीं बदला।', 'கோப்பும் கடவுச்சொற்றொடரும் பொருந்தவில்லை. எதுவும் மாறவில்லை.'],
  forgot: ['Forgot it? Erase and start again', 'भूल गए? सब मिटाकर फिर शुरू करें', 'மறந்துவிட்டதா? அழித்து மீண்டும் தொடங்கு'],
  eraseSure: ['This deletes every record on this device forever.', 'इससे इस फ़ोन के सारे रिकॉर्ड हमेशा के लिए मिट जाएँगे।', 'இந்தக் கருவியில் உள்ள எல்லாப் பதிவுகளும் நிரந்தரமாக அழியும்.'],
  eraseYes: ['Erase everything', 'सब मिटाएँ', 'அனைத்தையும் அழி'],
  noStore: ['This browser cannot keep data after you close the page.', 'यह ब्राउज़र पेज बंद होने पर डेटा नहीं रख सकता।', 'பக்கத்தை மூடியபின் இந்த உலாவி தரவை வைத்திருக்காது.'],
  saveFail: ['Could not save. Your last change may be lost. Free some space and try again.', 'सेव नहीं हुआ। पिछला बदलाव खो सकता है। जगह खाली कर फिर कोशिश करें।', 'சேமிக்க முடியவில்லை. கடைசி மாற்றம் இழக்கலாம். இடம் காலி செய்து மீண்டும் முயலுங்கள்.'],
  // nav
  home: ['Today', 'आज', 'இன்று'], reports: ['Reports', 'रिपोर्ट', 'அறிக்கைகள்'], body: ['Body', 'शरीर', 'உடல்'],
  meds: ['Medicines', 'दवाएँ', 'மருந்துகள்'], sos: ['Emergency', 'आपातकाल', 'அவசரம்'], settings: ['Settings', 'सेटिंग्स', 'அமைப்புகள்'],
  back: ['Back', 'वापस', 'பின்செல்'], save: ['Save', 'सेव करें', 'சேமி'], cancel: ['Cancel', 'रद्द करें', 'ரத்து'], remove: ['Delete', 'हटाएँ', 'நீக்கு'], edit: ['Edit', 'बदलें', 'திருத்து'],
  sureDelete: ['Delete this for good?', 'इसे हमेशा के लिए हटाएँ?', 'நிரந்தரமாக நீக்கவா?'],
  language: ['Language', 'भाषा', 'மொழி'],
  disclaimer: ['Vitalis explains reports. It does not diagnose, and its medical content is not yet reviewed by a doctor. Never start or stop a medicine because of this app. In an emergency call 112.',
    'विटालिस रिपोर्ट समझाता है, बीमारी नहीं बताता; इसकी जानकारी अभी डॉक्टर ने नहीं जाँची है। इस ऐप के आधार पर दवा शुरू या बंद न करें। आपात स्थिति में 112 पर कॉल करें।',
    'விட்டாலிஸ் அறிக்கைகளை விளக்கும்; நோயைக் கண்டறியாது. இதன் தகவலை மருத்துவர் இன்னும் சரிபார்க்கவில்லை. இதை வைத்து மருந்தைத் தொடங்கவோ நிறுத்தவோ வேண்டாம். அவசரத்தில் 112 அழையுங்கள்.'],
  // home
  noReport: ['No report yet', 'अभी कोई रिपोर्ट नहीं', 'இன்னும் அறிக்கை இல்லை'],
  noReportWhy: ['Add a lab report and Vitalis will sort it into three simple groups.', 'लैब रिपोर्ट जोड़ें, विटालिस उसे तीन आसान हिस्सों में बाँटेगा।', 'ஆய்வக அறிக்கையைச் சேருங்கள்; மூன்று எளிய பிரிவுகளாகப் பிரிக்கும்.'],
  allGood: ['Everything measured looks fine', 'जाँची गई हर चीज़ ठीक है', 'அளவிட்ட அனைத்தும் நன்றாக உள்ளன'],
  someWork: ['Some things need work', 'कुछ चीज़ों पर ध्यान चाहिए', 'சிலவற்றில் கவனம் தேவை'],
  seeDoctor: ['Talk to a doctor today', 'आज ही डॉक्टर से बात करें', 'இன்றே மருத்துவரிடம் பேசுங்கள்'],
  dosesToday: ['Medicines today', 'आज की दवाएँ', 'இன்றைய மருந்துகள்'], noDoses: ['No medicines to take today.', 'आज कोई दवा नहीं।', 'இன்று மருந்து இல்லை.'],
  taken: ['Taken', 'ले ली', 'எடுத்தாயிற்று'], late: ['Late', 'देर हो गई', 'தாமதம்'],
  vaccines: ['Vaccines', 'टीके', 'தடுப்பூசிகள்'], seeAll: ['See all', 'सब देखें', 'அனைத்தும்'],
  allMeds: ['All medicines', 'सभी दवाएँ', 'எல்லா மருந்துகளும்'], allReports: ['Reports and trends', 'रिपोर्ट और बदलाव', 'அறிக்கைகளும் மாற்றங்களும்'], yourResults: ['What your results say', 'आपके नतीजे क्या कहते हैं', 'உங்கள் முடிவுகள் சொல்வது'],
  // people
  people: ['Family', 'परिवार', 'குடும்பம்'], addPerson: ['Add a person', 'व्यक्ति जोड़ें', 'நபரைச் சேர்'], firstPerson: ['Who is this for?', 'यह किसके लिए है?', 'இது யாருக்காக?'],
  name: ['Name', 'नाम', 'பெயர்'], dob: ['Date of birth', 'जन्म तिथि', 'பிறந்த தேதி'], sex: ['Sex', 'लिंग', 'பாலினம்'], female: ['Female', 'महिला', 'பெண்'], male: ['Male', 'पुरुष', 'ஆண்'],
  sexWhy: ['Healthy ranges differ by sex.', 'स्वस्थ सीमा लिंग के अनुसार बदलती है।', 'ஆரோக்கிய வரம்பு பாலினத்தைப் பொறுத்து மாறும்.'],
  blood: ['Blood group', 'ब्लड ग्रुप', 'ரத்த வகை'], unknown: ['Not known', 'पता नहीं', 'தெரியாது'],
  allergies: ['Allergies', 'एलर्जी', 'ஒவ்வாமை'], conditions: ['Health conditions', 'बीमारियाँ', 'நோய்கள்'], other: ['Anything else', 'कुछ और', 'வேறு ஏதேனும்'],
  contact: ['Emergency contact', 'आपातकालीन संपर्क', 'அவசரத் தொடர்பு'], phone: ['Phone', 'फ़ोन', 'தொலைபேசி'],
  abha: ['ABHA number (14 digits, optional)', 'ABHA नंबर (14 अंक, वैकल्पिक)', 'ABHA எண் (14 இலக்கம், விருப்பம்)'],
  abhaBad: ['An ABHA number has 14 digits.', 'ABHA नंबर में 14 अंक होते हैं।', 'ABHA எண்ணில் 14 இலக்கங்கள் இருக்கும்.'],
  need: ['Fill in the name and a correct date of birth.', 'नाम और सही जन्म तिथि भरें।', 'பெயரும் சரியான பிறந்த தேதியும் நிரப்புங்கள்.'],
  years: ['years', 'साल', 'வயது'], months: ['months', 'महीने', 'மாதம்'],
  // reports
  addReport: ['Add a report', 'रिपोर्ट जोड़ें', 'அறிக்கை சேர்'], choose: ['Photo or PDF', 'फ़ोटो या PDF', 'புகைப்படம் அல்லது PDF'], chooseWhy: ['Read on this device. It is never uploaded.', 'इसी फ़ोन पर पढ़ी जाती है। कहीं नहीं भेजी जाती।', 'இந்தக் கருவியிலேயே படிக்கப்படும். எங்கும் அனுப்பப்படாது.'],
  orPaste: ['Or paste the report text', 'या रिपोर्ट का टेक्स्ट चिपकाएँ', 'அல்லது அறிக்கை உரையை ஒட்டுங்கள்'], read: ['Read this text', 'यह टेक्स्ट पढ़ें', 'இந்த உரையைப் படி'], sample: ['Use a sample report', 'नमूना रिपोर्ट लें', 'மாதிரி அறிக்கை'], byHand: ['Type the numbers myself', 'नंबर खुद लिखें', 'எண்களை நானே எழுதுகிறேன்'],
  reading: ['Reading the file…', 'फ़ाइल पढ़ी जा रही है…', 'கோப்பு படிக்கப்படுகிறது…'], recognising: ['Finding words in the picture. This can take a minute.', 'तस्वीर से शब्द पहचाने जा रहे हैं। एक मिनट लग सकता है।', 'படத்தில் சொற்களைக் கண்டறிகிறது. ஒரு நிமிடம் ஆகலாம்.'],
  retake: ['The photo was not clear enough to read. Lay the page flat in good light, hold the phone still, and try again.', 'फ़ोटो इतनी साफ़ नहीं थी कि पढ़ी जा सके। कागज़ को अच्छी रोशनी में सीधा रखें, फ़ोन स्थिर पकड़ें और फिर से कोशिश करें।', 'படம் படிக்கும் அளவுக்குத் தெளிவாக இல்லை. காகிதத்தை நல்ல வெளிச்சத்தில் தட்டையாக வைத்து, தொலைபேசியை அசையாமல் பிடித்து, மீண்டும் முயலுங்கள்.'],
  readFail: ['This file could not be read. Try a clearer photo, paste the text, or type the numbers.', 'यह फ़ाइल नहीं पढ़ी जा सकी। साफ़ फ़ोटो लें, टेक्स्ट चिपकाएँ या नंबर लिखें।', 'இந்தக் கோப்பைப் படிக்க முடியவில்லை. தெளிவான படம், உரை, அல்லது எண்களை எழுதுங்கள்.'],
  check: ['Check the numbers', 'नंबर जाँचें', 'எண்களைச் சரிபாருங்கள்'], checkWhy: ['Compare each number with your paper. Fix anything that is wrong, and add any test that is missing.', 'हर नंबर को कागज़ से मिलाएँ। गलत हो तो ठीक करें, और जो जाँच छूट गई हो उसे जोड़ें।', 'ஒவ்வொரு எண்ணையும் காகிதத்துடன் ஒப்பிட்டு, தவறைத் திருத்துங்கள். விடுபட்ட பரிசோதனையைச் சேருங்கள்.'],
  noneFound: ['No known test was found. Add the numbers below, or save just the document.', 'कोई जानी-पहचानी जाँच नहीं मिली। नीचे नंबर जोड़ें, या केवल दस्तावेज़ सेव करें।', 'தெரிந்த பரிசோதனை இல்லை. கீழே எண்களைச் சேருங்கள், அல்லது ஆவணத்தை மட்டும் சேமியுங்கள்.'],
  unsure: ['Not sure about this one. Check it carefully.', 'इस पर भरोसा नहीं। ध्यान से जाँचें।', 'இதில் உறுதியில்லை. கவனமாகச் சரிபாருங்கள்.'], from: ['Read from', 'यहाँ से पढ़ा', 'படித்தது'],
  addTest: ['Add a test', 'जाँच जोड़ें', 'பரிசோதனை சேர்'], labRange: ['Range on the paper', 'कागज़ पर लिखी सीमा', 'காகிதத்தில் உள்ள வரம்பு'], low: ['low', 'कम', 'குறை'], high: ['high', 'ज़्यादा', 'அதிகம்'],
  kind: ['Type of document', 'दस्तावेज़ का प्रकार', 'ஆவண வகை'], title: ['Title', 'शीर्षक', 'தலைப்பு'], date: ['Date', 'तारीख', 'தேதி'],
  confirm: ['I compared these numbers with the paper report', 'मैंने ये नंबर कागज़ी रिपोर्ट से मिला लिए हैं', 'இந்த எண்களைக் காகித அறிக்கையுடன் ஒப்பிட்டேன்'],
  badNumber: ['This number is not possible for this test. Check the unit.', 'इस जाँच में यह नंबर संभव नहीं। इकाई जाँचें।', 'இந்தப் பரிசோதனைக்கு இந்த எண் சாத்தியமில்லை. அலகைச் சரிபாருங்கள்.'],
  foundMeds: ['Medicines named in this document', 'इस दस्तावेज़ में लिखी दवाएँ', 'இந்த ஆவணத்தில் உள்ள மருந்துகள்'], foundMedsWhy: ['After saving, add each one in Medicines to check it.', 'सेव करने के बाद हर दवा को "दवाएँ" में जोड़कर जाँचें।', 'சேமித்தபின் ஒவ்வொன்றையும் "மருந்துகள்" பகுதியில் சேர்த்துச் சரிபாருங்கள்.'],
  openFile: ['Open the original', 'मूल फ़ाइल खोलें', 'மூலக் கோப்பைத் திற'], latest: ['Latest', 'नवीनतम', 'சமீபத்தியவை'], byReport: ['By date', 'तारीख से', 'தேதி வாரியாக'], trends: ['Over time', 'समय के साथ', 'காலப்போக்கில்'],
  evenWell: ['Go even if you feel well.', 'ठीक लगने पर भी जाएँ।', 'நன்றாக உணர்ந்தாலும் செல்லுங்கள்.'], light: ['Light screen', 'हल्की स्क्रीन', 'வெளிர் திரை'],
  fine: ['In the healthy range. Keep doing what you do.', 'स्वस्थ सीमा में है। ऐसे ही जारी रखें।', 'ஆரோக்கிய வரம்பில் உள்ளது. இப்படியே தொடருங்கள்.'],
  callNow: ['This needs a doctor today, even if you feel well.', 'ठीक लगने पर भी आज ही डॉक्टर को दिखाएँ।', 'நன்றாக உணர்ந்தாலும் இன்றே மருத்துவரைப் பாருங்கள்.'],
  noTier: ['Vitalis cannot judge this for a child or in pregnancy without the range printed on the report. Ask your doctor.', 'बच्चे या गर्भावस्था में रिपोर्ट पर छपी सीमा के बिना विटालिस यह नहीं बता सकता। डॉक्टर से पूछें।', 'குழந்தை அல்லது கர்ப்ப காலத்தில் அறிக்கையில் அச்சிட்ட வரம்பு இன்றி கூற முடியாது. மருத்துவரிடம் கேளுங்கள்.'],
  healthy: ['Healthy', 'स्वस्थ', 'ஆரோக்கியம்'], oneReading: ['Add one more report to see the change.', 'बदलाव देखने के लिए एक और रिपोर्ट जोड़ें।', 'மாற்றத்தைக் காண இன்னொரு அறிக்கை சேருங்கள்.'],
  // body
  bodyWhy: ['Touch a part to see what it means.', 'मतलब जानने के लिए अंग छुएँ।', 'பொருள் அறிய ஒரு பகுதியைத் தொடுங்கள்.'], notTested: ['Not tested', 'जाँच नहीं हुई', 'பரிசோதிக்கவில்லை'],
  // meds
  addMed: ['Add a medicine', 'दवा जोड़ें', 'மருந்து சேர்'], medName: ['Medicine name', 'दवा का नाम', 'மருந்தின் பெயர்'], dose: ['Dose on the prescription', 'पर्ची पर लिखी मात्रा', 'சீட்டில் உள்ள அளவு'], food: ['Food', 'खाना', 'உணவு'], times: ['Times', 'समय', 'நேரங்கள்'], addTime: ['Add a time', 'समय जोड़ें', 'நேரம் சேர்'],
  startDay: ['Start', 'शुरू', 'தொடக்கம்'], endDay: ['Last day (blank = ongoing)', 'आखिरी दिन (खाली = जारी)', 'கடைசி நாள் (காலி = தொடரும்)'], ongoing: ['ongoing', 'जारी', 'தொடரும்'], until: ['until', 'तक', 'வரை'],
  noMeds: ['No medicines added yet.', 'अभी कोई दवा नहीं जोड़ी गई।', 'இன்னும் மருந்து சேர்க்கப்படவில்லை.'], finished: ['Finished', 'पूरी हुई', 'முடிந்தவை'],
  stop: ['Do not take without asking your doctor', 'डॉक्टर से पूछे बिना न लें', 'மருத்துவரிடம் கேட்காமல் எடுக்காதீர்கள்'], stopCurrent: ['Call your doctor about this today. Do not stop on your own.', 'आज ही डॉक्टर से इस बारे में पूछें। खुद बंद न करें।', 'இன்றே மருத்துவரிடம் கேளுங்கள். நீங்களே நிறுத்தாதீர்கள்.'], about: ['About this medicine', 'इस दवा के बारे में', 'இந்த மருந்து பற்றி'], care: ['Take care', 'सावधान रहें', 'கவனம்'], clear: ['No problem found in our list', 'हमारी सूची में कोई समस्या नहीं मिली', 'எங்கள் பட்டியலில் பிரச்சனை இல்லை'],
  clearWhy: ['The list is short. Your pharmacist can check more.', 'सूची छोटी है। फ़ार्मासिस्ट और जाँच सकते हैं।', 'பட்டியல் சிறியது. மருந்தாளர் மேலும் சரிபார்க்கலாம்.'],
  unknownMed: ['Vitalis does not know this medicine, so it was NOT checked. Ask your pharmacist.', 'विटालिस इस दवा को नहीं जानता, इसलिए यह जाँची नहीं गई। फ़ार्मासिस्ट से पूछें।', 'விட்டாலிஸுக்கு இந்த மருந்து தெரியாது; சரிபார்க்கப்படவில்லை. மருந்தாளரிடம் கேளுங்கள்.'],
  doctorKnows: ['My doctor knows about this warning and told me to take it', 'डॉक्टर को यह चेतावनी पता है और उन्होंने लेने को कहा है', 'மருத்துவருக்கு இந்த எச்சரிக்கை தெரியும்; எடுக்கச் சொன்னார்'], withMed: ['with', 'के साथ', 'உடன்'],
  forWhat: ['What it is for', 'किसलिए है', 'எதற்காக'], effects: ['What it may do to you', 'क्या असर हो सकता है', 'என்ன விளைவு'], ifMissed: ['If you miss a dose', 'खुराक छूट जाए तो', 'வேளை தவறினால்'], ifSkipped: ['If you keep missing it', 'बार-बार छूटे तो', 'தொடர்ந்து தவறினால்'], afterIt: ['What to do after', 'इसके बाद क्या करें', 'பிறகு என்ன செய்வது'],
  lookup: ['Look up a medicine', 'दवा के बारे में जानें', 'மருந்து பற்றி அறிய'], checkedFor: ['Checked for', 'किसके लिए जाँचा', 'யாருக்காகச் சரிபார்த்தது'], calendar: ['Add alarms to my calendar', 'कैलेंडर में अलार्म जोड़ें', 'நாட்காட்டியில் அலாரம் சேர்'], calendarWhy: ['Rings even when Vitalis is closed. No medicine names are written in it.', 'विटालिस बंद होने पर भी बजेगा। इसमें दवा का नाम नहीं लिखा जाता।', 'விட்டாலிஸ் மூடியிருந்தாலும் ஒலிக்கும். மருந்துப் பெயர் எழுதப்படாது.'], medTime: ['Medicine time - open Vitalis', 'दवा का समय - विटालिस खोलें', 'மருந்து நேரம் - விட்டாலிஸ் திற'],
  // vaccines
  vaxWhy: ['Free at government centres under the National Immunization Schedule.', 'राष्ट्रीय टीकाकरण कार्यक्रम के तहत सरकारी केंद्रों पर मुफ़्त।', 'தேசிய தடுப்பூசி அட்டவணைப்படி அரசு மையங்களில் இலவசம்.'], given: ['Given on', 'कब लगा', 'போட்ட நாள்'], markGiven: ['Mark as given', 'लग गया', 'போட்டாயிற்று'], undo: ['Undo', 'वापस लें', 'மீட்டமை'],
  overdue: ['Date passed. Ask the health centre.', 'तारीख निकल गई। स्वास्थ्य केंद्र से पूछें।', 'தேதி கடந்தது. சுகாதார மையத்தில் கேளுங்கள்.'], dueNow: ['Due now', 'अभी लगवाएँ', 'இப்போது போட வேண்டும்'], later: ['Later', 'बाद में', 'பிறகு'], endemic: ['Only in some districts', 'केवल कुछ ज़िलों में', 'சில மாவட்டங்களில் மட்டும்'], campaign: ['National campaign for 14-year-old girls', '14 साल की लड़कियों के लिए राष्ट्रीय अभियान', '14 வயது சிறுமிகளுக்கான தேசிய முகாம்'], vaxLeft: ['due or passed', 'बाकी', 'நிலுவை'],
  // emergency
  sosWhy: ['Anyone who scans this sees the details below, with no internet. Carry it in your wallet.', 'इसे स्कैन करने वाला नीचे की जानकारी बिना इंटरनेट देख सकता है। बटुए में रखें।', 'இதை ஸ்கேன் செய்பவர் இணையம் இன்றி கீழுள்ளதைக் காண்பார். பணப்பையில் வையுங்கள்.'], print: ['Print the card', 'कार्ड प्रिंट करें', 'அட்டையை அச்சிடு'], call112: ['Call 112', '112 पर कॉल करें', '112 அழை'], fixCard: ['Edit these details', 'जानकारी बदलें', 'விவரங்களைத் திருத்து'],
  medicines: ['Current medicines', 'चालू दवाएँ', 'தற்போதைய மருந்துகள்'],
  // settings
  lock: ['Lock now', 'अभी बंद करें', 'இப்போது பூட்டு'], bioOn: ['Unlock with fingerprint or face', 'उँगली या चेहरे से खोलना', 'கைரேகை / முகத்தால் திறத்தல்'], bioNo: ['This device cannot unlock the vault that way.', 'यह फ़ोन इस तरह तिजोरी नहीं खोल सकता।', 'இந்தக் கருவியால் அவ்வாறு திறக்க முடியாது.'], on: ['Turn on', 'चालू करें', 'இயக்கு'], off: ['Turn off', 'बंद करें', 'நிறுத்து'],
  backup: ['Save a backup', 'बैकअप सेव करें', 'காப்புப் பிரதி சேமி'], backupWhy: ['Records live only on this device. If it is lost, only a backup brings them back. The file is encrypted.', 'रिकॉर्ड केवल इसी फ़ोन पर हैं। फ़ोन खोने पर केवल बैकअप से वापस आएँगे। फ़ाइल एन्क्रिप्टेड है।', 'பதிவுகள் இந்தக் கருவியில் மட்டுமே. தொலைந்தால் காப்புப் பிரதி மட்டுமே மீட்கும். கோப்பு குறியாக்கப்பட்டது.'],
  doctor: ['Show a doctor', 'डॉक्टर को दिखाएँ', 'மருத்துவரிடம் காட்டு'], doctorWhy: ['Hand over the phone with only this person’s records open. It locks by itself when the time ends.', 'केवल इसी व्यक्ति के रिकॉर्ड खोलकर फ़ोन दें। समय पूरा होते ही खुद बंद हो जाएगा।', 'இவரின் பதிவுகளை மட்டும் திறந்து கருவியைக் கொடுங்கள். நேரம் முடிந்ததும் தானே பூட்டும்.'], minutes: ['min', 'मिनट', 'நிமிடம்'], doctorView: ['Doctor view', 'डॉक्टर दृश्य', 'மருத்துவர் பார்வை'], locksIn: ['Locks in', 'बंद होगा', 'பூட்டும் நேரம்'], endNow: ['End and lock', 'समाप्त करें और बंद करें', 'முடித்துப் பூட்டு'],
  privacy: ['Nothing leaves this device. There is no account, no tracking and no server.', 'इस फ़ोन से कुछ बाहर नहीं जाता। न खाता, न ट्रैकिंग, न सर्वर।', 'எதுவும் இந்தக் கருவியை விட்டு வெளியேறாது. கணக்கு, கண்காணிப்பு, சர்வர் இல்லை.'], big: ['Larger text', 'बड़े अक्षर', 'பெரிய எழுத்து'], previewNote: ['Printing, backups, calendar alarms and photo reading work in the installed app, not on this demo page.', 'प्रिंट, बैकअप, कैलेंडर अलार्म और फ़ोटो पढ़ना इंस्टॉल किए ऐप में चलते हैं, इस डेमो पेज पर नहीं।', 'அச்சு, காப்புப் பிரதி, அலாரம், புகைப்பட வாசிப்பு நிறுவிய செயலியில் இயங்கும்; இந்த மாதிரிப் பக்கத்தில் அல்ல.'],
} satisfies Record<string, L>;
export type Key = keyof typeof UI;

export const TIER: Record<Tier, L> = { ok: ['Maintain', 'बनाए रखें', 'தொடருங்கள்'], improve: ['Improve', 'सुधारें', 'மேம்படுத்துங்கள்'], urgent: ['Act now', 'तुरंत ध्यान दें', 'உடனே கவனியுங்கள்'] };
export const REGION: Record<Region, L> = {
  brain: ['Brain and nerves', 'दिमाग और नसें', 'மூளை, நரம்பு'], thyroid: ['Thyroid', 'थायरॉइड', 'தைராய்டு'], lungs: ['Lungs', 'फेफड़े', 'நுரையீரல்'], heart: ['Heart', 'दिल', 'இதயம்'], liver: ['Liver', 'लिवर', 'கல்லீரல்'],
  pancreas: ['Pancreas (sugar)', 'अग्न्याशय (शुगर)', 'கணையம் (சர்க்கரை)'], kidneys: ['Kidneys', 'गुर्दे', 'சிறுநீரகம்'], blood: ['Blood', 'खून', 'ரத்தம்'], bones: ['Bones and joints', 'हड्डियाँ और जोड़', 'எலும்பு, மூட்டு'] };
export const FOOD: Record<Food, L> = { before: ['Before food', 'खाने से पहले', 'உணவுக்கு முன்'], after: ['After food', 'खाने के बाद', 'உணவுக்குப் பின்'], any: ['With or without food', 'खाने के साथ या बिना', 'உணவுடன் / இன்றி'] };
export const KIND = { lab: ['Lab report', 'लैब रिपोर्ट', 'ஆய்வக அறிக்கை'], prescription: ['Prescription', 'पर्ची', 'மருந்துச் சீட்டு'], other: ['Other document', 'अन्य दस्तावेज़', 'வேறு ஆவணம்'] } satisfies Record<string, L>;
export const ALLERGY: Record<Allergy, L> = { penicillin: ['Penicillin', 'पेनिसिलिन', 'பெனிசிலின்'], nsaid: ['Aspirin or ibuprofen', 'एस्पिरिन या आइबुप्रोफेन', 'ஆஸ்பிரின் / இபுபுரூஃபன்'], macrolide: ['Azithromycin type', 'एज़िथ्रोमाइसिन जैसी', 'அசித்ரோமைசின் வகை'], sulfa: ['Sulfa drugs', 'सल्फा दवाएँ', 'சல்ஃபா மருந்துகள்'] };
export const CONDITION: Record<Condition, L> = { diabetes: ['Diabetes', 'मधुमेह', 'நீரிழிவு'], hypertension: ['High blood pressure', 'हाई ब्लड प्रेशर', 'உயர் ரத்த அழுத்தம்'], heart: ['Heart disease', 'दिल की बीमारी', 'இதய நோய்'], heartFailure: ['Heart failure', 'हार्ट फ़ेलियर', 'இதயச் செயலிழப்பு'], stroke: ['Past stroke', 'पहले लकवा', 'முன்பு பக்கவாதம்'], kidney: ['Kidney disease', 'गुर्दे की बीमारी', 'சிறுநீரக நோய்'], liver: ['Liver disease', 'लिवर की बीमारी', 'கல்லீரல் நோய்'], ulcer: ['Stomach ulcer', 'पेट का अल्सर', 'வயிற்றுப் புண்'], asthma: ['Asthma', 'दमा', 'ஆஸ்துமா'], pregnant: ['Pregnant', 'गर्भवती', 'கர்ப்பம்'] };
