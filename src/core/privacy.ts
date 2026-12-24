import type { L } from './types';

/** The privacy page. Every line describes what the code does today; change both together. */
export const PRIVACY: { h: L; p: L[] }[] = [
  { h: ['What is kept', 'क्या रखा जाता है', 'எவை வைக்கப்படுகின்றன'], p: [
    ['What you add: names, dates of birth, blood groups, allergies, illnesses, contacts, test results, report photos, medicines, doses you ticked and vaccines.', 'जो आप जोड़ते हैं: नाम, जन्म तिथि, ब्लड ग्रुप, एलर्जी, बीमारियाँ, संपर्क, जाँच के नतीजे, रिपोर्ट की फ़ोटो, दवाएँ, ली गई ख़ुराक और टीके।', 'நீங்கள் சேர்ப்பவை: பெயர், பிறந்த தேதி, ரத்த வகை, ஒவ்வாமை, நோய்கள், தொடர்புகள், பரிசோதனை முடிவுகள், அறிக்கைப் படங்கள், மருந்துகள், எடுத்த வேளைகள், தடுப்பூசிகள்.'],
  ] },
  { h: ['Where it is kept', 'कहाँ रखा जाता है', 'எங்கே வைக்கப்படுகின்றன'], p: [
    ['Only in this browser on this device, encrypted. Your passphrase opens it and is never stored.', 'केवल इसी डिवाइस के इसी ब्राउज़र में, एन्क्रिप्ट करके। आपका पासफ़्रेज़ इसे खोलता है और कहीं सेव नहीं होता।', 'இந்தக் கருவியின் இந்த உலாவியில் மட்டும், குறியாக்கம் செய்து. உங்கள் கடவுச்சொற்றொடர் அதைத் திறக்கும்; அது எங்கும் சேமிக்கப்படாது.'],
    ['A few settings stay outside the lock: language, text size, colours, the date of your last backup and, if you turn reminders on, the clock times of doses. None of them names a person or a medicine.', 'कुछ सेटिंग लॉक के बाहर रहती हैं: भाषा, अक्षर का आकार, रंग, पिछले बैकअप की तारीख़ और, याद दिलाना चालू हो तो, दवा के समय। इनमें किसी व्यक्ति या दवा का नाम नहीं होता।', 'சில அமைப்புகள் பூட்டுக்கு வெளியே இருக்கும்: மொழி, எழுத்து அளவு, நிறம், கடைசி காப்புப் பிரதி தேதி, நினைவூட்டல் இருந்தால் மருந்து நேரங்கள். இவற்றில் நபர் பெயரோ மருந்துப் பெயரோ இல்லை.'],
  ] },
  { h: ['Who can see it', 'कौन देख सकता है', 'யார் பார்க்கலாம்'], p: [
    ['Anyone who knows your passphrase, or picks up this device while Vitalis is unlocked. We cannot see your records, and we cannot reset your passphrase.', 'जिसे आपका पासफ़्रेज़ पता हो, या जो विटालिस खुला होने पर यह डिवाइस उठा ले। हम आपके रिकॉर्ड नहीं देख सकते और पासफ़्रेज़ रीसेट नहीं कर सकते।', 'உங்கள் கடவுச்சொற்றொடர் தெரிந்தவர், அல்லது விட்டாலிஸ் திறந்திருக்கும்போது இந்தக் கருவியை எடுப்பவர். உங்கள் பதிவுகளை நாங்கள் பார்க்க முடியாது; கடவுச்சொற்றொடரை மீட்டமைக்கவும் முடியாது.'],
  ] },
  { h: ['What uses the internet', 'इंटरनेट किसमें लगता है', 'இணையம் எதற்குப் பயன்படுகிறது'], p: [
    ['Downloading the app and its updates. The company that hosts the site can see normal visit details, such as your internet address, as with any website. It receives no health records.', 'ऐप और उसके अपडेट डाउनलोड करने में। साइट रखने वाली कंपनी हर वेबसाइट की तरह सामान्य जानकारी देख सकती है, जैसे आपका इंटरनेट पता। उसे कोई स्वास्थ्य रिकॉर्ड नहीं मिलता।', 'செயலியையும் புதுப்பிப்புகளையும் பதிவிறக்க. தளத்தை வைத்திருக்கும் நிறுவனம், எந்த இணையதளத்தையும் போல, உங்கள் இணைய முகவரி போன்ற வழக்கமான விவரங்களைப் பார்க்கலாம். உடல்நலப் பதிவுகள் எதுவும் அதற்குச் செல்லாது.'],
    ['Links to studies and official medicine labels open other websites, which have their own rules. There are no adverts and no tracking.', 'अध्ययनों और दवा के आधिकारिक लेबल के लिंक दूसरी वेबसाइट खोलते हैं, जिनके अपने नियम हैं। यहाँ न विज्ञापन हैं, न ट्रैकिंग।', 'ஆய்வுகள், அதிகாரப்பூர்வ மருந்து விவர இணைப்புகள் வேறு தளங்களைத் திறக்கும்; அவற்றுக்குத் தனி விதிகள் உண்டு. விளம்பரமோ கண்காணிப்போ இல்லை.'],
  ] },
  { h: ['When you share', 'जब आप साझा करें', 'நீங்கள் பகிரும்போது'], p: [
    ['A backup and a file for a relative are encrypted. The emergency card and its QR code are not: anyone who sees them can read them, because a helper must be able to.', 'बैकअप और रिश्तेदार के लिए फ़ाइल एन्क्रिप्टेड होती हैं। इमरजेंसी कार्ड और उसका QR कोड नहीं: जो देखे वह पढ़ सकता है, क्योंकि मदद करने वाले को पढ़ना होता है।', 'காப்புப் பிரதியும் உறவினருக்கான கோப்பும் குறியாக்கப்பட்டவை. அவசர அட்டையும் அதன் QR குறியீடும் அப்படியல்ல: உதவுபவர் படிக்க வேண்டியிருப்பதால், பார்ப்பவர் எவரும் படிக்கலாம்.'],
    ['Calendar alarms and notifications say only that it is medicine time. Add another adult’s records only if they agree.', 'कैलेंडर अलार्म और सूचनाएँ केवल बताती हैं कि दवा का समय है। किसी और वयस्क के रिकॉर्ड उनकी सहमति से ही जोड़ें।', 'நாட்காட்டி அலாரமும் அறிவிப்பும் மருந்து நேரம் என்று மட்டுமே சொல்லும். வேறொரு பெரியவரின் பதிவுகளை அவர் சம்மதித்தால் மட்டுமே சேர்க்கவும்.'],
  ] },
  { h: ['How to delete it', 'कैसे मिटाएँ', 'எப்படி அழிப்பது'], p: [
    ['Remove one medicine or report inside the app. To erase everything, lock Vitalis, choose “Forgot it? Erase and start again” and confirm, or clear this site’s data in the browser. Backups and files you already shared stay where you put them.', 'एक दवा या रिपोर्ट ऐप के अंदर हटाएँ। सब कुछ मिटाने के लिए विटालिस लॉक करें, “भूल गए? सब मिटाकर फिर शुरू करें” चुनें और पुष्टि करें, या ब्राउज़र में इस साइट का डेटा मिटाएँ। बैकअप और भेजी गई फ़ाइलें वहीं रहेंगी जहाँ आपने रखी हैं।', 'ஒரு மருந்தையோ அறிக்கையையோ செயலிக்குள் நீக்கலாம். எல்லாவற்றையும் அழிக்க, விட்டாலிஸைப் பூட்டி, “மறந்துவிட்டதா? அழித்து மீண்டும் தொடங்கு” என்பதைத் தேர்ந்து உறுதிசெய்யவும்; அல்லது உலாவியில் இந்தத் தளத்தின் தரவை அழிக்கவும். காப்புப் பிரதிகளும் பகிர்ந்த கோப்புகளும் வைத்த இடத்திலேயே இருக்கும்.'],
  ] },
  { h: ['What this is not', 'यह क्या नहीं है', 'இது எது அல்ல'], p: [
    ['Vitalis is a student prototype, not a medical service. No lawyer has reviewed this page and no outside expert has tested the encryption.', 'विटालिस छात्रों का प्रोटोटाइप है, चिकित्सा सेवा नहीं। इस पेज को किसी वकील ने नहीं देखा है और एन्क्रिप्शन की जाँच किसी बाहरी विशेषज्ञ ने नहीं की है।', 'விட்டாலிஸ் மாணவர்களின் முன்மாதிரி; மருத்துவச் சேவை அல்ல. இந்தப் பக்கத்தை வழக்கறிஞர் எவரும் பார்க்கவில்லை; குறியாக்கத்தை வெளி வல்லுநர் எவரும் சோதிக்கவில்லை.'],
  ] },
];
