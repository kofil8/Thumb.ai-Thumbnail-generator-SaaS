export const sampleThumbnails = [
  {
    src: "/samples/ai-workflow.png",
    title: "AI Workflow",
    label: "Tech reveal",
  },
  {
    src: "/samples/dont-miss-this.png",
    title: "Don't Miss This",
    label: "Urgent hook",
  },
  {
    src: "/samples/grow-fast.png",
    title: "Grow Fast",
    label: "Creator growth",
  },
];

export const fallbackStyles = [
  {
    key: "bold_dramatic",
    display_name: "Bold Dramatic",
    description: "Striking face crop, heavy contrast, and launch-day visual impact.",
    preview_label: "High contrast hook",
  },
  {
    key: "minimalistic",
    display_name: "Minimalistic",
    description: "Simple shapes, restrained color, and strong whitespace for a premium look.",
    preview_label: "Clean premium read",
  },
  {
    key: "vibrant_energetic",
    display_name: "Vibrant Energetic",
    description: "Saturated colors, movement, and expressive composition for fast mobile scanning.",
    preview_label: "Color punch",
  },
  {
    key: "clean_minimal",
    display_name: "Clean Minimal",
    description: "Clear subject focus, minimal clutter, and readable title space.",
    preview_label: "Sharp creator edit",
  },
];

export const pricingPlans = [
  {
    id: "free",
    name: "Free",
    price: "$0",
    cadence: "once",
    description: "Validate the workflow with your first thumbnail sets.",
    credits: "2 signup credits",
    features: ["2 free credits", "3 thumbnails per credit", "Generation history", "Standard exports"],
    cta: "Start with 2 credits",
  },
  {
    id: "pro",
    name: "Pro",
    price: "$19",
    cadence: "month",
    description: "For creators publishing every week.",
    credits: "50 credits/month",
    features: ["50 monthly credits", "3 variants per generation", "Priority generation queue", "Billing portal access"],
    cta: "Upgrade to Pro",
    popular: true,
  },
  {
    id: "max",
    name: "Max",
    price: "$49",
    cadence: "month",
    description: "For teams and high-volume thumbnail testing.",
    credits: "Unlimited usage",
    features: ["Unlimited generation usage", "Creator team workflow", "Priority support", "Billing portal access"],
    cta: "Go Max",
  },
];
