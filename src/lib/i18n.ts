export type AppLanguage = 'en' | 'am';

export const APP_TITLES: Record<AppLanguage, string> = {
  en: 'EABAY LUCKY — Verified Competitions & Business Marketplace',
  am: 'ኢቤይ ላኪ — የተረጋገጡ ውድድሮች እና የንግድ ገበያ ቦታ',
};

/**
 * Comprehensive, publication-quality English -> Amharic dictionary
 * covering every UI heading, button, navigation link, category, form label,
 * placeholder, error/success notice, privacy pillar, dashboard, and showcase item.
 */
const EN_TO_AM: Record<string, string> = {
  // Brand & Top Navigation
  'EABAY LUCKY': 'ኢቤይ ላኪ',
  'Home': 'መነሻ',
  'Competitions': 'ውድድሮች',
  'Businesses': 'ንግዶች',
  'Media Hub': 'የሚዲያ ማዕከል',
  'POPIA Privacy': 'የPOPIA ግላዊነት',
  'POPIA Privacy Policy': 'የPOPIA ግላዊነት ፖሊሲ',
  'Dashboard': 'ዳሽቦርድ',
  'Sign In': 'ይግቡ',
  'Sign Out': 'ይውጡ',
  'Dismiss': 'ዝጋ',
  'Toggle navigation': 'ምናሌውን ክፈት/ዝጋ',
  'Continue with Google': 'በGoogle ይቀጥሉ',
  'Customer Registration': 'የደንበኛ ምዝገባ',
  'Business Registration': 'የንግድ ምዝገባ',
  'Verified Businesses': 'የተረጋገጡ ንግዶች',
  'Verified South African competitions and partner business marketplace.': 'የተረጋገጡ የደቡብ አፍሪካ ውድድሮች እና የአጋር ንግዶች ገበያ ቦታ።',

  // Hero & Home
  'South Africa · Verified Competitions & Media': 'ደቡብ አፍሪካ · የተረጋገጡ ውድድሮች እና ሚዲያ',
  'Verified prizes from trusted local businesses.': 'ከታመኑ የሀገር ውስጥ ንግዶች የተረጋገጡ ሽልማቶች።',
  'Every participating business passes identity verification and Super Admin approval before listing vehicles, watches, solar systems, or promotional media.':
    'እያንዳንዱ ተሳታፊ ንግድ ተሽከርካሪዎችን፣ ሰዓቶችን፣ የፀሐይ ኃይል ሥርዓቶችን ወይም የማስታወቂያ ሚዲያዎችን ከማውጣቱ በፊት የማንነት ማረጋገጫና የዋና አስተዳዳሪ ፈቃድ ያልፋል።',
  'Explore Featured Car': 'ተመራጭ መኪና ይመልከቱ',
  'Register a Business': 'ንግድ ይመዝግቡ',
  'OTP Phone Verification': 'የስልክ OTP ማረጋገጫ',
  'POPIA Encrypted ID Vault': 'በPOPIA የተመሰጠረ የመታወቂያ ማከማቻ',
  'Featured luxury SUV prize': 'ተመራጭ የቅንጦት SUV ሽልማት',
  'Featured Cars': 'ተመራጭ መኪኖች',
  'Active Competitions': 'ንቁ ውድድሮች',
  'Catalog Mode': 'የካታሎግ ሁኔታ',
  'Live Firestore': 'ቀጥታ Firestore',
  'Verified Showcase': 'የተረጋገጠ ማሳያ',
  'Latest Competitions & Featured Prizes': 'አዳዲስ ውድድሮች እና ተመራጭ ሽልማቶች',
  'Select any listing to open the full photo & video gallery and reserve your lucky numbers.':
    'ሙሉ የፎቶ እና የቪዲዮ ጋለሪ ለመክፈትና ዕድለኛ ቁጥሮችዎን ለማስያዝ ማንኛውንም ውድድር ይምረጡ።',
  'All Prizes': 'ሁሉም ሽልማቶች',
  'All': 'ሁሉም',
  'all': 'ሁሉም',
  'cars': 'መኪኖች',
  'Cars': 'መኪኖች',
  'watches': 'ሰዓቶች',
  'Watches': 'ሰዓቶች',
  'solar': 'ሶላር',
  'Solar & Home': 'ሶላር እና ቤት',
  'tech': 'ቴክኖሎጂ',
  'Technology': 'ቴክኖሎጂ',
  'prizes': 'ሽልማቶች',
  'Cash & Prizes': 'ገንዘብ እና ሽልማቶች',
  'lifestyle': 'አኗኗር',
  'Lifestyle': 'አኗኗር',
  'Open Gallery': 'ጋለሪ ክፈት',
  'Admin-Approved Advertising': 'በአስተዳዳሪ የጸደቀ ማስታወቂያ',
  'Promotional Videos & Business Media': 'የማስታወቂያ ቪዲዮዎች እና የንግድ ሚዲያ',
  'Direct uploads alongside YouTube, TikTok, Vimeo, and WhatsApp links — always accessible even when file storage is busy.':
    'ቀጥታ ፋይል መጫን ከYouTube፣ TikTok፣ Vimeo እና WhatsApp አገናኞች ጋር — የፋይል ማከማቻ ሥራ ቢበዛበትም ሁልጊዜ ተደራሽ ነው።',
  'View All Media': 'ሁሉንም ሚዲያ ይመልከቱ',
  'View Prize': 'ሽልማቱን ይመልከቱ',
  'View Prizes': 'ሽልማቶችን ይመልከቱ',
  'Verified Partner Businesses': 'የተረጋገጡ አጋር ንግዶች',
  'Every partner business completes encrypted ID verification and administrator review.':
    'እያንዳንዱ አጋር ንግድ የተመሰጠረ የመታወቂያ ማረጋገጫ እና የአስተዳዳሪ ግምገማ ያጠናቅቃል።',
  'Apply as a Business': 'እንደ ንግድ ያመልክቱ',
  'Register Your Business': 'ንግድዎን ይመዝግቡ',
  'All Verified Competitions': 'ሁሉም የተረጋገጡ ውድድሮች',
  'Browse active vehicle, watch, solar, and technology draws from approved South African businesses.':
    'ከጸደቁ የደቡብ አፍሪካ ንግዶች ንቁ የመኪና፣ የሰዓት፣ የሶላር እና የቴክኖሎጂ ዕጣዎችን ያስሱ።',
  'Only public business contact information is displayed here. Owner IDs and registration documents stay private.':
    'እዚህ የንግዱ ይፋዊ የመገኛ መረጃ ብቻ ይታያል። የባለቤት መታወቂያ እና የምዝገባ ሰነዶች በሚስጥር ይጠበቃሉ።',
  'Media & Advertising Hub': 'የሚዲያ እና የማስታወቂያ ማዕከል',
  'Approved promotional videos, showroom photos, YouTube/TikTok embeds, and direct WhatsApp links.':
    'የጸደቁ የማስታወቂያ ቪዲዮዎች፣ የማሳያ ክፍል ፎቶዎች፣ የYouTube/TikTok ማካተቻዎች እና ቀጥታ የWhatsApp አገናኞች።',
  'Upload Media or Add Link': 'ሚዲያ ይጫኑ ወይም አገናኝ ያክሉ',

  // Dashboard Role Switcher
  'Sign in to access your dashboard': 'ዳሽቦርድዎን ለመክፈት ይግቡ',
  'View your customer entries, manage your business media links, or open the Super Admin console.':
    'የደንበኛ ምዝገባዎችዎን ይመልከቱ፣ የንግድ ሚዲያ አገናኞችዎን ያስተዳድሩ፣ ወይም የዋና አስተዳዳሪ ኮንሶሉን ይክፈቱ።',
  'Customer Dashboard': 'የደንበኛ ዳሽቦርድ',
  'Business Dashboard': 'የንግድ ዳሽቦርድ',
  'Super Admin': 'ዋና አስተዳዳሪ',

  // Showcase Businesses, Competitions, Media, Ads
  'Sandton Prestige Motors': 'ሳንድተን ፕሬስቲጅ ሞተርስ',
  'Independent luxury automotive showroom in Gauteng curating verified SUV and performance sedan prize competitions with transparent transfer documentation.':
    'በጋውቴንግ የሚገኝ ገለልተኛ የቅንጦት መኪና ማሳያ ክፍል፤ ግልጽ የባለቤትነት ማስተላለፊያ ሰነዶች ያሏቸው የተረጋገጡ SUV እና የስፖርት ሴዳን ውድድሮችን ያዘጋጃል።',
  'Cape Horology House': 'ኬፕ ሆሮሎጂ ሃውስ',
  'Authenticated Swiss mechanical watches and collectible timepieces, complete with serial verification certificates and insured nationwide courier delivery.':
    'በተከታታይ ቁጥር ማረጋገጫ ሰርተፍኬት እና በኢንሹራንስ የተደገፈ ሀገር አቀፍ መልዕክት አቅርቦት የተረጋገጡ የስዊስ መካኒካል ሰዓቶች እና ብርቅዬ ጊዜ ቆጣሪዎች።',
  'Highveld Solar Systems': 'ሃይቬልድ ሶላር ሲስተምስ',
  'Residential hybrid solar inverter and lithium backup energy installations delivered and commissioned by registered South African electrical contractors.':
    'በተመዘገቡ የደቡብ አፍሪካ የኤሌክትሪክ ባለሙያዎች የሚቀርቡና የሚገጠሙ የመኖሪያ ቤት ሃይብሪድ ሶላር ኢንቨርተር እና ሊቲየም ባትሪ ሥርዓቶች።',
  'Sandton, Johannesburg': 'ሳንድተን፣ ጆሃንስበርግ',
  'Cape Town': 'ኬፕ ታውን',
  'Pretoria': 'ፕሪቶሪያ',
  'South Africa': 'ደቡብ አፍሪካ',

  '2025 Luxury Obsidian SUV Grand Draw': '2025 የቅንጦት ኦብሲዲያን SUV ታላቅ ዕጣ',
  'Full-specification metallic obsidian-grey SUV with panoramic roof, driver assistance pack, full dealer maintenance plan, and nationwide registration included.':
    'ሙሉ ደረጃ ያለው ሜታሊክ ኦብሲዲያን-ግራጫ SUV፤ ፓኖራሚክ ጣሪያ፣ የአሽከርካሪ እርዳታ ጥቅል፣ ሙሉ የአገልግሎት ዕቅድ እና ሀገር አቀፍ ምዝገባን ያካተተ።',
  '3.0L Inline-6 · Automatic · AWD · Full Service Plan · Zero Excess Delivery':
    '3.0L ኢንላይን-6 · አውቶማቲክ · AWD · ሙሉ አገልግሎት ዕቅድ · ነፃ አቅርቦት',

  'Pearl White Performance Sedan': 'ፐርል ዋይት ፐርፎርማንስ ሴዳን',
  'Factory-finished performance saloon inspected by independent assessors, supplied with roadworthy certificate, spare keys, and 12-month warranty.':
    'በገለልተኛ ባለሙያዎች የተመረመረ ፋብሪካ-ጨራሽ የስፖርት ሴዳን፤ የመንገድ ብቃት ሰርተፍኬት፣ ተጨማሪ ቁልፎች እና የ12 ወር ዋስትና ያለው።',
  'Twin-Turbo · 8-Speed Auto · Forged Alloys · Carbon Interior Trim':
    'ትዊን-ተርቦ · 8-ፍጥነት አውቶ · ጠንካራ አሎይ · የካርቦን ውስጣዊ ጌጥ',

  'Brushed Steel Mechanical Chronograph': 'ብረሽድ ስቲል መካኒካል ክሮኖግራፍ ሰዓት',
  'Authenticated stainless steel tachymeter chronograph with sapphire crystal, full presentation box, manufacturer card, and insured door-to-door courier.':
    'ሳፋየር ክሪስታል ያለው የተረጋገጠ አይዝጌ ብረት ታኪሜትር ክሮኖግራፍ፤ ሙሉ ሳጥን፣ የአምራች ካርድ እና በኢንሹራንስ የተደገፈ የቤት ለቤት አቅርቦት።',
  '41mm Case · Automatic Chronograph · 100m Water Resistance · Box & Papers':
    '41ሚሜ መጠን · አውቶማቲክ ክሮኖግራፍ · 100ሜ ውሃ መቋቋም · ሳጥን እና ሰነዶች',

  '8kW Complete Home Solar & Battery Kit': '8kW ሙሉ የቤት ሶላር እና ባትሪ ጥቅል',
  'Load-shedding ready residential backup system with rooftop matte-black panels, 8kW hybrid inverter, 10kWh lithium battery bank, and COC installation.':
    'ለመብራት መቆራረጥ ዝግጁ የሆነ የቤት መጠባበቂያ ሥርዓት፤ የጣሪያ ሶላር ፓነሎች፣ 8kW ሃይብሪድ ኢንቨርተር፣ 10kWh ሊቲየም ባትሪ እና የCOC ግጥሚያ።',
  '8kW Hybrid Inverter · 10kWh LiFePO4 · 12 Solar Panels · Installed with COC':
    '8kW ሃይብሪድ ኢንቨርተር · 10kWh LiFePO4 · 12 ሶላር ፓነሎች · ከCOC ጋር የተገጠመ',

  'Flagship Creator Studio Tech Bundle': 'ዋና የፈጣሪዎች ስቱዲዮ ቴክኖሎጂ ጥቅል',
  'Sealed flagship workstation bundle featuring a matte-black ultrabook, titanium smartphone, and studio-grade brushed aluminum wireless headphones.':
    'የታሸገ ከፍተኛ ደረጃ የሥራ ጥቅል፤ ጥቁር አልትራቡክ ላፕቶፕ፣ ታይታኒየም ስማርትፎን እና የስቱዲዮ ደረጃ ገመድ-አልባ ጆሮ ማዳመጫዎች።',
  'Pro Laptop · Flagship Smartphone · Studio Over-Ear Headphones · Sealed Warranty':
    'ፕሮ ላፕቶፕ · ዋና ስማርትፎን · የስቱዲዮ ጆሮ ማዳመጫ · የታሸገ ዋስትና',

  'Golden Hour Exterior Showcase': 'የምሽት ብርሃን ውጫዊ ማሳያ',
  'Metallic obsidian finish photographed at our coastal test pavilion.': 'በባህር ዳርቻ የሙከራ ቦታችን የተነሳ ሜታሊክ ኦብሲዲያን መልክ።',
  'Sandton Showroom Floor Preview': 'የሳንድተን ማሳያ ክፍል ቅድመ-ዕይታ',
  'Verified vehicles housed indoors before handover day.': 'ከርክክብ ቀን በፊት በቤት ውስጥ የተቀመጡ የተረጋገጡ ተሽከርካሪዎች።',
  'WhatsApp Vehicle Inspection Desk': 'የWhatsApp የተሽከርካሪ ምርመራ ዴስክ',
  'Request a live walk-around clip and service book verification directly via WhatsApp.':
    'ቀጥታ የመኪና ጉብኝት ቪዲዮ እና የአገልግሎት መዝገብ ማረጋገጫ በWhatsApp ይጠይቁ።',
  'Dial & Tachymeter Macro View': 'የሰዓት ፊት እና ታኪሜትር ቅርብ ዕይታ',
  'Inspected sapphire crystal and brushed steel bezel finish.': 'የተመረመረ ሳፋየር ክሪስታል እና ብረሽድ ስቲል ጠርዝ።',

  'Verified Showroom Draws Across South Africa': 'በመላው ደቡብ አፍሪካ የተረጋገጡ የማሳያ ክፍል ዕጣዎች',
  'Every featured prize undergoes independent business identity verification before tickets open.':
    'እያንዳንዱ ተመራጭ ሽልማት ትኬቶች ከመከፈታቸው በፊት ገለልተኛ የንግድ ማንነት ማረጋገጫ ያልፋል።',
  'Explore Featured Cars': 'ተመራጭ መኪኖችን ያስሱ',
  'Power Your Home Without Interruptions': 'ቤትዎን ያለ መቆራረጥ በኃይል ያቅርቡ',
  'Enter the 8kW hybrid solar and lithium backup competition with certified COC installation.':
    'የተረጋገጠ የCOC ግጥሚያ ባለው የ8kW ሃይብሪድ ሶላር እና ሊቲየም ባትሪ ውድድር ይሳተፉ።',
  'View Solar Prize': 'የሶላር ሽልማቱን ይመልከቱ',

  // Media Embed Card & Providers
  'Invalid or restricted media link': 'ልክ ያልሆነ ወይም የተገደበ የሚዲያ አገናኝ',
  'Your browser cannot play this video inline.': 'አሳሽዎ ይህን ቪዲዮ እዚህ ውስጥ ማጫወት አይችልም።',
  'WhatsApp Media / Contact Link': 'የWhatsApp ሚዲያ / መገኛ አገናኝ',
  'WhatsApp does not allow embedded players on websites. Open directly to view or message.':
    'WhatsApp በድር ጣቢያዎች ላይ የተካተተ ማጫወቻ አይፈቅድም። ለማየት ወይም መልዕክት ለመላክ በቀጥታ ይክፈቱ።',
  'Open in WhatsApp': 'በWhatsApp ክፈት',
  'Inline preview is not permitted by this provider or privacy setting. Open safely on the host site.':
    'በዚህ አቅራቢ ወይም የግላዊነት ቅንብር ምክንያት ቀጥታ ቅድመ-ዕይታ አልተፈቀደም። በዋናው ድር ጣቢያ በደህንነት ይክፈቱ።',
  'Inline Preview': 'ቀጥታ ቅድመ-ዕይታ',
  'External Open': 'በውጪ ይከፈታል',
  'Open': 'ክፈት',
  'Direct Upload': 'ቀጥታ መጫን',
  'Hosted Image': 'የተስተናገደ ምስል',
  'Hosted Video': 'የተስተናገደ ቪዲዮ',
  'External Link': 'የውጪ አገናኝ',

  // Competition Modal
  'Primary competition photograph': 'ዋና የውድድር ፎቶ',
  'Close prize gallery': 'የሽልማት ጋለሪውን ዝጋ',
  'Prize Overview': 'የሽልማት አጠቃላይ እይታ',
  'Specifications & Terms': 'ዝርዝር መግለጫዎች እና ደንቦች',
  'WhatsApp Business': 'WhatsApp ንግድ',
  'Verified Prize Value': 'የተረጋገጠ የሽልማት ዋጋ',
  'Per Lucky Number': 'በአንድ ዕድለኛ ቁጥር',
  'Lucky numbers reserved': 'ዕድለኛ ቁጥሮች ተይዘዋል',
  'Select more numbers': 'ተጨማሪ ቁጥሮችን ይምረጡ',
  'Choose Lucky Numbers (up to 20)': 'ዕድለኛ ቁጥሮችን ይምረጡ (እስከ 20)',
  'Lucky Pick': 'ዕድለኛ ምርጫ',
  'Add': 'አክል',
  'Selected:': 'የተመረጡ:',
  'Sign In to Select Numbers': 'ቁጥሮችን ለመምረጥ ይግቡ',
  'Only your name and contact number are shared with the verified business owner for legitimate draw fulfillment. Your ID number and home address remain private.':
    'ለህጋዊ የዕጣ አፈጻጸም ስምዎ እና ስልክ ቁጥርዎ ብቻ ለተረጋገጠው የንግድ ባለቤት ይጋራሉ። የመታወቂያ ቁጥርዎ እና የቤት አድራሻዎ በሚስጥር ይቆያሉ።',
  'You can select up to 20 lucky numbers per entry.': 'በአንድ ምዝገባ እስከ 20 ዕድለኛ ቁጥሮችን መምረጥ ይችላሉ።',
  'Select at least one lucky number to enter.': 'ለመመዝገብ ቢያንስ አንድ ዕድለኛ ቁጥር ይምረጡ።',
  'This is a showcase listing. To submit live entries, seed the catalog from the Admin dashboard or enter a live business competition.':
    'ይህ የማሳያ ዝርዝር ነው። ቀጥታ ምዝገባ ለማስገባት ከአስተዳዳሪ ዳሽቦርድ ካታሎጉን ያስነሱ ወይም ንቁ የንግድ ውድድር ይምረጡ።',
  'Not enough remaining numbers for this selection.': 'ለዚህ ምርጫ በቂ ቀሪ ቁጥሮች የሉም።',
  'Lucky Numbers Reserved': 'ዕድለኛ ቁጥሮች ተይዘዋል',

  // 3-Step Ticket Checkout, Payment, WhatsApp & PDF
  '1. Pick Numbers': '1. ቁጥሮችን ይምረጡ',
  '2. Payment': '2. ክፍያ',
  '3. WhatsApp & PDF': '3. WhatsApp እና PDF',
  'Clear': 'አጽዳ',
  'Proceed to Payment': 'ወደ ክፍያ ይቀጥሉ',
  'Select Numbers to Continue': 'ለመቀጠል ቁጥሮችን ይምረጡ',
  'Back to Numbers': 'ወደ ቁጥሮች ተመለስ',
  'Secure Checkout': 'ደህንነቱ የተጠበቀ ክፍያ',
  'Total Amount Due': 'ጠቅላላ የሚከፈል መጠን',
  'Your full name': 'ሙሉ ስምዎ',
  'Phone / WhatsApp Number': 'ስልክ / WhatsApp ቁጥር',
  'Email Address (Optional)': 'ኢሜይል አድራሻ (አማራጭ)',
  'Choose Payment Method': 'የክፍያ ዘዴ ይምረጡ',
  'Instant EFT / Bank Transfer': 'ፈጣን የባንክ ዝውውር (EFT)',
  'Fast bank confirmation with instant receipt': 'ፈጣን የባንክ ማረጋገጫ እና ወዲያውኑ ደረሰኝ',
  'Debit / Credit Card': 'የባንክ ካርድ (Debit / Credit)',
  'Visa or Mastercard checkout confirmation': 'በVisa ወይም Mastercard ክፍያ ማረጋገጫ',
  'Mobile Wallet / SnapScan': 'ሞባይል ዋሌት / SnapScan',
  'Scan & pay quickly from your phone': 'ከስልክዎ በፍጥነት ይስካኑና ይክፈሉ',
  'Complete Payment': 'ክፍያውን ያጠናቅቁ',
  'Payment Confirmed & Ticket Issued': 'ክፍያ ተረጋግጧል እና ትኬት ተሰጥቷል',
  'Your lucky numbers are locked in. Send this confirmation to WhatsApp and download your PDF receipt below.':
    'ዕድለኛ ቁጥሮችዎ ተይዘዋል። ይህን ማረጋገጫ በWhatsApp ይላኩ እና የPDF ደረሰኝዎን ከታች ያውርዱ።',
  'Ticket Reference': 'የትኬት መለያ ቁጥር',
  'Total Paid': 'ጠቅላላ የተከፈለ',
  'Payment Method': 'የክፍያ ዘዴ',
  'Send to WhatsApp': 'ወደ WhatsApp ላክ',
  'Download PDF Receipt': 'የPDF ደረሰኝ አውርድ',
  'PDF receipt downloaded to your device.': 'የPDF ደረሰኝ ወደ መሳሪያዎ ወርዷል።',
  'Receipt': 'ደረሰኝ',
  'PDF': 'PDF',
  'WhatsApp': 'WhatsApp',
  'Previous number range': 'የቀደሙት ቁጥሮች',
  'Next number range': 'ቀጣዮቹ ቁጥሮች',
  'Have an account?': 'መለያ አለዎት?',
  'Select at least one lucky number to continue.': 'ለመቀጠል ቢያንስ አንድ ዕድለኛ ቁጥር ይምረጡ።',
  'Please enter your full name for the ticket receipt.': 'እባክዎ ለትኬት ደረሰኝ ሙሉ ስምዎን ያስገቡ።',
  'Please enter your phone or WhatsApp number for confirmation.': 'እባክዎ ለማረጋገጫ ስልክ ወይም የWhatsApp ቁጥርዎን ያስገቡ።',
  'After payment confirmation, you will immediately get your WhatsApp confirmation link and downloadable customer PDF receipt.':
    'ክፍያው ከተረጋገጠ በኋላ ወዲያውኑ የWhatsApp ማረጋገጫ አገናኝ እና የሚወርድ የደንበኛ PDF ደረሰኝ ያገኛሉ።',

  // Customer & Business Registration
  'POPIA-Protected Customer Account': 'በPOPIA የተጠበቀ የደንበኛ መለያ',
  'Complete your verified customer profile to enter competitions, reserve lucky numbers, and track your draws. Residential addresses and ID numbers are isolated and encrypted on our server.':
    'በውድድሮች ለመሳተፍ፣ ዕድለኛ ቁጥሮችን ለማስያዝ እና ዕጣዎችዎን ለመከታተል የተረጋገጠ መገለጫዎን ያጠናቅቁ። የቤት አድራሻ እና የመታወቂያ ቁጥሮች በአገልጋያችን ተለይተው ይመሰጠራሉ።',
  'Authenticate first to protect your details': 'መረጃዎን ለመጠበቅ መጀመሪያ ይግቡ',
  'Sign in with your verified Google account so your personal records are locked strictly to your identity in Firebase.':
    'የግል መረጃዎ በFirebase ከእርስዎ ማንነት ጋር ብቻ እንዲቆለፍ በተረጋገጠ የGoogle መለያዎ ይግቡ።',
  'Loading your profile...': 'መገለጫዎን በመጫን ላይ...',
  'Profile Photograph': 'የመገለጫ ፎቶ',
  'Paste hosted photo URL (https://...)': 'የፎቶ አገናኝ ያስገቡ (https://...)',
  'Upload File': 'ፋይል ይጫኑ',
  'Full Legal Name': 'ሙሉ ህጋዊ ስም',
  'As shown on your ID or passport': 'በመታወቂያዎ ወይም ፓስፖርትዎ ላይ እንዳለው',
  'Phone Number': 'ስልክ ቁጥር',
  'WhatsApp Number': 'የWhatsApp ቁጥር',
  'Street Name and Number': 'የመንገድ ስም እና ቁጥር',
  'House / Unit Number': 'የቤት / ክፍል ቁጥር',
  'Full Residential Address': 'ሙሉ የመኖሪያ አድራሻ',
  'Suburb, City, Province, Postal Code': 'ሰፈር፣ ከተማ፣ ክልል፣ የፖስታ ኮድ',
  'Identity Verification (Optional unless legally required)': 'የማንነት ማረጋገጫ (በህግ ካልተጠየቀ አማራጭ)',
  'Encrypted on the server with AES-256-GCM before storage. Never displayed publicly or shared with businesses.':
    'ከመቀመጡ በፊት በአገልጋይ ላይ በAES-256-GCM ይመሰጠራል። በይፋ አይታይም፣ ለንግዶችም አይጋራም።',
  'Document Type': 'የሰነድ ዓይነት',
  'Provide later if required': 'ካስፈለገ በኋላ አቀርባለሁ',
  'South African ID Number (13 digits)': 'የደቡብ አፍሪካ መታወቂያ ቁጥር (13 አሃዝ)',
  'Passport Number': 'የፓስፖርት ቁጥር',
  'SA ID Number': 'የደቡብ አፍሪካ መታወቂያ ቁጥር',
  'Enter new number to replace': 'ለመተካት አዲስ ቁጥር ያስገቡ',
  'Encrypted before saving': 'ከመቀመጡ በፊት ይመሰጠራል',
  'Data Retention Preference': 'የመረጃ ማቆያ ምርጫ',
  '1 year after last entry': 'ከመጨረሻው ምዝገባ በኋላ 1 ዓመት',
  '3 years after last entry': 'ከመጨረሻው ምዝገባ በኋላ 3 ዓመት',
  '5 years (default legal compliance)': '5 ዓመት (ነባሪ የህግ መስፈርት)',
  '7 years': '7 ዓመት',
  'I consent to EABAY LUCKY processing my personal details strictly for account verification, competition administration, and prize fulfillment in accordance with South Africa\'s Protection of Personal Information Act (POPIA).':
    'ኢቤይ ላኪ የግል መረጃዬን በደቡብ አፍሪካ የግል መረጃ ጥበቃ ህግ (POPIA) መሠረት ለመለያ ማረጋገጫ፣ ለውድድር አስተዳደር እና ለሽልማት ርክክብ ብቻ እንዲጠቀምበት እስማማለሁ።',
  'Send me optional updates about newly verified prize draws and promotional media.':
    'ስለ አዳዲስ የተረጋገጡ የሽልማት ዕጣዎች እና ማስታወቂያዎች አማራጭ መረጃ ይላኩልኝ።',
  'Your customer profile and encrypted personal details have been saved securely.':
    'የደንበኛ መገለጫዎ እና የተመሰጠሩ የግል መረጃዎችዎ በደህንነት ተቀምጠዋል።',
  'Profile photo uploaded.': 'የመገለጫ ፎቶ ተጭኗል።',
  'Profile photo URL must start with https:// or http:// (or be left blank).':
    'የመገለጫ ፎቶ አገናኝ በhttps:// ወይም http:// መጀመር አለበት (ወይም ባዶ ይተዉት)።',
  'Save Registration Details': 'የምዝገባ መረጃን አስቀምጥ',
  'Save & Verify Profile': 'መገለጫውን አስቀምጥ እና አረጋግጥ',
  'Sign in with Google first to create your protected EABAY LUCKY account.':
    'የተጠበቀ የኢቤይ ላኪ መለያ ለመፍጠር መጀመሪያ በGoogle ይግቡ።',
  'Please accept the POPIA privacy and data-protection consent to continue.':
    'ለመቀጠል እባክዎ የPOPIA ግላዊነት እና መረጃ ጥበቃ ስምምነትን ይቀበሉ።',
  'Enter your full legal name.': 'ሙሉ ህጋዊ ስምዎን ያስገቡ።',
  'Provide both your phone number and WhatsApp number.': 'ስልክ ቁጥርዎን እና የWhatsApp ቁጥርዎን ያስገቡ።',
  'Complete your street name/number, house number, and full residential address.':
    'የመንገድ ስም/ቁጥር፣ የቤት ቁጥር እና ሙሉ የመኖሪያ አድራሻዎን ያጠናቅቁ።',

  // Business Registration
  'Business Verification Portal': 'የንግድ ማረጋገጫ ፖርታል',
  'Register a Verified Business': 'የተረጋገጠ ንግድ ይመዝግቡ',
  'All business owners must complete identity verification and receive Super Admin approval before publishing prize competitions. Personal ID numbers and verification documents are strictly sealed from public view.':
    'ሁሉም የንግድ ባለቤቶች ውድድሮችን ከማውጣታቸው በፊት የማንነት ማረጋገጫ እና የዋና አስተዳዳሪ ፈቃድ ማግኘት አለባቸው። የግል መታወቂያ እና የማረጋገጫ ሰነዶች ከህዝብ ዕይታ ተቆልፈው ይጠበቃሉ።',
  'Sign in to begin verification': 'ማረጋገጫ ለመጀመር ይግቡ',
  'Your private business dashboard and encrypted verification vault require a verified account.':
    'የግል የንግድ ዳሽቦርድዎ እና የተመሰጠረ የማረጋገጫ ማከማቻዎ የተረጋገጠ መለያ ይፈልጋሉ።',
  'Business Logo': 'የንግድ አርማ',
  'Paste hosted logo URL (https://...)': 'የአርማ አገናኝ ያስገቡ (https://...)',
  'Upload Logo': 'አርማ ጫን',
  'Owner Full Legal Name': 'የባለቤቱ ሙሉ ህጋዊ ስም',
  'Authorized director or owner': 'ፈቃድ ያለው ዳይሬክተር ወይም ባለቤት',
  'Business Name': 'የንግድ ስም',
  'Registered trading name': 'የተመዘገበ የንግድ ስም',
  'Business Description': 'የንግድ መግለጫ',
  'Describe your products, vehicles, prizes, and verification credentials...':
    'ምርቶችዎን፣ ተሽከርካሪዎችዎን፣ ሽልማቶችዎን እና የማረጋገጫ መረጃዎን ይግለጹ...',
  'Business Phone': 'የንግድ ስልክ',
  'Business WhatsApp': 'የንግድ WhatsApp',
  'Business Email Address': 'የንግድ ኢሜይል አድራሻ',
  'City': 'ከተማ',
  'Street and House Number': 'የመንገድ እና የቤት ቁጥር',
  'Country': 'ሀገር',
  'Full Business Physical Address': 'ሙሉ የንግድ አድራሻ',
  'Building, Suburb, City, Province, Postal Code': 'ህንፃ፣ ሰፈር፣ ከተማ፣ ክልል፣ የፖስታ ኮድ',
  'Confidential Identity & Registration Vault': 'ሚስጥራዊ የማንነት እና የምዝገባ ማከማቻ',
  'Strictly restricted to authorized EABAY LUCKY verification personnel. ID/Passport numbers are encrypted via AES-256-GCM before storage.':
    'ለተፈቀደላቸው የኢቤይ ላኪ አረጋጋጮች ብቻ የተገደበ። የመታወቂያ/ፓስፖርት ቁጥሮች ከመቀመጣቸው በፊት በAES-256-GCM ይመሰጠራሉ።',
  'ID Type': 'የመታወቂያ ዓይነት',
  'SA ID (13 digits)': 'የደቡብ አፍሪካ መታወቂያ (13 አሃዝ)',
  'Passport': 'ፓስፖርት',
  'ID / Passport Number': 'መታወቂያ / ፓስፖርት ቁጥር',
  'Encrypted server-side': 'በአገልጋይ ላይ የተመሰጠረ',
  'CIPC / Reg Number': 'CIPC / የምዝገባ ቁጥር',
  'Business Registration Document': 'የንግድ ምዝገባ ሰነድ',
  'Upload PDF/Image (private)': 'PDF/ምስል ጫን (ሚስጥራዊ)',
  'Or secure document reference URL': 'ወይም ደህንነቱ የተጠበቀ የሰነድ አገናኝ',
  'ID / Proof of Address Document': 'መታወቂያ / የአድራሻ ማረጋገጫ ሰነድ',
  'I confirm these registration details are accurate and consent to POPIA-compliant verification review before my business is permitted to publish competitions on EABAY LUCKY.':
    'እነዚህ የምዝገባ መረጃዎች ትክክል መሆናቸውን አረጋግጣለሁ፤ ንግዴ በኢቤይ ላኪ ውድድሮችን እንዲያወጣ ከመፈቀዱ በፊት በPOPIA የተስማማ ማረጋገጫ እንዲደረግ እስማማለሁ።',
  'Submit Business for Verification': 'ንግዱን ለማረጋገጫ አስገባ',
  'Business Application Received': 'የንግድ ማመልከቻው ደርሷል',
  'Your business profile is now awaiting identity verification and Super Admin approval. Once approved, you can publish competitions and feature advertisements on the homepage. Meanwhile, you can already prepare media using Direct Upload or external links in your dashboard.':
    'የንግድ መገለጫዎ የማንነት ማረጋገጫ እና የዋና አስተዳዳሪ ፈቃድ እየጠበቀ ነው። ከጸደቀ በኋላ ውድድሮችን እና ማስታወቂያዎችን ማውጣት ይችላሉ። እስከዚያ ድረስ በዳሽቦርድዎ ሚዲያዎችን ማዘጋጀት ይችላሉ።',
  'Open Business Dashboard': 'የንግድ ዳሽቦርድ ክፈት',
  'Business Verification Submitted': 'የንግድ ማረጋገጫ ቀርቧል',

  // OTP Verifier
  'Phone OTP Verification': 'የስልክ OTP ማረጋገጫ',
  'Send OTP Code': 'የOTP ኮድ ላክ',
  'Resend OTP': 'OTP ድጋሚ ላክ',
  'Enter 6-digit code': 'ባለ 6 አሃዝ ኮድ ያስገቡ',
  'Verify Code': 'ኮዱን አረጋግጥ',
  'Phone number verified via OTP': 'ስልክ ቁጥሩ በOTP ተረጋግጧል',
  'Phone number verified.': 'ስልክ ቁጥር ተረጋግጧል።',
  'Enter a valid South African or international phone number first.': 'መጀመሪያ ትክክለኛ የደቡብ አፍሪካ ወይም ዓለም አቀፍ ስልክ ቁጥር ያስገቡ።',
  'Enter the 6-digit verification code.': 'ባለ 6 አሃዝ የማረጋገጫ ኮድ ያስገቡ።',
  'Unable to send OTP right now.': 'አሁን OTP መላክ አልተቻለም።',
  'Incorrect OTP code.': 'የተሳሳተ የOTP ኮድ።',

  // Customer Dashboard
  'Customer Account': 'የደንበኛ መለያ',
  'Customer': 'ደንበኛ',
  'Personal Profile': 'የግል መገለጫ',
  'My Entries': 'የእኔ ምዝገባዎች',
  'My Selected Numbers': 'የመረጥኳቸው ቁጥሮች',
  'Competition History': 'የውድድር ታሪክ',
  'Notifications': 'ማሳወቂያዎች',
  'Account Settings': 'የመለያ ቅንብሮች',
  'Loading dashboard...': 'ዳሽቦርድ በመጫን ላይ...',
  'Personal Profile & Contact': 'የግል መገለጫ እና መገኛ',
  'ID numbers and residential addresses are strictly private to your account.':
    'የመታወቂያ ቁጥሮች እና የመኖሪያ አድራሻዎች ለመለያዎ ብቻ በሚስጥር ይጠበቃሉ።',
  'Full Registration Form': 'ሙሉ የምዝገባ ቅጽ',
  'Profile Photo URL': 'የመገለጫ ፎቶ አገናኝ',
  'Full Name': 'ሙሉ ስም',
  'Email Address': 'ኢሜይል አድራሻ',
  'Residential Address': 'የመኖሪያ አድራሻ',
  'Identity status:': 'የማንነት ሁኔታ:',
  'Not submitted': 'አልቀረበም',
  'Save Changes': 'ለውጦችን አስቀምጥ',
  'Profile updated successfully.': 'መገለጫው በተሳካ ሁኔታ ተዘምኗል።',
  'My Competition Entries': 'የእኔ የውድድር ምዝገባዎች',
  'No entries yet. Explore featured competitions on the homepage to reserve your lucky numbers.':
    'ገና ምዝገባ የለም። ዕድለኛ ቁጥሮችዎን ለማስያዝ በመነሻ ገጽ ላይ ያሉ ውድድሮችን ያስሱ።',
  'Competition': 'ውድድር',
  'Numbers': 'ቁጥሮች',
  'Amount': 'መጠን',
  'Status': 'ሁኔታ',
  'My Selected Lucky Numbers': 'የመረጥኳቸው ዕድለኛ ቁጥሮች',
  'You have not reserved any lucky numbers yet.': 'ገና ምንም ዕድለኛ ቁጥር አላስያዙም።',
  'No notifications right now.': 'አሁን ምንም ማሳወቂያ የለም።',
  'Mark read': 'እንደተነበበ ምልክት አድርግ',
  'POPIA & Account Settings': 'የPOPIA እና መለያ ቅንብሮች',
  'Data Retention Window': 'የመረጃ ማቆያ ጊዜ',
  'How long your encrypted records are retained after your last entry.':
    'ከመጨረሻው ምዝገባዎ በኋላ የተመሰጠሩ መረጃዎችዎ ለምን ያህል ጊዜ እንደሚቀመጡ።',
  '1 year': '1 ዓመት',
  '3 years': '3 ዓመት',
  '5 years': '5 ዓመት',
  'Receive optional updates about newly approved prize draws': 'ስለ አዳዲስ የጸደቁ የሽልማት ዕጣዎች አማራጭ መረጃ ይቀበሉ',
  'Save Preferences': 'ምርጫዎችን አስቀምጥ',
  'POPIA retention and notification preferences saved.': 'የPOPIA ማቆያ እና ማሳወቂያ ምርጫዎች ተቀምጠዋል።',
  'Remove Private Identity Record': 'የግል የማንነት መረጃን ሰርዝ',
  'Deletes your encrypted ID number and residential address from the private verification vault.':
    'የተመሰጠረ የመታወቂያ ቁጥርዎን እና የመኖሪያ አድራሻዎን ከሚስጥራዊ ማከማቻ ይሰርዛል።',
  'Delete Private Identity Vault': 'የግል ማንነት ማከማቻን ሰርዝ',
  'Your private identity record has been removed per POPIA request.': 'የግል የማንነት መረጃዎ በPOPIA ጥያቄ መሠረት ተሰርዟል።',

  // Business Dashboard
  'Loading business dashboard...': 'የንግድ ዳሽቦርድ በመጫን ላይ...',
  'No business profile yet': 'ገና የንግድ መገለጫ የለም',
  'Register your business and submit verification documents to unlock the business dashboard, dual media upload suite, and competition listings.':
    'የንግድ ዳሽቦርድን፣ ድርብ የሚዲያ መጫኛን እና የውድድር ዝርዝሮችን ለመክፈት ንግድዎን ይመዝግቡ እና የማረጋገጫ ሰነዶችን ያስገቡ።',
  'Register Business': 'ንግድ ይመዝግቡ',
  'Business Account': 'የንግድ መለያ',
  'Verified & Approved': 'የተረጋገጠ እና የጸደቀ',
  'Pending Admin Verification': 'የአስተዳዳሪ ማረጋገጫ በመጠባበቅ ላይ',
  'Images, Videos & Links': 'ምስሎች፣ ቪዲዮዎች እና አገናኞች',
  'Business Profile': 'የንግድ መገለጫ',
  'Verification Status': 'የማረጋገጫ ሁኔታ',
  'Lucky Numbers': 'ዕድለኛ ቁጥሮች',
  'Customer Transactions': 'የደንበኛ ግብይቶች',
  'Promotions & Ads': 'ማስታወቂያዎች',
  'Reports': 'ሪፖርቶች',
  'Logo URL': 'የአርማ አገናኝ',
  'Phone': 'ስልክ',
  'Description': 'መግለጫ',
  'Save Business Profile': 'የንግድ መገለጫን አስቀምጥ',
  'Business profile saved.': 'የንግድ መገለጫ ተቀምጧል።',
  'Identity Verification Status': 'የማንነት ማረጋገጫ ሁኔታ',
  'Encrypted ID on File': 'የተመሰጠረ መታወቂያ',
  'Submitted': 'ቀርቧል',
  'Registration Number': 'የምዝገባ ቁጥር',
  'Not supplied': 'አልቀረበም',
  'Not provided': 'አልቀረበም',
  'Document Storage Mode': 'የሰነድ ማከማቻ ሁኔታ',
  'Create Competition Listing': 'የውድድር ዝርዝር ፍጠር',
  'Requires Admin Approval First': 'መጀመሪያ የአስተዳዳሪ ፈቃድ ያስፈልጋል',
  'Prize / Competition Title': 'የሽልማት / ውድድር ርዕስ',
  'Category': 'ምድብ',
  'Draw Date': 'የዕጣ ቀን',
  'Prize Value (ZAR)': 'የሽልማት ዋጋ (ZAR)',
  'Ticket Price (ZAR)': 'የትኬት ዋጋ (ZAR)',
  'Total Lucky Numbers': 'ጠቅላላ ዕድለኛ ቁጥሮች',
  'Primary Image URL (Upload or Link)': 'ዋና ምስል አገናኝ (ጫን ወይም አገናኝ)',
  'Specifications (Optional)': 'ዝርዝር መግለጫዎች (አማራጭ)',
  'Year · Warranty · Delivery terms': 'ዓመት · ዋስትና · የአቅርቦት ደንቦች',
  'Submit for Approval': 'ለማጽደቅ አስገባ',
  'Your Competitions': 'የእርስዎ ውድድሮች',
  'No competitions created yet.': 'ገና ምንም ውድድር አልተፈጠረም።',
  'Title': 'ርዕስ',
  'Prize': 'ሽልማት',
  'Sold': 'የተሸጠ',
  'Lucky Number Allocations': 'የዕድለኛ ቁጥር ምደባዎች',
  'Only minimal contact details required for legitimate draw fulfillment are shown (no IDs or home addresses).':
    'ለህጋዊ የዕጣ አፈጻጸም የሚያስፈልገው ዝቅተኛ የመገኛ መረጃ ብቻ ይታያል (መታወቂያ ወይም የቤት አድራሻ የለም)።',
  'No customer entries received yet.': 'ገና ምንም የደንበኛ ምዝገባ አልደረሰም።',
  'Action': 'ድርጊት',
  'Actions': 'ድርጊቶች',
  'Confirm': 'አረጋግጥ',
  'Cancel': 'ሰርዝ',
  'Submit Homepage Advertisement / Promo Link': 'የመነሻ ገጽ ማስታወቂያ / አገናኝ አስገባ',
  'Submit a YouTube, TikTok, WhatsApp, or hosted image link for Super Admin approval to feature on the homepage media hub.':
    'በመነሻ ገጽ የሚዲያ ማዕከል እንዲታይ የYouTube፣ TikTok፣ WhatsApp ወይም የምስል አገናኝ ለዋና አስተዳዳሪ ማጽደቂያ ያስገቡ።',
  'Headline': 'ዋና ርዕስ',
  'Placement': 'ቦታ',
  'Video & Media Showcase': 'የቪዲዮ እና ሚዲያ ማሳያ',
  'Featured Banner': 'ተመራጭ ባነር',
  'Subtitle': 'ንዑስ ርዕስ',
  'Media URL (YouTube, TikTok, WhatsApp, Image/Video)': 'የሚዲያ አገናኝ (YouTube፣ TikTok፣ WhatsApp፣ ምስል/ቪዲዮ)',
  'Submit Advertisement for Approval': 'ማስታወቂያውን ለማጽደቅ አስገባ',
  'Media Assets & Links': 'ሚዲያዎች እና አገናኞች',
  'Tickets Allocated': 'የተመደቡ ትኬቶች',
  'Entry Value (ZAR)': 'የምዝገባ ዋጋ (ZAR)',
  'No notifications yet.': 'ገና ምንም ማሳወቂያ የለም።',
  'Your business dashboard operates under strict POPIA isolation. To re-submit verification documents or rotate ID records, contact platform verification support or update your profile directly above.':
    'የንግድ ዳሽቦርድዎ በጥብቅ የPOPIA ጥበቃ ይሰራል። ሰነዶችን እንደገና ለማስገባት ወይም መታወቂያ ለማዘመን ከላይ ያለውን መገለጫ ያዘምኑ ወይም ድጋፍን ያነጋግሩ።',
  'Submit Another Business Application': 'ሌላ የንግድ ማመልከቻ አስገባ',
  'Competition submitted for Super Admin review.': 'ውድድሩ ለዋና አስተዳዳሪ ግምገማ ቀርቧል።',
  'Promotional advertisement submitted for homepage approval.': 'ማስታወቂያው ለመነሻ ገጽ ፈቃድ ቀርቧል።',
  'Your business must be approved by a Super Admin before publishing competitions.':
    'ውድድሮችን ከማውጣትዎ በፊት ንግድዎ በዋና አስተዳዳሪ መጽደቅ አለበት።',

  // Dual Media Uploader
  'Option A': 'አማራጭ ሀ',
  'Direct File Upload': 'ቀጥታ ፋይል መጫን',
  'Replace Direct Upload': 'ቀጥታ ፋይልን ተካ',
  'Upload product photos, car photos, prize galleries, videos, profile pictures, or business logos directly to Firebase Storage.':
    'የምርት ፎቶዎችን፣ የመኪና ፎቶዎችን፣ የሽልማት ጋለሪዎችን፣ ቪዲዮዎችን፣ የመገለጫ ምስሎችን ወይም አርማዎችን በቀጥታ ወደ Firebase Storage ይጫኑ።',
  'Media Category': 'የሚዲያ ምድብ',
  'Product / Car / Prize Photo': 'የምርት / መኪና / ሽልማት ፎቶ',
  'Product / Promo Video': 'የምርት / ማስታወቂያ ቪዲዮ',
  'Business Profile Picture': 'የንግድ መገለጫ ፎቶ',
  'Link to Competition (Optional)': 'ከውድድር ጋር አያይዝ (አማራጭ)',
  'Link to Competition': 'ከውድድር ጋር አያይዝ',
  'General business media': 'አጠቃላይ የንግድ ሚዲያ',
  'Caption (Optional)': 'መግለጫ (አማራጭ)',
  'e.g. Front Three-Quarter Exterior Shot': 'ለምሳሌ፡ የፊት ውጫዊ እይታ ፎቶ',
  'Short description shown in gallery': 'በጋለሪ ውስጥ የሚታይ አጭር መግለጫ',
  'Choose photo or video file (max 25 MB)': 'ፎቶ ወይም ቪዲዮ ፋይል ይምረጡ (ከ25 MB ያልበለጠ)',
  'Uploading to Firebase Storage...': 'ወደ Firebase Storage በመጫን ላይ...',
  'Retry Upload': 'እንደገና ጫን',
  'Use Link Option Instead': 'በምትኩ የአገናኝ አማራጭ ተጠቀም',
  'Save Replacement Upload': 'ምትክ ፋይሉን አስቀምጥ',
  'Upload to Storage': 'ወደ ማከማቻ ጫን',
  'Option B · Always Available': 'አማራጭ ለ · ሁልጊዜ ዝግጁ',
  'ADD PHOTO OR VIDEO USING LINK': 'በአገናኝ ፎቶ ወይም ቪዲዮ ያክሉ',
  'Paste links from YouTube, TikTok, WhatsApp, Vimeo, or supported image and video hosting services. Works even if Firebase Storage is temporarily unavailable.':
    'ከYouTube፣ TikTok፣ WhatsApp፣ Vimeo ወይም ከተደገፉ የምስልና ቪዲዮ አገልግሎቶች አገናኞችን ያስገቡ። Firebase Storage ለጊዜው ባይገኝም ይሰራል።',
  'Paste Media Link': 'የሚዲያ አገናኝ ያስገቡ',
  'Preview': 'ቅድመ-ዕይታ',
  'e.g. Walkaround Video Tour': 'ለምሳሌ፡ የቪዲዮ ጉብኝት',
  'Context for customers viewing this link': 'ይህን አገናኝ ለሚያዩ ደንበኞች አጭር መግለጫ',
  'Embed supported': 'ቀጥታ ማጫወት ይደገፋል',
  'Opens externally': 'በውጪ ይከፈታል',
  'Warning: host returned error on check': 'ማስጠንቀቂያ፡ አገልጋዩ በምርመራ ስህተት መልሷል',
  'Replace Link': 'አገናኝ ተካ',
  'Save Link': 'አገናኝ አስቀምጥ',
  'Your Uploaded Media & External Links': 'የጫኗቸው ሚዲያዎች እና የውጪ አገናኞች',
  'No media items saved yet': 'ገና ምንም ሚዲያ አልተቀመጠም',
  'Upload a photo or video directly above, or paste a YouTube, TikTok, WhatsApp, or hosted image link.':
    'ከላይ ፎቶ ወይም ቪዲዮ በቀጥታ ይጫኑ፣ ወይም የYouTube፣ TikTok፣ WhatsApp ወይም የምስል አገናኝ ያስገቡ።',
  'Approved': 'የጸደቀ',
  'approved': 'የጸደቀ',
  'Rejected': 'ውድቅ የተደረገ',
  'rejected': 'ውድቅ የተደረገ',
  'Pending Review': 'ግምገማ በመጠባበቅ ላይ',
  'pending': 'በመጠባበቅ ላይ',
  'pending approval': 'ፈቃድ በመጠባበቅ ላይ',
  'pending_approval': 'ፈቃድ በመጠባበቅ ላይ',
  'featured': 'ተመራጭ',
  'closed': 'ተዘግቷል',
  'draft': 'ረቂቅ',
  'active': 'ንቁ',
  'suspended': 'ታግዷል',
  'verified': 'የተረጋገጠ',
  'Verified': 'የተረጋገጠ',
  'unverified': 'ያልተረጋገጠ',
  'Unverified': 'ያልተረጋገጠ',
  'reserved': 'የተያዘ',
  'confirmed': 'የተረጋገጠ',
  'cancelled': 'የተሰረዘ',
  'customer': 'ደንበኛ',
  'business owner': 'የንግድ ባለቤት',
  'admin': 'አስተዳዳሪ',
  'Replace': 'ተካ',
  'Delete': 'ሰርዝ',

  // Admin Dashboard
  'Super Admin Console': 'የዋና አስተዳዳሪ ኮንሶል',
  'Platform Governance': 'የመድረክ አስተዳደር',
  'Reports & Overview': 'ሪፖርቶች እና አጠቃላይ እይታ',
  'Business Verification': 'የንግድ ማረጋገጫ',
  'Customer Accounts': 'የደንበኛ መለያዎች',
  'Competition Approvals': 'የውድድር ፈቃዶች',
  'Media & Link Review': 'የሚዲያ እና አገናኝ ግምገማ',
  'Homepage Ads': 'የመነሻ ገጽ ማስታወቂያዎች',
  'Loading platform data...': 'የመድረክ መረጃዎች በመጫን ላይ...',
  'Registered Users': 'የተመዘገቡ ተጠቃሚዎች',
  'Pending Businesses': 'በመጠባበቅ ላይ ያሉ ንግዶች',
  'Pending Competitions': 'በመጠባበቅ ላይ ያሉ ውድድሮች',
  'Pending Media / Links': 'በመጠባበቅ ላይ ያሉ ሚዲያዎች',
  'Initialize Verified Showcase Catalog': 'የተረጋገጠ የማሳያ ካታሎግን አስጀምር',
  'Publishes the curated South African showroom businesses, prize competitions, media items, and homepage advertisements directly into Firestore so customers can interact with live records.':
    'የተመረጡ የደቡብ አፍሪካ ማሳያ ክፍል ንግዶችን፣ ውድድሮችን፣ ሚዲያዎችን እና የመነሻ ገጽ ማስታወቂያዎችን ደንበኞች በቀጥታ እንዲጠቀሙባቸው ወደ Firestore ያትማል።',
  'Seed Showcase Catalog': 'የማሳያ ካታሎግን ጫን',
  'Businesses & Verification Queue': 'ንግዶች እና የማረጋገጫ ወረፋ',
  'No business applications found.': 'ምንም የንግድ ማመልከቻ አልተገኘም።',
  'Business': 'ንግድ',
  'Location': 'አድራሻ',
  'Vault': 'ማከማቻ',
  'Approve': 'አጽድቅ',
  'Reject': 'ውድቅ አድርግ',
  'Suspend': 'አግድ',
  'Reactivate': 'እንደገና አንቃ',
  'Feature': 'ተመራጭ አድርግ',
  'Approve & Feature': 'አጽድቅ እና ተመራጭ አድርግ',
  'Approve on Homepage': 'በመነሻ ገጽ ላይ አጽድቅ',
  'Close': 'ዝጋ',
  'Physical Address': 'አካላዊ አድራሻ',
  'Decrypt ID for Verification': 'ለማረጋገጫ መታወቂያውን ፍታ',
  'Registered User Accounts': 'የተመዘገቡ የተጠቃሚ መለያዎች',
  'Name': 'ስም',
  'Role': 'ሚና',
  'Phone OTP': 'ስልክ OTP',
  'Competition Listings & Approvals': 'የውድድር ዝርዝሮች እና ፈቃዶች',
  'Value': 'ዋጋ',
  'Review Photos, Videos & External Links': 'ፎቶዎችን፣ ቪዲዮዎችን እና አገናኞችን ገምግም',
  'No media items submitted yet.': 'ገና ምንም ሚዲያ አልቀረበም።',
  'Homepage Advertisements & Promotional Links': 'የመነሻ ገጽ ማስታወቂያዎች እና አገናኞች',
  'No advertisements submitted yet.': 'ገና ምንም ማስታወቂያ አልቀረበም።',
  'Showcase businesses, prizes, media items, and homepage advertisements published to Firestore.':
    'የማሳያ ንግዶች፣ ሽልማቶች፣ ሚዲያዎች እና ማስታወቂያዎች ወደ Firestore ታትመዋል።',
  'No private verification vault document exists for this showcase business.':
    'ለዚህ የማሳያ ንግድ ምንም የግል ማረጋገጫ ሰነድ የለም።',

  // Privacy View
  'South African POPIA Framework': 'የደቡብ አፍሪካ POPIA ማዕቀፍ',
  'Privacy, Security & Personal Information': 'ግላዊነት፣ ደህንነት እና የግል መረጃ',
  'EABAY LUCKY is engineered to align with the Protection of Personal Information Act (POPIA) by separating public marketplace listings from confidential verification vaults.':
    'ኢቤይ ላኪ ይፋዊ የገበያ ዝርዝሮችን ከሚስጥራዊ የማረጋገጫ ማከማቻዎች በመለየት ከግል መረጃ ጥበቃ ህግ (POPIA) ጋር እንዲጣጣም ተደርጎ ተገንብቷል።',
  'Encrypted Identity Protection': 'የተመሰጠረ የማንነት ጥበቃ',
  'South African ID and passport numbers are encrypted server-side with AES-256-GCM prior to database storage. Plaintext ID numbers are never rendered publicly or included in business exports.':
    'የደቡብ አፍሪካ መታወቂያ እና ፓስፖርት ቁጥሮች ከመቀመጣቸው በፊት በአገልጋይ ላይ በAES-256-GCM ይመሰጠራሉ። ግልጽ የመታወቂያ ቁጥሮች በይፋ አይታዩም።',
  'Split Vault Database Isolation': 'የተለየ የዳታቤዝ ማከማቻ ጥበቃ',
  'Personal identity fields and company verification documents live inside restricted /private/ subcollections accessible solely to the account owner and authorized verification personnel.':
    'የግል ማንነት መረጃዎች እና የኩባንያ ማረጋገጫ ሰነዶች ለባለቤቱ እና ለተፈቀደላቸው አረጋጋጮች ብቻ ተደራሽ በሆኑ /private/ ክፍሎች ውስጥ ይቀመጣሉ።',
  'Minimal Transaction Access': 'ዝቅተኛ የግብይት መረጃ መዳረሻ',
  'Approved business owners receive only the customer contact name and phone number required to administer legitimate lucky number entries and prize handovers.':
    'የጸደቁ የንግድ ባለቤቶች ለህጋዊ የዕድለኛ ቁጥር ምዝገባ እና የሽልማት ርክክብ የሚያስፈልገውን የደንበኛ ስም እና ስልክ ቁጥር ብቻ ይቀበላሉ።',
  'POPIA Consent & Retention Controls': 'የPOPIA ስምምነት እና የማቆያ ቁጥጥሮች',
  'Users choose their preferred retention period (1–7 years) in account settings and may request review, correction, or removal of non-mandatory records at any time.':
    'ተጠቃሚዎች በመለያ ቅንብሮች የመረጃ ማቆያ ጊዜን (1–7 ዓመት) መምረጥና በማንኛውም ጊዜ እርማት ወይም ስረዛ መጠየቅ ይችላሉ።',
  'External Media Links & Third-Party Providers': 'የውጪ ሚዲያ አገናኞች እና የሶስተኛ ወገን አቅራቢዎች',
  'When businesses attach videos or photographs from YouTube, TikTok, Vimeo, WhatsApp, or external image hosts, EABAY LUCKY uses privacy-enhanced embedding where supported and opens non-embeddable links directly on the host platform. Private or inaccessible URLs are never misrepresented as playable public media.':
    'ንግዶች ከYouTube፣ TikTok፣ Vimeo፣ WhatsApp ወይም ከውጪ ምስል አገልግሎቶች ሚዲያ ሲያያይዙ ኢቤይ ላኪ ግላዊነትን የሚጠብቅ ማካተቻ ይጠቀማል፣ የማይካተቱ አገናኞችንም በዋናው ገጽ ይከፍታል።',

  // Error Boundary & Firebase Friendly Errors
  'Something interrupted this view': 'ይህን ገጽ የሆነ ነገር አቋርጦታል',
  'Reload EABAY LUCKY': 'ኢቤይ ላኪን እንደገና ጫን',
  'An unexpected error occurred. Please reload the page.': 'ያልተጠበቀ ስህተት ተፈጥሯል። እባክዎ ገጹን እንደገና ይጫኑ።',
  'Something went wrong. Please try again.': 'የሆነ ስህተት ተፈጥሯል። እባክዎ እንደገና ይሞክሩ።',
  'Daily database quota exceeded. Quota resets at midnight Pacific time.':
    'ዕለታዊ የዳታቤዝ ገደብ አልቋል። ገደቡ በየእኩለ ሌሊት ይታደሳል።',
  'You do not have permission to perform this action. Please make sure you are signed in with a verified account.':
    'ይህን ድርጊት ለመፈጸም ፈቃድ የለዎትም። እባክዎ በተረጋገጠ መለያ መግባትዎን ያረጋግጡ።',
  'Sign-in was cancelled before completing.': 'መግባት ከመጠናቀቁ በፊት ተሰርዟል።',
  'This preview domain is not yet authorized in Firebase Auth.': 'ይህ የቅድመ-ዕይታ ጎራ በFirebase Auth ውስጥ ገና አልተፈቀደም።',
  'Please sign in first to continue.': 'ለመቀጠል እባክዎ መጀመሪያ ይግቡ።',

  // Upgrade: Mobile Navigation, Search, Sort, Saved, Share, Social Media & Business Profile
  'Prizes': 'ሽልማቶች',
  'Saved': 'የተቀመጡ',
  'Account': 'መለያ',
  'Saved Items': 'የተቀመጡ እቃዎች',
  'No saved items yet': 'ገና ምንም የተቀመጠ እቃ የለም',
  'Your saved competitions and favorite prizes kept handy on this device.':
    'የተቀመጡ ውድድሮችዎ እና ተወዳጅ ሽልማቶችዎ በዚህ መሳሪያ ላይ በቅርብ ተቀምጠዋል።',
  'Tap the heart icon on any prize listing to save it here for quick access.':
    'በፍጥነት ለመመልከት በማንኛውም ሽልማት ላይ ያለውን የልብ ምልክት ይንኩ።',
  'Browse Competitions': 'ውድድሮችን ያስሱ',
  'Saved to your favorites.': 'ወደ ተወዳጆችዎ ተቀምጧል።',
  'Removed from saved items.': 'ከተቀመጡ እቃዎች ተወግዷል።',
  'Save item': 'አስቀምጥ',
  'Remove from saved': 'ከተቀመጡ አስወግድ',
  'Search prizes, cars, watches, or businesses...': 'ሽልማቶችን፣ መኪኖችን፣ ሰዓቶችን ወይም ንግዶችን ይፈልጉ...',
  'Sort competitions': 'ውድድሮችን ደርድር',
  'Featured First': 'ተመራጮች መጀመሪያ',
  'Ending Soonest': 'በቅርቡ የሚጠናቀቁ',
  'Lowest Entry Price': 'ዝቅተኛ የመግቢያ ዋጋ',
  'Most Popular': 'በጣም ተወዳጅ',
  'No matching competitions found.': 'ተመሳሳይ ውድድር አልተገኘም።',
  'Clear Filters': 'ማጣሪያዎችን አጽዳ',
  'Share': 'አጋራ',
  'Share Listing': 'ዝርዝሩን አጋራ',
  'Share Business Profile': 'የንግድ መገለጫን አጋራ',
  'Public Share Link': 'ይፋዊ የማጋሪያ አገናኝ',
  'Copy Link': 'አገናኝ ቅዳ',
  'Copied': 'ተቀድቷል',
  'Copy Details': 'ዝርዝሩን ቅዳ',
  'Share to Other Apps & Groups': 'ለሌሎች መተግበሪያዎች እና ቡድኖች አጋራ',
  'Send directly to social platforms': 'በቀጥታ ወደ ማህበራዊ ሚዲያ ይላኩ',
  'Ready-to-Share Caption': 'ለማጋራት ዝግጁ መግለጫ',
  'Download Image': 'ምስሉን አውርድ',
  'Downloading...': 'በማውረድ ላይ...',
  'Share link copied to clipboard.': 'የማጋሪያ አገናኝ ተቀድቷል።',
  'Product details & link copied.': 'የምርት ዝርዝር እና አገናኝ ተቀድቷል።',
  'Image downloaded and ready to share.': 'ምስሉ ወርዷል፤ ለማጋራት ዝግጁ ነው።',
  'Social Media': 'ማህበራዊ ሚዲያ',
  'Social Profiles:': 'የማህበራዊ ሚዲያ መገለጫዎች:',
  'Active Listings & Prizes': 'ንቁ ዝርዝሮች እና ሽልማቶች',
  'No active listings published by this business yet.': 'ይህ ንግድ ገና ምንም ንቁ ዝርዝር አላወጣም።',
  'View Profile': 'መገለጫ ይመልከቱ',
  'Move up': 'ወደ ላይ ውሰድ',
  'Move down': 'ወደ ታች ውሰድ',
  'Delete Record': 'መረጃውን ሰርዝ',
  'Delete Private Identity Vault?': 'የግል ማንነት ማከማቻው ይሰረዝ?',
  'This permanently removes your encrypted ID number and residential address from your private verification vault. You can re-submit them later if needed.':
    'ይህ የተመሰጠረ የመታወቂያ ቁጥርዎን እና የመኖሪያ አድራሻዎን ከግል ማከማቻዎ ይሰርዛል። ካስፈለገ በኋላ እንደገና ማስገባት ይችላሉ።',
  'Private identity vault removed.': 'የግል ማንነት ማከማቻ ተወግዷል።',
  'Social Media Connections': 'የማህበራዊ ሚዲያ ግንኙነቶች',
  'Connect': 'አገናኝ',
  'Update': 'አዘምን',
  'Disconnect': 'አቋርጥ',
  'Connected': 'ተገናኝቷል',
  'Not connected': 'አልተገናኘም',
  'Facebook': 'Facebook',
  'Instagram': 'Instagram',
  'TikTok': 'TikTok',
  'YouTube': 'YouTube',
  'Telegram': 'Telegram',
};

