/* ============================================================
   GENERATED FILE — DO NOT EDIT BY HAND.

   Every work, post, fatwa and app is its own file in records/,
   named by its id: records/<id>.json. The order of the library,
   its categories, and the site's own words (header, hero, the
   author's introduction, contact, footer) are records/_library.json.
   This file is built from those by the editor (admin.html), so
   every page can read the whole library with one <script> tag.

   To change something: use admin.html, or edit the record's json
   and run   node tools/build-pages.mjs --from-records
   which rebuilds this file and every page from records/.
   tools/check.mjs fails if this file and records/ disagree.

   The full text of the posts, for search, is in search-index.js,
   loaded only when somebody searches.
   ============================================================ */

window.siteContent = {
  site: {
    name: "Abul Laith Muḥammad Ṭāhir Qādrī An-Naʿīmī",
    nameUr: "أبو اللّیث محمد طاہر القادری النّعیمی",
    email: "tahir.razavi@gmail.com",
    // Used for sharing previews, canonical links and structured data.
    // Change this if the site later moves to its own domain — and change
    // robots.txt and sitemap.xml with it.
    baseUrl: "https://tahirqadri.com.pk/"
  },

  /* ---- The homepage's own words ------------------------------------

     index.html holds a *rendering* of what is below, not the original:
     admin.html writes the blocks between its `editor:` markers back on
     every publish, exactly the way it writes works/<id>.html from a
     record. So this is the one place to edit them — anything typed
     into index.html between those markers is overwritten by the next
     publish. Open admin.html and use the "Site & About" panel, or edit
     here by hand and publish once.

     No string here says which script it is in. The generator asks the
     same question the writing box asks of a typed line — see scriptOf —
     and writes the lang and dir out itself. */

  nav: [
    { text: "Author", href: "#about" },
    { text: "Library", href: "#library", echo: true },
    { text: "Fatāwā", href: "#rulings", echo: true },
    { text: "Contact", href: "#contact" }
  ],

  hero: {
    eyebrow: "Abul Laith Muḥammad Ṭāhir Qādrī An-Naʿīmī",
    eyebrowParts: ["Abul Laith", "Muḥammad Ṭāhir Qādrī", "An-Naʿīmī"],
    headline: "A library of ",
    headlineEm: "useful knowledge.",
    copy: "Booklets, edited treatises, teaching charts, study material and fatāwā (rulings) — in Urdu, Arabic and English, for Islamic scholars, students of dars-e-niẓāmī and interested readers.",
    urdu: "کُتُب، رسائل، فتاویٰ، معلوماتی پمفلٹس اور پریزینٹیشنز",
    cta: "Browse the works"
  },

  about: {
    label: "تعارفِ مصنّف",
    heading: "Abul Laith Muḥammad Ṭāhir Qādrī An-Naʿīmī",
    summary: "Teacher of dars-e-niẓāmī at Jamia tun Noor, Karachi since 2012, teaching Ṣiḥāḥ Sitta in Dawra-e-Ḥadīth and advanced fiqh texts in Takhaṣṣuṣ. Trained in Takhaṣṣuṣ fil Fiqh (Ḥanafī) and iftā under Shaykh al-Ḥadīth Dr. Muftī Muhammad Ataullah Naeemi.",
    bio: {
      openLabel: "Read the full introduction",
      openLabelUr: "تعارفِ مُصنّف",
      nameUr: "أبو اللّیث محمد طاہر القادری النّعیمی حفظہ اللہ",
      byline: "از قلم: علّامہ سیّد محمد منیز شاہ حفظہ اللہ، متخصِّص فی الفقہ الإسلامی، دارالاِفتاء النّور",
      prose: [
        "اُستادِ محترم علّامہ محمد طاہر صاحب زِید مجدُہ ایک نہایت ذہین، نفیس اور سہل شخصیت کے مالک ہیں۔ شیخ الحدیث جامعۃ النّور و رئیس دارالإفتاء النّور ڈاکٹر مفتی محمد عطاء اللہ نعیمی مدظلہ کے ہونہار تلامذہ اور جامعۃ النّور کے قابل اساتذہ میں سے ہیں۔ ہماری کلاس کو تخصُّص سالِ اوّل میں آپ سے درِّ مختار کتاب البُیوع اور تخصُّص فی الفقہ سالِ دوم میں درِّ مختار کتاب الوقف اور سراجی فی المیراث پڑھنے کا موقع ملا۔ آپ نہ صرف متون کی اَحسن انداز میں تدریس کرتے ہیں بلکہ مسائل کو دورِ حاضر پر بھی منطبق فرماتے ہیں۔ مقام کا تقاضا اختصار کا ہے، لہٰذا مندرجہ ذیل تعارُف اِجمالی طور پر پیش کیا جاتا ہے۔"
      ],
      facts: [
        { term: "نام", value: "أبو اللیث محمد طاہر قادری نعیمی" },
        { term: "کنیت", value: "أبو اللیث" },
        {
          term: "مرشدِ گرامی",
          value: "حضرت علّامہ مولانا سیّد شاہ تراب الحق قادری نوری رحمۃ اللہ تعالیٰ علیہ"
        },
        { term: "تدریس", value: "جامعۃ النّور، کاغذی بازار، کراچی — ۲۰۱۲ء سے تاحال" }
      ],
      panels: [
        {
          title: "تعلیمی سفر",
          kind: "ol",
          items: [
            "میٹرک سائنس، سندھ بورڈ، ۲۰۰۴ء — اے ون گریڈ",
            "انٹر کامرس، انٹر بورڈ سندھ، ۲۰۰۶ء — اے گریڈ",
            "بی کام، کراچی یونیورسٹی، ۲۰۰۸ء — فرسٹ ڈویژن",
            "ایم اے اسلامک اسٹڈیز، کراچی یونیورسٹی، ۲۰۱۹ء — فرسٹ ڈویژن",
            "درسِ نظامی و دورۂ حدیث (۸ سالہ عالم کورس)، جامعۃ النّور (جمعیّت اشاعتِ اہلسنّت پاکستان)، نور مسجد، کاغذی بازار، کراچی — ۲۰۱۲ء",
            "ACCA پروفیشنل سرٹیفیکیٹ — ۲۰۱۴ء",
            "تخصُّص فی الفقہ الاسلامی (حنفی) اور شیخ الحدیث ڈاکٹر مفتی محمد عطاء اللہ نعیمی کی زیرِ سرپرستی تربیتِ اِفتاء — ۲۰۱۶ء سے جاری"
          ]
        },
        {
          title: "تدریسی تجربہ",
          kind: "prose",
          items: [
            "۲۰۱۲ء سے درسِ نظامی کی تدریس جاری ہے۔ گزشتہ کئی سالوں سے دورۂ حدیث شریف میں صحاح ستّہ اور تخصُّص فی الفقہ میں مختلف مُنتہیٰ کتب کی تدریس بھی جاری ہے۔"
          ]
        },
        {
          title: "اجازات",
          kind: "ul",
          items: [
            "اجازتِ حدیث — شیخ الحدیث حضرت علّامہ مولانا المفتی الدکتور محمد عطاء اللہ نعیمی",
            "اجازت بالحدیث و الفقہ و التصوف — شیخ عبدالعزیز محمد سہیل الخطیب الحسنی، شیخ السجادہ الرفاعیہ و الشاذلیہ و القادریہ و النقشبندیہ، شام"
          ]
        },
        {
          title: "اساتذۂ کرام",
          kind: "ul",
          items: [
            "شیخ الحدیث حضرت علّامہ ڈاکٹر محمد عطاء اللہ نعیمی دامت برکاتہ العالیہ",
            "حضرت علّامہ مولانا محمد عثمان برکاتی رحمہ اللہ — بانی جامعۃ النّور",
            "حضرت علّامہ مولانا مفتی محمد ذاکر اللہ نقشبندی دامت برکاتہ العالیہ — مترجمِ کنزالایمان پشتو",
            "حضرت علّامہ مولانا محمد مختار اشرفی دامت برکاتہ العالیہ",
            "حضرت علّامہ مولانا محمد انیس برکاتی دامت برکاتہ العالیہ",
            "حضرت علّامہ مولانا عبد المصطفیٰ اللہ رحم ہمدمی دامت برکاتہ العالیہ",
            "وغیرہم"
          ]
        }
      ],
      pdf: {
        label: "Open the introduction as a PDF",
        url: "files/introduction-to-author/introduction-to-author.pdf"
      }
    }
  },

  contact: {
    label: "Get in touch",
    heading: "Questions, corrections, requests",
    copy: "Students and readers are welcome to write — whether about a ruling, a reference in one of the treatises, or a correction to something published here.",
    button: "Email"
  },

  footer: { credit: "Urdu set in Mehr Nastaliq Web, CC BY-SA 4.0" },

  categories: [
    {
      id: "talifat",
      title: "Authored booklets",
      titleUr: "رسائل و تالیفات",
      blurb: "Original research and teaching booklets.",
      works: [
        {
          id: "saa-ki-tahqeeq",
          title: "صاع کی تحقیق",
          language: "ur",
          kind: "رسالہ",
          description: "Establishes the weight of a ṣāʿ in modern units from Fatāwā Raḍawiyya, working through the tola and bhar to a figure in grams, with a documented appendix on the standardised tola.",
          descriptionUr: "فقہ حنفی اور فتاویٰ رضویہ کی روشنی میں صاع کا وزن جدید اوزان (گرام، کلو گرام) میں متعین کیا گیا ہے۔ تولہ اور بھر سے ہوتے ہوئے گرام تک حساب پیش کیا گیا ہے، اور آخر میں معیاری تولہ پر ایک مستند ضمیمہ شامل ہے۔",
          tags: ["اصولِ افتاء", "صدقۃ الفطر", "اوزان"],
          files: [
            { label: "Urdu PDF", url: "files/booklets-authored/saa-ki-tahqeeq.pdf" }
          ]
        },
        {
          id: "khutba-hajjatul-wida",
          title: "خطبہءِ حجۃ الوداع کی ریکارڈنگ کے دعوے کی حقیقت",
          language: "ur",
          kind: "تحقیقی رسالہ",
          description: "An examination of the claim that the Farewell Sermon was recorded — in the light of Sharīʿa, reason and science.",
          descriptionUr: "خطبۂ حجۃ الوداع کی ریکارڈنگ کے دعوے کا شرعی، عقلی اور سائنسی اعتبار سے جائزہ۔",
          tags: ["تحقیق", "عصری مسائل"],
          files: [
            { label: "Urdu PDF", url: "files/booklets-authored/khutba-hajjatul-wida.pdf" }
          ]
        },
        {
          id: "nfts",
          title: "این ایف ٹیز N.F.Ts (نان فنجیبل ٹوکنز) — شرعی نقطۂ نگاہ سے ایک تجزیہ",
          language: "ur",
          kind: "فتویٰ",
          description: "A ruling on non-fungible tokens in Ḥanafī fiqh, issued as a fatwā and published as a booklet.",
          descriptionUr: "نان فنجیبل ٹوکنز (این ایف ٹیز) کے بارے میں فقہِ حنفی کی روشنی میں تحقیقی فتویٰ، جو بعد ازاں رسالے کی صورت میں شائع ہوا۔",
          tags: ["عصری مسائل", "بیوع"],
          files: [
            { label: "Urdu PDF", url: "files/booklets-authored/nfts.pdf" }
          ]
        }
      ]
    },

    {
      id: "tahqeeq",
      title: "Edited & annotated manuscripts",
      titleUr: "تحقیق، تخریج و ترجمہ",
      blurb: "Rare Ḥanafī treatises, translated and referenced with notes on their authors.",
      works: [
        {
          id: "al-ithaf-fazail-tawaf",
          title: "الإتحاف في الأحاديث الواردة في فضائل الطواف",
          language: "ar",
          kind: "ترجمہ و تخریج",
          description: "Translation, takhrīj and notes on the treatise of the Muftī of Makka, Shaykh al-Islām Burhān al-Dīn Ibrāhīm b. Ḥusayn, known as Bīrī Zāda.",
          descriptionUr: "مفتیِ مکہ شیخ الاسلام برہان الدین ابراہیم بن حسین المعروف بہ بیری زادہ کے رسالے کا ترجمہ، تخریج اور حواشی۔",
          tags: ["حج و عمرہ", "طواف", "بیری زادہ"],
          files: [
            { label: "Urdu PDF", url: "files/researched-upon-booklets/al-ithaf-fazail-tawaf.pdf" }
          ]
        },
        {
          id: "bustan-bani-amir",
          title: "جواب عن دخول بُستان بني عامر للتخلص من الإحرام",
          language: "ar",
          kind: "ترجمہ و تخریج",
          description: "On someone who passes the mīqāt intending Bustān Banī ʿĀmir or another place in the Ḥill — translated and referenced from the treatise of Bīrī Zāda.",
          descriptionUr: "جو شخص میقات سے بستانِ بنی عامر یا حِل کے کسی اور مقام کے ارادے سے گزرے، اُس کے حکم پر مفتیِ مکہ شیخ الاسلام برہان الدین ابراہیم بن حسین المعروف بہ بیری زادہ کے رسالے کا ترجمہ و تخریج۔",
          tags: ["حج و عمرہ", "احرام", "میقات", "بیری زادہ"],
          files: [
            { label: "Urdu PDF", url: "files/researched-upon-booklets/bustan-bani-amir.pdf" }
          ]
        },
        {
          id: "bay-al-hayawan",
          title: "رسالة في عدم جواز بيع الحيوان بالحيوان نسيئة",
          language: "ar",
          kind: "ترجمہ و تخریج",
          description: "Translation, introduction, takhrīj and marginal notes on the treatise of ʿAllāma Akmal al-Dīn al-Bābartī, author of ʿInāya Sharḥ al-Hidāya, on selling an animal for an animal on deferred terms.",
          descriptionUr: "صاحبِ عنایہ شرح الہدایہ علّامہ اکمل الدین بابرتی کے رسالے کا ترجمہ، مقدمہ، تخریج اور حواشی — جانور کے بدلے جانور کی اُدھار بیع کے حکم پر۔",
          tags: ["بیوع", "بابرتی"],
          files: [
            { label: "Urdu PDF", url: "files/researched-upon-booklets/bay-al-hayawan.pdf" }
          ]
        }
      ]
    },

    {
      id: "charts",
      title: "Charts & pamphlets",
      titleUr: "نقشہ جات و معلوماتی پمفلٹس",
      blurb: "Single-sheet references for quick consultation.",
      works: [
        {
          id: "ihram-charts",
          title: "احرامِ حج و عمرہ کے مسائل کے نقشہ جات و چارٹس",
          language: "ur",
          kind: "چارٹس",
          description: "Reference charts for the rulings of iḥrām in Ḥajj and ʿʿUmra.",
          descriptionUr: "حج و عمرہ کے احرام سے متعلق مسائل کے نقشہ جات، ایک نظر میں دیکھنے کے لیے۔",
          tags: ["حج و عمرہ", "احرام"],
          files: [
            { label: "احرام کیا ہے", url: "files/presentations/hajj-charts/01-ehram-kya-hai.pdf" },
            { label: "میقات اور حدودِ حرم", url: "files/presentations/hajj-charts/02-meeqat-aur-hudood-e-haram.pdf" },
            { label: "احرام کے حرام کام", url: "files/presentations/hajj-charts/03-ehram-ke-haraam-kaam.pdf" },
            { label: "مکروہاتِ احرام", url: "files/presentations/hajj-charts/04-makroohat-e-ehram.pdf" },
            { label: "احرام کے جائز کام", url: "files/presentations/hajj-charts/05-ehram-ke-jaaiz-kaam.pdf" },
            { label: "جرم اور کفارے", url: "files/presentations/hajj-charts/06-jurm-aur-kaffaray.pdf" }
          ]
        },
        {
          id: "roza-ka-naqsha",
          title: "روزے کے اہم مسائل",
          language: "ur",
          kind: "پریزینٹیشن",
          description: "A teaching presentation on the important rulings of fasting.",
          descriptionUr: "روزہ ٹوٹنے کے اہم مسائل پر معلوماتی، مختصر اور جامع پریزینٹیشن۔",
          tags: ["روزہ", "رمضان"],
          files: [
            { label: "Urdu PDF", url: "files/presentations/roza-ke-ahem-masail.pdf" }
          ]
        },
        {
          id: "halloween",
          title: "ھیلو وین کا تہوار اور مسلمان",
          language: "ur",
          kind: "معلوماتی پمفلٹ",
          description: "What Muslims should know about Halloween.",
          descriptionUr: "ہیلو وین کے تہوار کے بارے میں مسلمانوں کے لیے ضروری معلومات۔",
          tags: ["عصری مسائل"],
          files: [
            { label: "Part 1", url: "files/social-media-posts-and-pamphlets/halloween-part-1.jpg", preview: "files/social-media-posts-and-pamphlets/halloween-part-1-preview.jpg" },
            { label: "Part 2", url: "files/social-media-posts-and-pamphlets/halloween-part-2.jpg", preview: "files/social-media-posts-and-pamphlets/halloween-part-2-preview.jpg" },
            { label: "Part 3", url: "files/social-media-posts-and-pamphlets/halloween-part-3.jpg", preview: "files/social-media-posts-and-pamphlets/halloween-part-3-preview.jpg" }
          ]
        },
        {
          id: "vegetarianism-infographic",
          title: "Vegetarianism and veganism: the four cases",
          language: "en",
          subtitle: "The ruling at a glance, on three sheets.",
          subtitleUr: "ایک نظر میں",
          kind: "معلوماتی پمفلٹ",
          date: "2026-10-05",
          description: "Abstaining from ḥalāl meat is one thing. Considering it ḥarām is quite another. Four cases follow from that difference.",
          descriptionUr: "گوشت سے پرہیز کرنا اور بات ہے، اور اسے حرام سمجھنا اور بات۔ اسی فرق سے چار صورتیں بنتی ہیں۔",
          tags: ["سبزی خوری", "ویگنزم", "گوشت", "حلال"],
          seeAlso: "vegetarianism-and-veganism",
          files: [
            { label: "English, part 1", url: "files/social-media-posts-and-pamphlets/vegetarianism-english-part-1.png", preview: "files/social-media-posts-and-pamphlets/vegetarianism-english-part-1-preview.png" },
            { label: "English, part 2", url: "files/social-media-posts-and-pamphlets/vegetarianism-english-part-2.png", preview: "files/social-media-posts-and-pamphlets/vegetarianism-english-part-2-preview.png" },
            { label: "English, part 3", url: "files/social-media-posts-and-pamphlets/vegetarianism-english-part-3.png", preview: "files/social-media-posts-and-pamphlets/vegetarianism-english-part-3-preview.png" },
            { label: "Urdu, part 1", url: "files/social-media-posts-and-pamphlets/vegetarianism-urdu-part-1.png", preview: "files/social-media-posts-and-pamphlets/vegetarianism-urdu-part-1-preview.png" },
            { label: "Urdu, part 2", url: "files/social-media-posts-and-pamphlets/vegetarianism-urdu-part-2.png", preview: "files/social-media-posts-and-pamphlets/vegetarianism-urdu-part-2-preview.png" },
            { label: "Urdu, part 3", url: "files/social-media-posts-and-pamphlets/vegetarianism-urdu-part-3.png", preview: "files/social-media-posts-and-pamphlets/vegetarianism-urdu-part-3-preview.png" }
          ]
        },
        {
          id: "talab-e-ilm-infographic",
          title: "دنیا بھی علم سے، آخرت بھی علم سے",
          language: "ur",
          subtitle: "شیئر کرنے کے لیے تین نقشے",
          kind: "معلوماتی پمفلٹ",
          description: "Three sayings of the early scholars on the pursuit of knowledge, on three sheets.",
          descriptionUr: "طلبِ علم کے بارے میں اسلافِ کرام کے تین اقوال، تین نقشوں پر۔",
          tags: ["طلبِ علم", "علم"],
          seeAlso: "talab-e-ilm",
          files: [
            { label: "Part 1", url: "files/social-media-posts-and-pamphlets/talab-e-ilm-part-1.jpg", preview: "files/social-media-posts-and-pamphlets/talab-e-ilm-part-1-preview.jpg" },
            { label: "Part 2", url: "files/social-media-posts-and-pamphlets/talab-e-ilm-part-2.jpg", preview: "files/social-media-posts-and-pamphlets/talab-e-ilm-part-2-preview.jpg" },
            { label: "Part 3", url: "files/social-media-posts-and-pamphlets/talab-e-ilm-part-3.jpg", preview: "files/social-media-posts-and-pamphlets/talab-e-ilm-part-3-preview.jpg" }
          ]
        },
        {
          id: "dad-ka-makhraj-infographic",
          title: "ضاد کو ظاء، ذال یا دال پڑھنا غلط کیوں؟",
          language: "ur",
          subtitle: "ضاد کا مخرج، ایک نقشے میں",
          kind: "معلوماتی پمفلٹ",
          date: "2026-12-08",
          description: "The articulation point of ḍād, and why reading it as ẓāʾ, dhāl or dāl is wrong. One sheet drawn from fatwa TF-4383 of Dārul Iftā an-Nūr, written by Muḥammad ʿIrfān Akhtarī Qādrī Naʿīmī.",
          descriptionUr: "ضاد کا مخرج، اور اسے ظاء، ذال یا دال پڑھنا کیوں غلط ہے۔ دار الافتاء النور کے فتویٰ TF-4383 سے ماخوذ ایک نقشہ؛ کتبہ: محمد عرفان اختری قادری نعیمی۔",
          tags: ["تجوید", "مخارج", "ضاد", "نماز"],
          files: [
            { label: "تصویر", url: "files/social-media-posts-and-pamphlets/dad-ka-makhraj.png", preview: "files/social-media-posts-and-pamphlets/dad-ka-makhraj-preview.jpg" },
            { label: "PDF", url: "files/social-media-posts-and-pamphlets/dad-ka-makhraj.pdf" }
          ]
        },
        {
          id: "nabi-kareem-ki-jami-dua",
          title: "نبی کریم ﷺ کی ایک جامع دعا",
          language: "ur",
          subtitle: "عربی متن اور اردو ترجمہ، سطر بہ سطر",
          kind: "معلوماتی پمفلٹ",
          date: "2026-12-23",
          description: "A comprehensive supplication of the Prophet ﷺ, narrated by Ibn ʿAbbās (may Allah be pleased with them both), in Arabic with a line-by-line Urdu translation. Text from Sunan al-Tirmidhī, 3551; translation by Muftī Aḥmad Yār Khān Naʿīmī (may Allah have mercy on him), from Mirʾāt al-Manājīḥ.",
          descriptionUr: "حضرت ابنِ عباس رضی اللہ عنہما سے مروی نبی کریم ﷺ کی ایک جامع دعا، سطر بہ سطر اردو ترجمے کے ساتھ۔ متن: سنن الترمذی، حدیث ۳۵۵۱؛ ترجمہ: مفتی احمد یار خان نعیمی رحمہ اللہ، مرآۃ المناجیح۔",
          tags: ["دعا", "جامع دعائیں", "حدیث", "اذکار"],
          files: [
            { label: "تصویر", url: "files/social-media-posts-and-pamphlets/nabi-kareem-ki-jami-dua.png", preview: "files/social-media-posts-and-pamphlets/nabi-kareem-ki-jami-dua-preview.jpg" },
            { label: "PDF", url: "files/social-media-posts-and-pamphlets/nabi-kareem-ki-jami-dua.pdf" }
          ]
        }
      ]
    },

    {
      id: "ilmi-mawad",
      title: "Study material",
      titleUr: "تخصص فی الفقہ کے طلباء کے لئے آسان علمی مواد",
      blurb: "Prepared for students of Takhaṣṣuṣ fil Fiqh — slides, summaries and notes.",
      works: [
        {
          id: "ilm-ul-meerath",
          title: "علم المیراث — تدریسی پریزینٹیشن سلائڈز",
          language: "ur",
          kind: "رسالہ و پریزینٹیشن",
          description: "A short modern treatment of the law of inheritance, with the accompanying teaching slides.",
          descriptionUr: "علمِ میراث پر ایک مختصر جدید تحریر، ہمراہ تدریسی پریزینٹیشن سلائڈز۔",
          tags: ["میراث", "تدریس"],
          files: [
            { label: "Slides — colour print", url: "files/presentations/ilm-ul-meerath-slides-colour.pdf" },
            { label: "Slides — printable", url: "files/presentations/ilm-ul-meerath-slides-printable.pdf" }
          ]
        },
        {
          id: "asbab-e-saba",
          title: "اسبابِ سبعہ کی تفصیل",
          language: "ur",
          kind: "رسالہ",
          description: "A study of the seven grounds recognised in fatwā — ḍarūra, ḥāja, dafʿ-e-ḥaraj, ʿumūm-e-balwā and the rest. Part of the سلسلہءِ رسائل: اُصولِ افتاء series.",
          descriptionUr: "فتویٰ میں معتبر سات اسباب — ضرورت، حاجت، دفعِ حرج، عمومِ بلویٰ اور دیگر — کی تفصیل۔ سلسلہءِ رسائل: اُصولِ افتاء کا ایک رسالہ۔",
          tags: ["اصولِ افتاء", "سلسلہ اصولِ افتاء"],
          files: [
            { label: "Urdu PDF", url: "files/study-notes-for-specialization-students-of-hanafi-fiqh/asbab-e-saba.pdf" }
          ]
        },
        {
          id: "sai-ul-ifham",
          title: "سعى الإفهام تلخيص أجلى الإعلام",
          language: "ar",
          kind: "تلخیص",
          description: "A restructured summary of Aʿlā Ḥaḍrat’s أجلى الإعلام.",
          descriptionUr: "اعلیٰ حضرت رحمۃ اللہ علیہ کے رسالے أجلى الإعلام کی، ترتیبِ نو کے ساتھ، تلخیص۔",
          tags: ["اصولِ افتاء"],
          files: [
            { label: "Arabic PDF", url: "files/study-notes-for-specialization-students-of-hanafi-fiqh/sai-ul-ifham.pdf" }
          ]
        },
        {
          id: "hujaj-e-fasida",
          title: "الحُجَجُ الفاسِدَة",
          language: "ur",
          subtitle: "وہ طریقے جو علت کی دلیل نہیں بنتے: اِطِّراد، تعلیل بِالنَّفی، اِستِصحابِ حال اور دیگر",
          kind: "افاداتِ درس",
          date: "2026-12-02",
          description: "Lesson notes for students on the invalid proofs in the chapter of qiyās: al-Manār with Ifāḍat al-Anwār and Nasamāt al-Asḥār, pp. 774–784.",
          descriptionUr: "اصولِ فقہ، باب القیاس: «المنار مع إفاضة الأنوار ونسمات الأسحار»، ص ۷۷۴ تا ۷۸۴ پر طلبہ کے لیے افاداتِ درس۔",
          tags: ["اصولِ فقہ", "قیاس", "المنار", "نسمات الأسحار"],
          files: [
            { label: "Lesson notes", url: "files/study-notes-for-specialization-students-of-hanafi-fiqh/hujaj-e-fasida.html" },
            { label: "Urdu PDF", url: "files/study-notes-for-specialization-students-of-hanafi-fiqh/hujaj-e-fasida.pdf" }
          ]
        }
      ]
    },

    {
      id: "apps",
      title: "Apps",
      titleUr: "ایپس",
      blurb: "Tools built to make a calculation or a lookup easier — free, and they run in a browser.",
      works: [
        {
          id: "zakat-calculator",
          title: "Zakāt Calculator (v2)",
          language: "en",
          kind: "ایپ",
          date: "2026-08-21",
          updated: "2026-09-15",
          description: "A zakāt calculator for people in business and for those on a salary — in Urdu and English, with live silver rates for the niṣāb. It runs in the browser, on any device, with nothing to install.",
          descriptionUr: "کاروباری اور تنخواہ دار افراد کے لیے زکوٰۃ کا آسان حساب بنانے والی ایپلی کیشن — اردو اور انگریزی دونوں زبانوں میں، اور نصاب کے لیے چاندی کے تازہ نرخ خود لے لیتی ہے۔ براؤزر میں چلتی ہے، کسی بھی ڈیوائس پر — کچھ انسٹال کرنے کی ضرورت نہیں۔",
          tags: ["زکوٰۃ", "حساب", "نصاب"],
          page: "apps/zakat-calculator.html",
          app: {
            url: "https://zakathisab.web.app/",
            version: "2",
            nameUr: "زکوٰۃ کیلکولیٹر ( ورژن ۲)",
            cta: "ابھی وزٹ کریں اور اپنی زکوٰۃ کا درست حساب حاصل کریں۔",
            presentedBy: "جمعیتِ اشاعتِ اہلِ سنت (پاکستان) کراچی",
            preparedBy: "ابواللیث محمد طاہر قادری",
            verifiedBy: [
              {
                name: "الدکتور المفتی محمد عطاء الله النعیمی",
                title: "شیخ الحدیث جامعۃ النور و شیخ الحدیث دارالعلوم مصلح الدین، و رئیس دارُ الإفتاء النور، جمیعۃ اشاعۃ اہل السنّۃ (باکستان) کراتشی"
              },
              {
                name: "والمفتی محمد جنید العطاری النعیمی",
                title: "دارُ الإفتاء النور، جمعیت اشاعت اہلسنت (پاکستان) کراچی"
              }
            ],
            tagline: "A simple zakāt calculation for people in business and for those on a salary.",
            taglineUr: "کاروباری اور تنخواہ دار افراد کے لیے زکوٰۃ کا آسان حساب بنانے والی ایپلی کیشن",
            platforms: ["Apple", "Android", "Windows"],
            whatsNew: [
              "Two languages — Urdu and English",
              "Live silver rates, so the niṣāb is today’s and not last year’s",
              "A clearer interface throughout"
            ]
          }
        }
      ]
    },

    {
      id: "posts",
      title: "Posts, Notes & Reflections",
      titleUr: "مضامین و خیالات",
      blurb: "Shorter pieces written as they come.",
      works: [
        {
          id: "hadees-e-rahmat",
          title: "حدیثِ رحمت: الحدیث المسلسل بالاوّلیت",
          language: "ur",
          subtitle: "وہ حدیث جو محدثین عموماً اپنے شاگردوں کو سب سے پہلے سناتے ہیں",
          kind: "مضمون",
          date: "2027-01-01",
          description: "The ḥadīth of mercy — “The merciful are shown mercy by the Most Merciful” — known as al-musalsal bi-l-awwaliyya because scholars of ḥadīth narrate it to their students first. With the ḥadīth of al-Aqraʿ ibn Ḥābis and his ten children, and lessons from Ibn Baṭṭāl, al-Ṭībī, Mullā ʿAlī al-Qārī, Imām Aḥmad Riḍā Khān and Muftī Aḥmad Yār Khān Naʿīmī, with references.",
          descriptionUr: "رحم کرنے والوں پر رحمٰن رحم فرماتا ہے: وہ حدیث جو محدثین اپنے شاگردوں کو سب سے پہلے سناتے ہیں۔ دس بچوں والا واقعہ، اور شارحین کے بیان کردہ اسباق، حوالوں کے ساتھ۔",
          tags: ["حدیث", "رحمت", "اولاد", "سوشل میڈیا پوسٹ"],
          page: "posts/hadees-e-rahmat.html",
          alsoIn: "hadith-of-mercy"
        },
        {
          id: "hadith-of-mercy",
          title: "The Hadith of Mercy: al-Ḥadīth al-Musalsal bil-Awwaliyyah",
          language: "en",
          subtitle: "The hadith that scholars of hadith usually narrate to their students first",
          kind: "مضمون",
          date: "2027-01-01",
          description: "The ḥadīth of mercy — “The merciful are shown mercy by the Most Merciful” — known as al-musalsal bi-l-awwaliyya because scholars of ḥadīth narrate it to their students first. With the ḥadīth of al-Aqraʿ ibn Ḥābis and his ten children, and lessons from Ibn Baṭṭāl, al-Ṭībī, Mullā ʿAlī al-Qārī, Imām Aḥmad Riḍā Khān and Muftī Aḥmad Yār Khān Naʿīmī, with references.",
          descriptionUr: "رحم کرنے والوں پر رحمٰن رحم فرماتا ہے: وہ حدیث جو محدثین اپنے شاگردوں کو سب سے پہلے سناتے ہیں۔ دس بچوں والا واقعہ، اور شارحین کے بیان کردہ اسباق، حوالوں کے ساتھ۔",
          tags: ["Hadith", "Mercy", "Children", "Social media post"],
          page: "posts/hadith-of-mercy.html",
          alsoIn: "hadees-e-rahmat"
        },
        {
          id: "ilm-barha-kya-hum-badle",
          title: "علم بڑھا، کیا ہم بھی بدلے؟",
          language: "ur",
          subtitle: "علم وہی جو دل کو جھکا دے: اسلاف کے اقوال، اصل عربی متن اور حوالوں کے ساتھ",
          kind: "مضمون",
          date: "2026-12-30",
          description: "Knowledge that does not soften the heart or make it easier to admit a mistake has missed its purpose. Sayings of Ibn Masʿūd, al-Muḥāsibī, al-Ghazālī, al-Fuḍayl ibn ʿIyāḍ and ʿUmar, with al-Sarakhsī, in the original Arabic with references.",
          descriptionUr: "علم کثرتِ روایت کا نام نہیں، خشیتِ الٰہی کا نام ہے۔ سچا عالم لوگوں پر مہربان ہوتا ہے اور اپنی غلطی مان لیتا ہے۔ اسلاف کے اقوال، اصل عربی متن اور حوالوں کے ساتھ۔",
          tags: ["علم", "تواضع", "اقوالِ اسلاف", "سوشل میڈیا پوسٹ"],
          page: "posts/ilm-barha-kya-hum-badle.html"
        },
        {
          id: "five-foundational-hadiths",
          title: "Five Foundational Ḥadīths",
          language: "en",
          subtitle: "Benefits and lessons",
          kind: "مضمون",
          date: "2026-12-25",
          description: "Five ḥadīths on which the religion turns: intention, the lawful and the unlawful, leaving what is of no benefit, loving for your brother what you love for yourself, and zuhd. Each has its text and translation, points from the classical commentaries with references, and the lessons it teaches.",
          descriptionUr: "نیت، حلال و حرام، بے فائدہ کاموں کو چھوڑنے، بھائی کی خیر خواہی اور زہد کے بارے میں پانچ بنیادی حدیثیں۔ ہر حدیث کا متن اور ترجمہ، شارحین کے بیان کردہ فوائد حوالوں کے ساتھ، اور آخر میں سبق۔",
          tags: ["Ḥadīth", "Arbaʿīn", "Intention", "Halal and haram", "Zuhd"],
          page: "posts/five-foundational-hadiths.html",
          alsoIn: "paanch-bunyadi-ahadees"
        },
        {
          id: "paanch-bunyadi-ahadees",
          title: "پانچ بنیادی احادیث",
          language: "ur",
          subtitle: "فوائد و اسباق",
          kind: "مضمون",
          date: "2026-12-25",
          description: "Five ḥadīths on which the religion turns: intention, the lawful and the unlawful, leaving what is of no benefit, loving for your brother what you love for yourself, and zuhd. Each has its text and translation, points from the classical commentaries with references, and the lessons it teaches.",
          descriptionUr: "نیت، حلال و حرام، بے فائدہ کاموں کو چھوڑنے، بھائی کی خیر خواہی اور زہد کے بارے میں پانچ بنیادی حدیثیں۔ ہر حدیث کا متن اور ترجمہ، شارحین کے بیان کردہ فوائد حوالوں کے ساتھ، اور آخر میں سبق۔",
          tags: ["حدیث", "اربعین", "نیت", "حلال و حرام", "زہد"],
          page: "posts/paanch-bunyadi-ahadees.html",
          alsoIn: "five-foundational-hadiths"
        },
        {
          id: "tawfiq-and-sincerity",
          title: "The Rarest, Most Precious Things: Tawfīq and Ikhlāṣ",
          language: "en",
          subtitle: "A saying of the early scholars, with the Arabic and its source",
          kind: "مضمون",
          date: "2026-12-14",
          description: "A saying of the early scholars, quoted by al-Mardāwī in al-Taḥbīr: nothing rarer or more precious than tawfīq has come down from the heavens, and nothing rarer or more precious than ikhlāṣ (sincerity) has gone up from the earth.",
          descriptionUr: "آسمان سے توفیق سے بڑھ کر نایاب و قیمتی کوئی چیز نہیں اتری، اور زمین سے اخلاص سے بڑھ کر نایاب و قیمتی کوئی چیز اوپر نہیں گئی۔ علامہ مرداوی کی «التحبیر» سے، حوالے کے ساتھ۔",
          tags: ["Tawfiq", "Ikhlas", "Sincerity", "Sayings of the salaf", "Social media post"],
          page: "posts/tawfiq-and-sincerity.html",
          alsoIn: "tawfeeq-aur-ikhlas"
        },
        {
          id: "tawfeeq-aur-ikhlas",
          title: "سب سے نایاب و قیمتی: توفیق اور اخلاص",
          language: "ur",
          subtitle: "اسلاف کا ایک قول، اصل عربی متن اور حوالے کے ساتھ",
          kind: "مضمون",
          date: "2026-12-14",
          description: "A saying of the early scholars, quoted by al-Mardāwī in al-Taḥbīr: nothing rarer or more precious than tawfīq has come down from the heavens, and nothing rarer or more precious than ikhlāṣ (sincerity) has gone up from the earth.",
          descriptionUr: "آسمان سے توفیق سے بڑھ کر نایاب و قیمتی کوئی چیز نہیں اتری، اور زمین سے اخلاص سے بڑھ کر نایاب و قیمتی کوئی چیز اوپر نہیں گئی۔ علامہ مرداوی کی «التحبیر» سے، حوالے کے ساتھ۔",
          tags: ["توفیق", "اخلاص", "اقوالِ اسلاف", "سوشل میڈیا پوسٹ"],
          page: "posts/tawfeeq-aur-ikhlas.html",
          alsoIn: "tawfiq-and-sincerity"
        },
        {
          id: "seeking-knowledge",
          title: "This World and the Next, Both Through Knowledge",
          language: "en",
          subtitle: "Three sayings of the early scholars, with the Arabic and its sources",
          kind: "مضمون",
          date: "2026-11-25",
          description: "Three sayings of the early scholars on seeking knowledge: Imām al-Shāfiʿī, a saying recorded by al-Khaṭīb al-Baghdādī, and ʿAbdullāh ibn al-Mubārak, each with its source.",
          descriptionUr: "جو دنیا چاہتا ہے وہ علم کو لازم پکڑے، اور جو آخرت چاہتا ہے وہ بھی علم کو لازم پکڑے۔ امام شافعی، خطیب بغدادی اور عبد اللہ بن مبارک رحمہم اللہ کے اقوال، حوالوں کے ساتھ۔",
          tags: ["Knowledge", "Al-Shafii", "Ibn al-Mubarak", "Social media post"],
          page: "posts/seeking-knowledge.html",
          alsoIn: "talab-e-ilm"
        },
        {
          id: "talab-e-ilm",
          title: "دنیا بھی علم سے، آخرت بھی علم سے",
          language: "ur",
          subtitle: "اسلاف کے تین اقوال، اصل عربی متن اور حوالوں کے ساتھ",
          kind: "مضمون",
          date: "2026-11-25",
          description: "Three sayings of the early scholars on seeking knowledge: Imām al-Shāfiʿī, a saying recorded by al-Khaṭīb al-Baghdādī, and ʿAbdullāh ibn al-Mubārak, each with its source.",
          descriptionUr: "جو دنیا چاہتا ہے وہ علم کو لازم پکڑے، اور جو آخرت چاہتا ہے وہ بھی علم کو لازم پکڑے۔ امام شافعی، خطیب بغدادی اور عبد اللہ بن مبارک رحمہم اللہ کے اقوال، حوالوں کے ساتھ۔",
          tags: ["علم", "امام شافعی", "عبد اللہ بن مبارک", "سوشل میڈیا پوسٹ"],
          page: "posts/talab-e-ilm.html",
          alsoIn: "seeking-knowledge"
        },
        {
          id: "bahs-o-takrar",
          title: "بحث و تکرار کے بارے میں امام شافعی رحمہ اللہ کی نصیحت",
          language: "ur",
          kind: "مضمون",
          date: "2026-10-27",
          description: "Imām al-Shāfiʿī on arguing over religion: it hardens the heart and breeds rancour. Reported by al-Rabīʿ, in al-Dhahabī’s Siyar.",
          descriptionUr: "‏دین کے معاملے میں بحث و تکرار دل کو سخت کر دیتی ہے اور دلوں میں کینہ پیدا کرتی ہے۔",
          tags: ["امام شافعی", "اخلاق", "سوشل میڈیا پوسٹ"],
          page: "posts/bahs-o-takrar.html"
        },
        {
          id: "zaban-ki-hifazat",
          title: "زبان کی حفاظت",
          language: "ur",
          subtitle: "‏ایک کلمہ درجات بلند کر دیتا ہے، ایک کلمہ جہنم میں جا گراتا ہے۔",
          kind: "مضمون",
          date: "2026-10-27",
          updated: "2026-10-27",
          description: "Two hadīths on the weight of a single word: one raises a man’s rank, the other drops him into the Fire.",
          descriptionUr: "‏زبان سے نکلنے والا ہر لفظ اہم ہے۔ ایک کلمہ درجات بلند کر دیتا ہے اور ایک کلمہ جہنم میں جا گراتا ہے۔",
          tags: ["حفظِ لسان", "حدیث", "سوشل میڈیا پوسٹ"],
          page: "posts/zaban-ki-hifazat.html"
        },
        {
          id: "technology-shapes-people",
          title: "Technology Shapes People",
          language: "en",
          subtitle: "For a Muslim, that power is an amānah.",
          kind: "مضمون",
          date: "2026-09-25",
          updated: "2026-09-25",
          description: "Technology does not only serve people, it shapes them. Imām al-Ghazālī’s five aims of the Sharīʿah are the measure for anyone who builds it.",
          descriptionUr: "ٹیکنالوجی صرف خدمت نہیں کرتی، انسان کو بناتی بھی ہے۔ امام غزالی رحمہ اللہ کے مقاصدِ شریعہ — دین، جان، عقل، نسل اور مال کی حفاظت — ہر بنانے والے کے لیے کسوٹی ہیں۔",
          tags: ["Technology", "Maqasid", "Ethics", "Al-Ghazali"],
          page: "posts/technology-shapes-people.html",
          alsoIn: "hunar-nahin-amanat"
        },
        {
          id: "hunar-nahin-amanat",
          title: "جو ٹیکنالوجی بناتا ہے، وہ سوچ بھی بناتا ہے",
          language: "ur",
          subtitle: "اس لیے ایک مسلمان کے لیے یہ ہنر نہیں، امانت ہے۔",
          kind: "مضمون",
          date: "2026-09-25",
          updated: "2026-09-25",
          description: "Technology does not only serve people, it shapes them. For a Muslim it is not a skill but a trust.",
          descriptionUr: "ٹیکنالوجی صرف خدمت نہیں کرتی، سوچ بھی بناتی ہے، اور اسی لیے یہ ہنر نہیں امانت ہے۔ امام غزالی رحمۃ اللہ علیہ کے مقاصدِ شریعہ — دین، جان، عقل، نسل اور مال کی حفاظت — ہر بنانے والے کے لیے کسوٹی ہیں۔",
          tags: ["ٹیکنالوجی", "مقاصدِ شریعہ", "اخلاقیات", "امام غزالی"],
          page: "posts/hunar-nahin-amanat.html",
          alsoIn: "technology-shapes-people"
        },
        {
          id: "the-strong-and-the-trustworthy",
          title: "Strength and Trust: What the Qurʾān Teaches About Hiring",
          language: "en",
          subtitle: "Principles of employment from the story of Sayyidunā Mūsā (عليه السلام) in Madyan",
          kind: "مضمون",
          date: "2026-09-21",
          updated: "2026-09-22",
          description: "Sūrah al-Qaṣaṣ 28:26 names the two qualities to look for in anyone you hire: strength for the work, and trust with it. The agreement made in Madyan says what the employer owes in return.",
          descriptionUr: "سورۂ قصص کی آیت ۲۶ کی روشنی میں: کسی کو کام سونپتے وقت دو صفات دیکھی جائیں، کام کی اہلیت اور امانت داری، اور حضرت سیدنا شعیب علیہ السلام کی بیٹی نے اپنی آنکھوں دیکھی بات پر فیصلہ کیا۔",
          tags: ["Tafsir", "Qurʾān", "Al-Qasas", "Hiring"],
          page: "posts/the-strong-and-the-trustworthy.html",
          alsoIn: "qawi-aur-ameen"
        },
        {
          id: "qawi-aur-ameen",
          title: "قوی اور امین",
          language: "ur",
          subtitle: "حضرت سیدنا موسیٰ علیہ السلام کے واقعہء مَدیَن سے ملازمت کے رہنما اصول",
          kind: "مضمون",
          date: "2026-09-21",
          updated: "2026-09-22",
          description: "Sūrah al-Qaṣaṣ 28:26 names the two qualities to look for in anyone you hire: strength for the work, and trust with it. The daughter of Sayyidunā Shuʿayb judged by what she had seen herself.",
          descriptionUr: "سورۂ قصص کی آیت ۲۶ کی روشنی میں کسی کو کام سونپتے وقت دو صفات دیکھنی چاہییں: کام کی اہلیت اور امانت داری۔ حضرت سیدنا موسیٰ علیہ السلام کے واقعۂ مَدیَن سے اجیر رکھنے کے متعلق مزید اہم نکات بھی اس مختصر تحریر میں ملاحظہ فرمائیں۔",
          tags: ["تفسیر", "قرآن", "سورۂ قصص", "ملازمت"],
          page: "posts/qawi-aur-ameen.html",
          alsoIn: "the-strong-and-the-trustworthy"
        },
        {
          id: "log-barabar-kyun-nahin",
          title: "لوگ برابر کیوں نہیں؟",
          language: "ur",
          kind: "مضمون",
          date: "2026-09-14",
          updated: "2026-09-15",
          description: "Sūrah az-Zukhruf 43:32 on why people were not made equal in strength, knowledge, wealth or standing. That difference is what makes them need one another.",
          descriptionUr: "سورۂ زخرف کی آیت ۳۲ کی روشنی میں: لوگوں کو قوت، علم، مال اور مرتبے میں برابر نہیں رکھا گیا، اور یہی فرق ایک دوسرے کی حاجت اور خدمت کا سبب ہے۔",
          tags: ["تفسیر", "قرآن", "سورۂ زخرف", "معاشرہ"],
          page: "posts/log-barabar-kyun-nahin.html",
          alsoIn: "wisdom-behind-our-differences"
        },
        {
          id: "wisdom-behind-our-differences",
          title: "The Wisdom Behind Our Differences",
          language: "en",
          kind: "مضمون",
          date: "2026-09-12",
          updated: "2026-09-12",
          description: "Sūrah az-Zukhruf 43:32 on why people were not made equal in strength, knowledge, wealth or standing. That difference is what makes them need one another.",
          descriptionUr: "سورۂ زخرف کی آیت ۳۲ کی روشنی میں: لوگوں کو قوت، علم، مال اور مرتبے میں برابر نہیں رکھا گیا، اور یہی فرق ایک دوسرے کی حاجت اور خدمت کا سبب ہے۔",
          tags: ["Tafsir", "Qurʾān", "Society", "Az-Zukhruf"],
          page: "posts/wisdom-behind-our-differences.html",
          alsoIn: "log-barabar-kyun-nahin"
        },
        {
          id: "books-that-arent-coming-back",
          title: "The Books That Aren’t Coming Back",
          language: "en",
          kind: "مضمون",
          date: "2026-08-04",
          description: "Books are being bought and shredded to feed machines. A printed copy on a shelf needs no server.",
          descriptionUr: "‏کتابیں خرید کر مشین کی خوراک بنائی جا رہی ہیں: عدالت نے کیا جائز ٹھہرایا، تاوان کتنا پڑا، اور چھپی ہوئی کتاب اب بھی کیوں ضروری ہے۔",
          tags: ["Books", "Artificial Intelligence", "Copyright", "Print"],
          page: "posts/books-that-arent-coming-back.html",
          alsoIn: "kitabein-mashin-ki-khurak"
        },
        {
          id: "kitabein-mashin-ki-khurak",
          title: "کتابیں خرید کر کاٹی جا رہی ہیں، مشین کی خوراک کے لیے",
          language: "ur",
          kind: "مضمون",
          date: "2026-08-04",
          description: "Books are being bought and pulped to feed machines. A book on your shelf depends on no server at all.",
          descriptionUr: "کتابیں خرید کر گودے میں بدلی جا رہی ہیں، اور الماری کی کتاب کسی سرور کی محتاج نہیں۔",
          tags: ["کتاب", "مصنوعی ذہانت", "حقوقِ اشاعت", "طباعت"],
          page: "posts/kitabein-mashin-ki-khurak.html",
          alsoIn: "books-that-arent-coming-back"
        },
        {
          id: "alfaz-ka-intikhab",
          title: "الفاظ کا انتخاب",
          language: "ur",
          kind: "مضمون",
          date: "2026-08-03",
          description: "Importance of Choosing the Right Words and Avoiding Wrong Words",
          descriptionUr: "‏سچی بات بھی اگر بےموقع الفاظ میں کہی جائے تو لوگ اسے سننے سے پہلے ہی رد کر دیتے ہیں۔ پہلے لباس دیکھا جاتا ہے، پھر مضمون۔",
          tags: ["Choose Your Words Wisely", "سوشل میڈیا پوسٹ"],
          page: "posts/choice-of-words.html"
        }
      ]
    },

    {
      id: "maqalat",
      title: "Articles & responses",
      titleUr: "مضامین و جوابات",
      blurb: "Shorter pieces and replies to contemporary objections.",
      works: [
        {
          id: "arafat-mazhar-jawabat",
          title: "عرفات مظہر کی طرف سے غیر مسلم گستاخ سے متعلق احناف کے مؤقف پر اشکالات کے جوابات",
          language: "ur",
          kind: "مضمون",
          description: "Replies to objections raised against the Ḥanafī position.",
          descriptionUr: "احناف کے مؤقف پر اُٹھائے گئے اشکالات کے جوابات۔",
          tags: ["احناف", "جوابات"],
          files: [
            { label: "English PDF", url: "files/study-notes-for-specialization-students-of-hanafi-fiqh/arafat-mazhar-jawabat-english.pdf" }
          ]
        },
        {
          id: "reservations-shariah-screening-stocks",
          title: "شیئرز کی شرعی اسکریننگ پر تحفظات",
          language: "ur",
          kind: "مضمون",
          date: "2026-08-08",
          updated: "2026-10-21",
          description: "Reservations on conventional Sharīʿah Screening of Stocks",
          descriptionUr: "کیا شیئرز کی شرعی اسکریننگ (جانچ)   کا مروّجہ معیار، ان کو شرعاً جائز قرار دینے کے لیے کافی ہے؟",
          tags: ["سودی", "کمپنی", "شرعی", "اسکریننگ", "فیصدی", "شیئرز"],
          page: "posts/reservations-shariah-screening-stocks.html"
        }
      ]
    }
  ],

  /* Fatāwā. Same fields as a work — id, title, language, description, files. */
  rulings: [
    {
      id: "vegetarianism-and-veganism",
      title: "The Sharīʿah ruling on vegetarianism and veganism",
      language: "en",
      subtitle: "Four cases, and the ruling is different in each.",
      date: "2026-09-28",
      updated: "2026-10-05",
      description: "Can a Muslim give up meat permanently? Short answer: it depends on why.",
      background: [
        "Vegetarianism, and veganism in particular, is spreading among some young Muslims educated in Western schools and colleges. Animal rights, the environment, health and what circulates on social media all feed it.",
        "Some are taught that slaughtering an animal, or using milk, eggs and other animal produce, is morally wrong or inhumane. So they give these up not for health or taste but because they object in principle to animals being used at all.",
        "That is where the question comes from. Is a vegetarian or vegan diet permitted in Islam? And if it rests on holding slaughter or animal produce to be morally wrong, what is the ruling then?"
      ],
      tags: ["سبزی خوری", "ویگنزم", "گوشت", "حلال", "ذبیحہ", "قربانی", "رہبانیت", "جانوروں کے حقوق"],
      alsoIn: "vegetarianism-and-veganism-urdu",
      files: [
        { label: "English PDF", url: "files/my-fatawa/vegetarianism-and-veganism-english.pdf" },
        { label: "English infographic, part 1", url: "files/social-media-posts-and-pamphlets/vegetarianism-english-part-1.png", preview: "files/social-media-posts-and-pamphlets/vegetarianism-english-part-1-preview.png" },
        { label: "English infographic, part 2", url: "files/social-media-posts-and-pamphlets/vegetarianism-english-part-2.png", preview: "files/social-media-posts-and-pamphlets/vegetarianism-english-part-2-preview.png" },
        { label: "English infographic, part 3", url: "files/social-media-posts-and-pamphlets/vegetarianism-english-part-3.png", preview: "files/social-media-posts-and-pamphlets/vegetarianism-english-part-3-preview.png" }
      ]
    },
    {
      id: "vegetarianism-and-veganism-urdu",
      title: "سبزی خوری اور ویگن ازم کا شرعی حکم",
      language: "ur",
      date: "2026-09-28",
      updated: "2026-10-05",
      descriptionUr: "کیا مسلمان ہمیشہ کے لیے گوشت چھوڑ سکتا ہے؟ مختصر جواب: یہ اس کی وجہ پر منحصر ہے۔",
      backgroundUr: [
        "مغربی اسکولوں اور کالجوں میں تعلیم حاصل کرنے والے بعض مسلم نوجوانوں میں Vegetarianism اور خصوصاً Veganism کا رجحان بڑھ رہا ہے۔ اس رجحان کے پیچھے جانوروں کے حقوق، ماحولیاتی تحفظ، صحت اور سوشل میڈیا پر پھیلنے والے مختلف نظریات اہم کردار ادا کرتے ہیں۔",
        "بعض نوجوانوں کو یہ تصور دیا جاتا ہے کہ جانوروں کو ذبح کرنا یا دودھ، انڈے اور دیگر حیوانی مصنوعات استعمال کرنا اخلاقاً غلط یا Inhumane ہے۔ چنانچہ وہ محض صحت یا ذاتی پسند کی وجہ سے نہیں، بلکہ جانوروں کے استعمال کو اصولاً ناپسند کرتے ہوئے گوشت اور دیگر حیوانی غذاؤں سے مکمل اجتناب اختیار کرتے ہیں۔",
        "اسی تناظر میں یہ سوال پیدا ہوتا ہے کہ کیا اسلام میں Vegetarian یا Vegan طرزِ غذا اختیار کرنا جائز ہے؟ اور اگر اس کی بنیاد جانوروں کے ذبح یا حیوانی مصنوعات کے استعمال کو اخلاقاً ناپسند کرنا ہو، تو اس کی شرعی حیثیت کیا ہوگی؟"
      ],
      tags: ["سبزی خوری", "ویگنزم", "گوشت", "حلال", "ذبیحہ", "قربانی", "رہبانیت", "جانوروں کے حقوق"],
      alsoIn: "vegetarianism-and-veganism",
      files: [
        { label: "Urdu PDF", url: "files/my-fatawa/vegetarianism-and-veganism-urdu.pdf" },
        { label: "Urdu infographic, part 1", url: "files/social-media-posts-and-pamphlets/vegetarianism-urdu-part-1.png", preview: "files/social-media-posts-and-pamphlets/vegetarianism-urdu-part-1-preview.png" },
        { label: "Urdu infographic, part 2", url: "files/social-media-posts-and-pamphlets/vegetarianism-urdu-part-2.png", preview: "files/social-media-posts-and-pamphlets/vegetarianism-urdu-part-2-preview.png" },
        { label: "Urdu infographic, part 3", url: "files/social-media-posts-and-pamphlets/vegetarianism-urdu-part-3.png", preview: "files/social-media-posts-and-pamphlets/vegetarianism-urdu-part-3-preview.png" }
      ]
    },
    {
      id: "otherthan-falaq-nas-dam",
      title: "کیا سورۂ فلق اور ناس کے علاوہ دوسرے اَورَاد اور دَم ناجائز ہیں؟",
      language: "ur",
      kind: "فتویٰ",
      date: "2026-09-15",
      updated: "2026-09-25",
      description: "Question: When the magic performed upon the Noble Prophet ﷺ was dispelled by means of Sūrah al-Falaq and Sūrah al-Nās, does any need or justification remain for reciting other awrād (litany) or performing other forms of dam (ruqyah)? And what is the Sharʿī ruling on the methods and practices of the prevalent spiritual rituals, taʿwīzāt (amulets), and their commercialization?",
      descriptionUr: "سوال: جب سُورۂ فَلَق اور سُورۂ نَاس کے ذریعے حُضُورِ اَقدَس ﷺ پر کیے گئے جادو کا اَثر زائل ہوگیا، تو کیا اس کے علاوہ دِیگر اَوراد و اَذکار اور دَم وغیرہ کی کوئی حاجت یا شرعی جواز باقی رہتا ہے؟ نیز فی زمانہ رائِج عَمَلیات و تَعویذات کے طریقۂ کار اور ان کے کاروبار کا شرعی حکم کیا ہے؟ \nاس اشکال کا جواب",
      tags: ["سورۂ فلق", "سورۂ ناس", "دم", "رُقْیہ", "جواز", "عملیات", "وظائف"],
      files: [
        { label: "Urdu PDF", url: "files/my-fatawa/Otherthan-Surah-Falaq-Nas-Dam.pdf" }
      ]
    },
    {
      id: "zakat-tax-credit",
      title: "Tax credit on zakāt paid to non-profit organisations",
      language: "en",
      description: "A ruling on taking tax credits from governments and tax authorities for zakāt — obligatory charity — given to certain approved organisations.",
      descriptionUr: "بعض منظور شدہ اداروں کو دی گئی زکوٰۃ پر حکومت یا محکمۂ ٹیکس سے ٹیکس کریڈٹ لینے کے حکم پر فتویٰ۔",
      files: [
        { label: "Urdu PDF", url: "files/my-fatawa/zakat-tax-credit-urdu.pdf" }
      ]
    },
    {
      id: "commodity-exchange",
      title: "Commodity exchange",
      language: "en",
      description: "A ruling on futures and forward transactions in commodities — in commodities trading and on the exchanges.",
      descriptionUr: "اجناس کے فیوچرز اور فارورڈ سودوں کے حکم پر فتویٰ — اجناس کی تجارت میں اور کموڈیٹی ایکسچینج پر۔",
      tags: ["بیوع"],
      files: [
        { label: "Urdu PDF", url: "files/my-fatawa/commodity-exchange-urdu.pdf" },
        { label: "English PDF", url: "files/my-fatawa/commodity-exchange-english.pdf" }
      ]
    },
    {
      id: "wealth-abdul-rehman-ibn-auf",
      title: "The wealth of Sayyidunā ʿAbd al-Raḥmān ibn ʿAwf",
      language: "en",
      description: "What his net worth came to in present-day value and in dollar terms, and how he used it.",
      descriptionUr: "حضرت سیّدنا عبد الرحمٰن بن عوف رضی اللہ عنہ کے کل اثاثے موجودہ قیمت اور ڈالر کے حساب سے کتنے بنتے ہیں، اور آپ نے انہیں کہاں خرچ کیا۔",
      files: [
        { label: "Urdu PDF", url: "files/my-fatawa/wealth-abdul-rehman-ibn-auf-urdu.pdf" },
        { label: "English PDF", url: "files/my-fatawa/wealth-abdul-rehman-ibn-auf-english.pdf" }
      ]
    },
    {
      id: "qata-taalluq",
      title: "قطعِ تعلق کی ایک صورت پر فتویٰ",
      language: "ur",
      description: "A fatwā on a legitimate case of cutting ties with relatives",
      descriptionUr: "رشتہ داروں سے قطعِ تعلق کی ایک جائز صورت پر فتویٰ",
      files: [
        { label: "Urdu PDF", url: "files/my-fatawa/qata-taalluq.pdf" }
      ]
    },
    {
      id: "aik-hadees-ka-matlab",
      title: "An Explanatory Study of Specific Terms Used in a Ḥadīth of Ṣaḥīḥ al-Bukhārī",
      language: "en",
      description: "On the wording of a ḥadīth in Ṣaḥīḥ al-Bukhārī — a duʿā for the deceased, واغسله بالماء والثلج والبرد, “and wash him with water, snow and hail” — and why three forms of water are named where cleansing alone would have been said.",
      descriptionUr: "صحیح البخاری میں میّت کے لیے دعا کے الفاظ ”واغسلہ بالماء والثلج والبرد“ (اور اسے پانی، برف اور اولوں سے دھو دے) کے بارے میں سوال — کہ محض دھونے کے ذکر پر اکتفا کے بجائے پانی کی تین صورتوں کا ذکر کیوں فرمایا گیا۔",
      tags: ["حدیث", "دعا"],
      files: [
        { label: "English PDF", url: "files/my-fatawa/aik-hadees-ka-matlab-english.pdf" }
      ]
    },
    {
      id: "insurance-fidelity-liability-travel",
      title: "Fidelity, liability and travel insurance",
      language: "en",
      subtitle: "A travel company asks about insuring its directors and its clients.",
      date: "2024-12-25",
      updated: "2026-12-04",
      description: "May a company insure its directors, or advise clients to buy travel insurance?",
      tags: ["insurance", "riba", "gambling", "travel", "liability", "fidelity"],
      page: "posts/insurance-fidelity-liability-travel.html",
      alsoIn: "insurance-fidelity-liability-travel-urdu",
      files: [
        { label: "Signed fatwa (PDF)", url: "files/my-fatawa/insurance-fidelity-liability-travel-english.pdf" }
      ]
    },
    {
      id: "insurance-fidelity-liability-travel-urdu",
      title: "ٹریول، فیڈیلیٹی، لائی بیلیٹی اور جنرل کاروباری اِنشورنس",
      language: "ur",
      kind: "فتویٰ",
      date: "2024-12-25",
      updated: "2026-12-04",
      description: "A fatwā on fidelity, liability and travel insurance, with its evidence.",
      descriptionUr: "ایک ٹریول کمپنی کا سوال: کیا کمپنی اور اس کے ڈائریکٹر کی لائی بیلیٹی اور فیڈیلیٹی انشورنس کروانا، اور اپنے کلائنٹ کو ٹریول انشورنس کا مشورہ دینا شرعاً جائز ہے؟ حکم، اس کے دلائل، قانونی مجبوری کی صورت، اور دستخط شدہ اصل فتویٰ۔",
      tags: ["انشورنس", "سود", "جوا", "ٹریول", "لائی بیلیٹی"],
      page: "posts/insurance-fidelity-liability-travel-urdu.html",
      alsoIn: "insurance-fidelity-liability-travel",
      files: [
        { label: "Signed fatwa (PDF)", url: "files/my-fatawa/insurance-fidelity-liability-travel-urdu.pdf" }
      ]
    }
  ]
};
