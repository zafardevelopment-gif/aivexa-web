import type { BlogPost } from "./blog-posts";

/**
 * Screen-time / parenting cluster supporting the Unscroll app page (/unscroll).
 * Roman Hinglish, answer-first, no medical claims. Every Unscroll feature mentioned here
 * must stay TRUE to the shipped app (see lib/unscroll-app.ts). Each post ends with the Unscroll box (cta: "unscroll").
 * FAQ text is rendered in the article AND emitted as FAQPage JSON-LD (faqs) so both always match.
 */

type Faq = { q: string; a: string };

const withFaq = (body: string, faqs: Faq[]) =>
  `${body.trim()}\n\n## Aksar poochhe jaane wale sawal\n\n${faqs.map((f) => `**${f.q}** ${f.a}`).join("\n\n")}\n`;

const DISCLOSURE =
  "*Disclosure: Unscroll AIVEXA LLP ki apni app hai, jiska ye blog hai. Neeche ki salah kisi bhi app ya phone settings par lagu hoti hai.*";

const faq1: Faq[] = [
  { q: "Kya bacche ko phone bilkul na dein?", a: "Chhote bacchon ke liye WHO screen time ki salah nahi deta (Post: bacche ke liye screen time kitna hona chahiye dekhein). Bade bacchon ke liye padhai aur dosti mein phone kaam aata hai, isliye limit aur rules zyada practical hain." },
  { q: "Bacha limit ka bypass kare to kya karein?", a: "Pehle uski wajah poochhein. Jahan zaroorat ho wahan extra time dene ka tareeka rakhein. Parental control app mein uninstall protection ho to bacha app hata nahi sakta." },
  { q: "Kitne din mein farak dikhta hai?", a: "Har bacche mein alag hota hai. Aam taur par 2-3 hafte ke consistent rules ke baad ghar ka mahaul badalta dikhta hai." },
];

const faq2: Faq[] = [
  { q: "Kya educational videos bhi screen time mein ginein?", a: "5 saal se chhote bacchon ke liye WHO ki limit screen par lagti hai. Bade bacchon mein padhai wale screen ko alag ginna practical hai." },
  { q: "Raat ko phone kitne baje band ho?", a: "Sone se kam se kam ek ghanta pehle. Bedtime schedule se ye apne aap ho jata hai." },
  { q: "Weekend par zyada de sakte hain?", a: "Haan, par pehle se bata dein ki kitna zyada, taaki jhagda na ho." },
];

const faq3: Faq[] = [
  { q: "Kya Unscroll free hai?", a: "Basic app download karna free hai. Optional Pro aur Family plans monthly ya yearly hain; Family mein 5 bacchon ke phone tak aate hain. Price app mein payment se pehle dikhta hai." },
  { q: "Kya parental control app bacche ke messages ya photos padhta hai?", a: "Achha app nahi padhta. Unscroll sirf ye dekhta hai ki kaun si app kitni der chali, taaki rules lagu ho sakein. Wo messages, photos, calls ya browsing content nahi padhta." },
  { q: "Kya ye iPhone par chalta hai?", a: "Abhi nahi. Unscroll sirf Android ke liye hai." },
];

const faq4: Faq[] = [
  { q: "Kya Do Not Disturb se zaroori call bhi band ho jati hai?", a: "Nahi, aap kuch contacts ko allow kar sakte hain." },
  { q: "Kya Prayer mode zaroori hai?", a: "Nahi. Prayer mode optional hai aur shuru mein band rehta hai. Aap use namaz, puja ya kisi bhi prayer time ke liye khud chalu kar sakte hain." },
  { q: "Ramzan mein kya alag karna chahiye?", a: "Sehri, iftar aur taraweeh ke time ke liye alag schedule banayein." },
];

const faq5: Faq[] = [
  { q: "Kya sirf Reels block ho sakti hain?", a: "Reels Instagram ke andar hain, isliye phone par aksar poore app par limit ya block lagta hai." },
  { q: "Bacha padhai ke liye YouTube use karta hai to?", a: "Padhai ke videos ke time ke liye extra time dene ka tareeka rakhein. Unscroll mein bacha extra time ki request bhej sakta hai aur aap ek tap mein haan ya na kar sakte hain." },
  { q: "Bacha browser mein youtube.com khol le to?", a: "Isi liye website bhi block honi chahiye. Unscroll mein jab koi app paused hai to uski website bhi har browser mein band rehti hai." },
];

