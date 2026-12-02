/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_GEMINI_API_KEY?: string;
  readonly VITE_GROQ_API_KEY?: string;
  readonly VITE_SUPABASE_URL?: string;
  readonly VITE_SUPABASE_ANON_KEY?: string;
  readonly NEXT_PUBLIC_SUPABASE_URL?: string;
  readonly NEXT_PUBLIC_SUPABASE_ANON_KEY?: string;
  readonly BREVO_API_KEY?: string;
  readonly VITE_BREVO_API_KEY?: string;
  readonly SERPER_API_KEY?: string;
  readonly VITE_SERPER_API_KEY?: string;
  readonly TAVILY_API_KEY?: string;
  readonly VITE_TAVILY_API_KEY?: string;
  readonly VITE_RAZORPAY_KEY_ID?: string;
  readonly NEXT_PUBLIC_RAZORPAY_KEY_ID?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
