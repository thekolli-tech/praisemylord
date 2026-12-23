// Scalable Prayer Library data schema (separate from UI code).
// New categories and prayers can be appended here or fetched from Supabase.
// All prayers are original devotional prayers — NOT Scripture quotes or guaranteed promises.

export const PRAYER_LANGUAGES = [
  { code: 'en', nativeName: 'English', speechLang: 'en-US' },
  { code: 'te', nativeName: 'తెలుగు', speechLang: 'te-IN' },
  { code: 'kn', nativeName: 'ಕನ್ನಡ', speechLang: 'kn-IN' },
  { code: 'ta', nativeName: 'தமிழ்', speechLang: 'ta-IN' },
  { code: 'ml', nativeName: 'മലയാളം', speechLang: 'ml-IN' },
  { code: 'hi', nativeName: 'हिन्दी', speechLang: 'hi-IN' },
];

export const VOICE_PERSONALITIES = [
  { id: 'peaceful_male', label: 'Peaceful Male', desc: 'Deep, warm and calm', rate: 0.88, pitch: 0.88 },
  { id: 'gentle_female', label: 'Gentle Female', desc: 'Soft and comforting', rate: 0.92, pitch: 1.06 },
  { id: 'traditional', label: 'Traditional', desc: 'Reverent, measured delivery', rate: 0.84, pitch: 0.94 },
  { id: 'expressive', label: 'Expressive', desc: 'Emotionally rich narration', rate: 0.95, pitch: 1.0 },
  { id: 'soft_meditation', label: 'Soft Meditation', desc: 'Slow, peaceful stillness', rate: 0.78, pitch: 0.90 },
];

export const PRAYER_CATEGORIES = [
  { id: 'daily', name: 'General & Daily' },
  { id: 'healing', name: 'Health & Healing' },
  { id: 'financial', name: 'Financial & Debt' },
  { id: 'family', name: 'Family & Relationships' },
  { id: 'protection', name: 'Protection & Peace' },
  { id: 'spiritual', name: 'Spiritual Growth' },
  { id: 'education', name: 'Education & Exams' },
  { id: 'career', name: 'Career & Work' },
  { id: 'motherhood', name: 'Pregnancy & Motherhood' },
  { id: 'recovery', name: 'Addiction Recovery' },
  { id: 'grief', name: 'Grief & Bereavement' },
  { id: 'decisions', name: 'Difficult Decisions' },
  { id: 'unemployment', name: 'Unemployment' },
  { id: 'travel', name: 'Immigration & Travel' },
  { id: 'world', name: 'Community & World Peace' },
];

