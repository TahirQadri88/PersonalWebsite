/* ============================================================
   THIS IS THE ONLY FILE YOU NEED TO EDIT TO ADD OR CHANGE WORKS.
   See README.md for a walkthrough, or open admin.html to edit it
   through a form instead of by hand.

   A work looks like this:

   {
     id: "unique-english-slug",        // required, becomes work.html?work=unique-english-slug
     title: "عنوان",                    // required
     language: "ur",                   // "ur" = Nastaleeq, "ar" = Naskh, "en" = English
     kind: "رسالہ",                     // small label: رسالہ / چارٹ / پریزینٹیشن / ترجمہ و تخریج / مضمون / فتویٰ
     description: "One or two lines.",  // optional, English
     descriptionUr: "وہی بات اردو میں۔", // optional; on an Urdu work it
                                        // is shown first, English under it
     tags: ["حج و عمرہ"],               // optional, also searchable
     files: [                           // optional; leave out entirely if nothing is uploaded yet
       { label: "Urdu PDF", url: "files/my-file.pdf" },
       { label: "English PDF", url: "https://drive.google.com/..." }
     ]
   }

   A work with no `files` shows as "Not published yet" instead of a
   download button. That is normal and safe — add the files later.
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
        { label: "Signed fatwa, English PDF", url: "files/my-fatawa/insurance-fidelity-liability-travel-english.pdf" }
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
        { label: "Signed fatwa, Urdu PDF", url: "files/my-fatawa/insurance-fidelity-liability-travel-urdu.pdf" }
      ]
    }
  ]
};

/* A search index, generated at publish time from a post's own words —
   not meant to be hand-edited, and not part of the record above because
   the words themselves live in the post's own HTML file, not here. Only
   posts get an entry: a work or a fatwa's content is inside a PDF, which
   this cannot read into. */