const faq6: Faq[] = [
  { q: "Kya raat ko alarm aur zaroori calls chalu rah sakti hain?", a: "Haan. Bedtime schedule mein distracting apps pause hote hain, jabki calls aur zaroori apps chalte rehte hain." },
  { q: "Kitni der pehle phone band karna chahiye?", a: "Sone se kam se kam 30-60 minute pehle shuru karein." },
  { q: "Kya bacchon ke liye bhi ye rules hain?", a: "Haan, aur bacchon ke liye bedtime schedule aur bhi zaroori hai." },
];

const faq7: Faq[] = [
  { q: "Kya music sunte hue padhna theek hai?", a: "Har kisi par alag asar hota hai. Agar dhyaan toot raha hai to bina lyrics wala music try karein." },
  { q: "Phone par hi padhna ho to?", a: "Sirf padhai ke apps chalne dein aur baaki ko schedule se pause rakhein. Focus aur study schedule mein calls aur study apps chalte rehte hain." },
  { q: "Kitne din mein farak dikhta hai?", a: "Aam taur par 1-2 hafte mein focus ki aadat banne lagti hai." },
];

const faq8: Faq[] = [
  { q: "Kya kaam ke liye phone zaroori ho to challenge ho sakta hai?", a: "Haan, sirf entertainment apps par limit lagayein." },
  { q: "Kya bacche bhi ye kar sakte hain?", a: "Haan, par bacchon ke liye parents ki madad aur chhote targets rakhein." },
  { q: "Kitna screen time kam karna chahiye?", a: "Pehle hafte ke average se 20-30 percent kam ek achhi shuruaat hai. Ye ek practical suggestion hai, koi official number nahi." },
];