const EN_TO_AM_LOWER: Record<string, string> = Object.entries(EN_TO_AM).reduce(
  (acc, [k, v]) => {
    acc[k.toLowerCase()] = v;
    return acc;
  },
  {} as Record<string, string>,
);

/**
 * Translates any exact phrase or dynamic template string from English to Amharic.
 * Returns the original string untouched if no Amharic translation applies (e.g. emails, numbers, URLs).
 */
export function translateToAmharic(raw: string): string {
  if (!raw) return raw;
  const trimmed = raw.trim();
  if (!trimmed) return raw;

  // Preserve leading / trailing whitespace
  const leading = raw.match(/^\s*/)?.[0] ?? '';
  const trailing = raw.match(/\s*$/)?.[0] ?? '';

  // Exact match
  const exact = EN_TO_AM[trimmed] ?? EN_TO_AM_LOWER[trimmed.toLowerCase()];
  if (exact) return `${leading}${exact}${trailing}`;

  // Skip raw emails, URLs, or pure numbers / currency values
  if (/^[\d\sR.,:/+#%-]+$/.test(trimmed) || /^https?:\/\//i.test(trimmed) || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
    return raw;
  }

  let out: string | null = null;
  let m: RegExpMatchArray | null;

  if ((m = trimmed.match(/^Featured Grand Draw · (.+)$/))) {
    out = `ልዩ ታላቅ ዕጣ · ${translateToAmharic(m[1])}`;
  } else if ((m = trimmed.match(/^Featured Advertisement · (.+)$/))) {
    out = `ልዩ ማስታወቂያ · ${translateToAmharic(m[1])}`;
  } else if ((m = trimmed.match(/^Value (.+)$/))) {
    out = `ዋጋ ${m[1]}`;
  } else if ((m = trimmed.match(/^From (.+) \/ number$/))) {
    out = `ከ ${m[1]} / ቁጥር`;
  } else if ((m = trimmed.match(/^(.+) \/ entry$/))) {
    out = `${m[1]} / ምዝገባ`;
  } else if ((m = trimmed.match(/^(.+) \/ number$/))) {
    out = `${m[1]} / ቁጥር`;
  } else if ((m = trimmed.match(/^(\d+)% allocated$/))) {
    out = `${m[1]}% ተይዟል`;
  } else if ((m = trimmed.match(/^([\d,]+) allocated$/))) {
    out = `${m[1]} ተይዘዋል`;
  } else if ((m = trimmed.match(/^([\d,]+) remaining$/))) {
    out = `${m[1]} ቀርተዋል`;
  } else if ((m = trimmed.match(/^(\d+) entries$/))) {
    out = `${m[1]} ምዝገባዎች`;
  } else if ((m = trimmed.match(/^(\d+) items$/))) {
    out = `${m[1]} ፋይሎች`;
  } else if ((m = trimmed.match(/^Reserve (\d*) ?Lucky Numbers?$/))) {
    out = m[1] ? `${m[1]} ዕድለኛ ቁጥሮችን ያስይዙ` : 'ዕድለኛ ቁጥሮችን ያስይዙ';
  } else if ((m = trimmed.match(/^Proceed to Payment · (.+)$/))) {
    out = `ወደ ክፍያ ይቀጥሉ · ${m[1]}`;
  } else if ((m = trimmed.match(/^Complete Payment · (.+)$/))) {
    out = `ክፍያውን ያጠናቅቁ · ${m[1]}`;
  } else if ((m = trimmed.match(/^Selected \((\d+)\)$/))) {
    out = `የተመረጡ (${m[1]})`;
  } else if ((m = trimmed.match(/^Lucky Numbers \((\d+)\)$/))) {
    out = `ዕድለኛ ቁጥሮች (${m[1]})`;
  } else if ((m = trimmed.match(/^(\d+) – (\d+) \/ (\d+)$/))) {
    out = `${m[1]} – ${m[2]} / ${m[3]}`;
  } else if ((m = trimmed.match(/^Any number 1–(\d+)$/))) {
    out = `ማንኛውም ቁጥር 1–${m[1]}`;
  } else if ((m = trimmed.match(/^Choose a whole number between 1 and (\d+)\.$/))) {
    out = `ከ1 እስከ ${m[1]} ያለ ሙሉ ቁጥር ይምረጡ።`;
  } else if ((m = trimmed.match(/^(.+) · Verified Business Account$/))) {
    out = `${translateToAmharic(m[1])} · የተረጋገጠ የንግድ መለያ`;
  } else if ((m = trimmed.match(/^Detected Provider: (.+)$/))) {
    out = `የተገኘ ምንጭ: ${translateToAmharic(m[1])}`;
  } else if ((m = trimmed.match(/^(.+) External Link$/))) {
    out = `${translateToAmharic(m[1])} የውጪ አገናኝ`;
  } else if ((m = trimmed.match(/^Open on (.+)$/))) {
    out = `በ${translateToAmharic(m[1])} ይክፈቱ`;
  } else if ((m = trimmed.match(/^Confidential Vault: (.+)$/))) {
    out = `ሚስጥራዊ ማከማቻ: ${translateToAmharic(m[1])}`;
  } else if ((m = trimmed.match(/^Encrypted ID \((.+)\)$/))) {
    out = `የተመሰጠረ መታወቂያ (${translateToAmharic(m[1])})`;
  } else if ((m = trimmed.match(/^Stored securely on file: (.+)$/))) {
    out = `በደህንነት የተቀመጠ: ${m[1]}`;
  } else if ((m = trimmed.match(/^Reviewer Notes: (.+)$/))) {
    out = `የገምጋሚ ማስታወሻ: ${m[1]}`;
  } else if ((m = trimmed.match(/^Scheduled draw date:$/))) {
    out = 'የተያዘ የዕጣ ቀን:';
  } else if ((m = trimmed.match(/^Verification code generated for (.+)\.$/))) {
    out = `የማረጋገጫ ኮድ ለ ${m[1]} ተፈጥሯል።`;
  } else if ((m = trimmed.match(/^SMS verification code sent to (.+)\.$/))) {
    out = `የኤስኤምኤስ ማረጋገጫ ኮድ ወደ ${m[1]} ተልኳል።`;
  } else if ((m = trimmed.match(/^SMS gateway secrets are unset in this environment\. Preview code for (.+):$/))) {
    out = `በዚህ አካባቢ የኤስኤምኤስ ቅንብር አልተሞላም። ለ ${m[1]} የቅድመ-ዕይታ ኮድ:`;
  } else if ((m = trimmed.match(/^Open Registration Doc \((.+)\)$/))) {
    out = `የምዝገባ ሰነድ ክፈት (${m[1]})`;
  } else if ((m = trimmed.match(/^Open Verification Doc \((.+)\)$/))) {
    out = `የማረጋገጫ ሰነድ ክፈት (${m[1]})`;
  } else if ((m = trimmed.match(/^(\d+) saved$/))) {
    out = `${m[1]} የተቀመጡ`;
  } else if ((m = trimmed.match(/^(\d+) listings$/))) {
    out = `${m[1]} ዝርዝሮች`;
  } else if ((m = trimmed.match(/^(\d+) file\(s\) selected$/))) {
    out = `${m[1]} ፋይሎች ተመርጠዋል`;
  } else if ((m = trimmed.match(/^Uploading (\d+)\/(\d+)\.\.\.$/))) {
    out = `በመጫን ላይ ${m[1]}/${m[2]}...`;
  } else if ((m = trimmed.match(/^© (\d{4}) EABAY LUCKY$/))) {
    out = `© ${m[1]} ኢቤይ ላኪ`;
  } else if ((m = trimmed.match(/^(.+) marked as (.+)\.$/))) {
    out = `${translateToAmharic(m[1])} እንደ ${translateToAmharic(m[2])} ተመልክቷል።`;
  } else if ((m = trimmed.match(/^(.+) account set to (.+)\.$/))) {
    out = `የ${m[1]} መለያ ወደ ${translateToAmharic(m[2])} ተቀይሯል።`;
  } else if ((m = trimmed.match(/^(.+) updated to (.+)\.$/))) {
    out = `${translateToAmharic(m[1])} ወደ ${translateToAmharic(m[2])} ተዘምኗል።`;
  } else if ((m = trimmed.match(/^Media "(.+)" set to (.+)\.$/))) {
    out = `ሚዲያ "${translateToAmharic(m[1])}" ወደ ${translateToAmharic(m[2])} ተቀይሯል።`;
  } else if ((m = trimmed.match(/^Advertisement "(.+)" set to (.+)\.$/))) {
    out = `ማስታወቂያ "${translateToAmharic(m[1])}" ወደ ${translateToAmharic(m[2])} ተቀይሯል።`;
  } else if ((m = trimmed.match(/^You reserved (\d+) number\(s\) \((.+)\) for (.+)\.$/))) {
    out = `ለ ${translateToAmharic(m[3])} ${m[1]} ቁጥሮችን (${m[2]}) አስይዘዋል።`;
  } else if ((m = trimmed.match(/^(.+) · (.+)$/))) {
    const left = translateToAmharic(m[1]);
    const right = translateToAmharic(m[2]);
    if (left !== m[1] || right !== m[2]) {
      out = `${left} · ${right}`;
    }
  } else if ((m = trimmed.match(/^(.+), (.+)$/))) {
    const left = translateToAmharic(m[1]);
    const right = translateToAmharic(m[2]);
    if (left !== m[1] || right !== m[2]) {
      out = `${left}፣ ${right}`;
    }
  } else if (trimmed === 'Featured Grand Draw ·') {
    out = 'ልዩ ታላቅ ዕጣ ·';
  } else if (trimmed === 'Featured Advertisement ·') {
    out = 'ልዩ ማስታወቂያ ·';
  } else if (trimmed === 'From') {
    out = 'ከ';
  } else if (trimmed === '/ number') {
    out = '/ ቁጥር';
  } else if (trimmed === '/ entry') {
    out = '/ ምዝገባ';
  } else if (trimmed === 'Value') {
    out = 'ዋጋ';
  } else if (trimmed === 'allocated') {
    out = 'ተይዘዋል';
  } else if (trimmed === '% allocated') {
    out = '% ተይዟል';
  } else if (trimmed === 'remaining') {
    out = 'ቀርተዋል';
  } else if (trimmed === 'entries') {
    out = 'ምዝገባዎች';
  } else if (trimmed === 'items') {
    out = 'ፋይሎች';
  } else if (trimmed === 'Numbers') {
    out = 'ቁጥሮች';
  } else if (trimmed === 'are saved under your Customer Dashboard under My Selected Numbers.') {
    out = 'በደንበኛ ዳሽቦርድዎ ውስጥ "የመረጥኳቸው ቁጥሮች" ስር ተቀምጠዋል።';
  } else if (trimmed === '· Verified Business Account') {
    out = '· የተረጋገጠ የንግድ መለያ';
  } else if (trimmed === 'Detected Provider:') {
    out = 'የተገኘ ምንጭ:';
  } else if (trimmed === 'Confidential Vault:') {
    out = 'ሚስጥራዊ ማከማቻ:';
  } else if (trimmed === 'Encrypted ID (') {
    out = 'የተመሰጠረ መታወቂያ (';
  } else if (trimmed === 'Stored securely on file:') {
    out = 'በደህንነት የተቀመጠ:';
  } else if (trimmed === 'Reviewer Notes:') {
    out = 'የገምጋሚ ማስታወሻ:';
  } else if (trimmed === 'Open on') {
    out = 'በዚህ ይክፈቱ፡';
  } else if (trimmed === 'External Link') {
    out = 'የውጪ አገናኝ';
  } else if (trimmed === 'SMS gateway secrets are unset in this environment. Preview code for') {
    out = 'በዚህ አካባቢ የኤስኤምኤስ ቅንብር አልተሞላም። የቅድመ-ዕይታ ኮድ ለ';
  } else if (trimmed === 'EABAY LUCKY') {
    out = 'ኢቤይ ላኪ';
  }

  return out ? `${leading}${out}${trailing}` : raw;
}

export function translateText(text: string, lang: AppLanguage): string {
  return lang === 'am' ? translateToAmharic(text) : text;
}