window.siteContent.searchIndex = {
  "seeking-knowledge": {
    "text": "How did the early scholars think about knowledge? Three short sayings. 1. The key to both worlds Imām al-Rabīʿ ibn Sulaymān (رحمه الله) said that he heard Imām Muḥammad ibn Idrīs al-Shāfiʿī (رحمه الله) say: مَنْ أَرَادَ الدُّنْيَا فَعَلَيْهِ بِالْعِلْمِ، وَمَنْ أَرَادَ الْآخِرَةَ فَعَلَيْهِ بِالْعِلْمِ Whoever wants this world should hold fast to knowledge, and whoever wants the Hereafter should hold fast to knowledge.¹ 2. Knowledge takes no half-measures Imām al-Khaṭīb al-Baghdādī (رحمه الله) records this saying with his chain of narration: الْعِلْمُ شَيْءٌ لَا يُعْطِيكَ بَعْضَهُ حَتَّى تُعْطِيَهُ كُلَّكَ، وَأَنْتَ إِذَا أَعْطَيْتَهُ كُلَّكَ، مِنْ إِعْطَائِهِ الْبَعْضَ عَلَى خَطَرٍ Knowledge will not give you even a part of itself until you give it all of yourself. And even when you have given it everything, whether it gives you that part is still uncertain.² 3. The day you think you know Imām al-Ghazālī (رحمه الله) quotes ʿAbdullāh ibn al-Mubārak (رحمه الله): لَا يَزَالُ الْمَرْءُ عَالِمًا مَا طَلَبَ الْعِلْمَ، فَإِذَا ظَنَّ أَنَّهُ قَدْ عَلِمَ فَقَدْ جَهِلَ A person remains a scholar as long as he keeps seeking knowledge. The moment he thinks he has learnt it all, he has become ignorant.³ May Allah keep us steadfast in seeking beneficial knowledge and protect us from pride. Āmīn. References ‏¹ مناقب الشافعي للبيهقي لأبو بكر أحمد بن الحسين البيهقي، ٥٣ - باب ما يؤثر عن الشافعي، ﵀، في فضل العلم والترغيب في تعلمه وتعليمه والعمل به، ٢/ ١٣٩، مطبوعة: مكتبة دار التراث، القاهرة، الطبعة الأولى ١٣٩٠هـ-١٩٧٠م ‏² الفقيه والمتفقه - الخطيب البغدادي لأبو بكر أحمد بن علي بن ثابت الخطيب البغدادي، باب: ترتيب أحوال المبتدئ بالتفقه ينبغي للمبتدئ إذا حضر مجلس التفقه، أن يقرب من الفقيه، حتى يكون بحيث لا يخفى عنه شيء مما يقوله، ويصمت ويصغي إلى كلامه، ٢/ ٢٠٤، مطبوعة: دار ابن الجوزي - السعودية، الطبعة الثانية ١٤٢١هـ ‏³ إحياء علوم الدين لأبو حامد محمد بن محمد الغزالي الطوسي، ربع العبادات، كتاب العلم، الباب السادس في آفات العلم وبيان علامات علما الآخرة والعلماء السوء، ١/ ٥٩، مطبوعة: دار المعرفة، بيروت"
  },
  "talab-e-ilm": {
    "text": "ہمارے اسلاف علم کو کس نظر سے دیکھتے تھے؟ تین مختصر اقوال ملاحظہ فرمائیں۔ ۱۔ دنیا اور آخرت کی کنجی امام ربیع بن سلیمان رحمہ اللہ کہتے ہیں کہ میں نے امام محمد بن ادریس شافعی رحمہ اللہ کو فرماتے سنا: مَنْ أَرَادَ الدُّنْيَا فَعَلَيْهِ بِالْعِلْمِ، وَمَنْ أَرَادَ الْآخِرَةَ فَعَلَيْهِ بِالْعِلْمِ جو دنیا چاہتا ہے وہ علم کو لازم پکڑے، اور جو آخرت چاہتا ہے وہ بھی علم کو لازم پکڑے۔¹ ۲۔ علم آدھا دل قبول نہیں کرتا امام خطیب بغدادی رحمہ اللہ نے اپنی سند کے ساتھ یہ قول نقل کیا ہے: الْعِلْمُ شَيْءٌ لَا يُعْطِيكَ بَعْضَهُ حَتَّى تُعْطِيَهُ كُلَّكَ، وَأَنْتَ إِذَا أَعْطَيْتَهُ كُلَّكَ، مِنْ إِعْطَائِهِ الْبَعْضَ عَلَى خَطَرٍ علم ایسی چیز ہے کہ جب تک تم اپنا سب کچھ اسے نہ سونپ دو، وہ اپنا تھوڑا سا حصہ بھی تمہیں نہیں دیتا۔ اور جب سب کچھ سونپ دو، تب بھی اس کا تھوڑا سا حصہ مل جانا یقینی نہیں۔² ۳۔ جس نے کہا ”میں جان گیا“ امام غزالی رحمہ اللہ نقل فرماتے ہیں کہ حضرت عبد اللہ بن مبارک رحمہ اللہ نے فرمایا: لَا يَزَالُ الْمَرْءُ عَالِمًا مَا طَلَبَ الْعِلْمَ، فَإِذَا ظَنَّ أَنَّهُ قَدْ عَلِمَ فَقَدْ جَهِلَ آدمی اس وقت تک عالم رہتا ہے جب تک علم کی طلب میں لگا رہے۔ جب اس نے یہ سمجھ لیا کہ میں نے سب جان لیا، تو وہ جاہل ہو گیا۔³ اللہ تعالیٰ ہمیں علمِ نافع کی طلب میں ثابت قدم رکھے اور تکبر سے محفوظ فرمائے۔ آمین یا رب العالمین! حوالہ جات ‏¹ مناقب الشافعي للبيهقي لأبو بكر أحمد بن الحسين البيهقي، ٥٣ - باب ما يؤثر عن الشافعي، ﵀، في فضل العلم والترغيب في تعلمه وتعليمه والعمل به، ٢/ ١٣٩، مطبوعة: مكتبة دار التراث، القاهرة، الطبعة الأولى ١٣٩٠هـ-١٩٧٠م ‏² الفقيه والمتفقه - الخطيب البغدادي لأبو بكر أحمد بن علي بن ثابت الخطيب البغدادي، باب: ترتيب أحوال المبتدئ بالتفقه ينبغي للمبتدئ إذا حضر مجلس التفقه، أن يقرب من الفقيه، حتى يكون بحيث لا يخفى عنه شيء مما يقوله، ويصمت ويصغي إلى كلامه، ٢/ ٢٠٤، مطبوعة: دار ابن الجوزي - السعودية، الطبعة الثانية ١٤٢١هـ ‏³ إحياء علوم الدين لأبو حامد محمد بن محمد الغزالي الطوسي، ربع العبادات، كتاب العلم، الباب السادس في آفات العلم وبيان علامات علما الآخرة والعلماء السوء، ١/ ٥٩، مطبوعة: دار المعرفة، بيروت"
  },
  "bahs-o-takrar": {
    "text": "‏چنانچہ علامہ شمس الدین محمد بن احمد بن عثمان ذہبی شافعی متوفی ۷۴۸ھ لکھتے ہیں: قَالَ الرَّبِيْعُ: سَمِعْتُ الشَّافِعِيَّ يَقُوْلُ: المِرَاءُ فِي الدِّيْنِ يُقَسِّي القَلْبَ، وَيُورِثُ الضَّغَائِنَ ‏سير أعلام النبلاء - ط الرسالة لشمس الدين، محمد بن أحمد بن عثمان الذهبي، الجزء ١٠ [طبقة ١٠، ١١، ١٢]، تابع: الطبقة العاشرة، ١ - الإمام الشافعي محمد بن إدريس بن العباس، ١٠/ ٢٨، مطبوعة: مؤسسة الرسالة، الطبعة الثالثة ١٤٠٥هـ-١٩٨٥م ‏یعنی، امام ربیع بن سلیمان مرادی رحمہ اللہ کہتے ہیں: ‏میں نے امام محمد بن ادریس شافعی رحمہ اللہ کو فرماتے سنا: ‏دین کے معاملے میں بحث و تکرار دل کو سخت کر دیتی ہے اور دلوں میں کینہ پیدا کرتی ہے۔"
  },
  "zaban-ki-hifazat": {
    "text": "‏رسول اللہ ﷺ نے ارشاد فرمایا: ‏عَنْ أَبِي هُرَيْرَةَ رضي الله عنه، عَنِ النَّبِيِّ ﷺ قَالَ: ‏«إِنَّ الْعَبْدَ لَيَتَكَلَّمُ بِالْكَلِمَةِ مِنْ رِضْوَانِ اللَّهِ لَا يُلْقِي لَهَا بَالًا، يَرْفَعُ اللَّهُ بِهَا دَرَجَاتٍ، وَإِنَّ الْعَبْدَ لَيَتَكَلَّمُ بِالْكَلِمَةِ مِنْ سَخَطِ اللَّهِ لَا يُلْقِي لَهَا بَالًا، يَهْوِي بِهَا فِي جَهَنَّمَ» ‏ترجمہ: بے شک، بندہ کبھی اللہ تعالیٰ کی خوشنودی کی کوئی بات کہہ دیتا ہے، حالاں کہ وہ اس بات کو زیادہ اہمیت بھی نہیں دیتا، مگر اللہ تعالیٰ اسی بات کے سبب اس کے درجات بلند فرما دیتا ہے۔ اور کبھی بندہ اللہ تعالیٰ کی ناراضی کی کوئی بات کہہ بیٹھتا ہے، حالاں کہ اسے اس کی سنگینی کا احساس بھی نہیں ہوتا، مگر وہی بات اسے جہنم میں جا گراتی ہے۔ ‏صحيح البخاري - ط السلطانية لأبو عبد الله، محمد بن إسماعيل بن إبراهيم بن المغيرة ابن بردزبه البخاري الجعفي، كتاب الرقاق، باب حفظ اللسان، ٨/ ١٠١، مطبوعة: دار طوق النجاة، الطبعة السلطانية، بالمطبعة الكبرى الأميرية، ببولاق مصر، ١٣١١ هـ، بأمر السلطان عبد الحميد الثاني ‏ایک اور حدیثِ مبارک میں رسول اللہ ﷺ نے ارشاد فرمایا: ‏«إِنَّ الرَّجُلَ لَيَتَكَلَّمُ بِالْكَلِمَةِ لَا يَرَى بِهَا بَأْسًا، يَهْوِي بِهَا سَبْعِينَ خَرِيفًا فِي النَّارِ» ‏ترجمہ: آدمی کبھی ایسی بات کہہ دیتا ہے جسے وہ معمولی سمجھتا ہے اور اس میں کوئی حرج نہیں جانتا، مگر اسی بات کے سبب وہ ستر سال کی مسافت تک جہنم میں جا گرتا ہے۔ ‏سنن الترمذي - ت بشار لأبو عيسى محمد بن عيسى الترمذي، أبواب الزهد عن رسول الله ﷺ، باب فيمن تكلم بكلمة يضحك بها الناس، ٤/ ١٤٦، مطبوعة: دار الغرب الإسلامي، بيروت، الطبعة الأولى ١٩٩٦م ‏امام ترمذی رحمہ اللہ نے اسے حسن غریب قرار دیا ہے۔ ‏زبان سے نکلنے والا ہر لفظ اہم ہے۔ بولنے سے پہلے سوچیں کہ کہیں ہماری کوئی بات اللہ تعالیٰ کی ناراضی کا سبب تو نہیں بن رہی۔ اپنی زبان کو خیر، سچائی اور نیکی کا ذریعہ بنائیے۔ ‏اللہ تعالیٰ ہمیں اپنی زبان کی حفاظت کرنے، سوچ سمجھ کر بات کرنے اور اپنی رضا کے مطابق کلام کرنے کی توفیق عطا فرمائے۔ آمین یا رب العالمین!"
  },
  "technology-shapes-people": {
    "text": "If you work in tech, this one is for you. Our ancestors had the wheel and fire. Those were tools: they did their job and stopped there. What we build today goes much further. It shapes what people believe, what they want and how they feel. Social media showed the world Palestine in a way no newspaper ever had. The same apps have left millions anxious and unable to stay with a single thought. Now AI is fast becoming the filter through which people read, write and learn. So before we ask whether something works, we should ask what it does to the person on the other side of the screen. Imām al-Ghazālī رحمه الله set the measure nine centuries ago: وَمَقْصُودُ الشَّرْعِ مِنَ الْخَلْقِ خَمْسَةٌ: أَنْ يَحْفَظَ عَلَيْهِمْ دِينَهُمْ وَنَفْسَهُمْ وَعَقْلَهُمْ وَنَسْلَهُمْ وَمَالَهُمْ “The Sharīʿah aims to protect five things in people: their faith, their life, their mind, their family line and their wealth. Whatever protects these is good. Whatever destroys them is harm.” By that measure, an app designed to steal attention is harming the mind, and a platform that carries truth is serving the dīn. Build with that in mind, and let the world see the goodness of Islam in what we make. al-Mustaṣfā, Imām al-Ghazālī, p. 174 (Dār al-Kutub al-ʿIlmiyyah, 1st ed., 1413/1993)"
  },
  "hunar-nahin-amanat": {
    "text": "اگر آپ ٹیکنالوجی میں کام کرتے ہیں تو یہ چند باتیں آپ کے لیے ہیں۔ پہیہ ایجاد ہوا اور آگ کا استعمال سیکھا گیا، مگر یہ سب صرف اوزار تھے؛ کام آئے اور بات ختم۔ آج کی ایجادات اس سے کہیں آگے ہیں۔ یہ انسان کی سوچ، اس کی خواہشات اور اس کے جذبات تک کو بدل دیتی ہیں۔ سوشل میڈیا ہی نے فلسطین کی سچائی دنیا کو اس طرح دکھائی جو کوئی اخبار نہ دکھا سکا۔ اور یہی ایپس (Apps) ہیں جنہوں نے لاکھوں لوگوں کو بے چین کر دیا، یہاں تک کہ کسی ایک بات پر دھیان جمانا بھی مشکل ہو گیا۔ اب اے آئی وہ بنیادی ذریعہ بنتا جا رہا ہے جس سے لوگ پڑھتے، لکھتے اور سیکھتے ہیں۔ اس لیے ٹیکنالوجی سے کچھ بناتے وقت پہلا سوال یہ نہیں کہ یہ چلتا ہے یا نہیں۔ اصل سوال یہ ہے کہ اسکرین کے دوسری طرف بیٹھے انسان پر اس کا کیا اثر ہو رہا ہے۔ امام غزالی رحمۃ اللہ علیہ نو سو سال پہلے یہ معیار بتا گئے: وَمَقْصُودُ الشَّرْعِ مِنَ الْخَلْقِ خَمْسَةٌ: أَنْ يَحْفَظَ عَلَيْهِمْ دِينَهُمْ وَنَفْسَهُمْ وَعَقْلَهُمْ وَنَسْلَهُمْ وَمَالَهُمْ ”شریعت لوگوں کی پانچ چیزوں کی حفاظت چاہتی ہے: ان کا دین، ان کی جان، ان کی عقل، ان کی نسل اور ان کا مال۔ جو چیز ان کی حفاظت کرے وہ بھلائی ہے، اور جو انہیں نقصان پہنچائے وہ برائی ہے۔“ اس معیار پر دیکھیں تو لوگوں کا دھیان چرانے والی ایپ عقل کو نقصان پہنچاتی ہے، اور سچ پھیلانے والا پلیٹ فارم دین اور مخلوق کی خدمت کرتا ہے۔ آئیے اسی معیار پر کام کریں، اور اپنی بنائی ہوئی چیزوں سے دنیا کو اسلام کی خوبصورتی دکھائیں۔ حوالہ ‏المستصفى لأبي حامد محمد بن محمد الغزالي الطوسي، القطب الثاني في أدلة الأحكام، الأصل الرابع من الأصول الموهومة الاستصلاح، ص ١٧٤، مطبوعة: دار الكتب العلمية، الطبعة الأولى ١٤١٣هـ-١٩٩٣م"
  },
  "the-strong-and-the-trustworthy": {
    "text": "In Sūrah al-Qaṣaṣ, Allah سبحانه وتعالى says: ﴿قالَت إِحداهُما يا أَبَتِ استَأجِرهُ إِنَّ خَيرَ مَنِ استَأجَرتَ القَوِيُّ الأَمينُ﴾ Sūrah al-Qaṣaṣ (28:26) Translation: One of the two said, “O my father, hire him. Indeed, the best one you can hire is the one who is strong and trustworthy.” Choosing whom to employ is an important decision. Yet people are usually taken on because of a good conversation, a relative’s recommendation or a passing impression. Sūrah al-Qaṣaṣ describes an agreement made in Madyan between two noble Prophets of Allah (عليهما السلام). From it the scholars have drawn valuable guidance on selecting a worker, assessing him, and the responsibilities of the employer. 1. Good character shows even before employment Sayyidunā Mūsā (عليه السلام) came from Egypt to Madyan, placing his trust in Allah. At the well he saw two young women standing to one side, holding back their flock, while a crowd of shepherds watered theirs. When he asked, they told him that they could not water their animals until these men had finished, and that their father was very old (al-Qaṣaṣ: 23). No one had asked him, and there was no hope of reward. Even so, he removed the rock over the well that it took ten men to move, and watered their flock.¹ Then he withdrew into the shade and supplicated to Allah سبحانه with great humility. The lesson for us is that a person’s true worth is recognised by what he does without any motive of gain. 2. Integrity in financial matters The noble father of these young women, Sayyidunā Shuʿayb (عليه السلام), invited him, listened to his account and reassured him. He then offered him food. Sayyidunā Mūsā (عليه السلام) declined, saying that his household did not trade its religion even for the earth filled with gold. Only when Sayyidunā Shuʿayb (عليه السلام) made clear that this was not payment for the watering, but the hospitality of his forefathers, did he accept the meal.² Even as a traveller in need, Sayyidunā Mūsā (عليه السلام) would not accept anything in return for a good deed. Whomever we employ, this is the standard of honesty we should look for. 3. Trustworthiness is tested in solitude After the events at the well, one of the daughters came with her father’s message. Out of modesty and respect, Sayyidunā Mūsā (عليه السلام) asked her to walk behind him and point out the way.³ His gaze remained lowered.⁴ This was a quiet road with no one to see. Amānah (امانة) is not only the safekeeping of wealth. It is character that holds firm even in solitude. 4. Decide on evidence When the daughter said, hire him, Sayyidunā Shuʿayb (عليه السلام) asked her how she knew of his strength and trustworthiness. She told him what she had observed: “The heavy rock he lifted, his lowered gaze, and his asking her to walk behind him.”⁴ Every employer should ask the same question of every reference and recommendation, and even of his own first impression: How is this known? What is the source of the claim? 5. Both qualities are necessary Under this verse, the Ḥanafī mufassir Imām Ḥāfiẓ al-Dīn al-Nasafī (رحمه الله) says that This is a most comprehensive statement. When the one handling your affairs combines competence and trustworthiness, the heart is at ease and the purpose is fulfilled.⁵ With competence but no trustworthiness, the employer is never free of worry. With trustworthiness but no competence, the work is left incomplete. That is why the noble verse mentions both qualities together. 6. Value the opinion of those who have observed Sayyidunā Shuʿayb (عليه السلام) accepted his daughter’s advice. Sayyidunā ʿAbdullāh ibn Masʿūd (رضي الله عنه) counted her among the three people with the keenest insight into others. The other two are Sayyidunā Abū Bakr al-Ṣiddīq (رضي الله عنه), who chose Sayyidunā ʿUmar al-Fārūq (رضي الله عنه) as his successor, and the ʿAzīz of Egypt, who told his wife to honour Sayyidunā Yūsuf (عليه السلام).⁶ 7. The employer’s responsibility: clear terms and gentle treatment Sayyidunā Shuʿayb (عليه السلام) settled the matter clearly from the very beginning: Eight years of service were binding, and completing ten was left to the choice of Sayyidunā Mūsā (عليه السلام). He also said that he did not wish to place any hardship on him, and that, in shā’ Allāh, he would find him among the righteous (al-Qaṣaṣ: 27). Sayyidunā Mūsā (عليه السلام) accepted in the same spirit: whichever of the two terms he completed, there would be no injustice against him, and Allah is guardian over what they said (al-Qaṣaṣ: 28). A fixed term, a choice to extend, a promise of no harshness, and Allah’s watch over both parties. What a beautiful way to agree! Most disputes between employers and employees today arise from neglecting exactly these things. 8. Lawful work for a wage is dignified Imām al-Shāfiʿī (رحمه الله) drew from this passage that Allah mentions ijārah in His Book, and that some of His chosen Prophets (عليهم السلام) undertook it.⁷ Imām al-Qurṭubī (رحمه الله) says that ijārah (engaging services for a wage) was lawful and well known among them, and has remained so in every sacred law, since human life cannot be sustained without it.² When a noble Prophet of Allah (عليه السلام) undertook such service, no Muslim should feel ashamed of lawful work, and no employer should look down upon those who labour. References ‏¹ الدر المنثور في التفسير بالمأثور لعبد الرحمن بن أبي بكر، جلال الدين السيوطي، القصص، ٢٣، ٦/ ٤٠٥، مطبوعة: دار الفكر، بيروت ‏² تفسير القرطبي = الجامع لأحكام القرآن لأبو عبد الله، محمد بن أحمد الأنصاري القرطبي، سورة القصص، سورة القصص (٢٨)، ١٣/ ٢٧١، مطبوعة: دار الكتب المصرية، القاهرة، الطبعة الثانية ١٣٨٤هـ-١٩٦٤م ‏³ المستدرك على الصحيحين - ط الرسالة لأبو عبد الله محمد بن عبد الله الحاكم النيسابوري، كتاب التفسير، ٢٨ - ومن سورة القصص، ٤/ ٤١٩، مطبوعة: دار الرسالة العالمية، الطبعة الأولى ١٤٣٩هـ-٢٠١٨م ‏⁴ شرح الشفا للملا علي القاري الهروي الحنفي، الجزء الأول، القسم الأول في تعظيم العلي الأعلى جل وعلا، الباب الثاني في تكميل الله تعالى له المحاسن خلقا وخلقا، فصل اعلم وفقنا الله تعالى وإياك أن صفات جميع الأنبياء والرسل عليهم الصلاة والسلام، ١/ ٣٣٢، مطبوعة: دار الكتب العلمية، بيروت - لبنان، الطبعة الأولى ١٤٢١هـ-٢٠٠١م ‏⁵ تفسير النسفي = مدارك التنزيل وحقائق التأويل لأبو البركات عبد الله بن أحمد بن محمود حافظ الدين النسفي، القصص، ٢٦، ٢/ ٦٣٨، مطبوعة: دار الكلم الطيب، بيروت، الطبعة الأولى ١٤١٩هـ-١٩٩٨م ‏⁶ المصنف - ابن أبي شيبة - ت الحوت لأبو بكر عبد الله بن محمد بن أبي شيبة الكوفي العبسي، ٣٦ - كتاب المغازي، ما جاء في خلافة عمر بن الخطاب، ٧/ ٤٣٥، رقم: ٣٧٠٥٨، مطبوعة: (دار التاج - لبنان)، (مكتبة الرشد - الرياض)، الطبعة الأولى ١٤٠٩هـ-١٩٨٩م ‏⁷ تفسير الإمام الشافعي للشافعي أبو عبد الله محمد بن إدريس بن العباس بن عثمان بن شافع بن عبد المطلب بن عبد مناف المطلبي القرشي المكي، جمع وتحقيق: د. أحمد بن مصطفى الفرّان، سورة القصص، قال الله ﷿، ٣/ ١١٦٧، مطبوعة: دار التدمرية - المملكة العربية السعودية، الطبعة الأولى ١٤٢٧هـ-٢٠٠٦م"
  },
  "qawi-aur-ameen": {
    "text": "کسی کو ملازم رکھنا ایک اہم فیصلہ ہے، مگر عموماً اچھی گفتگو، کسی عزیز کی سفارش یا سرسری تاثر پر آدمی رکھ لیا جاتا ہے۔ سورۂ قصص میں اللہ تعالیٰ کے دو جلیل القدر انبیاء علیہما السلام کے درمیان مدین میں طے پانے والے ایک معاہدے کا ذکر ہے۔اللہ تعالی فرماتا ہے: ‏﴿قالَت إِحداهُما يا أَبَتِ استَأجِرهُ إِنَّ خَيرَ مَنِ استَأجَرتَ القَوِيُّ الأَمينُ﴾ (القصص:٢٨/ ٢٦) ترجمہ: ان میں سے ایک نے عرض کیا: ابا جان! انہیں اجرت پر رکھ لیجیے، بے شک بہترین وہ ہے جسے آپ اجرت پر رکھیں جو قوت والا بھی ہو اور امانت دار بھی۔ علماء نے اس آیت سے ملازم کے انتخاب، اس کی جانچ اور مالک کی ذمہ داریوں کے بارے میں بڑی قیمتی رہنمائی اخذ کی ہے۔ ۱۔ اچھا کردار ملازمت سے پہلے بھی ظاہر ہوتا ہے حضرت سیدنا موسیٰ علیہ السلام اللہ تعالیٰ پر توکل کرتے ہوئے مصر سے مدین تشریف لائے۔ وہاں کنویں پر ملاحظہ فرمایا کہ دو صاحبزادیاں اپنی بکریاں روکے ایک طرف کھڑی ہیں اور چرواہوں کا ہجوم پانی پلا رہا ہے۔ دریافت فرمانے پر انہوں نے عرض کیا کہ جب تک یہ لوگ فارغ نہ ہو جائیں ہم پانی نہیں پلا سکتیں، اور ہمارے والد بہت ضعیف ہیں (القصص: ۲۳)۔ نہ کسی نے درخواست کی تھی، نہ کسی صلے کی امید تھی۔ اس کے باوجود آپ علیہ السلام نے کنویں پر رکھا ہوا وہ پتھر ہٹایا جسے دس آدمی مل کر ہٹاتے تھے، اور ان کی بکریوں کو سیراب فرما دیا۔¹ پھر سائے میں تشریف لے گئے اور بڑی عاجزی کے ساتھ اپنے رب کی بارگاہ میں دعا کی۔ ہمارے لیے سبق یہ ہے کہ آدمی کی اصل قدر اس کے اس عمل سے پہچانی جاتی ہے جو وہ بغیر کسی غرض کے کرتا ہے۔ ۲۔ مالی معاملات میں دیانت ان صاحبزادیوں کے والدِ ماجد حضرت شعیب علیہ السلام، نے آپ کو مدعو فرمایا، آپ کا حال سنا اور تسلی دی۔ پھر کھانا پیش فرمایا۔ حضرت سیدنا موسیٰ علیہ السلام نے اسے قبول کرنے سے انکار فرمایا اور ارشاد فرمایا کہ ہم ایسے گھرانے سے ہیں جو زمین بھر سونے کے عوض بھی اپنے دیِن کا سودا نہیں کرتے۔ جب حضرت سیدنا شعیب علیہ السلام نے واضح فرمایا کہ یہ پانی پلانے کا عوض نہیں، بلکہ مہمان نوازی میرے آباء و اجداد کی روایت ہے، تب آپ نے کھانا تناول فرمایا۔² پردیس اور حاجت کے عالم میں بھی گوارا نہ فرمایا کہ نیکی کسی عوض میں بدل لیا جائے۔ ہم جسے بھی ملازم رکھیں۔ اس میں دیانت کا معیار تلاش کرنا چاہیے۔ ۳۔ امانت تنہائی میں آزمائی جاتی ہے کنویں کے واقعہ کے بعد جب ایک صاحبزادی والدِ ماجد کا پیغام لے کر حاضر ہوئیں تو آپ علیہ السلام نے حیا اور پاسِ ادب کے سبب فرمایا کہ آپ میرے پیچھے چلیں اور راستہ بتاتی جائیں۔³ آپ کی نگاہیں جھکی رہیں۔⁴ یہ ایک سنسان راستہ تھا جہاں کوئی دیکھنے والا نہ تھا۔ امانت صرف مال کی حفاظت کا نام نہیں، بلکہ یہ اس کردار کا نام ہے جو تنہائی میں بھی قائم رہے۔ ۴۔ فیصلہ دلیل کی بنیاد پر جب صاحبزادی نے عرض کیا کہ انہیں ملازم رکھ لیجیے، تو حضرت سیدنا شعیب علیہ السلام نے دریافت فرمایا کہ تمہیں ان کی قوت اور امانت کا کیسے علم ہوا؟ انہوں نے اپنا مشاہدہ عرض کیا:  بھاری پتھر اٹھانا، نگاہیں جھکائے رکھنا، اور اپنے پیچھے چلنے کا فرمانا۔⁴ ہر مالک (employer) کو ہر ریفرنس اور سفارش کے بارے میں، بلکہ اپنی پہلی رائے کے بارے میں بھی، یہی سوال کرنا چاہیے: یہ بات کیسے معلوم ہوئی؟ اس کا مصدر (source) کیا ہے؟ ۵۔ دونوں صفات ضروری ہیں اس آیت کے تحت حنفی مفسر امام حافظ الدین نسفی رحمہ اللہ فرماتے ہیں کہ یہ نہایت جامع کلام ہے۔ جب آپ کا کام سنبھالنے والے میں اہلیت اور امانت دونوں جمع ہوں تو دل مطمئن ہو جاتا ہے اور مقصد پورا ہو جاتا ہے۔⁵ اہلیت ہو مگر امانت نہ ہو تو مالک ہمیشہ فکرمند رہتا ہے۔ امانت ہو مگر اہلیت نہ ہو تو کام ادھورا رہ جاتا ہے۔ اسی لیے آیتِ کریمہ میں دونوں صفات ایک ساتھ ذکر ہوئی ہیں۔ ۶۔ مشاہدہ رکھنے والوں کی رائے کی قدر حضرت سیدنا شعیب علیہ السلام نے صاحبزادی کی رائے قبول فرمائی۔ حضرت سیدنا عبداللہ بن مسعود رضی اللہ عنہ نے انہیں ان تین ہستیوں میں شمار فرمایا جو سب سے بڑھ کر مردم شناس تھیں۔ باقی دو حضرت سیدنا ابوبکر صدیق رضی اللہ عنہ ہیں، جنہوں نے حضرت سیدنا عمر فاروق رضی اللہ عنہ کو اپنا جانشین منتخب فرمایا، اور عزیزِ مصر، جس نے اپنی بیوی کو حضرت سیدنا یوسف علیہ السلام کی تکریم کا کہا۔⁶ ۷۔ مالک کی ذمہ داری: واضح شرائط اور نرم برتاؤ حضرت سیدنا شعیب علیہ السلام نے معاملہ ابتداء ہی میں صاف صاف طے فرمایا: آٹھ سال کی مدت لازم، اور دس سال پورے کرنا حضرت سیدنا موسیٰ علیہ السلام کی اپنی مرضی پر۔ ساتھ ہی ارشاد فرمایا کہ میں آپ پر کوئی مشقت نہیں ڈالنا چاہتا، اور ان شاء اللہ آپ مجھے نیکوں میں سے پائیں گے (القصص: ۲۷)۔ حضرت سیدنا موسیٰ علیہ السلام نے بھی اسی انداز میں قبول فرمایا کہ دونوں میں سے جو مدت بھی پوری کروں مجھ پر کوئی زیادتی نہ ہو، اور ہماری بات پر اللہ تعالیٰ نگہبان ہے (القصص: ۲۸)۔ مدت کا تعین، اضافے کا اختیار، سختی نہ کرنے کا وعدہ، اور دونوں فریقوں پر اللہ تعالیٰ کی نگہبانی۔ کیا خوب انداز ہے! آج مالک اور ملازم کے اکثر تنازعات انہی باتوں کو نظرانداز کرنے سے پیدا ہوتے ہیں۔ ۸۔ حلال اجرت کا کام باوقار ہے امام شافعی رحمہ اللہ نے اسی مقام سے استدلال فرمایا کہ: اللہ تعالیٰ نے اپنی کتاب میں اجارہ کا ذکر فرمایا اور اس کے بعض برگزیدہ انبیاء علیہم السلام نے اسے اختیار فرمایا۔⁷ امام قرطبی رحمہ اللہ فرماتے ہیں کہ: اجارہ (اُجرت پر خدمات کا لینا) ان کے ہاں جائز اور معروف تھا، اور ہر شریعت میں ایسا ہی رہا، کیونکہ انسانی زندگی اس کے بغیر قائم نہیں رہ سکتی۔² جب اللہ تعالیٰ کے ایک جلیل القدر نبی علیہ السلام نے یہ خدمت اختیار فرمائی، تو کسی مسلمان کو حلال کام میں عار محسوس نہیں کرنی چاہیے، اور نہ کسی مالک کو محنت کرنے والوں کو حقیر جاننا چاہیے۔ حوالہ جات ‏¹ الدر المنثور في التفسير بالمأثور لعبد الرحمن بن أبي بكر، جلال الدين السيوطي، القصص، ٢٣، ٦/ ٤٠٥، مطبوعة: دار الفكر، بيروت ‏² تفسير القرطبي = الجامع لأحكام القرآن لأبو عبد الله، محمد بن أحمد الأنصاري القرطبي، سورة القصص، سورة القصص (٢٨)، ١٣/ ٢٧١، مطبوعة: دار الكتب المصرية، القاهرة، الطبعة الثانية ١٣٨٤هـ-١٩٦٤م ‏³ المستدرك على الصحيحين - ط الرسالة لأبو عبد الله محمد بن عبد الله الحاكم النيسابوري، كتاب التفسير، ٢٨ - ومن سورة القصص، ٤/ ٤١٩، مطبوعة: دار الرسالة العالمية، الطبعة الأولى ١٤٣٩هـ-٢٠١٨م ‏⁴ شرح الشفا للملا علي القاري الهروي الحنفي، الجزء الأول، القسم الأول في تعظيم العلي الأعلى جل وعلا، الباب الثاني في تكميل الله تعالى له المحاسن خلقا وخلقا، فصل اعلم وفقنا الله تعالى وإياك أن صفات جميع الأنبياء والرسل عليهم الصلاة والسلام، ١/ ٣٣٢، مطبوعة: دار الكتب العلمية، بيروت - لبنان، الطبعة الأولى ١٤٢١هـ-٢٠٠١م ‏⁵ تفسير النسفي = مدارك التنزيل وحقائق التأويل لأبو البركات عبد الله بن أحمد بن محمود حافظ الدين النسفي، القصص، ٢٦، ٢/ ٦٣٨، مطبوعة: دار الكلم الطيب، بيروت، الطبعة الأولى ١٤١٩هـ-١٩٩٨م ‏⁶ المصنف - ابن أبي شيبة - ت الحوت لأبو بكر عبد الله بن محمد بن أبي شيبة الكوفي العبسي، ٣٦ - كتاب المغازي، ما جاء في خلافة عمر بن الخطاب، ٧/ ٤٣٤، مطبوعة: (دار التاج - لبنان)، (مكتبة الرشد - الرياض)،، الطبعة الأولى ١٤٠٩هـ-١٩٨٩م ‏⁷ تفسير الإمام الشافعي، للشافعي أبو عبد الله محمد بن إدريس بن العباس بن عثمان بن شافع بن عبد المطلب بن عبد مناف المطلبي القرشي المكي، سورة القصص، قال الله ﷿، ٣/ ١١٦٧، مطبوعة: دار التدمرية - المملكة العربية السعودية"
  },
  "log-barabar-kyun-nahin": {
    "text": "آیت کریمہ نَحْنُ قَسَمْنَا بَيْنَهُم مَّعِيشَتَهُمْ فِي الْحَيَاةِ الدُّنْيَا وَرَفَعْنَا بَعْضَهُمْ فَوْقَ بَعْضٍ دَرَجَاتٍ لِّيَتَّخِذَ بَعْضُهُم بَعْضًا سُخْرِيًّا وَرَحْمَتُ رَبِّكَ خَيْرٌ مِّمَّا يَجْمَعُونَ. (سورۃ الزخرف، آیت ۳۲) دنیا کی زندگی میں ان کے درمیان ان کی روزی (بھی) ہم نے ہی تقسیم کی ہے اور ہم نے ان میں ایک کو دوسرے پر کئی درجے بلندکیا ہے تاکہ ان میں ایک دوسرے کو اپنا خادم بنائے اور تمہارے رب کی رحمت اس سے بہتر ہے جو وہ جمع کررہے ہیں۔ سب ایک جیسے نہیں ہیں کچھ طاقتور ہیں، کچھ کمزور۔ کچھ علم والے ہیں، کچھ کم علم۔ کچھ ہنر رکھتے ہیں، کچھ نہیں۔ کچھ مشہور ہو جاتے ہیں، کچھ گمنام رہ جاتے ہیں۔ کچھ مالدار ہیں، کچھ تنگ دست۔ کچھ اونچے مرتبے والے ہیں، کچھ سادہ زندگی گزارتے ہیں۔ یہ سب فرق اتفاقیہ نہیں۔ اس فرق کی وجہ اگر اللہ سب کو بالکل برابر بنا دیتا ایک جیسی طاقت، ایک جیسا علم، ایک جیسا مال، ایک جیسا مرتبہ، تو پھر کوئی کسی کا محتاج نہ رہتا۔ کوئی کسی کی مدد نہ کرتا۔ معاشرہ نہیں چل سکتا تھا۔ یہی فرق لوگوں کو ایک دوسرے کا محتاج بناتا ہے۔ اور اسی محتاجی سے دنیا کا نظام چلتا ہے۔ آخر میں ایک بات آیت کے آخر میں اللہ یاد دلاتا ہے: تمہارے رب کی رحمت اس مال سے کہیں بہتر ہے جو لوگ جمع کرتے رہتے ہیں۔ تفسير الرازي = مفاتيح الغيب أو التفسير الكبير لأبو عبد الله محمد بن عمر بن الحسن بن الحسين التيمي الرازي الملقب بفخر الدين الرازي خطيب الري، الزخرف:٤٣/ ٣٢، تحت الآية: ٣٢، ٢٧/ ٦٣٠، مطبوعة: دار إحياء التراث العربي، بيروت، الطبعة الثالثة - ١٤٢٠هـ"
  },
  "wisdom-behind-our-differences": {
    "text": "The Ayah نَحْنُ قَسَمْنَا بَيْنَهُم مَّعِيشَتَهُمْ فِي الْحَيَاةِ الدُّنْيَا وَرَفَعْنَا بَعْضَهُمْ فَوْقَ بَعْضٍ دَرَجَاتٍ لِّيَتَّخِذَ بَعْضُهُم بَعْضًا سُخْرِيًّا وَرَحْمَتُ رَبِّكَ خَيْرٌ مِّمَّا يَجْمَعُونَ Sūrah az-Zukhruf (43:32) Allah says He has distributed people’s livelihood in this world and raised some above others in ranks — so that some of them can serve others. People Are Not the Same Not everyone is equal. Some are strong, some are weak. Some have knowledge, some don’t. Some are skilled, some struggle. Some are well-known, some remain unknown. Some have wealth, some have very little. Some hold high status, others live quietly. These differences aren’t random. Why These Differences Exist If Allah had made everyone equal in every way — same strength, same knowledge, same money, same position — then no one would need anyone else. There would be no reason for people to help or serve one another. Society would fall apart. The differences create interdependence. That is how human life keeps moving. A Final Reminder And at the end of the ayah, Allah reminds us: His mercy is far better than all the wealth people keep gathering. Tafsīr al-Rāzī (Fakhr al-Dīn al-Rāzī, d. 606 AH) on Sūrah az-Zukhruf 43:32. تفسير الرازي = مفاتيح الغيب أو التفسير الكبير لأبو عبد الله محمد بن عمر بن الحسن بن الحسين التيمي الرازي الملقب بفخر الدين الرازي خطيب الري، الزخرف:٤٣/ ٣٢، تحت الآية: ٣٢، ٢٧/ ٦٣٠، مطبوعة: دار إحياء التراث العربي، بيروت، الطبعة الثالثة - ١٤٢٠هـ"
  },
  "books-that-arent-coming-back": {
    "text": "Millions of books were bought, then cut apart In a warehouse, a machine takes the spine off a book, the loose pages run through a scanner, and the paper goes to recycling. The American company Anthropic did this to millions of print books it had purchased, to train its AI model. Court documents show it hired Tom Turvey, formerly of Google Books, in February 2024 and tasked him with obtaining “all the books in the world.”¹ A judge ruled that destroying the book made it legal In June 2025 a US district judge, William Alsup, found the practice lawful. Once you buy a book it is yours, and because the paper original was destroyed, the scan didn’t add a copy, it replaced one. The uncomfortable part sits right there. Had the company kept the books on a shelf, it would have held two copies and broken the law. Shredding them is what kept it legal.² Seven million pirated books cost $1.5 billion Before it bought anything, the same company had already pulled more than seven million books off piracy sites.³ The judge drew a hard line there, and it ended in a $1.5 billion settlement: roughly $3,000 per book across more than 400,000 works.⁴ Anything printed before 2022 is now the prize So much writing online is machine-produced that models risk feeding on their own output, and quality degrades. Books printed before 2022 carry none of that contamination, which is what makes old stock valuable. 404 Media reported in July 2026 that one company was offering AI firms bulk orders of 1,000 to a million books. That company later removed the page and said no such service ever launched. In the same report, a bookseller said the orders clear stock that would never sell, but that uncommon books are being pulped.⁵ Who else is doing this, beyond Anthropic, is not established. Snopes rated the wider claim mostly true, with parts undetermined.⁶ 64% of Americans still read print Pew Research Center asked US adults in October 2025 what they had read in the past year. 64% had read a print book, 31% an e-book, 26% an audiobook. Print is the only format a majority still uses.⁷ A book on your shelf depends on no server Digitisation was sold to us as preservation. What happened instead was that money was spent to buy books and turn them into pulp. A digital copy survives only as long as someone keeps paying for the server; it can be edited or quietly removed, and you will not be told. Buy the hard copy, and keep it. Especially the ones nobody will reprint. Sources ¹ Benj Edwards, “Anthropic destroyed millions of print books to build its AI models,” Ars Technica, 25 June 2025. arstechnica.com/ai/2025/06/anthropic-destroyed-millions-of-print-books-to-build-its-ai-models/ ² “Federal Judge Rules AI Training Is Fair Use in Anthropic Copyright Case,” Publishers Weekly, 25 June 2025 — Bartz v. Anthropic, N.D. Cal. publishersweekly.com/pw/by-topic/digital/copyright/article/98089-federal-judge-rules-ai-training-is-fair-use-in-anthropic-copyright-case.html ³ “Mixed Decision in Anthropic AI Case,” The Authors Guild. authorsguild.org/news/mixed-decision-in-anthropic-ai-case/ ⁴ Associated Press, “Anthropic pays $1.5B to authors in Claude AI copyright settlement over pirated books” — final approval 20 July 2026. aol.com/articles/anthropic-pays-1-5b-authors-170300000.html ⁵ Samantha Cole, “AI Companies Are Buying Tons of Old Books Because They’re Free of AI Slop,” 404 Media, 21 July 2026. ⁶ “Are AI companies scanning and destroying millions of books, including rare titles?” Snopes. snopes.com/fact-check/ai-companies-destroying-rare-books/ ⁷ “Do Americans read print books, e-books or audiobooks more?” Pew Research Center — survey October 2025, published 9 April 2026. pewresearch.org/short-reads/2026/04/09/americans-still-opt-for-print-books-over-digital-or-audio-versions-few-are-in-book-clubs/"
  },
  "kitabein-mashin-ki-khurak": {
    "text": "‏لاکھوں کتابیں خرید کر کاٹی گئیں ‏گودام میں ایک مشین کتاب کی جلد کاٹتی ہے، کھلے صفحات اسکینر سے گزرتے ہیں، اور کاغذ ردی میں چلا جاتا ہے۔ امریکی کمپنی اینتھراپک (Anthropic) نے لاکھوں چھپی ہوئی کتابیں خرید کر یہی کیا، تاکہ اپنے مصنوعی ذہانت کے ماڈل کو تربیت دے سکے۔ عدالتی کاغذات کے مطابق کمپنی نے فروری 2024ء میں گوگل بکس کے سابق ذمہ دار ٹام ٹروی (Tom Turvey) کو ملازم رکھا اور ذمہ داری دی کہ ”دنیا کی تمام کتابیں“ حاصل کرے۔ [۱] ‏جج نے کتاب کے تلف کرنے کو جائز قرار دیا ‏جون 2025ء میں امریکی ضلعی عدالت کے جج ولیم ایلسپ (William Alsup) نے یہ عمل جائز ٹھہرایا۔ دلیل یہ تھی کہ خریدی ہوئی کتاب خریدار کی ملکیت ہے، اور جب اصل نسخہ ختم کر دیا گیا تو ڈیجیٹل نسخے نے اس کی جگہ لے لی، نقلوں میں اضافہ نہیں ہوا۔ ‏کھٹکنے والی بات اسی میں ہے: اگر کمپنی کتابیں سنبھال کر رکھ لیتی تو اس کے پاس دو نقلیں ہوتیں اور یہی عمل خلافِ قانون ٹھہرتا۔ یعنی کتاب کا تلف کر دینا ہی اسے قانونی بنا گیا۔ [۲] ‏چوری شدہ ستر لاکھ کتابوں پر ڈیڑھ ارب ڈالر کا تاوان ‏خریداری شروع کرنے سے پہلے یہی کمپنی ستر لاکھ سے زائد کتابیں چوری کی ویب سائٹوں سے اتار چکی تھی۔ [۳] اس پر جج نے دو ٹوک فیصلہ دیا اور معاملہ ڈیڑھ ارب ڈالر کے تصفیے پر ختم ہوا، چار لاکھ سے زائد کتابوں پر تقریباً تین ہزار ڈالر فی کتاب۔ [۴] ‏2022ء سے پہلے کی کتاب سب سے قیمتی مال ہے ‏آج انٹرنیٹ کی بہت سی تحریر خود مشین کی لکھی ہوئی ہے، اس لیے ماڈل اپنی ہی پیداوار پر پلنے لگتے ہیں اور معیار گرتا جاتا ہے۔ 2022ء سے پہلے کی چھپی ہوئی کتاب اس آمیزش سے محفوظ ہے، اسی لیے پرانا ذخیرہ قیمتی ٹھہرا۔ ‏فور او فور میڈیا (404 Media) نے جولائی 2026ء میں بتایا کہ ایک ادارہ ایسی کمپنیوں کو ایک ہزار سے دس لاکھ کتابوں تک کے تھوک سودے پیش کر رہا تھا۔ بعد میں اس ادارے نے وہ صفحہ ہٹا دیا اور کہا کہ ایسی کوئی خدمت کبھی شروع نہیں کی گئی۔ اسی رپورٹ میں ایک کتب فروش کا کہنا تھا کہ ان سودوں سے اس کا رکا ہوا مال تو نکل جاتا ہے، مگر نایاب کتابیں گودے میں تبدیل ہو رہی ہیں۔ [۵] ‏اینتھراپک کے علاوہ کون کون یہ کر رہا ہے، اس کا ثبوت موجود نہیں؛ اسنوپس (Snopes) نے مجموعی دعوے کو بڑی حد تک درست، مگر بعض پہلوؤں میں غیر مصدقہ قرار دیا۔ [۶] ‏64 فیصد امریکی آج بھی چھپی کتاب پڑھتے ہیں ‏پیو ریسرچ سینٹر (Pew Research Center) نے اکتوبر 2025ء میں امریکی بالغوں سے پوچھا کہ گزشتہ ایک سال میں کیا پڑھا۔ 64 فیصد نے چھپی ہوئی کتاب پڑھی، 31 فیصد نے ای بک اور 26 فیصد نے آڈیو بک سنی۔ چھپی کتاب واحد صورت ہے جسے اکثریت اب بھی استعمال کرتی ہے۔ [۷] ‏الماری کی کتاب کسی سرور کی محتاج نہیں ‏ڈیجیٹل بنانے کا عمل ہمیں کتابوں کے تحفظ کے نام پر پیش کیا گیا تھا۔ ہوا یہ کہ پیسہ خرچ کر کے کتابیں خریدی گئیں اور کاغذ گودے میں بدل دیا گیا۔ ڈیجیٹل نسخہ اُس وقت تک قائم ہے جب تک کوئی سرور کا خرچ اٹھاتا رہے؛ اسے بدلا بھی جا سکتا ہے اور خاموشی سے ہٹایا بھی، اور آپ کو اطلاع تک نہ ہو گی۔ ‏چھپی ہوئی کتاب خریدیے، اور سنبھال کر رکھیے۔ خاص طور پر وہ جو دوبارہ نہیں چھپیں گی۔ ‏حوالہ جات ‏[۱] بینج ایڈورڈز، آرس ٹیکنیکا، 25 جون 2025ء Benj Edwards, “Anthropic destroyed millions of print books to build its AI models,” Ars Technica — arstechnica.com/ai/2025/06/anthropic-destroyed-millions-of-print-books-to-build-its-ai-models/ ‏[۲] پبلشرز ویکلی، 25 جون 2025ء — مقدمہ بارٹز بنام اینتھراپک، امریکی ضلعی عدالت شمالی کیلیفورنیا “Federal Judge Rules AI Training Is Fair Use in Anthropic Copyright Case,” Publishers Weekly — publishersweekly.com/pw/by-topic/digital/copyright/article/98089-federal-judge-rules-ai-training-is-fair-use-in-anthropic-copyright-case.html ‏[۳] مصنفین کی تنظیم اتھرز گلڈ (Authors Guild) “Mixed Decision in Anthropic AI Case” — authorsguild.org/news/mixed-decision-in-anthropic-ai-case/ ‏[۴] ایسوسی ایٹڈ پریس — تصفیے کی حتمی منظوری 20 جولائی 2026ء “Anthropic pays $1.5B to authors in Claude AI copyright settlement over pirated books” — aol.com/articles/anthropic-pays-1-5b-authors-170300000.html ‏[۵] سمانتھا کول، فور او فور میڈیا، 21 جولائی 2026ء Samantha Cole, “AI Companies Are Buying Tons of Old Books Because They’re Free of AI Slop,” 404 Media ‏[۶] اسنوپس فیکٹ چیک “Are AI companies scanning and destroying millions of books, including rare titles?” Snopes — snopes.com/fact-check/ai-companies-destroying-rare-books/ ‏[۷] پیو ریسرچ سینٹر — سروے اکتوبر 2025ء، اشاعت 9 اپریل 2026ء “Do Americans read print books, e-books or audiobooks more?” Pew Research Center — pewresearch.org/short-reads/2026/04/09/americans-still-opt-for-print-books-over-digital-or-audio-versions-few-are-in-book-clubs/"
  },
  "alfaz-ka-intikhab": {
    "text": "‏سچی بات بھی اگر بےموقع الفاظ میں کہی جائے تو لوگ اسے سننے سے پہلے ہی رد کر دیتے ہیں۔ پہلے لباس دیکھا جاتا ہے، پھر مضمون۔ ‏قرآن کی رہنمائی ‏قرآن کریم نے دعوت کا طریقہ خود مقرر فرمایا: ٱدْعُ إِلَىٰ سَبِيلِ رَبِّكَ بِٱلْحِكْمَةِ وَٱلْمَوْعِظَةِ ٱلْحَسَنَةِ ۖ وَجَـٰدِلْهُم بِٱلَّتِى هِىَ أَحْسَنُ ‏(النحل: ۱۲۵) ‏”اپنے رب کے راستے کی طرف حکمت اور اچھی نصیحت کے ساتھ بلائیے، اور ان سے اس طریقے پر بحث کیجیے جو بہترین ہو۔“ ‏حکم صرف یہ نہیں کہ بلاؤ، بلکہ یہ کہ کس انداز سے بلاؤ۔ ‏غلط لفظ، غلط فہمی ‏لفظ اگر ایسا ہو جس میں دوسرے معنی کی گنجائش ہو، تو بات وہ نہیں پہنچتی جو کہی گئی تھی۔ ‏سننے والا وہ سمجھتا ہے جو لفظ سے سمجھ میں آ سکتا ہے، نہ کہ وہ جو کہنے والے کے دل میں تھا۔ ‏اس لیے نیت کی درستی کافی نہیں؛ لفظ ایسا چنا جائے جس میں غلط معنی کی گنجائش ہی نہ ہو۔ ‏الفاظ کی طاقت ‏نبی کریم ﷺ نے فرمایا: إنَّ مِنَ البَيَانِ لَسِحْرًا ‏(بخاری، کتاب الطب: ۵۷۶۷) ‏یعنی: بعض بیان (یعنی بات کو کھول کر مؤثر انداز میں کہنا) جادو ہوتا ہے۔ ‏الفاظ میں دلوں کو موڑ دینے کی طاقت ہے، اور یہی طاقت اُلٹی سمت میں بھی چلتی ہے۔ ‏ارسطو کی بات ‏صرف یہ جاننا کافی نہیں کہ کیا کہنا ہے، بلکہ یہ بھی ضروری ہے کہ اسے کیسے کہنا ہے۔ (الخطابہ ۳/۱) ‏اس کے نزدیک کلام کی دو خوبیاں ہیں: وضوح اور مناسبت (۳/۲)، اور مناسبت کی تفصیل اس نے الگ باب میں بیان کی ہے (۳/۷) — یعنی کلام نہ اتنا پست ہو کہ سبک لگے، نہ اتنا بلند کہ موقع سے بےجوڑ ہو جائے۔ ‏اصل معیار ‏ابنِ حجر رحمہ اللہ نے فتح الباری (۱۰/۲۳۸) میں فرمایا کہ علماء ایجاز (کم لفظوں میں زیادہ مضمون) کی تعریف پر متفق ہیں، اور مقامِ خطابت میں اطناب (مضمون کو کھول کر بیان کرنا) کی تعریف پر بھی — بحسب المقام (یعنی موقع کے لحاظ سے)۔ ‏فتویٰ میں اختصار، خطبے میں بسط۔ معیار مقام ہے، الفاظ کی تعداد نہیں — یہی مقتضی الحال (موقع کا تقاضا) ہے۔ ‏بلاغت کی تعریف بھی یہی ہے: مطابقة الكلام لمقتضى الحال مع فصاحته ‏یعنی کلام فصیح بھی ہو اور موقع کے مطابق بھی۔"
  },
  "reservations-shariah-screening-stocks": {
    "text": "سوال: کیا اِسٹاکس (شیئرز) کی شرعی جانچ Sharīʿah screening کے مُروّجہ معیارات پر پورا اترنے والے کسی Index (اِنڈیکس) یا کمپنی میں سرمایہ کاری کو شرعاً جائز یا ’’ شریعت کے مطابق ‘‘ کہہ سکتے ہیں؟ (مکمل اسکریننگ کے معیارات کو AAOIFI (معیار بنانے والے ادارے ) اور PSX (پاکستان اسٹاک ایکسچینج) کی ویب سائٹ پر دیکھا جاسکتا ہے)۔ (سائل: محمد جنید، کراچی) _____________ باسمه تعالى و تقدس الجواب: مُروّجہ اسلامی شیئرز کی جانچ (Conventional Sharīʿah Screening of Stocks)، میں عموماً مشترکہ سرمایہ کمپنیوں (companies/corporations)کو شریعت کے مطابق قرار دینے کیلئے کچھ معیارات کا استعمال کیا جاتا ہے۔ بنیادی کاروبار کے ساتھ ساتھ کمپنیوں کے سُودی قرض کی مقدار، غیر شرعی سرمایہ کاری کی مقدار اور غیر شرعی آمدنی کی فیصد کو بھی مخصوص فیصدی حدود (percentage based financial criteria)، کے تحت جانچا جاتا ہے۔ اس سلسلے میں جب اسکریننگ (screening) معیارات، اِن کے تاریخی پس منظر اور متعلقہ شرعی و فقہی آراء کا جائزہ لیا گیا تو درج ذیل نتیجہ سامنے آتا ہے: AAOIFI (معیار بنانے والے ادارے ) اور دیگر مالیاتی اداروں کے اشتراک سے شیئرز کی جانچ کے اِس نظام کو ۹۰ء کی دہائی میں نظام کو بہتر کرنے کی طرف ایک ابتدائی قدم کے طور پر پیش کیا تھا، لیکن سالوں گزرنے کے بعد بھی موجودہ جانچ کے معیارات اس مقام تک نہیں پہنچے کہ ان کو ’’شریعت کے مطابق‘‘ یا ’’جائز‘‘ کہنا درست ہو۔ خلاصہ یہ ہے کہ مستند اور غیر جانب دار علماء و فقہاء کے نزدیک، محض ان مالی حدود کو پورا کر لینا کسی کمپنی یا انڈیکس کو شرعاً جائز قرار دینے کے لیے کافی نہیں۔ اس کی کئی وجوہات ہیں: ۱۔ شیئر ہولڈر اپنی رضامندی سے کمپنی کا مالی شریک بن کر اس کے قانونی و آئینی نظام کا حصہ بنتا ہے۔ شیئر خریدنے والا شخص اپنی رضامندی سے کمپنی کا مالی شریک بن کر اس کے قانونی و آئینی نظام کا حصہ بنتا ہے۔ اس نظام کے تحت بورڈ (board of directors) کو کمپنی کا کاروبار چلانے، اجیر رکھنے، قرضہ لینے اور سرمایہ کاری کرنے کا اختیار حاصل ہوتا ہے۔تفصیل اس کی یہ ہے کہ: کمپنی قانون کی نظر میں الگ اعتباری تشخص artificial legal entity ضرور ہے، مگر یہ ادارہ اعتباری اور غیر عاقل ہونے کی وجہ سے خود کوئی سودا نہیں کرسکتا۔ اس کے سارے معاہدے ڈائریکٹر اور بورڈ کے نمائندے کرتے ہیں، اس سلسلہ میں قانون ڈائریکٹر زکو کمپنی کا نمائندہ اور امانت دار مانتا ہے۔ اور یہ بات مسلمہ اور معلوم ہے کہ قرض لینے کا اختیار بھی ہر کمپنی کے دستور memorandum and articles میں پہلے سے شامل مانا جاتا ہے۔(کمپنیز ایکٹ ۲۰۱۷، دفعہ ۳۰، ۲۰۱، ۲۰۴) موجودہ شرعی جانچ کے سسٹم میں کسی کمپنی کی انتظامیہ اسی تفویض شدہ اختیار کا استعمال کرتے ہوئےمشترکہ فنڈ اور اس سے لئے گئے اثاثہ جات (مُشاع ملکیت )** کو استعمال کرتے ہوئے کمپنی کی طرف سے سُود ادا کرے یا سُودی معاہدہ کرے تو وہ اب بھی اس مُروّجہ اسلامی اِنڈیکس کا حصہ رہے گی اور’’ شریعہ کمپلائنٹ‘‘ کہلائے گی، بشرطیکہ سودی معاہدے اور ادائیگیاں screening criteria (جانچ کے معیار) کی فیصد حدود کے اندر رہیں۔ ظاہر ہے اس بات کی رخصت نہیں دی جاسکتی، کیونکہ: عُقود کے باب میں شریعت معاملے کا ظاہری نام نہیں، اس کی حقیقت دیکھتی ہے۔ اور حقیقت یہ ہے کہ کاروبار حصہ داروں کے جوڑے ہوئے سرمائے سے چل رہا ہے۔ تو نام چاہے کچھ بھی رکھ لیں، ڈائریکٹرز اور کمپنی انتظامیہ کی حیثیت بلا واسطہ کمپنی اور بالواسطہ شیئر ہولڈرز کے مجموعی نمائندہ اور امین ہی کی ہے۔ اس مسلمہ اصول کو علامہ احمد بن محمد مکی شہاب الدین حسینی حموی حنفی متوفی ۱۰۹۸ھ اس طرح لکھتے ہیں: «وَالْحَاصِلُ أَنَّ الْعِبْرَةَ فِي الْعُقُودِ لِلْمَعَانِي لَا لِلْأَلْفَاظِ» (غمز عيون البصائر في شرح الأشباه والنظائر، الفن الثاني من الأشباه والنظائر وهو فن الفوائد، كتاب البيوع، ٢/ ٢٦٨، مطبوعة: دار الكتب العلمية، الطبعة الأولى ١٤٠٥هـ-١٩٨٥م) یعنی، حاصل یہ ہے کہ عقود میں اعتبار معانی کا ہے، الفاظ کا نہیں خلاصہ یہ ہے کہ: اپنے مشترکہ مال میں بغیر شرعی ضرورت اور اکراہ کے جو کام آدمی اپنے نمائندے یا وکیل کے ذریعے کرائے، وہ اسی کا کیا ہوا شمار ہوتا ہے۔ کمپنی کا قرض کا معاہدہ اور اس پر سود کا لین دین بھی انہی کاموں میں ہے۔ اس لیے یہ کہنے کی گنجائش نہیں کہ حصہ دار اس سے الگ ہے۔ راضی وہ اپنے پیسے سے ہوا تھا، اور پیسہ آج بھی وہیں لگا ہے۔ اسی بنا پر اکابر علمائے کرام نے ایسے حصص میں شرکت کو ناجائز فرمایا ہے۔ جیسا کہ: مفتی اعظم پاکستان مفتی وقار الدین علیہ الرحمہ نے اپنے فتاویٰ میں اس طرح کے شیئرز میں شراکت کو ممنوع قرار دیا۔(وقار الفتاویٰ، حضرت علامہ مفتی محمد وقار الدین قادری رضوی (مفتی اعظم پاکستان)، ۱/۲۳۴، مطبوعۃ: بزم وقار الدین، کراچی) اور مجلس شرعی مبارکپور کے فیصلوں میں بھی علماء ِاہلنست نے اسی ممانعت کے موقف پر اتفاق کیا۔حضرت تاج الشریعہ مفتی محمد اختر رضا خاں از ہری علیہ الرحمہ، محدث کبیر مفتی ضیاء المصطفیٰ قادری، مفتی نظام الدین رضوی دام ظلہ اور کثیر علماء و فقہاء کی اس پر تصدیق موجود ہے۔(مجلس شرعی کے فیصلے، مرتب: مفتی محمد نظام الدین رضوی برکاتی (ناظمِ مجلس شرعی و صدرِ شعبۂ افتاء جامعہ اشرفیہ، مبارک پور)، ۱/۱۴۴، مطبوعۃ: مجلس شرعی الجامعۃ الاشرفیہ، مبارک پور، ۱۴۳۵ھ-۲۰۱۴م) **مِلکِ مُشاع کی وضاحت: شرعی اعتبار سے مشترکہ ملکیت کی ایک صورت یہ ہوتی ہے کہ دو یا زائد شریک کسی چیز میں ویلیو کے حساب سےمشترکہ ملکیت رکھتے ہیں لیکن وہ چیز تقسیم نہیں ہوئی ہوتی بلکہ اس کے ایک ایک ذرہ میں دونوں کا حصہ ہوتا ہے، ایسی کیفیت کو مُشاع اور ایسی چیز کو مِلکِ مُشاع کہتے ہیں۔(جیسے شرکاء کی مالکانہ حیثیت کسی شرکت عنان کے اثاثوں میں) ۲۔ اصل بحث صرف فیصدی مقدار کی نہیں، خود معاملے کی نوعیت ہے۔ اگر سودی قرض یا سودی آمدنی کو ایک مخصوص تناسب سے کم ہونے کی وجہ سے قابلِ قبول سمجھا جائے، تو بنیادی سوال یہ رہتا ہے کہ سودی معاملے میں داخل ہونے کی گنجائش شرعی طور پر کس بنیاد پر پیدا ہوئی؟ ۳۔ سود کی حرمت اس کی مقدار پر موقوف نہیں۔ سود کم ہو یا زیادہ، اصل حکم خود سودی معاملے سے متعلق ہے۔ محض یہ بات کہ سود ایک مقررہ فیصد سے کم ہے، اس سے سودی معاملے میں حصہ دار یا مؤکل بننے کی رخصت نہیں دی جاسکتی۔ ۴۔ کمپنیوں کا سودی قرضہ لینا، اور اِن کمپنیوں کا شیئر ہولڈر بننا دونوں کوئی شرعی ’’ضرورت‘‘ نہیں۔ سودی قرض لینا ناجائز و حرام ہے، سوائے اس شخص کے جسے شریعت مجبور قرار دے، کیونکہ جس طرح سود لینا حرام ہے، اسی طرح دینا بھی حرام ہے۔ امام اہلسنّت امام احمد رضا خان حنفی متوفی ۱۳۴۰ھ لکھتے ہیں: ’’بغیر سخت مجبوری کے، جسے شرع بھی مجبور کہے، سودی قرض لینا حرام ہے،اور اسی طرح اس کے کام میں کسی طرح کی شرکت ہو، باعثِ گناہ ہے،اور حدیث صحیح میں:’’هُم سَوَاء‘‘فرمایا، یعنی:’’ وہ سب نفس گناہ میں برابر ہیں‘‘،اور سود سے توبہ کے یہی معنی ہیں کہ جس قدر سود لیا واپس دے اور اللہ عزوجل سے آئندہ کےلئے سچے دل سے نادم ہوکر عہد کرے (فتاوی رضویہ، جلد 17، صفحہ 304، رضا فاؤنڈیشن، لاہور) ’’شرعی ضرورت ‘‘ اردو میں استعمال ہونے والی مجبوری نہیں، بلکہ ایک اصطلاح (technical term) ہے جس کا معنی یہ ہے کہ: ’’ضَرر یا مجبوری کی وہ حالت جس میں فعل یا ترکِ فعل پر ’’ کُلیاتِ خمسہ‘‘ (یعنی پانچ اہم چیزیں: جان، مال، دین، عقل، نسب) میں سے کسی ایک یا زائد کا ’’تحفّظ موقوف ‘‘ ہو اور اس فِعل / ترکِ فعل کے بغیر ’’ کلیاتِ خمسہ میں سے کوئی ایک یا زائد فوت ہو جائیں یا قریبِ فوت ہو جائیں‘‘۔شرعی ضرورت کی ایک تعبیر:’’ تکلیف ما لا یطاق‘‘ سے بھی کی جاتی ہے۔ ضرورت کے ثبوت اور تحقّق کی چند شرائط درج ذیل ہیں۔ ۱۔ ضرورت فی الحال متحقّق ہو۔ ۲۔ممنوع بات کا ارتکاب یا محظور کا استعمال صرف بقدر ضرورت ہو۔ ۳۔ اپنے ضرر کا ازالہ اس کی مثل ضرر سے نہ کیا جائے لہٰذا کسی مضطر کو یہ حلال نہیں کہ دوسرے مضطر کا کھانا کھا کر اپنی جان بچائے۔ ۴۔ یہ یقین یا ظن غالب ہو کہ محظور کا استعمال کُلیات خمسہ میں سے جس کُلّی کی حفاظت کے لئے کیا گیا تھا، اس کی حفاظت ہو جائے گی۔ ۵۔ ممنوع / مَحظُور کام، حقوق اللہ سے ہو یعنی مَحظُور حقّ العباد سے نہ ہو۔ (ماخوذ مِن : فقہ اسلامی کے سات بنیادی اصول، ص ۵۸، دار النعمان، کراچی؛بحوالہ: فواتح الرحموت، فصل فی العلۃ، ج ۲، ص ۲۶۲، ط۔ مکتبۃ التراث؛ المستصفى فی علم الاصول فوق فواتح الرحموت، ج ۱، ص ۲۸۷) اس لیے یہ سوال اپنی جگہ رہتا ہے کہ: جب کوئی شخص رضامندی سے کمپنی میں سرمایہ لگاتا ہے اور کمپنی اسی انتظامی اختیار کے تحت سودی معاملات کرتی ہے، تو صرف یہ کہنے سے کہ: بطور اقلیتی شیئر ہولڈر میری کوئی سنوائی نہیں ہوسکتی یا سود کی مقدار مقررّہ حد سے کم ہے، وہ اِن معاملات سے کس بنیاد پر بَرِی الذِّمَّہ ہوگا ؟ ۵۔ تطہیر (charity of impure income)کرنے سے سودی معاملات کا ابتدائی طور پر حِصہ بننا اور حُصول جائز نہیں ہو جاتا۔ غیر شرعی آمدنی کے محدود حصّے کو صدقہ کرنا بعض اسکریننگ نظاموں (screening criteria) میں ’’تطہیر‘‘ کہلاتا ہے۔ ناقِد فقہی موقف کے مطابق، صدقہ کرنے سے اس آمدنی کے حُصول کا عمل اور اسکے مُوجِب عقد کا قصداً بالواسطہ حصّہ بننا جائز نہیں ہو جاتا۔ ناجائز آمدنی کو بغیر ثواب کی نیت سے صدقہ کرنا صرف ایسے مال سے خلُاصی کا طریقہ ہے جو پہلے کی کسی غلطی یا لاعلمی سے حاصل ہو چکا ہو۔چند فیصد سودی آمدنی والی کمپنیوں کو اسلامی لسٹ میں رکھنے والےاِس انڈیکس میں سب کچھ جانتے ہوئے پیسے لگائے رکھنا درحقیقت توبہ اور تطہیر کی نیّت سے بار بار ایک ہی غلطی کرنے کے مترادف ہے، جو کسی طرح بھی مناسب نہیں۔ ۶۔ مختلف اسکریننگ نظاموں (screening criteria) کے معیار بھی یکساں نہیں۔ دنیا بھر میں مختلف اسلامی اسٹاک انڈیکس سودی قرض، اثاثوں اور دیگر مالی تناسب کے لیے مختلف حدود اور طریقۂ کار استعمال کرتے ہیں۔ اسی وجہ سے ایک ہی کمپنی ایک جانچ کے نظام میں معیار پر پوری اتر سکتی ہے اور دوسرے میں نہیں۔ ۷۔ضمنی نکتہ: مُرَوَّجہ شرعی اسکریننگ کا تاریخی پس منظر: فیصدی بنیاد پر شرعی اسکریننگ ابتدا ہی سے تمام مُستند شرعی اداروں کا متفق علیہ موقف نہیں رہی۔ 1992ء میں مجمع الفقہ الاسلامی (OIC) کی قرارداد نمبر 63 میں سودی معاملات میں ملوث کمپنی کے بارے میں نسبتاً سخت موقف اختیار کیا گیا۔ بعد میں AAOIFI نے بعض مالیاتی تناسب کے لیے مخصوص فیصدی حدود مقرر کیں، جنہیں بعد میں کئی اسلامی اسٹاک انڈیکس (stock indices)، نے بھی اپنایا۔ اس لیے موجودہ فیصدی حدود کو ایک’’اتفاقی و اجتماعی‘‘ شرعی اصول کے بجائے، بعد کے فقہی اجتہاد کے طور پر دیکھنا زیادہ مناسب ہے۔ یہاں AAOIFI کے حوالے سے conflict of interest کا ایک اہم علمی سوال بھی پیدا ہوتا ہے۔ AAOIFI کا ادارہ جاتی ڈھانچہ اسلامی مالیاتی صنعت کے ساتھ ’’ گہرا تعلق‘‘ رکھتا ہے؛ اس کے بورڈ میں اسلامی مالیاتی اداروں کے نمائندے شامل رہے ہیں، جبکہ اس کے بعض شرعی اسکالر خود اسلامی مالیاتی اداروں کے شرعی بورڈز سے وابستہ رہے ہیں۔ اس صورتِ حال میں یہ سوال بجا طور پر اٹھایا جا سکتا ہے کہ کیا ایسے ادارہ جاتی مفادات نے، براہِ راست یا بالواسطہ، نسبتاً نرم (screening criteria)، کی تشکیل کو متاثر کیا؟ یہ دعویٰ نہیں کہ ایسا اثر لازماً ہوا، بلکہ ایک حقیقی (conflict-of-interest concern)، ہے جسے معیار سازی کے تاریخی ریکارڈ کی روشنی میں جانچنا چاہیے۔ خلاصہ ءِکلام: کسی کمپنی یا انڈیکس کا اِسکریننگ نظاموں (screening criteria) کے مقررہ معیار پر پورا اترنا صرف یہ ظاہر کرتا ہے کہ وہ متعیّن کاروباری اور مالی حدود کے اندر ہے، لیکن مُستند اور غیر جانب دار علماء و فقہاء کے نزدیک اسے کمپنی کے تمام معاملات کے ’’شرعاً درست‘‘ اور سود سے پاک ہونے کی دلیل نہیں سمجھا جا سکتا۔ لہٰذا، اِس كو جائز اور ’’شریعت کے مطابق‘‘ کے لیبل (label) سے مشتہر کرنا درست نہیں۔ (مصادر و مراجع ) References: Index Providers / Standard-Setting Bodies 1. Accounting and Auditing Organization for Islamic Financial Institutions (AAOIFI). Sharīʿah Standard No. 21: Financial Papers (Shares and Bonds). Manama, Bahrain: AAOIFI. https://aaoifi.com/shariaa-standards/?lang=en 2. FTSE Russell. FTSE Yasaar Global Equity Shariah Index Series: Ground Rules, v4.6. London: FTSE Russell. https://www.lseg.com/content/dam/ftse-russell/en_us/documents/ground-rules/ftse-yasaar-global-equity-shariah-index-series-ground-rules.pdf 3. S&P Dow Jones Indices. S&P Shariah Indices Methodology. New York: S&P Dow Jones Indices. https://www.spglobal.com/spdji/en/documents/methodologies/methodology-sp-shariah-indices.pdf 4. MSCI Inc. MSCI Islamic Index Series Methodology. New York: MSCI Inc. https://www.msci.com/documents/10199/8a59e89f-5134-de21-6a03-082ecfaa9e42 Fiqh Academy Resolutions 5. International Islamic Fiqh Academy (OIC). Resolution No. 63 (1/7): Financial Markets (Shares, Options, Commodities, and Credit Cards). Seventh Session, Jeddah, Saudi Arabia, 7–12 Dhū al-Qiʿdah 1412H (9–14 May 1992). https://iifa-aifi.org/en/32438.html Academic Journal Articles 6. Akartepe, B. B. (2022). Hisse Senedi Şerʿî İzleme Faaliyetlerinde Kullanılan Eşik Değerlere Dair Eleştirel Bir İnceleme [A Critical Examination of the Threshold Values Used in Sharīʿah Stock Screening]. International Journal of Islamic Economics and Finance Studies, 8(2), 123–151. https://dergipark.org.tr/en/pub/ijisef/issue/71516/1129328 7. Habib, F., & Ahmad, A. U. F. (2017). Revisiting the AAOIFI Sharīʿah Standards’ Stock Screening Criteria. International Journal of Business and Society, 18(S1), 151–166. https://www.ijbs.unimas.my/images/repository/pdf/Vol18-S1-paper9.pdf فتاویٰ و مجلس شرعی کے فیصلے: ۸۔ وقار الفتاویٰ، حضرت علامہ مفتی محمد وقار الدین قادری رضوی (مفتی اعظم پاکستان)، ۱/۲۳۴، مطبوعۃ: بزم وقار الدین، کراچی ۹۔ مجلس شرعی کے فیصلے، مرتب: مفتی محمد نظام الدین رضوی برکاتی (ناظمِ مجلس شرعی و صدرِ شعبۂ افتاء جامعہ اشرفیہ، مبارک پور)، ۱/۱۴۴، مطبوعۃ: مجلس شرعی الجامعۃ الاشرفیہ، مبارک پور، ۱۴۳۵ھ-۲۰۱۴م ۱۰۔ فقہ اسلامی کے سات بنیادی اصول، مفتی محمد نظام الدین رضوی برکاتی، ص ۵۸، دار النعمان، طبع ثالث، ۱۴۳۵ھ، ۲۰۱۴ء، کراچی۔"
  },
  "insurance-fidelity-liability-travel": {
    "text": "Question Respected scholar I want to start a travel business. For this I want to get two types of insurances: Firstly, Liability and/or fidelity insurance for directors of company to avoid any financial losses and liabilities to directors and the company in case of law suits, frauds and any other financial mishaps. Secondly, we will advise our clients to get “travel insurance” for the possible losses and issues during travel. Is it allowed to get Insurance as per Sharia? (Baig Sahib, Canada. c/o Allama Syed Shah Abdul Haq Qadri Sahib) باسمه تعالى و تقدّس الجواب : Insurance is a financial arrangement where an individual or entity pays regular premiums to an insurance company in exchange for protection against potential financial losses. If a covered event occurs, like an accident or theft, the insurance company provides compensation to help cover the costs associated with the loss. It’s a way to manage risk and provide financial security. For Example: Life Insurance, General Insurance, Fidelity Insurance, Fire Insurance, travel insurance etc. Islamic ruling regarding insurance There is NO difference of opinion about the prohibition of insurance because it contains essence of usury (interest) and gambling, which are not permissible under Islamic law. Allah Almighty says in the Quran e Majeed: الَّذِينَ يَأْكُلُونَ الرِّبَا لَا يَقُومُونَ إِلَّا كَمَا يَقُومُ الَّذِي يَتَخَبَّطُهُ الشَّيْطَانُ مِنَ الْمَسِّ ذَٰلِكَ بِأَنَّهُمْ قَالُوا إِنَّمَا الْبَيْعُ مِثْلُ الرِّبَا وَأَحَلَّ اللَّـهُ الْبَيْعَ وَحَرَّمَ الرِّبَا فَمَن جَاءَهُ مَوْعِظَةٌ مِّن رَّبِّهِ فَانتَهَىٰ فَلَهُ مَا سَلَفَ وَأَمْرُهُ إِلَى اللَّـهِ وَمَنْ عَادَ فَأُولَـٰئِكَ أَصْحَابُ النَّارِ هُمْ فِيهَا خَالِدُونَ ﴿البقرة: ٢٧٥﴾ Translation: Those who consume interest cannot stand [on the Day of Resurrection] except as one stands who is being beaten by Satan into insanity. That is because they say, “Trade is [just] like interest.” But Allah has permitted trade and has forbidden interest. So, whoever has received an admonition from his Lord and desists may have what is past, and his affair rests with Allah. But whoever returns to [dealing in interest or usury] - those are the companions of the Fire; they will abide eternally therein. Allah Almighty says in the Quran e Majeed: يَا أَيُّهَا الَّذِينَ آمَنُوا إِنَّمَا الْخَمْرُ وَالْمَيْسِرُ وَالْأَنصَابُ وَالْأَزْلَامُ رِجْسٌ مِّنْ عَمَلِ الشَّيْطَانِ فَاجْتَنِبُوهُ لَعَلَّكُمْ تُفْلِحُونَ ﴿المائدة: ٩٠﴾ Translation: O you who have believed, indeed, intoxicants, gambling, [sacrificing on] stone alters [to other than Allah], and divining arrows are but defilement from the work of Satan, so avoid it that you may be successful. A Hadith of Prophet ﷺ states: عن أبي هريرة عن رسول الله صلى الله عليه وسلم قال: ليأتين على الناس زمان لا يبقى أحد إلا أكل الربا فإن لم يأكله أصابه من بخاره ويروى من غباره رواه أحمد وأبو داود والنسائي وابن ماجه ( مشكوٰة المصابيح، كتاب البيوع، باب الربا، برقم :٢٨١٧) Translation: The Prophet ﷺ said: “A time is certainly coming to mankind when only the receiver of usury will remain, and if he does not receive it some of its vapour (or alternatively, its dust) will reach him.” Ahmad, Abu Dawud, Nasa’i and Ibn Majah transmitted it. Reference: Mishkat al-Masabih 2818; In-book reference: Book 11, Hadith 57 Gambling has been strongly condemned in the Blessed Hadiths. As it is stated in Al-Mu’jam Al-Kabeer: قَالَ عَبْدُ الرَّحْمَنِ: سَمِعْتُ أَبِي، يَقُولُ: سَمِعْتُ رَسُولَ اللهِ ﷺ، يَقُولُ: مَنْ لَعِبَ بِالْمَيْسِرِ، ثُمَّ قَامَ يُصَلِّي فَمَثَلُهُ كَمَثَلِ الَّذِي يَتَوَضَّأُ بِالْقَيْحِ وَدَمِ الْخِنْزِيرِ، فَتَقُولُ: اللهُ يَقْبَلُ لَهُ صَلَاةً .(المعجم الکبیر للطبرانی،مسند من یعرف بالکنی، أبو عبد الرحمن الخطمي الأنصاري، 292/22، ط، القاهرة) Translation: The Prophet ﷺ said: “Whoever plays with gambling, and then stands up for prayer, his similarity is like one who performs ablution with pus and blood of pigs, and you will say: Will Allah accept his prayer?” (Meaning, just as the prayer of such person would not be accepted, similarly the prayer of one who gambles will not be accepted). (Al-Mu’jam Al-Kabeer Vol 22, p. 292) Hazrat Jabir narrates: عن جابر رضي الله عنه قال لعن رسول الله صلى الله عليه وسلم آكل الربا وموكله وكاتبه وشاهديه وقال هم سواء رواه مسلم ( مشكوٰة المصابيح، كتاب البيوع، باب الربا، برقم :٢٨٠٧) Jabir said that Allah’s Messenger cursed the one who accepted usury, the one who paid it, the one who recorded it, and the two witnesses to it, saying they were all alike. Muslim transmitted it. Reference: Mishkat al-Masabih 2807; In-book reference: Book 11, Hadith 46 Imam Alauddin Ali bin Muhammad Khazin (d. 741 AH) states in the Tafsir under Ayah 188 of Surah Al Baqarah: وَأمّا المَيسِر فَهُوَ القِمار وَإشْتِقَاقُه مِنَ اليُسر لِأنه أخَذُ مَالٍ بِسهُولَةٍ مِن غَيرِ تَعب... وَأمّا حُكمُ الآيةِ فَالمرادُ بِه جَميعُ أنواعِ القَمارِ. فَكُلّ شَيءٍ فِيه قِمارٌ فَهُو مِنَ المَيسِر.(لباب التأويل في معاني التنزيل، 150-151/1، دار الكتب العلمية، بيروت الطبعة الأولى، ١٤١٥ هـ) Translation: However, “maysir” is gambling and the word “maysir” is derived from the word “yusr”. Because it involves taking (other peoples’) money with ease without any real (economic) effort. In the verse, all types of gambling are meant by the word “maysir”, so everything in which there is gambling is “maysir”. Hazrat Abbdullah bin Hanzala narrates: وعن عبد الله بن حنظلة غسيل الملائكة قال: قال رسول الله صلى الله عليه وسلم: درهم ربا يأكله الرجل وهو يعلم أشد من ستة وثلاثين زنية رواه أحمد والدراقطني وروى البيهقي في شعب الإيمان عن ابن عباس وزاد وقال من نبت لحمه من السحت فالنار أولى به ( مشكوٰة المصابيح، كتاب البيوع، باب الربا، برقم :٢٨٢٥) ‘Abdallah, son of Hanzala who was washed by the angels, reported Allah’s Messenger as saying, “A dirham which a man knowingly receives in usury is more serious than thirty-six acts of fornication”. Ahmad and Daraqutni transmitted it. Baihaqi transmitted in Shu’ab al-iman on the authority of Ibn ‘Abbas with the addition that he said, “Hell is more fitting for him whose flesh is nourished by what is unlawful.” Reference: Mishkat al-Masabih 2825; In-book reference: Book 11, Hadith 64 To summarize, getting an insurance policy is NOT permissible according to Sharīʿah as it involves Maysir (gambling) and Riba (usury/interest). There are exceptional cases in western world where a person is obliged by LAW to get an insurance policy (for instance, if someone is in a country where car insurance is compulsory for registering a vehicle). Then the mandatory/compulsory policy holder will not be sinful. Still, he is not allowed to take claims in excess of the premium paid by him. Moreover, convincing the client to get an “Optional Travel Insurance Policy” will equal to aiding and helping in the sin of Riba (Usury) and Gambling. IF the “Insurance Against Liability” for directors and the company and “Travel Insurance” for customers/clients is not obligatory by Law then you cannot do it as per Sharīʿah. And Allah knows best. هٰذا ما ظهر لى، والله تعالىٰ ورسوله (ﷺ) أعلم بالصواب (المُتَخَصّصّ فى الفِقهِ الإسلَامِى) بـ دارالإفتاء النّور، جمعية اشاعة أهل السنّة (باكستان)، كراتشى Abul Laith Muhammad Tahir Qadri Dars e Nizami with Specialization in Hanafi Jurisprudence ACCA (Affiliate), MA Islamic Studies, Bachelors (Commerce) (UOK) Research Fellow at Dar ul Ifta AnNoor, Jamiat Ishaat Ahlus Sunnah Pakistan 25 December 2024 CE · 22 Jumādā al-Ukhra 1446 AH Fatwa no. TF-2034 Endorsed by الجواب صحيح الدكتور المفتى محمد عطاء الله النّعيمى شيخ الحديث جامعة النّور ورئيس دار الإفتاء النّور، جمعية إشاعة أهل السنة (باكستان)، كراتشى الجواب صحيح المفتى محمد جنيد العطارى النّعيمى دار الإفتاء، جمعية إشاعة أهل السنة (باكستان) الجواب صحيح المفتى شهزاد العطارى المدنى دار الإفتاء، جمعية إشاعة أهل السنة (باكستان)، كراتشى الجواب صحيح أبو الضياء المفتى محمد فرحان القادرى النّعيمى رئيس دار الإفتاء الضيائيه، كراتشى الجواب صحيح المفتى عبد الرحمن القادرى دار الإفتاء غريب نواز، لمبى جامع مسجد، ملاوى، وسطى افريقه"
  },
  "insurance-fidelity-liability-travel-urdu": {
    "text": "الإستفتاء: کیا فرماتے ہیں علماء ِدین اور مفتیان شرعِ متین اس مسئلہ میں کہ، ہماری کمپنی ٹریول کا کام کرنا چاہتی ہے۔ اس سلسلہ میں دو طرح کی انشورنش کروانا چاہتا ہوں۔ ایک: بزنس کیلئے ڈائریکٹر کی پروفیشنل لائی بیلیٹی LIABILITYانشورنس۔ تاکہ دھوکہ (fraud) یا کسی نقصان اور مقدّمات کی صورت میں کمپنی اور ڈائریکٹر نقصان سے بچ سکیں۔ اور دوسرا: کلائنٹ کو ہم (یا پیکیج بیچنے والا کہے گا) کہ آپ بھی اپنی ٹریول انشورنس کروائیں تاکہ دوران سفر کسی حادثے یا نقصان کی صورت میں نقصان کا ازالہ ہوسکے۔ براہ کرم اس حوالے سے ہماری شرعی رہنمائی فرمائیں۔ (سائل : بیگ صاحب۔کینیڈا، معرفت:حضرت علّامہ سید شاہ عبدالحق قادری صاحب۔ دام ظلہ) ﷽ الجَواب بِعَونِ الملِكِ الوَهّاب پوچھی گئی صورت کمپنی کی فیڈیلیٹی (Fidelity) اور لائی بیلیٹی(Liability) انشورنس اور کلاٗنٹ کی ٹریول انشورنس (Travel Insurance)، کی ہے۔ جو کہ جنرل انشورنس (General Insurance) کی اقسام ہیں۔ ذیل میں بیان کیا گیا ہے کہ انشورنس کیا ہے اور اس کا حکم شرعی کیا ہے۔ اِنشورنس کیا ہے؟ انشورنس ایک حفاظتی معاہدہ ہے جو کسی شخص یا کمپنی کو مالی نقصان سے بچانے کے لیے کیا جاتا ہے۔ اس معاہدے میں انشورنس کمپنی ایک مقررہ رقم (Premium) کے بدلے میں کچھ ممکنہ خطرات یا حادثات کی صورت میں مالی معاوضہ (Claim) فراہم کرتی ہے۔ فرض کریں آپ نے ایک کار انشورنس لیا ہے۔ آپ ہر سال ایک مخصوص رقم (پریمیم) انشورنس کمپنی کو دیتے ہیں۔ اگر خدانخواستہ آپ کی کار کا ایکسیڈنٹ ہو جائے یا وہ چوری ہو جائے تو انشورنس کمپنی آپ کے نقصان کا مالی معاوضہ ادا کرے گی۔ پریمیم (Premium): وہ رقم جو آپ انشورنس کمپنی کو دیتے ہیں۔ پالیسی (Policy): انشورنس کا معاہدہ جس میں شرائط و ضوابط لکھے ہوتے ہیں۔ کِلیم (Claim) : جب آپ انشورنس کمپنی سے اپنے نقصان کی ادائیگی کی درخواست کرتے ہیں انشورنس جوئے (قمار / تمليك بالخطر) پر مشتمل ہے کیونکہ اس میں اپنی رقم (premium) کو Risk (خطر) پر لگایا جاتا ہے، کہ معاہدہ کے مطابق جتنی مدّت کا انشورنس کروایا گیا ہے اس مدّت میں اگر کوئی حادثہ پیش آئے تو نقصان انشورنس کمپنی بھرے۔اور یوں پالیسی لینے والے کو اپنی جمع کروائی گئی رقم سے زیادہ مل جائے گی۔ اور اگر کوئی حادثہ پیش نہیں آیا تو پریمیم کی رقم واپس نہیں ملے گی۔ حکم شرعی : جس نقصان پر claim ملنا مُعلّق (conditional) تھا اگر وہ نہ ہوا تو پالیسی لینے والے کی جمع کروائی گئی رقم بھی واپس نہیں ملے گی، یہ جُوا ہے۔ مزید حادثہ کی صورت میں جو کِلیم (claim) ملے گا وہ عِوض سے خالی زیادتی اور سُود ہے (زيادة خالىٌ عَنِ العِوَض/ربوٰا ) ۔ انشورنس پالیسی کے تحت جو رقم جمع کروائی جاتی ہے وہ انشورنس کمپنی پر قرض ہوتی ہے (نہ کہ شرکت، ہبہ و عاریت و امدادِ باہمی ) اور کمپنی بعد میں اضافے کے ساتھ یہ رقم واپس کرتی ہے۔ یہ سودی اضافہ ہے۔ کیونکہ قرض پر نفع کو شریعت میں سود قرار دیا گیا ہے اور سود لینا حرام و سخت گناہ ہے۔ سُود کی مُمَانَعت: سود کی حرمت بیان کرتے ہوئے اللہ تعالیٰ قرآنِ پاک میں فرماتا ہے : وَ اَحَلَّ الله الْبَیْعَ وَ حَرَّمَ الرِّبٰوا (البقرة 2‎:275) یعنی:’’اور اللہ نے حلال کیا بیع کو اور حرام کیا سُود کو۔‘‘ کُتُبِ حدیث و آثار میں یہ روایت موقوفاً منقول ہے کہ : کُلُّ قَرْضٍ جَرَّ مَنْفِعةً فَهُوَ رِبًا یعنی : قرض کے ذریعہ سے جو منفعت حاصل کی جائے وہ سود ہے۔ ( کنز العمال، حرف الدال، الكتاب الثانى: كتاب الدين الخ، الباب الثانى: فى الترهيب عن الاستقراض الخ، فصل في لواحق كتاب الدين، 6 /238، حدیث : 15516، مؤسسة الرسالة، الطبعة: الطبعة الخامسة، 1401 هـ؛ و رواه البيهقي في السنن 5/350، بلفظ: (كل قرض جر منفعة فهو وجه من وجوه الربا) وقال البيهقي: موقوف. ورواه البيهقي أيضًا في معرفة السنن والآثار 8/169) ایک اور مقام پر اللہ تعالیٰ قرآنِ پاک میں فرماتا ہے : یَا أَیّها الَّذِیْنَ آمَنُواْ اتَّقُواْ الله وَذَرُواْ مَا بَقِیَ مِنَ الرِّبَا إِن کُنتُم مُّؤْمِنِیْنَ،فَإِن لَّمْ تَفْعَلُواْ فَأْذَنُواْ بِحَرْبٍ مِّنَ الله وَرَسُولِه وَإِن تُبْتُمْ فَلَکُمْ رُؤُوسُ أَمْوَالِکُمْ لاَ تَظْلِمُونَ وَلاَ تُظْلَمُونَ (البقرة 2‎:278-279 ) یعنی: اے ایمان والو اللہ سے ڈرو اورچھوڑدو جو باقی رہ گیا ہے سود، اگر مسلمان ہو۔پھر اگر ایسا نہ کرو، تو یقین کر لو اللہ اور اللہ کے رسول سے لڑائی کا۔اور اگر توبہ کرو تو اپنا اصل مال لے لو، نہ تم کسی کو نقصان پہنچاؤ نہ تمہیں نقصان ہو‘‘۔ اس آیت کی تفسیرمیں صدرالافاضل سیدمحمدنعیم الدین مرادآبادی متوفیٰ 1367ھ، لکھتے ہیں کہ : ’’یہ آیت ان اَصحاب کے حق میں نازل ہوئی جو سُود کی حرمت نازل ہونے سے قبل سودی لین دین کرتے اور ان کی گراں قدر سودی رقمیں دوسروں کے ذمے باقی تھیں۔اس میں حکم دیا گیا کہ سود کی حرمت نازل ہونے کے بعد سابق کے مطالبہ بھی واجبُ التّرک ہیں اور پہلا مقرر کیا ہوا سُود بھی اب لینا جائز نہیں۔ (خزائن العرفان تحت: البقرۃ: 278-279) جُوئے کی مُمَانَعت: جوئے کے بارے میں اللہ تبارک و تعالیٰ ارشاد فرماتا ہے : یٰاَیُّهَا الَّذِیْنَ اٰمَنُوْا اِنَّمَا الْخَمْرُ وَالْمَیْسِرُ وَالْاَنْصَابُ وَالْاَزْلَامُ رِجْسٌ مِّنْ عَمَلِ الشَّیْطٰنِ فَاجْتَنِبُوْهُ لَعَلَّكُمْ تُفْلِحُوْنَ (المآئدة 5 : 90) یعنی: اے ایمان والو ! شراب اور جُوا اور بُت اور پانسے ناپاک ہی ہیں شیطانی کام تو ان سے بچتے رہنا کہ تم فلاح پاؤ۔ جوئےمیں حاصل کردہ مال باطل طریقہ سے کسی کے مال کولینے کے زمرے میں آتاہے۔جس کی ممانعت قرآن پاک میں وارد ہے۔ چنانچہ اللہ عزوجل فرماتاہے وَ لَا تَاْكُلُوا اَمْوَالَكُمْ بَیْنَكُمْ بِالْبَاطِلِ (البقرة 2‎:188) یعنی: ’’اور آپس میں ایک دوسرے کا مال ناحق نہ کھاؤ۔‘‘ صدرالافاضل سیدمحمدنعیم الدین مرادآبادی متوفیٰ 1367ھ، اس آیت کی تفسیرکرتے ہوئےتحریر فرماتے ہیں: ’’اس آیت میں باطل طور پر کسی کا مال کھانا حرام فرمایا گیا، خواہ لوٹ کر یا چھین کر،چوری سے یا جوئے سے یا حرام تماشوں یا حرام کاموں یا حرام چیزوں کے بدلے یا رشوت یا جھوٹی گواہی یا چغل خوری سے یہ سب ممنوع و حرام ہے۔‘‘ (خزائن العرفان تحت: البقرۃ : 188) سورۃ البقرۃ کی آیت 219: يَسْأَلُونَكَ عَنِ الْخَمْرِ وَالمَيسِرِ کے تحت تفسیر خازن میں امام علاء الدّین علی بن محمد المعروف خازن، متوفیٰ 741ھ لکھتے ہیں: وَأمّا المَيسِر فَهُوَ القِمار وَإشْتِقَاقُه مِنَ اليُسر لِأنه أخَذُ مَالٍ بِسهُولَةٍ مِن غَيرِ تَعب... وَأمّا حُكمُ الآيةِ فَالمرادُ بِه جَميعُ أنواعِ القَمارِ. فَكُلّ شَيءٍ فِيه قِمارٌ فَهُو مِنَ المَيسِر (لباب التأويل في معاني التنزيل، 150-151/1، دار الكتب العلمية، بيروت الطبعة الأولى، ١٤١٥ هـ) ترجمہ:بہر حال میسر تو وہ جُوا ہے اور میسر کا لفظ ”یسر“ سے مشتق ہے،اس لیے کہ جوئے میں بغیر کسی تھکاوٹ و محنت کے سہولت اور آسانی کے ساتھ مال لے لیا جاتا ہے۔آیت میں میسر سے جوئے کی تمام اقسام مُراد ہیں،لہذا ہر وہ چیز جس میں قمار ہو وہ میسرہے۔ امام ابو القاسم سیلمان بن احمد الطبرانی متوفیٰ: 360 ھ، اپنی سند کے ساتھ روایت کرتے ہیں: قَالَ عَبْدُ الرَّحْمَنِ: سَمِعْتُ أَبِي، يَقُولُ: سَمِعْتُ رَسُولَ اللهِ ﷺ، يَقُولُ: مَنْ لَعِبَ بِالْمَيْسِرِ، ثُمَّ قَامَ يُصَلِّي فَمَثَلُهُ كَمَثَلِ الَّذِي يَتَوَضَّأُ بِالْقَيْحِ وَدَمِ الْخِنْزِيرِ، فَتَقُولُ: اللهُ يَقْبَلُ لَهُ صَلَاةً. (المعجم الکبیر للطبرانی،مسند من یعرف بالکنی، أبو عبد الرحمن الخطمي الأنصاري، 292/22، ط، القاهرة) راوی کہتے ہیں میں نے اللہ کے رسول ﷺ کو فرماتے ہوئے سنا: ’’جو جُوا کھیلے پھرنمازکے لیےکھڑاہوتواس کی مثال اس شخص کی طرح ہےجوپیپ اور خنزیرکےخون سےوضوکرتاہے،تو تُویہ کہےگاکہ اللہ عزجل اس بندے کی نماز قبول فرمائے گا ؟ (یعنی جس طرح ان نجاستوں سے وُضو کرنے والے بندے کی نماز قبول نہیں اِسی طرح جُوا کھیلنے والے کی بھی قبول نہیں۔) خلاصہ یہ ہے کہ، اِنشورنس کروانا حرام و گناہ ہے۔ اگر کسی نے کروائی ہو اس پر لازم ہے کہ اس معاملے کو ختم کرے اور اللہ تعالیٰ کی بارگاہ میں توبہ بھی کرے۔ گاڑی اورگھروغیرہ اموال کی انشورنس کفارکے ساتھ بھی جائزنہیں کیونکہ یہ جُواہے کہ اس میں اپنی رقم خطر (Risk) پرلگائی جاتی ہے اوراس میں مجموعی نفع موہوم اور کم ہے اورمسلمان کانقصان ہی غالب ہوتاہے۔ جہاں انشورنس حکومت کی طرف سے جَبری اور لازمی (Compulosry/ Mandatory by law) ہو اور وہاں اس کے بغیر بنیادی ضرورتوں کا حصول ممکن نہ ہو تو بوجہ جبر، انشورنس کروانے والاگنہگارنہیں ہے اور اس کا ادا کرنے والا معذور ہے۔ لیکن جہاں اس انشورنس پرمجبورنہیں کیاجاتاہے تووہاں پر انشورنس کروانا ناجائز و حرام ہے۔ کلائنٹ کو اختیاری ٹریول انشورنس کروانے کا کہنا یا اس کی اس سلسلہ میں ترغیب و امداد کرنا گناہ پر اعانت و ممنوع ہے۔ کاروباری نقصان سے بچنے کیلئے انشورنس کے اختیاری (optional) مواقع پر محض لالچ و پیسوں کی خاطر اس کی پالیسی لینا اور اس کو مجبوری یا مارکیٹ کا رواج کہ کر خود کو تسلّی دینا، نا عاقبت اندیشی اور نفس کا دھوکہ ہے۔حرام اور کبیرہ گناہ کا اِرتکاب کرکے بربادی اور تنگ دستی اور مصائب کی زیادتی تو مل سکتی ہے، لیکن برکت و عافیت نہیں مل سکتی۔ وضاحت: جہاں انشورنس حکومت کی طرف سے جَبری اور لازمی (Mandatory) ہو، وہاں جَبری (Mandatory) انشورنس کی مَد میں پالیسی ہولڈر نے جتنی رقم جمع کروائی ہو صرف وہی واپس لے سکتا ہے اس پر کوئی اضافہ اور نفع لینا، حلال نہیں۔ فتاویٰ رضویہ میں امامِ اہلِسنّت امام احمد رضا خان حنفی ماتریدی متوفٰی:1340ھ لکھتے ہیں: ’’جس قدر مال جوئے میں کمایا محض حرام ہے۔اور اس سے براءت کی یہی صورت ہے کہ جس جس سے جتنا مال جیتا ہے اسے واپس دے، یا جیسے بنے اسے راضی کرکے معاف کرالے،وہ نہ ہو تو اس کے وارثوں کو واپس دے، یا ان میں جو عاقل بالغ ہوں ان کا حصہ ان کی رضامندی سے معاف کرالے، باقیوں کا حصہ ضرور انہیں دے کہ اس کی معافی ممکن نہیں اورجن لوگوں کا پتہ کسی طرح نہ چلے، نہ ان کا، نہ ان کے ورثہ کا، ان سے جس قدر جیتا تھا، ان کی نیت سے خیرات کردے،۔۔۔ اس کے بعد جو بچ رہے گا وہ اس کے لیے حلال ہے۔ غرض جہاں جہاں جس قدر یاد ہو سکے کہ اتنامال فلاں سے ہار جیت میں زیادہ پڑاتھا اتنا تو انہیں یا ان کے وارثوں کو دے، یہ نہ ہوں تو ان کی نیت سے تصدق کرے، اورزیادہ پڑنے کے یہ معنی کہ مثلا ایک شخص سے دس بار جوا کھیلا،کبھی یہ جیتا کبھی یہ، اس کے جیتنے کی مقدار مثلا سو روپے کو پہنچی اور یہ سب دفعہ کے ملا کر سوا سو جیتا، تو سو سو برابر ہوگئے، پچیس اس کے دینے رہے۔ اتنے ہی اسے واپس دے، وعلی ہذا القیاس، اورجہاں یاد نہ آئے کہ کون کون لوگ تھےاور کتنا لیا، وہاں زیادہ سے زیادہ تخمینہ لگائے کہ اس تمام مدت میں کس قدر مال جوئے سے کمایا ہوگا، اتنا مالکوں کی نیت سے خیرات کردے، عاقبت یونہی پاک ہوگی۔‘‘ (فتاوی رضویہ،19/651-652، ط: لاہور) هٰذا ما ظهر لى، والله تعالىٰ ورسوله (ﷺ) أعلم بالصواب (المُتَخَصّصّ فى الفِقهِ الإسلَامِى) بـ دارالإفتاء النّور، جمعية اشاعة أهل السنّة (باكستان)، كراتشى Abul Laith Muhammad Tahir Qadri Dars e Nizami with Specialization in Hanafi Jurisprudence ACCA (Affiliate), MA Islamic Studies, Bachelors (Commerce) (UOK) Research Fellow at Dar ul Ifta AnNoor, Jamiat Ishaat Ahlus Sunnah Pakistan ۲۵، دسمبر ۲۰۲۴ ء بمطابق 22 جمادیٰ الاخریٰ، ۱۴۴۶ھ۔ Fatwa no. TF-2034 تصدیقات الجواب صحيح الدكتور المفتى محمد عطاء الله النّعيمى شيخ الحديث جامعة النّور ورئيس دار الإفتاء النّور، جمعية إشاعة أهل السنة (باكستان)، كراتشى الجواب صحيح المفتى محمد جنيد العطارى النّعيمى دار الإفتاء، جمعية إشاعة أهل السنة (باكستان) الجواب صحيح المفتى شهزاد العطارى المدنى دار الإفتاء، جمعية إشاعة أهل السنة (باكستان)، كراتشى الجواب صحيح أبو الضياء المفتى محمد فرحان القادرى النّعيمى رئيس دار الإفتاء الضيائيه، كراتشى الجواب صحيح المفتى عبد الرحمن القادرى دار الإفتاء غريب نواز، لمبى جامع مسجد، ملاوى، وسطى افريقه"
  }
};