export const unscrollPosts: BlogPost[] = [
  {
    slug: "bacche-ka-mobile-addiction-kaise-chhudayein",
    title: "Bacche Ka Mobile Addiction Kaise Chhudayein: 7 Tarike",
    description:
      "Bacche ka mobile addiction daant ya phone cheen kar nahi chhutta. Jaaniye 7 aasan, kaam karne wale tarike jo ghar par aaj se shuru ho sakte hain.",
    date: "2026-12-10",
    category: "Screen Time",
    readTime: "5 min read",
    cta: "unscroll",
    faqs: faq1,
    content: withFaq(
      `
Bacche ka mobile addiction achanak phone cheen lene se nahi chhutta. Jo cheez kaam karti hai wo hai saaf rules, fixed time, phone-free jagah aur aapka khud ka example. Neeche 7 kadam hain jo aap aaj se shuru kar sakte hain.

${DISCLOSURE}

## 1. Pehle dekhein ki phone kitna chal raha hai

Teen din tak bina kuch bole bacche ka screen time note karein. Phone ki settings mein Digital Wellbeing ya Screen Time mein ye mil jata hai. Andaza lagane ki jagah asli number dekhne se baat shuru karna aasan ho jata hai.

## 2. Daantne se pehle baat karein

Bacche se poochiye ki use phone par kya achha lagta hai: game, dost, videos. Jab bacha mehsoos karta hai ki aap use samajh rahe hain, tab wo rules maanne ke liye zyada tayyar hota hai.

## 3. Kab, kitna aur kahan: teen saaf rules

Ek chhota family rule banayein aur sab ke saamne likh dein. Jaise: homework ke baad hi phone, khane ke time par nahi, raat 9 baje ke baad nahi. Rule ek jaisa rahe; aaj ek rule, kal doosra, isse bacha confuse hota hai.

## 4. Phone-free jagah aur time tay karein

Dinner table, bedroom aur homework ka time phone-free rakhein. Sab ke liye, bade log bhi. Jis ghar mein parents bhi phone rakh dete hain wahan bacha rule ko sahi nahi maanta.

## 5. Phone hata kar kuch dein bhi

Sirf rok-tok se khali jagah bachti hai. Cricket, cycle, drawing, board games, dada-dadi ke saath kahani, ya ghar ka koi chhota kaam; bacche ki pasand ki ek cheez pehle se tay rakhein.

## 6. Poora ban nahi, limit lagayein

Poora ban aksar chupke se phone use karne ki taraf le jata hai. Time limit aur bedtime schedule zyada kaam karte hain kyunki bacha jaanta hai ki kitna time milega.

## 7. Tools ki madad lein

Har baar bolna thakane wala hota hai. Phone ki apni settings mein app timer hota hai. Parental control apps jaise [Unscroll](/unscroll) isse aage jaate hain: har app ki roz ki limit, bedtime aur study schedule, bacche ki extra time ki request aapke phone par, aur roz ki summary.

## Kab kisi expert se milein

Agar mobile ki wajah se neend lagataar kharab ho rahi hai, padhai gir rahi hai, dosto se milna band ho gaya hai, ya phone na milne par bahut zyada gussa ya ghabrahat dikhti hai, to bacchon ke doctor ya counsellor se baat karein. Ye article medical salah nahi hai.

Agla padhein: [Bacche ke liye screen time kitna hona chahiye](/blog/bacche-ke-liye-screen-time-kitna-hona-chahiye).
`,
      faq1
    ),
  },
  {
    slug: "bacche-ke-liye-screen-time-kitna-hona-chahiye",
    title: "Bacche Ke Liye Screen Time Kitna Hona Chahiye? Umar Ke Hisaab Se",
    description:
      "0 se 4 saal ke bacchon ke liye WHO ki salah kya hai aur bade bacchon ke liye screen time ke rules kaise banayein. Saaf aur aasan jawab.",
    date: "2026-12-10",
    category: "Screen Time",
    readTime: "4 min read",
    cta: "unscroll",
    faqs: faq2,
    content: withFaq(
      `
WHO ke mutabiq 1 saal tak ke bacchon ke liye screen time ki salah nahi hai, aur 2 se 4 saal ke bacchon ke liye 1 ghante se zyada nahi, kam ho to behtar. 5 saal se bade bacchon ke liye koi ek duniya bhar ka number tay nahi hai; wahan neend, padhai, khel aur parivaar ke time ke hisaab se limit tay ki jaati hai.

## Umar ke hisaab se WHO ki salah

| Umar | Screen time par WHO ki salah |
|---|---|
| 1 saal se kam | Screen time ki salah nahi di jaati |
| 1 saal | Baithe-baithe screen dekhna ki salah nahi di jaati |
| 2 saal | 1 ghante se zyada nahi; kam ho to behtar |
| 3-4 saal | 1 ghante se zyada nahi; kam ho to behtar |

Ye WHO ki 5 saal se chhote bacchon ke liye 2019 ki guideline hai. Source: [WHO guidelines on physical activity, sedentary behaviour and sleep for children under 5 years of age, 2019](https://www.ncbi.nlm.nih.gov/books/NBK541173/). WHO ye bhi kehta hai ki screen ki jagah caregiver ke saath padhna, kahani sunna aur khelna zyada achha hai.

## 5 saal se bade bacchon ke liye

Yahan koi ek number sab par lagu nahi hota. Isliye ghar mein ye 4 sawal poochhein:

- Kya bacche ki neend poori ho rahi hai?
- Kya padhai aur homework time par ho rahe hain?
- Kya roz kuch der bahar ya shaarirak khel hota hai?
- Kya parivaar ke saath khane aur baat karne ka time bacha hai?

Agar 4 mein se koi jawab "nahi" hai, to screen time ghatayein. Ek practical shuruaat ke liye bahut se parivar school ke din 1-2 ghante entertainment screen time se shuru karte hain aur chhutti mein thoda zyada. Ye aapka apna family rule hai, koi official number nahi, isliye bacche ke hisaab se badlein.

## Entertainment aur padhai ka screen time alag rakhein

Online class ya homework ka screen time aur reels ka screen time ek jaisa nahi hai. Limit sirf entertainment apps par lagayein. [Unscroll](/unscroll) jaise app mein har app ki alag limit lagti hai, isliye YouTube par limit rakhte hue padhai ka app chalta rehta hai.

Pehle ye padhein: [Bacche ka mobile addiction kaise chhudayein](/blog/bacche-ka-mobile-addiction-kaise-chhudayein).
`,
      faq2
    ),
  },
  {
    slug: "parental-control-app-kaise-chunein",
    title: "Parental Control App Kaise Chunein: 7 Sawal Jo Zaroor Poochhein",
    description:
      "Kaunsa parental control app aapke bacche ke liye theek hai? 7 sawal jo har app ke liye poochhne chahiye, privacy se lekar uninstall protection tak.",
    date: "2026-12-10",
    category: "Screen Time",
    readTime: "5 min read",
    cta: "unscroll",
    faqs: faq3,
    content: withFaq(
      `
Achha parental control app wo hai jo bacche ke phone par aapko saaf control de, aapka aur bacche ka data surakshit rakhe, aur ghar mein roz aasani se chale. Kisi bhi app ko install karne se pehle ye 7 sawal poochhein.

${DISCLOSURE}

## 1. Data kahan jata hai aur kaun dekh sakta hai?

Privacy policy padhein. Dekhein ki app bacche ki location, browsing ya usage kahan store karta hai, aur kya bechta hai. Policy na mile ya saaf na ho to app na lagayein.

## 2. App kaun si permissions maangta hai aur kyun?

Parental control apps ko aam taur par Usage Access aur Accessibility jaisi permissions chahiye. Achha app inhe maangne se pehle saaf batata hai ki kyun chahiye.

## 3. Kya bacha app hata sakta hai?

Uninstall protection hona chahiye. Warna pehle hi din bacha app hata dega.

## 4. Kya time limit aur bedtime schedule dono hain?

Sirf roz ki total limit kaafi nahi. Raat ko phone pause aur padhai ke time ka schedule bhi chahiye.

## 5. Kya bacha extra time maang sakta hai?

Sakht rules ke saath thodi lachak rishta bachati hai. Dekhein ki bacha request bheje aur aap ek tap mein haan ya na kar sakein.

## 6. Kya website bhi block hoti hai?

Agar YouTube ya social app block hai lekin browser mein wahi site khul jaati hai, to block adhura hai. Website blocking zaroori hai.

## 7. Kya report aur support aapki bhasha mein hai?

Daily report aasan ho aur support mile. Price aur plan bhi dekhein, aur Play Store page par taaza jaankari padhein.

## Koi bhi app parenting ka badal nahi

App rules lagu karne mein madad karta hai, par bacche se baat karna aur ghar ka mahaul sabse zaroori hai. Pehle [bacche ka mobile addiction kaise chhudayein](/blog/bacche-ka-mobile-addiction-kaise-chhudayein) ke 7 kadam dekhein, phir app chunein.

[Unscroll](/unscroll) mein ye features hain: har app ki time limit, Family mode, extra-time requests, har browser mein website blocking, uninstall protection, strict mode aur PIN ya fingerprint wala app lock.
`,
      faq3
    ),
  },
  {
    slug: "namaz-puja-ke-waqt-phone-silent-kaise-rakhein",
    title: "Namaz Aur Puja Ke Waqt Phone Silent Kaise Rakhein",
    description:
      "Ibadat ke beech notification dhyaan tod deta hai. Jaaniye phone ko namaz, puja ya dhyaan ke waqt apne aap silent aur pause karne ke aasan tarike.",
    date: "2026-12-10",
    category: "Screen Time",
    readTime: "4 min read",
    cta: "unscroll",
    faqs: faq4,
    content: withFaq(
      `
Namaz ya puja ke waqt phone silent rakhne ka sabse aasan tareeka hai Do Not Disturb ko ibadat ke time ke liye schedule karna, aur us waqt sirf zaroori calls ko aane dena. Isse beech mein notification aur reels ka lalach dono kam ho jaate hain.

${DISCLOSURE}

## 1. Do Not Disturb schedule lagayein

Android phone ki Settings mein Sound ya Notifications ke andar Do Not Disturb hota hai. Wahan fixed time ka schedule bana sakte hain. Menu ka naam phone ke brand ke hisaab se thoda alag ho sakta hai.

## 2. Sirf zaroori log allow karein

Family ke 2-3 contacts ko exception mein rakhein, baaki sab band. Emergency mein aapko phir bhi call mil jayegi.

## 3. Notification ki asli wajah hatayein

Silent karne ke baad bhi phone dekhne ka mann ho sakta hai. Ibadat se pehle phone dusre kamre mein ya door rakh dein.

## 4. Apps ko apne aap pause karein

Silent karne se notification ruk jaata hai, par apps khul sakte hain. [Unscroll](/unscroll) ka Prayer mode namaz, puja ya aapke chune hue kisi bhi prayer time par apps pause kar deta hai. Ye optional hai aur shuru mein band rehta hai; aap jab chahein tabhi chalu karein.

Agar aapko sirf namaz ke waqt ki app pause chahiye aur sath mein prayer times, Qibla aur Quran bhi, to AIVEXA ki free app [Miftah](/miftah) mein prayer-time app blocker bhi hai.
`,
      faq4
    ),
  },
  {
    slug: "bacche-ke-phone-par-youtube-reels-block-kaise-karein",
    title: "Bacche Ke Phone Par YouTube Aur Reels Block Kaise Karein",
    description:
      "Bacche ka zyada time YouTube aur Reels mein ja raha hai? Block, limit aur browser block ke tarike, aur bacche ko samjhane ka sahi dhang.",
    date: "2026-12-10",
    category: "Screen Time",
    readTime: "5 min read",
    cta: "unscroll",
    faqs: faq5,
    content: withFaq(
      `
YouTube aur Reels ko poora block karne se pehle ye socho ki limit lagana zyada kaam karta hai ya nahi. Aksar roz ki time limit aur raat ka bedtime schedule block se behtar chalte hain, kyunki bacha chhupke dusre raaste nahi dhundhta.

${DISCLOSURE}

## 1. Pehle limit, phir block

Phone ke Digital Wellbeing mein har app ka daily timer lag sakta hai. Time khatam hone par app pause ho jata hai. Ek app ke liye 30-60 minute se shuru karna aam taur par practical hota hai; aap apne bacche ke hisaab se badal sakte hain.

## 2. YouTube ka Restricted Mode

YouTube mein Restricted Mode hota hai jo badon wala content kam dikhata hai. Ye time limit ki jagah nahi leta, bas content filter ka kaam karta hai.

## 3. Browser mein bhi block karein

App block karne par bacha browser mein youtube.com khol leta hai. Isliye website bhi block honi chahiye. Phone ki akeli settings isme kam padti hai. [Unscroll](/unscroll) mein jab koi app paused hota hai to uski website Chrome aur har dusre browser mein bhi band rehti hai.

## 4. Uninstall protection

Block tabhi tikta hai jab bacha app hata ya settings badal na sake. Unscroll bacche ke phone par uninstall protection lagata hai, aur app PIN ya fingerprint se locked rehti hai.

## 5. Bacche ko kyun batayein

Chupke block karne se bacha dhokha mehsoos karta hai. Pehle samjhayein ki ye kyun kar rahe hain, aur kitna time milega ye saaf bata dein. [Bacche ka mobile addiction kaise chhudayein](/blog/bacche-ka-mobile-addiction-kaise-chhudayein) mein poora tareeka hai.
`,
      faq5
    ),
  },
  {
    slug: "raat-ko-phone-ki-aadat-kaise-chhodein",
    title: "Raat Ko Phone Ki Aadat Kaise Chhodein: 5 Aasan Rules",
    description:
      "Raat ko der tak scroll karne se neend aur agla din kharab hota hai. 5 aasan rules aur bedtime schedule se 7 din mein nayi routine banayein.",
    date: "2026-12-10",
    category: "Screen Time",
    readTime: "4 min read",
    cta: "unscroll",
    faqs: faq6,
    content: withFaq(
      `
Raat ko phone ki aadat chhodne ka sabse kaam karne wala tareeka hai sone ka ek fixed time rakhna aur us waqt phone ko bedroom se bahar ya pause par rakhna. Willpower par bharosa karne se behtar hai ki phone khud hi raat ko apps pause kar de.

${DISCLOSURE}

## 1. Phone ko bistar se door charge karein

Charger kamre ke dusre kone ya bahar rakhein. Bistar par phone hone se "bas ek minute" ghanton mein badal jata hai.

## 2. Sone se ek ghanta pehle screen band

Screen aur notification dimag ko jagaye rakhte hain. Is waqt kitaab, dua, halki baat ya family time rakhein.

## 3. Alarm ke liye alag ghadi

Kai log phone isliye paas rakhte hain ki subah ka alarm chahiye. Sasti si alarm ghadi us bahane ko khatam kar deti hai.

## 4. Bedtime schedule lagayein

Android mein Bedtime mode hota hai. [Unscroll](/unscroll) mein bedtime schedule ke dauran distracting apps pause rehte hain, jabki calls, maps aur zaroori apps chalte rehte hain. Fixed schedule lagane se roz faisla nahi karna padta.

## 5. 7 din ka plan

Pehle 3 raat sone se 30 minute pehle, agli 4 raat 1 ghanta pehle phone band karein. Ek hafte mein routine banne lagti hai.

## Kab doctor se milein

Agar kai hafton se neend nahi aa rahi ya din bhar bahut thakan rehti hai, to doctor se baat karein. Ye article medical salah nahi hai.
`,
      faq6
    ),
  },
  {
    slug: "padhai-ke-time-phone-distraction-kaise-roken",
    title: "Padhai Ke Time Phone Ka Distraction Kaise Roken: 6 Tarike",
    description:
      "Board exam ya padhai ke time phone dhyaan bhatkata hai? Study schedule, focus session aur parents ki madad se 6 kaam karne wale tarike.",
    date: "2026-12-10",
    category: "Screen Time",
    readTime: "4 min read",
    cta: "unscroll",
    faqs: faq7,
    content: withFaq(
      `
Padhai ke time phone ka distraction rokne ke liye padhai ke time par phone ko dikhne se hi door rakhein aur ek chhota focus session (25-30 minute) tay karein. Notification jaise hi dikhta hai dhyaan toot jata hai, isliye use pehle se band kar dena sabse asaan hai.

${DISCLOSURE}

## 1. Padhai ka time fixed karein

Roz ek hi time par baithne se dimag taiyar rehta hai.

## 2. 25 minute ka focus session

25-30 minute padhein, 5 minute break lein. Break mein phone dekhne ki jagah paani piyein ya tahal lein.

## 3. Phone dusre kamre mein

Phone aisi jagah rakhein jahan se wo dikhe nahi. Sirf silent karna kaafi nahi hota.

## 4. Padhai ke app alag, entertainment alag

Online class aur notes ke apps ko chalne dein, baaki ko rok dein. [Unscroll](/unscroll) mein focus aur study schedule ke dauran distracting apps pause rehte hain, jabki calls aur study apps chalte rehte hain.

## 5. Parents madad karein, nigrani nahi

Board exam ke dinon mein bacche par bahut dabaav hota hai. Pehle poochhein ki kya madad chahiye, phir rules saath mein banayein.

## 6. Chhote rewards

Har focus session ke baad ek chhota reward rakhein, jaise 15 minute ka game ya pasand ka khana.
`,
      faq7
    ),
  },
  {
    slug: "21-din-digital-detox-challenge",
    title: "21 Din Ka Digital Detox Challenge: Roz Ka Checklist",
    description:
      "Roz ke ghanton ke screen time ko dheere dheere kam karne ka 21 din ka plan, har hafte ke target aur roz ka checklist ke saath.",
    date: "2026-12-10",
    category: "Screen Time",
    readTime: "4 min read",
    cta: "unscroll",
    faqs: faq8,
    content: withFaq(
      `
Digital detox ka matlab phone chhodna nahi, balki phone par apna control wapas paana hai. Ye 21 din ka plan har hafte ek naya target deta hai taaki badlav dheere aur tikau rahe.

Dhyaan rahe: "21 din mein adat banti hai" ek lokpriya maanyata hai. Kai logon ko adat pakki hone mein isse zyada time lagta hai, isliye 21 din ko shuruaat maanein, antim line nahi.

${DISCLOSURE}

## Pehle din: apna number dekhein

Phone ki settings mein pichhle 7 din ka average screen time dekhein. Yahi aapka starting point hai.

## Hafta 1: raat sudhaarein

Sone se 30 minute pehle phone band. Subah uthte hi 15 minute phone na dekhein.

## Hafta 2: sabse zyada waqt khane wale app par limit

Top 2 apps chunein aur unki roz ki limit lagayein. Ye pichhle hafte ke average se 20-30 percent kam rakhein.

## Hafta 3: phone-free hisse

Khana, ghar ke kaam aur family time phone-free karein. Har raat 10 minute ka review karein: kya achha raha, kya mushkil.

## Roz ka checklist

- Subah 15 minute phone nahi
- Limit wale apps ki limit ke andar
- Khane ke time phone door
- Sone se pehle phone band
- Aaj ka screen time note kiya

## Fisal jaayein to?

Ek din chhoot jaye to challenge khatam nahi hota. Agle din wapas aa jayein. Limit, floating timer aur roz ki summary ke liye [Unscroll](/unscroll) jaise app kaam aate hain.
`,
      faq8
    ),
  },
];
