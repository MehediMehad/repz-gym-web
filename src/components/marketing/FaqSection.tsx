const faqs = [
  {
    q: 'How do I pay with bKash or Nagad?',
    a: 'Select your plan on the Join Now page, send money to our listed personal bKash or Nagad number, then submit your sender number, amount, and TrxID (plus an optional screenshot).',
  },
  {
    q: 'When will my membership become active?',
    a: 'Your registration starts as Pending Verification. Once the Repz Gym admin checks the payment and confirms it, your membership is activated and you receive confirmation.',
  },
  {
    q: 'Can I pay in cash at the gym instead?',
    a: 'Yes! Choose "Pay at Gym Desk" on the Join Now page, note your Member Code, and complete payment when you arrive.',
  },
  {
    q: 'How does QR Code Attendance work?',
    a: 'After approval, you can view your personal digital QR pass inside the Member Portal and scan it at the front desk for quick daily check-ins.',
  },
];

export function FaqSection() {
  return (
    <section id="faq" className="border-t py-20">
      <div className="mx-auto max-w-4xl px-6">
        <div className="space-y-2 text-center">
          <p className="text-primary text-xs font-semibold tracking-wider uppercase">FAQ</p>
          <h2 className="text-3xl font-bold tracking-tight">Frequently asked questions</h2>
        </div>

        <div className="mt-10 space-y-3">
          {faqs.map((item) => (
            <details key={item.q} className="bg-card/50 group rounded-xl border px-5 py-4">
              <summary className="cursor-pointer list-none text-sm font-semibold marker:hidden">
                {item.q}
              </summary>
              <p className="text-muted-foreground mt-2 text-sm leading-relaxed">{item.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
