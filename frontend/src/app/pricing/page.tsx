import Link from 'next/link';
import { Check, Sparkles, Zap } from 'lucide-react';
import { Navbar } from '@/components/navbar';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';

const plans = [
  {
    name: 'Starter',
    price: '$0',
    cadence: 'forever',
    description: 'Try the studio and validate the workflow.',
    features: ['2 free credits', 'Standard thumbnail styles', 'Generation history', 'Email support'],
    buttonText: 'Start free',
    href: '/auth/register',
    popular: false,
  },
  {
    name: 'Pro',
    price: '$19',
    cadence: 'per month',
    description: 'For creators publishing consistently.',
    features: ['50 credits per month', 'Premium style directions', 'No watermarks', 'Priority support'],
    buttonText: 'Choose Pro',
    href: '/auth/register',
    popular: true,
  },
  {
    name: 'Max',
    price: '$49',
    cadence: 'per month',
    description: 'For high-volume teams and agencies.',
    features: ['Unlimited credits', 'Custom style support', '24/7 support', 'API access'],
    buttonText: 'Go Max',
    href: '/auth/register',
    popular: false,
  },
];

export default function PricingPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="flex-1 px-4 py-16 md:py-24">
        <div className="container mx-auto">
          <div className="mx-auto mb-12 max-w-3xl text-center">
            <div className="mx-auto mb-5 inline-flex items-center gap-2 rounded-md border bg-card px-3 py-2 text-sm font-semibold text-primary shadow-sm">
              <Sparkles className="size-4" />
              Creator-friendly credits
            </div>
            <h1 className="text-4xl font-black tracking-tight sm:text-6xl">Plans that scale with your publishing rhythm.</h1>
            <p className="mt-5 text-lg leading-8 text-muted-foreground">
              Start with free credits, then upgrade when thumbnail generation becomes part of your weekly workflow.
            </p>
          </div>

          <div className="grid gap-5 lg:grid-cols-3">
            {plans.map((plan) => (
              <Card
                key={plan.name}
                className={`relative flex flex-col overflow-hidden ${plan.popular ? 'border-primary shadow-soft lg:-translate-y-3' : ''}`}
              >
                {plan.popular && (
                  <div className="absolute right-5 top-5 rounded-md bg-accent px-3 py-1 text-xs font-black uppercase tracking-wide text-accent-foreground">
                    Recommended
                  </div>
                )}
                <CardHeader className="pb-4">
                  <CardTitle className="text-2xl font-black">{plan.name}</CardTitle>
                  <CardDescription className="min-h-12 text-base">{plan.description}</CardDescription>
                </CardHeader>
                <CardContent className="flex-1">
                  <div className="mb-7">
                    <span className="text-5xl font-black tracking-tight">{plan.price}</span>
                    <span className="ml-2 text-sm font-semibold text-muted-foreground">{plan.cadence}</span>
                  </div>
                  <ul className="space-y-3">
                    {plan.features.map((feature) => (
                      <li key={feature} className="flex items-start gap-3">
                        <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-secondary text-primary">
                          <Check className="size-3.5" />
                        </span>
                        <span className="text-sm font-medium text-foreground">{feature}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
                <CardFooter className="pt-2">
                  <Button className="w-full" variant={plan.popular ? 'default' : 'outline'} asChild>
                    <Link href={plan.href}>{plan.buttonText}</Link>
                  </Button>
                </CardFooter>
              </Card>
            ))}
          </div>

          <div className="mt-10 rounded-lg border bg-card p-6 shadow-panel md:flex md:items-center md:justify-between">
            <div>
              <h2 className="text-xl font-black">Every plan keeps the same generation workflow.</h2>
              <p className="mt-2 text-muted-foreground">
                Upload a headshot, describe the concept, generate 3 variants, and download finished thumbnails.
              </p>
            </div>
            <Button className="mt-5 md:mt-0" asChild>
              <Link href="/auth/register">
                Try the studio
                <Zap className="size-4" />
              </Link>
            </Button>
          </div>
        </div>
      </main>
    </div>
  );
}