export const PRAYER_LIBRARY = [
  // General & Daily
  {
    id: 'morning-prayer',
    categoryId: 'daily',
    featured: true,
    title: 'Morning Prayer',
    text: `Gracious Heavenly Father, thank You for the quiet gift of this new morning and for watching over me through the night.

Your mercies are renewed every day, and I pause before the rush begins to acknowledge that my life belongs to You.

Lord, guide my steps today. Guard my heart from impatience, my tongue from careless words, and my mind from anxious thoughts. Give me wisdom for every responsibility, compassion for everyone I meet, and quiet strength for the tasks ahead.

I place this day, my family, and my work into Your faithful hands. May my life reflect Your kindness and grace.

In the name of Jesus Christ, Amen.`,
    translations: {
      te: `కృపామయుడవైన పరలోకపు తండ్రీ, ఈ కొత్త ఉదయపు బహుమతికి మరియు రాత్రంతా నన్ను కాపాడినందుకు నీకు కృతజ్ఞతలు. ఈ రోజు నా అడుగులను నడిపించు, నా హృదయాన్ని శాంతితో నింపు, నా కుటుంబాన్ని దీవించు. నా పనులన్నింటిలో నీ జ్ఞానం మరియు కృప నాకు తోడుగా ఉండుగాక. యేసు క్రీస్తు నామంలో, ఆమేన్.`,
      kn: `ಕರುಣಾಮಯಿಯಾದ ಪರಲೋಕದ ತಂದೆಯೇ, ಈ ಹೊಸ ಬೆಳಗಿನ ಉಡುಗೊರೆಗಾಗಿ ಮತ್ತು ರಾತ್ರಿಯಿಡೀ ನನ್ನನ್ನು ಕಾಪಾಡಿದಕ್ಕಾಗಿ ಧನ್ಯವಾದಗಳು. ಇಂದು ನನ್ನ ಹೆಜ್ಜೆಗಳನ್ನು ನಡೆಸು, ನನ್ನ ಹೃದಯಕ್ಕೆ ಶಾಂತಿಯನ್ನು ಕೊಡು, ನನ್ನ ಕುಟುಂಬವನ್ನು ಆಶೀರ್ವದಿಸು. ಯೇಸು ಕ್ರಿಸ್ತನ ಹೆಸರಿನಲ್ಲಿ, ಆಮೆನ್.`,
      ta: `கிருபையுள்ள பரலோகத் தகப்பனே, இந்தப் புதிய காலைப் பொழுதிற்காகவும் இரவு முழுவதும் என்னைப் பாதுகாத்ததற்காகவும் நன்றி. இன்று என் பாதைகளை வழிநடத்தும், என் குடும்பத்தை ஆசீர்வதியும், அமைதியையும் ஞானத்தையும் தாரும். இயேசு கிறிஸ்துவின் நாமத்தில், ஆமென்.`,
      ml: `കൃപയുള്ള സ്വർഗ്ഗീയ പിതാവേ, ഈ പുതിയ പ്രഭാതത്തിനും രാത്രി മുഴുവൻ എന്നെ കാത്തതിനും നന്ദി. ഇന്ന് എന്റെ ചുവടുകളെ നയിക്കേണമേ, എന്റെ കുടുംബത്തെ അനുഗ്രഹിക്കേണമേ, സമാധാനവും ജ്ഞാനവും നൽകേണമേ. യേശുക്രിസ്തുവിന്റെ നാമത്തിൽ, ആമേൻ.`,
      hi: `दयालु स्वर्गीय पिता, इस नई सुबह के उपहार और रात भर मेरी रक्षा करने के लिए धन्यवाद। आज मेरे कदमों का मार्गदर्शन कर, मेरे हृदय को शांति से भर दे, और मेरे परिवार को आशीष दे। मेरे हर कार्य में तेरी बुद्धि और अनुग्रह मेरे साथ रहे। यीशु मसीह के नाम में, आमीन।`,
    },
  },
  {
    id: 'night-prayer',
    categoryId: 'daily',
    featured: true,
    title: 'Night Prayer',
    text: `Merciful Lord Jesus, as this day comes to a close, I thank You for every moment You walked beside me.

I bring before You the ways I fell short today, asking humbly for Your forgiveness and renewal. I release my worries, unfinished tasks, and unspoken burdens into Your gentle care.

Watch over me and those I love through the quiet hours of the night. Grant restful sleep, steady hearts, and renewed hope for tomorrow.

In Your faithful name I pray, Amen.`,
    translations: {
      te: `దయగల ప్రభువా యేసయ్యా, ఈ రోజు ముగుస్తున్న వేళ నన్ను నడిపించినందుకు నీకు వందనాలు. నా పొరపాట్లను క్షమించి, నా చింతలన్నింటినీ నీ చేతుల్లో ఉంచుకోవడానికి సహాయం చేయి. రాత్రంతా నాకూ నా కుటుంబానికీ ప్రశాంతమైన నిద్రను, రక్షణను అనుగ్రహించు. ఆమేన్.`,
      kn: `ಕರುಣಾಮಯಿ ಪ್ರಭು ಯೇಸುವೇ, ಈ ದಿನ ಮುಗಿಯುವಾಗ ನನ್ನ ಜೊತೆಗೆ ನಡೆದದ್ದಕ್ಕಾಗಿ ಧನ್ಯವಾದಗಳು. ನನ್ನ ತಪ್ಪುಗಳನ್ನು ಕ್ಷಮಿಸು ಮತ್ತು ನನ್ನ ಚಿಂತೆಗಳನ್ನು ನಿನ್ನ ಕೈಯಲ್ಲಿ ಒಪ್ಪಿಸುತ್ತೇನೆ. ನನಗೂ ನನ್ನ ಕುಟುಂಬಕ್ಕೂ ರಾತ್ರಿ ಶಾಂತಿಯುತ ನಿದ್ರೆ ಮತ್ತು ರಕ್ಷಣೆ ನೀಡು. ಆಮೆನ್.`,
      ta: `இரக்கமுள்ள கர்த்தராகிய இயேசுவே, இந்த நாள் முடியும் வேளையில் என்னுடன் நடந்ததற்காக நன்றி. என் குறைகளை மன்னித்து, என் கவலைகளை உம் கரங்களில் ஒப்படைக்கிறேன். எனக்கும் என் குடும்பத்திற்கும் அமைதியான நித்திரையும் பாதுகாப்பும் தாரும். ஆமென்.`,
      ml: `കരുണയുള്ള കർത്താവായ യേശുവേ, ഈ ദിവസം അവസാനിക്കുമ്പോൾ എന്നോടൊപ്പം നടന്നതിന് നന്ദി. എന്റെ കുറവുകൾ ക്ഷമിച്ച്, എന്റെ ആശങ്കകൾ അങ്ങയുടെ കരങ്ങളിൽ സമർപ്പിക്കുന്നു. എനിക്കും എന്റെ കുടുംബത്തിനും സമാധാനപൂർണ്ണമായ ഉറക്കവും സംരക്ഷണവും നൽകേണമേ. ആമേൻ.`,
      hi: `दयालु प्रभु यीशु, इस दिन के समाप्त होने पर मेरे साथ चलने के लिए धन्यवाद। मेरी गलतियों को क्षमा कर, और मेरी सारी चिंताओं को अपने हाथों में ले ले। मुझे और मेरे परिवार को शांत नींद और सुरक्षा दे। आमीन।`,
    },
  },
  {
    id: 'gratitude-prayer',
    categoryId: 'daily',
    title: 'Prayer of Gratitude',
    text: `Loving Father, I pause simply to say thank You.

Thank You for the breath in my lungs, the roof above my head, the people who love me, and the quiet blessings I often overlook. Even in seasons that feel uncertain, Your faithfulness has never left me.

Teach my heart to remain grateful, humble, and generous toward others.

In Jesus' name, Amen.`,
    translations: {
      te: `ప్రేమగల తండ్రీ, నీకు మనస్ఫూర్తిగా కృతజ్ఞతలు చెప్పడానికి నేను ఒక్క క్షణం ఆగుతున్నాను.

నా శ్వాసకూ, నా నివాసానికీ, నన్ను ప్రేమించే వారికీ, నేను తరచుగా మర్చిపోయే చిన్న చిన్న దీవెనలకూ నీకు వందనాలు. అనిశ్చిత సమయాల్లో కూడా నీ విశ్వాస్యత నన్ను విడిచిపెట్టలేదు.

ఎల్లప్పుడూ కృతజ్ఞత, వినయం మరియు దయగల హృదయంతో జీవించడానికి నాకు నేర్పించు.

యేసు నామంలో, ఆమేన్.`,
      kn: `ಪ್ರೀತಿಯ ತಂದೆಯೇ, ನಿಮಗೆ ಧನ್ಯವಾದ ಹೇಳಲು ನಾನು ಒಂದು ಕ್ಷಣ ನಿಲ್ಲುತ್ತೇನೆ. ನನ್ನ ಉಸಿರಿಗೆ, ನನ್ನ ಮನೆಗೆ, ನನ್ನನ್ನು ಪ್ರೀತಿಸುವ ಜನರಿಗೆ ಮತ್ತು ನಾನು ಗಮನಿಸದ ಸಣ್ಣ ಆಶೀರ್ವಾದಗಳಿಗೆ ಧನ್ಯವಾದಗಳು. ನನ್ನ ಹೃದಯವು ಯಾವಾಗಲೂ ಕೃತಜ್ಞತೆ ಮತ್ತು ವಿನಯದಿಂದ ಕೂಡಿರಲಿ. ಯೇಸುವಿನ ಹೆಸರಿನಲ್ಲಿ, ಆಮೆನ್.`,
      ta: `அன்புள்ள தகப்பனே, உமக்கு நன்றி சொல்ல ஒரு நிமிடம் நிற்கிறேன். என் சுவாசத்திற்காகவும், என் வீட்டிற்காகவும், என்னை நேசிப்பவர்களுக்காகவும், நான் கவனிக்கத் தவறும் சிறிய ஆசீர்வாதங்களுக்காகவும் நன்றி. நன்றியுள்ள, தாழ்மையான இதயத்தை எனக்குத் தாரும். இயேசுவின் நாமத்தில், ஆமென்.`,
      ml: `സ്നേഹമുള്ള പിതാവേ, അങ്ങയോട് നന്ദി പറയാൻ ഞാൻ ഒരു നിമിഷം നിൽക്കുന്നു. എന്റെ ശ്വാസത്തിനും വീടിനും എന്നെ സ്നേഹിക്കുന്നവർക്കും ഞാൻ ശ്രദ്ധിക്കാത്ത ചെറിയ അനുഗ്രഹങ്ങൾക്കും നന്ദി. കൃതജ്ഞതയും വിനയവുമുള്ള ഹൃദയം എനിക്ക് നൽകേണമേ. യേശുവിന്റെ നാമത്തിൽ, ആമേൻ.`,
      hi: `प्रेम करने वाले पिता, मैं आपको धन्यवाद देने के लिए एक पल रुकता हूँ। मेरी साँसों, मेरे घर, मुझसे प्रेम करने वाले लोगों और उन अनगिनत छोटी आशीषों के लिए धन्यवाद जिन्हें मैं अक्सर भूल जाता हूँ। मेरा हृदय सदैव कृतज्ञ और विनम्र बना रहे। यीशु के नाम में, आमीन।`,
    },
  },
  {
    id: 'guidance-prayer',
    categoryId: 'daily',
    title: 'Prayer for Guidance',
    text: `Lord of Wisdom, I confess that I do not see the whole road ahead, and I need Your light.

Quiet the competing voices in my mind so I can discern what is good, truthful, and right. Open the doors that align with Your purpose, and give me peace to wait when the path is not yet clear.

Lead me gently, one faithful step at a time.

In Jesus Christ's name, Amen.`,
  },
  {
    id: 'forgiveness-prayer',
    categoryId: 'daily',
    title: 'Prayer for Forgiveness',
    text: `Compassionate God, You know my heart completely—both my desires to do good and the times I stumble.

Please forgive me for the words, thoughts, and actions that have hurt others or turned my heart away from You. Help me also extend genuine forgiveness to those who have wounded me, releasing resentment into Your hands.

Create in me a clean, gentle, and steadfast spirit.

In Jesus' name, Amen.`,
  },
  {
    id: 'new-beginning',
    categoryId: 'daily',
    title: 'Prayer for a New Beginning',
    text: `God of Hope, thank You that my past does not have the final word over my future.

As I step into a new chapter, heal what has been broken, redeem what has been lost, and renew my courage. Help me let go of old regrets and walk forward in humility, integrity, and quiet confidence in You.

In Jesus' name, Amen.`,
  },

  // Health & Healing
  {
    id: 'healing-illness',
    categoryId: 'healing',
    featured: true,
    title: 'Prayer for Healing from Illness',
    text: `Tender and Merciful Father, I lift up this season of sickness before You.

You know the weariness of the body and the concern that weighs on the heart. I ask You to be near with Your comfort and restoring grace. Please guide the doctors, nurses, and caregivers with wisdom and skill as they provide medical care, and grant patience and strength during recovery.

Whether healing comes swiftly or step by step, hold this precious life securely in Your peace.

In the name of Jesus Christ, Amen.`,
    translations: {
      te: `కరుణామయుడవైన తండ్రీ, ఈ అనారోగ్య సమయాన్ని నీ సన్నిధిలో ఉంచుతున్నాను.

శరీర అలసట, హృదయంలోని ఆందోళన నీకు తెలుసు. నీ ఓదార్పుతోను, స్వస్థపరిచే కృపతోను సమీపంగా ఉండు. వైద్యం అందించే వైద్యులకు, నర్సులకు, సంరక్షకులకు జ్ఞానమును, నైపుణ్యమును అనుగ్రహించు; కోలుకునే సమయంలో ఓపికను, బలాన్ని దయచేయి.

స్వస్థత త్వరగా వచ్చినా లేదా అడుగు అడుగునా వచ్చినా, ఈ అమూల్యమైన జీవితాన్ని నీ శాంతిలో భద్రంగా ఉంచు.

యేసు క్రీస్తు నామంలో, ఆమేన్.`,
      kn: `ಕರುಣಾಮಯಿ ತಂದೆಯೇ, ಈ ಅನಾರೋಗ್ಯದ ಸಮಯವನ್ನು ನಿನ್ನ ಸನ್ನಿಧಿಯಲ್ಲಿ ಒಪ್ಪಿಸುತ್ತೇನೆ. ದೇಹದ ಆಯಾಸ ಮತ್ತು ಹೃದಯದ ಚಿಂತೆ ನಿನಗೆ ತಿಳಿದಿದೆ. ವೈದ್ಯರು ಮತ್ತು ದಾದಿಯರಿಗೆ ಜ್ಞಾನವನ್ನು ನೀಡು, ಚೇತರಿಕೆಯ ಸಮಯದಲ್ಲಿ ತಾಳ್ಮೆ ಮತ್ತು ಬಲವನ್ನು ದಯಪಾಲಿಸು. ನಿನ್ನ ಶಾಂತಿಯಲ್ಲಿ ಈ ಜೀವವನ್ನು ಸುರಕ್ಷಿತವಾಗಿಡು. ಯೇಸು ಕ್ರಿಸ್ತನ ಹೆಸರಿನಲ್ಲಿ, ಆಮೆನ್.`,
      ta: `இரக்கமுள்ள தகப்பனே, இந்த நோய் காலத்தை உம்மிடம் ஒப்படைக்கிறேன். உடலின் சோர்வும் உள்ளத்தின் கவலையும் உமக்குத் தெரியும். மருத்துவர்களுக்கும் செவிலியர்களுக்கும் ஞானத்தைத் தாரும், குணமடையும் நேரத்தில் பொறுமையையும் பலத்தையும் அருளும். உமது அமைதியில் இந்த உயிரைப் பாதுகாத்தருளும். இயேசு கிறிஸ்துவின் நாமத்தில், ஆமென்.`,
      ml: `കരുണയുള്ള പിതാവേ, ഈ രോഗകാലത്തെ ഞാൻ അങ്ങയുടെ സന്നിധിയിൽ സമർപ്പിക്കുന്നു. ശരീരത്തിന്റെ ക്ഷീണവും ഹൃദയത്തിന്റെ ആകുലതയും അങ്ങേക്കറിയാം. ഡോക്ടർമാർക്കും നഴ്സുമാർക്കും ജ്ഞാനം നൽകേണമേ, സുഖം പ്രാപിക്കുന്ന സമയത്ത് ക്ഷമയും ശക്തിയും നൽകേണമേ. യേശുക്രിസ്തുവിന്റെ നാമത്തിൽ, ആമേൻ.`,
      hi: `दयालु पिता, मैं बीमारी के इस समय को आपके चरणों में रखता हूँ। शरीर की थकान और मन की चिंता आप जानते हैं। उपचार करने वाले डॉक्टरों और नर्सों को बुद्धि और कुशलता दें, और स्वास्थ्य लाभ के दौरान धैर्य व शक्ति प्रदान करें। इस अमूल्य जीवन को अपनी शांति में सुरक्षित रखें। यीशु मसीह के नाम में, आमीन।`,
    },
  },
  {
    id: 'medical-treatment',
    categoryId: 'healing',
    title: 'Prayer for Medical Treatment',
    text: `Loving Lord, be present in every hospital room, clinic, and quiet waiting area today.

Bless the hands and judgment of every doctor, specialist, and nurse giving treatment. Ease fear during procedures, lessen difficult side effects, and surround the patient and family with calm reassurance and caring support.

In Jesus' name, Amen.`,
    translations: {
      te: `ప్రేమగల ప్రభువా, ఈ రోజు ప్రతి ఆసుపత్రి గదిలో, క్లినిక్‌లో, నిరీక్షణ స్థలంలో నీవు తోడుగా ఉండు.

వైద్యం అందిస్తున్న ప్రతి డాక్టర్, నిపుణుడు మరియు నర్సు చేతులను, నిర్ణయాలను దీవించు. చికిత్స సమయంలో భయాన్ని తొలగించు, కష్టమైన దుష్ప్రభావాలను తగ్గించు, రోగిని మరియు కుటుంబాన్ని నీ ప్రశాంతమైన ఓదార్పుతో, ప్రేమగల సహాయంతో ఆవరించు.

యేసు నామంలో, ఆమేన్.`,
      kn: `ಪ್ರೀತಿಯ ಪ್ರಭುವೇ, ಇಂದು ಪ್ರತಿ ಆಸ್ಪತ್ರೆಯ ಕೋಣೆಯಲ್ಲಿ, ಚಿಕಿತ್ಸಾಲಯದಲ್ಲಿ ಮತ್ತು ನಿರೀಕ್ಷಣಾ ಸ್ಥಳದಲ್ಲಿ ನೀನು ಜೊತೆಗಿರು. ಚಿಕಿತ್ಸೆ ನೀಡುತ್ತಿರುವ ಪ್ರತಿ ವೈದ್ಯರು ಮತ್ತು ದಾದಿಯರ ಕೈಗಳನ್ನು ಹಾಗೂ ನಿರ್ಧಾರಗಳನ್ನು ಆಶೀರ್ವದಿಸು. ಭಯವನ್ನು ದೂರಮಾಡಿ, ರೋಗಿ ಮತ್ತು ಕುಟುಂಬವನ್ನು ಶಾಂತಿ ಮತ್ತು ಕಾಳಜಿಯಿಂದ ಆವರಿಸು. ಯೇಸುವಿನ ಹೆಸರಿನಲ್ಲಿ, ಆಮೆನ್.`,
      ta: `அன்புள்ள கர்த்தாவே, இன்று ஒவ்வொரு மருத்துவமனை அறையிலும் சிகிச்சை நிலையத்திலும் நீர் உடனிரும். சிகிச்சை அளிக்கும் மருத்துவர்கள் மற்றும் செவிலியர்களின் கரங்களையும் முடிவுகளையும் ஆசீர்வதியும். பயத்தைப் போக்கி, நோயாளியையும் குடும்பத்தையும் உமது அமைதியாலும் அன்பான ஆதரவாலும் சூழ்ந்துகொள்ளும். இயேசுவின் நாமத்தில், ஆமென்.`,
      ml: `സ്നേഹമുള്ള കർത്താവേ, ഇന്ന് എല്ലാ ആശുപത്രി മുറികളിലും ക്ലിനിക്കുകളിലും അങ്ങ് സന്നിഹിതനായിരിക്കേണമേ. ചികിത്സ നൽകുന്ന ഓരോ ഡോക്ടറുടെയും നഴ്സിന്റെയും കരങ്ങളെയും തീരുമാനങ്ങളെയും അനുഗ്രഹിക്കേണമേ. ഭയം അകറ്റി, രോഗിയെയും കുടുംബത്തെയും അങ്ങയുടെ സമാധാനത്താൽ വലയം ചെയ്യേണമേ. യേശുവിന്റെ നാമത്തിൽ, ആമേൻ.`,
      hi: `प्रेमी प्रभु, आज हर अस्पताल के कमरे, क्लिनिक और प्रतीक्षा कक्ष में आप उपस्थित रहें। उपचार कर रहे प्रत्येक डॉक्टर, विशेषज्ञ और नर्स के हाथों और निर्णयों को आशीष दें। प्रक्रियाओं के दौरान भय को दूर करें, दुष्प्रभावों को कम करें, और रोगी व परिवार को अपनी शांत तसल्ली और सहयोग से घेर लें। यीशु के नाम में, आमीन।`,
    },
  },
  {
    id: 'surgery-recovery',
    categoryId: 'healing',
    title: 'Prayer for Recovery After Surgery',
    text: `Faithful Healer, thank You for bringing Your child through surgery.

Grant steady healing to the body, relief from pain, and peaceful rest during recovery. Give loved ones strength and tenderness as they assist day by day, and keep spirits lifted with hope.

In Jesus Christ's name, Amen.`,
    translations: {
      te: `నమ్మకమైన స్వస్థపరిచే దేవా, శస్త్రచికిత్స నుండి నీ బిడ్డను సురక్షితంగా దాటించినందుకు వందనాలు. శరీరానికి స్థిరమైన స్వస్థతను, నొప్పి నుండి ఉపశమనాన్ని, కోలుకునే సమయంలో ప్రశాంతమైన విశ్రాంతిని అనుగ్రహించు. సేవ చేస్తున్న కుటుంబ సభ్యులకు బలాన్ని, ఓపికను దయచేయి. యేసు క్రీస్తు నామంలో, ఆమేన్.`,
      kn: `ನಂಬಿಗಸ್ತ ವೈದ್ಯನೇ, ಶಸ್ತ್ರಚಿಕಿತ್ಸೆಯಿಂದ ನಿನ್ನ ಮಗುವನ್ನು ಸುರಕ್ಷಿತವಾಗಿ ತಂದಿದ್ದಕ್ಕಾಗಿ ಧನ್ಯವಾದಗಳು. ದೇಹಕ್ಕೆ ನಿರಂತರ ಗುಣಮುಖತೆ, ನೋವಿನಿಂದ ಮುಕ್ತಿ ಮತ್ತು ಶಾಂತಿಯುತ ವಿಶ್ರಾಂತಿಯನ್ನು ದಯಪಾಲಿಸು. ಯೇಸು ಕ್ರಿಸ್ತನ ಹೆಸರಿನಲ್ಲಿ, ಆಮೆನ್.`,
      ta: `நம்பிக்கையுள்ள குணப்படுத்துபவரே, அறுவை சிகிச்சையிலிருந்து உம் பிள்ளையைப் பாதுகாப்பாகக் கொண்டுவந்ததற்காக நன்றி. உடலுக்கு நல்ல குணத்தையும், வலியிலிருந்து விடுதலையையும், அமைதியான ஓய்வையும் தாரும். இயேசு கிறிஸ்துவின் நாமத்தில், ஆமென்.`,
      ml: `വിശ്വസ്തനായ വൈദ്യനേ, ശസ്ത്രക്രിയയിലൂടെ അങ്ങയുടെ കുഞ്ഞിനെ സുരക്ഷിതമായി നടത്തിയതിന് നന്ദി. ശരീരത്തിന് സൗഖ്യവും വേദനയിൽ നിന്നുള്ള ആശ്വാസവും സമാധാനപൂർണ്ണമായ വിശ്രമവും നൽകേണമേ. യേശുക്രിസ്തുവിന്റെ നാമത്തിൽ, ആമേൻ.`,
      hi: `विश्वासयोग्य चंगा करने वाले परमेश्वर, शल्यक्रिया के दौरान अपने बच्चे को सुरक्षित रखने के लिए धन्यवाद। शरीर को निरंतर स्वास्थ्य लाभ, दर्द से राहत और शांत विश्राम प्रदान करें। यीशु मसीह के नाम में, आमीन।`,
    },
  },
  {
    id: 'chronic-illness',
    categoryId: 'healing',
    title: 'Prayer for Chronic Illness',
    text: `God of Endurance, You see the long, exhausting days of living with ongoing illness.

When energy runs low and discouragement creeps in, please become a steady refuge. Bless ongoing medical care with relief and clarity, and remind Your child each day that their worth and dignity remain untouched in Your eyes.

In Jesus' name, Amen.`,
  },
  {
    id: 'mental-emotional-strength',
    categoryId: 'healing',
    title: 'Prayer for Mental & Emotional Strength',
    text: `Compassionate Father, You care deeply for our minds and emotions, not just our bodies.

Draw near to anyone feeling overwhelmed, anxious, exhausted, or heavy-hearted today. Calm racing thoughts, lift the weight of sadness, and provide trusted loved ones and wise care to walk alongside them toward renewed peace.

In Jesus' name, Amen.`,
  },
  {
    id: 'elderly-prayer',
    categoryId: 'healing',
    title: 'Prayer for Elderly Loved Ones',
    text: `Everlasting God, thank You for the years of life, wisdom, and sacrifice of our elders.

Surround them with dignity, warmth, safety, and loving companionship. Strengthen their health where possible, ease loneliness, and bless those who care for them with patience and respect.

In Jesus' name, Amen.`,
  },

  // Financial & Debt
  {
    id: 'freedom-from-debt',
    categoryId: 'financial',
    featured: true,
    title: 'Prayer for Freedom from Debt',
    text: `Provider and Faithful Father, You know the heavy burden of financial debt and the sleepless nights it brings.

I bring these obligations honestly before You. Grant clear thinking, self-discipline, and practical wisdom to make sound plans toward repayment. Open honest opportunities for steady income, guide advisors and family conversations with grace, and guard our hearts from shame and panic.

Help us walk faithfully toward stability, one responsible step at a time.

In Jesus' name, Amen.`,
    translations: {
      te: `పోషించువాడా, నమ్మకమైన తండ్రీ, ఆర్థిక అప్పుల భారం మరియు అది తెచ్చే నిద్రలేని రాత్రులు నీకు తెలుసు. ఈ బాధ్యతలను నీ ముందు నిజాయితీగా ఉంచుతున్నాను. తిరిగి చెల్లించడానికి తగిన జ్ఞానాన్ని, క్రమశిక్షణను, నిజాయితీగల ఆదాయ అవకాశాలను అనుగ్రహించు. భయం, సిగ్గు నుండి మా హృదయాలను కాపాడి స్థిరత్వం వైపు నడిపించు. యేసు నామంలో, ఆమేన్.`,
      kn: `ನಂಬಿಗಸ್ತ ತಂದೆಯೇ, ಆರ್ಥಿಕ ಸಾಲದ ಭಾರವು ನಿನಗೆ ತಿಳಿದಿದೆ. ಸಾಲ ತೀರಿಸಲು ಸ್ಪಷ್ಟ ಆಲೋಚನೆ, ಶಿಸ್ತು ಮತ್ತು ಪ್ರಾಮಾಣಿಕ ಆದಾಯದ ಅವಕಾಶಗಳನ್ನು ಕರುಣಿಸು. ಭಯ ಮತ್ತು ಆತಂಕದಿಂದ ನಮ್ಮ ಹೃದಯಗಳನ್ನು ಕಾಪಾಡಿ ಸ್ಥಿರತೆಯತ್ತ ನಡೆಸು. ಯೇಸುವಿನ ಹೆಸರಿನಲ್ಲಿ, ಆಮೆನ್.`,
      ta: `நம்பிக்கையுள்ள தகப்பனே, கடன் சுமையும் அதனால் வரும் கவலைகளும் உமக்குத் தெரியும். திருப்பிச் செலுத்த ஞானத்தையும் ஒழுக்கத்தையும் நேர்மையான வருமான வாய்ப்புகளையும் தாரும். பயத்திலிருந்து காத்து நிலைத்தன்மைக்கு வழிநடத்தும். இயேசுவின் நாமத்தில், ஆமென்.`,
      ml: `വിശ്വസ്തനായ പിതാവേ, സാമ്പത്തിക കടത്തിന്റെ ഭാരം അങ്ങേക്കറിയാം. അത് തിരിച്ചടക്കാൻ ജ്ഞാനവും അച്ചടക്കവും സത്യസന്ധമായ വരുമാന മാർഗ്ഗങ്ങളും നൽകേണമേ. ഭയത്തിൽ നിന്ന് ഞങ്ങളെ കാത്ത് സ്ഥിരതയിലേക്ക് നയിക്കേണമേ. യേശുവിന്റെ നാമത്തിൽ, ആമേൻ.`,
      hi: `विश्वासयोग्य पिता, आप आर्थिक कर्ज के बोझ को जानते हैं। इसे चुकाने के लिए स्पष्ट सोच, अनुशासन और ईमानदार आय के अवसर दें। भय और घबराहट से हमारे मन की रक्षा करें और हमें स्थिरता की ओर आगे बढ़ाएँ। यीशु के नाम में, आमीन।`,
    },
  },
  {
    id: 'financial-difficulties',
    categoryId: 'financial',
    title: 'Prayer During Financial Difficulties',
    text: `Merciful Lord, when bills rise and resources feel stretched thin, remind us that You are our true security.

Calm our anxiety, help us prioritize wisely, and bless our household with practical solutions and timely support. Keep our family united and hopeful as we navigate this difficult season.

In Jesus' name, Amen.`,
  },
  {
    id: 'employment-prayer',
    categoryId: 'financial',
    title: 'Prayer for Employment',
    text: `Gracious God, I ask for Your guidance in the search for meaningful, honest work.

Grant clarity in preparation, favor in conversations and interviews, and resilience when waiting feels discouraging. Lead Your child into a workplace where their skills can serve others well and support their family with dignity.

In Jesus' name, Amen.`,
  },
  {
    id: 'business-wisdom',
    categoryId: 'financial',
    title: 'Prayer for Honest Business & Provision',
    text: `Lord of Truth, bless the work of our hands and keep our business rooted in integrity, fairness, and service.

Grant wisdom in decisions, honesty in every partnership, and steady stewardship of every resource entrusted to us.

In Jesus' name, Amen.`,
  },

  // Family & Relationships
  {
    id: 'parents-prayer',
    categoryId: 'family',
    title: 'Prayer for Parents',
    text: `Loving Father, thank You for the gift of parents and all they have carried for their children.

Renew their strength, watch over their health, and fill their hearts with deep joy and peace. Help us honor them with patience, gratitude, and loving care.

In Jesus' name, Amen.`,
  },
  {
    id: 'children-prayer',
    categoryId: 'family',
    title: 'Prayer for Children',
    text: `Heavenly Father, please watch over our children today and always.

Guard their minds, protect them from harm, and surround them with wise, kind influences. Help them grow in truthfulness, courage, compassion, and quiet faith.

In Jesus' name, Amen.`,
  },
  {
    id: 'marriage-prayer',
    categoryId: 'family',
    title: 'Prayer for Marriage',
    text: `Lord of Love, strengthen this marriage with patience, humility, and faithful tenderness.

Help both partners listen deeply, speak gently, forgive quickly, and walk side by side through seasons of joy and hardship alike.

In Jesus' name, Amen.`,
  },
  {
    id: 'children-abroad',
    categoryId: 'family',
    title: 'Prayer for Children Studying Abroad',
    text: `Omnipresent Father, distance cannot separate our loved ones from Your watchful care.

Protect our children living and studying far from home. Surround them with good friends, wise mentors, steady health, and calm focus in their studies, and comfort our hearts with peace until we reunite.

In Jesus' name, Amen.`,
  },

  // Protection & Peace
  {
    id: 'against-fear',
    categoryId: 'protection',
    featured: true,
    title: 'Prayer Against Fear',
    text: `Prince of Peace, when fear tightens around my heart, draw near and steady my breathing.

Remind me that I am never abandoned and that Your strength meets me in my weakness. Replace anxious imaginings with grounded calm, courage, and quiet trust in You.

In Jesus' name, Amen.`,
    translations: {
      te: `శాంతి అధిపతీ, భయం నా హృదయాన్ని ఆవరించినప్పుడు, నాకు సమీపంగా వచ్చి నన్ను స్థిరపరచు. నేను ఎప్పుడూ ఒంటరిగా లేననీ, నా బలహీనతలో నీ బలం తోడుగా ఉందనీ నాకు గుర్తుచేయి. ఆందోళనకు బదులుగా ప్రశాంతత, ధైర్యం మరియు నీపై నమ్మకాన్ని అనుగ్రహించు. యేసు నామంలో, ఆమేన్.`,
      kn: `ಶಾಂತಿಯ ಅಧಿಪತಿಯೇ, ಭಯವು ನನ್ನ ಹೃದಯವನ್ನು ಆವರಿಸಿದಾಗ ನನ್ನ ಬಳಿಗೆ ಬಂದು ನನ್ನನ್ನು ಸ್ಥಿರಪಡಿಸು. ಆತಂಕದ ಬದಲು ಶಾಂತಿ, ಧೈರ್ಯ ಮತ್ತು ನಿನ್ನ ಮೇಲೆ ನಂಬಿಕೆಯನ್ನು ನೀಡು. ಯೇಸುವಿನ ಹೆಸರಿನಲ್ಲಿ, ಆಮೆನ್.`,
      ta: `சமாதானப் பிரபுவே, பயம் என் இதயத்தைச் சூழும்போது அருகில் வந்து என்னைத் திடப்படுத்தும். கவலைக்குப் பதிலாக அமைதியையும் தைரியத்தையும் உம்மேல் நம்பிக்கையையும் தாரும். இயேசுவின் நாமத்தில், ஆமென்.`,
      ml: `സമാധാന പ്രഭുവേ, ഭയം എന്റെ ഹൃദയത്തെ മൂടുമ്പോൾ അരികിൽ വന്ന് എന്നെ ശക്തിപ്പെടുത്തേണമേ. ഉത്കണ്ഠയ്ക്ക് പകരം ശാന്തതയും ധൈര്യവും അങ്ങയിലുള്ള വിശ്വാസവും നൽകേണമേ. യേശുവിന്റെ നാമത്തിൽ, ആമേൻ.`,
      hi: `शांति के राजकुमार, जब डर मेरे हृदय को घेर ले, तो मेरे समीप आकर मुझे स्थिर करें। चिंता के स्थान पर शांत धैर्य, साहस और आप पर गहरा विश्वास भर दें। यीशु के नाम में, आमीन।`,
    },
  },
  {
    id: 'peace-of-mind',
    categoryId: 'protection',
    title: 'Prayer for Peace of Mind',
    text: `Gracious Lord, quiet the noise within my mind today.

Where worries repeat without rest, breathe Your calm stillness. Help me lay down what I cannot control and focus faithfully on the grace available in this present moment.

In Jesus' name, Amen.`,
  },
  {
    id: 'travel-protection',
    categoryId: 'protection',
    title: 'Prayer for Protection While Travelling',
    text: `Faithful Guardian, watch over every mile of this journey.

Grant alertness to drivers and travelers, calm conditions along the way, and safe arrival at our destination. Thank You for keeping us under Your care.

In Jesus' name, Amen.`,
  },
  {
    id: 'loneliness-prayer',
    categoryId: 'protection',
    title: 'Prayer During Loneliness',
    text: `God Who Sees Me, You know how deeply lonely the quiet hours can feel.

Sit close to my heart today. Comfort me with Your gentle presence, and bring sincere, caring community into my life at the right time.

In Jesus' name, Amen.`,
  },

  // Spiritual Growth
  {
    id: 'stronger-faith',
    categoryId: 'spiritual',
    title: 'Prayer for Stronger Faith',
    text: `Lord, help my faith grow deep roots—not just in easy seasons, but when answers take time.

Teach me to trust Your character even when I do not understand every circumstance, and draw my heart closer to You each day.

In Jesus' name, Amen.`,
  },
  {
    id: 'temptation-prayer',
    categoryId: 'spiritual',
    title: 'Prayer for Overcoming Temptation',
    text: `Holy Father, You see the battles fought quietly in the heart.

Strengthen my will to turn away from habits and desires that pull me away from peace and integrity. Provide wisdom, accountability, and a clear path forward whenever I feel weak.

In Jesus' name, Amen.`,
  },

  // Additional Requested Categories
  {
    id: 'exams-prayer',
    categoryId: 'education',
    title: 'Prayer for Education & Examinations',
    text: `God of Knowledge, calm the nerves of every student preparing for examinations.

Grant clear memory, steady focus, disciplined study habits, and peace during testing. Remind them that their worth is far greater than any score.

In Jesus' name, Amen.`,
  },
  {
    id: 'career-prayer',
    categoryId: 'career',
    title: 'Prayer for Career & Professional Life',
    text: `Faithful Lord, guide my work and professional decisions with wisdom and humility.

Help me serve diligently, treat colleagues with respect, and maintain healthy balance between ambition, rest, and family.

In Jesus' name, Amen.`,
  },
  {
    id: 'motherhood-prayer',
    categoryId: 'motherhood',
    title: 'Prayer for Pregnancy & Motherhood',
    text: `Creator of Life, watch lovingly over every expectant mother and her precious child.

Bless their medical care with wisdom and safety, grant calm strength through every stage, and surround mothers with loving support and rest.

In Jesus' name, Amen.`,
  },
  {
    id: 'addiction-recovery',
    categoryId: 'recovery',
    title: 'Prayer for Addiction Recovery',
    text: `Merciful Redeemer, walk closely with every person seeking freedom from addiction today.

Grant courage to ask for help, honesty in recovery, strength for one day at a time, and compassionate people to support lasting healing.

In Jesus' name, Amen.`,
  },
  {
    id: 'grief-prayer',
    categoryId: 'grief',
    title: 'Prayer for Grief & Bereavement',
    text: `Tender Comforter, hold close those whose hearts are aching from loss.

You do not rush our tears. Be a gentle refuge in the quiet sorrow, surround grieving families with loving care, and carry them safely through each painful day with quiet hope.

In Jesus' name, Amen.`,
  },
  {
    id: 'difficult-decisions',
    categoryId: 'decisions',
    title: 'Prayer for Difficult Decisions',
    text: `Wise Counselor, when every choice carries weight and uncertainty, steady my heart.

Give me patience to gather sound counsel, honesty to examine my motives, and quiet peace to step forward in faithfulness.

In Jesus' name, Amen.`,
  },
  {
    id: 'unemployment-prayer',
    categoryId: 'unemployment',
    title: 'Prayer During Unemployment',
    text: `Provider of All, uphold those navigating the uncertainty of job loss today.

Protect their dignity and hope, provide for daily needs, and guide them steadily toward new, honest opportunity.

In Jesus' name, Amen.`,
  },
  {
    id: 'immigration-travel',
    categoryId: 'travel',
    title: 'Prayer for Immigration & Relocation',
    text: `God of Every Nation, guide families waiting on visas, documents, and relocation decisions.

Grant favor, patience, fairness in every process, and a welcoming sense of home wherever You lead them.

In Jesus' name, Amen.`,
  },
  {
    id: 'world-peace',
    categoryId: 'world',
    title: 'Prayer for Community & World Peace',
    text: `God of Peace, look with mercy upon our divided and hurting world.

Comfort communities affected by conflict, poverty, and disaster. Give leaders wisdom, humility, and compassion to pursue justice and protect the vulnerable, and begin Your work of peace in my own heart today.

In Jesus' name, Amen.`,
  },
];

export function getDailyPrayer() {
  const dayOfYear = Math.floor(
    (Date.now() - new Date(new Date().getFullYear(), 0, 0).getTime()) / 86400000
  );
  return PRAYER_LIBRARY[dayOfYear % PRAYER_LIBRARY.length];
}
