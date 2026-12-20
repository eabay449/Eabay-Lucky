import { Lock, ShieldCheck, Trash2, UserCheck } from 'lucide-react';

export function PrivacyView() {
  const pillars = [
    {
      icon: Lock,
      title: 'Encrypted Identity Protection',
      body: 'South African ID and passport numbers are encrypted server-side with AES-256-GCM prior to database storage. Plaintext ID numbers are never rendered publicly or included in business exports.',
    },
    {
      icon: ShieldCheck,
      title: 'Split Vault Database Isolation',
      body: 'Personal identity fields and company verification documents live inside restricted /private/ subcollections accessible solely to the account owner and authorized verification personnel.',
    },
    {
      icon: UserCheck,
      title: 'Minimal Transaction Access',
      body: 'Approved business owners receive only the customer contact name and phone number required to administer legitimate lucky number entries and prize handovers.',
    },
    {
      icon: Trash2,
      title: 'POPIA Consent & Retention Controls',
      body: 'Users choose their preferred retention period (1–7 years) in account settings and may request review, correction, or removal of non-mandatory records at any time.',
    },
  ];

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12 space-y-10">
      <div className="space-y-2 border-b border-[#E5E8EE] pb-6">
        <p className="text-xs font-medium text-[#1F4E79]">South African POPIA Framework</p>
        <h1 className="font-display text-3xl font-bold tracking-tight text-[#17202E]">
          Privacy, Security & Personal Information
        </h1>
        <p className="text-sm text-[#647082] max-w-2xl leading-relaxed">
          EABAY LUCKY is engineered to align with the Protection of Personal Information Act (POPIA) by separating public marketplace listings from confidential verification vaults.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {pillars.map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.title} className="bg-white border border-[#E5E8EE] rounded-lg p-6 space-y-3">
              <Icon className="w-5 h-5 text-[#1F4E79]" strokeWidth={1.7} />
              <h2 className="font-display text-lg font-semibold text-[#17202E]">{item.title}</h2>
              <p className="text-sm text-[#647082] leading-relaxed">{item.body}</p>
            </div>
          );
        })}
      </div>

      <div className="bg-white border border-[#E5E8EE] rounded-lg p-6 sm:p-8 space-y-4">
        <h2 className="font-display text-xl font-semibold text-[#17202E]">
          External Media Links & Third-Party Providers
        </h2>
        <p className="text-sm text-[#647082] leading-relaxed">
          When businesses attach videos or photographs from YouTube, TikTok, Vimeo, WhatsApp, or external image hosts, EABAY LUCKY uses privacy-enhanced embedding where supported and opens non-embeddable links directly on the host platform. Private or inaccessible URLs are never misrepresented as playable public media.
        </p>
      </div>
    </div>
  );
}
