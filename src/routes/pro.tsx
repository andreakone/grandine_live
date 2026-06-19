import { Link, useNavigate } from "react-router-dom";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { CloudHail, ArrowLeft, Check, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { purchasePro } from "@/lib/iap";
import { supabase } from "@/integrations/supabase/client";

async function getProStatus(): Promise<{ isPro: boolean }> {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) return { isPro: false };
  const { data } = await supabase
    .from("profiles")
    .select("is_pro")
    .eq("id", session.user.id)
    .single();
  return { isPro: !!(data as any)?.is_pro };
}

export default function ProPage() {
  const navigate = useNavigate();
  const [isAuthed, setIsAuthed] = useState<boolean | null>(null);

  useEffect(() => {
    let mounted = true;
    supabase.auth.getSession().then(({ data }) => {
      if (mounted) setIsAuthed(!!data.session);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => {
      setIsAuthed(!!session);
    });
    return () => { mounted = false; sub.subscription.unsubscribe(); };
  }, []);

  const { data: status, isLoading } = useQuery({
    queryKey: ["pro-status"],
    queryFn: getProStatus,
    enabled: isAuthed === true,
  });

  const purchase = useMutation({
    mutationFn: async () => {
      const res = await purchasePro();
      if (res.status === "unsupported") {
        throw new Error("L'acquisto è disponibile solo dall'app Android. Scarica Grandine Live dal Play Store.");
      }
      if (res.status === "error") throw new Error(res.message);
      return res;
    },
    onSuccess: () => {
      toast.success("Pro attivato! Grazie per il supporto 🎉");
      navigate("/");
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : String(err)),
  });

  const isPro = !!status?.isPro;

  const features = [
    "Nessun banner pubblicitario",
    "Nessun interstitial a tutto schermo",
    "Supporti uno sviluppatore indipendente",
    "Acquisto una tantum — niente abbonamenti",
  ];

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="mx-auto flex max-w-3xl items-center justify-between px-5 py-6">
        <Link to="/" className="flex items-center gap-2">
          <CloudHail className="h-7 w-7 text-primary" />
          <span className="text-lg font-semibold tracking-tight">Grandine Live</span>
        </Link>
        <Link to="/" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-4 w-4" /> Mappa
        </Link>
      </header>
      <main className="mx-auto max-w-2xl px-5 pb-20">
        <div className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
          <Sparkles className="h-3.5 w-3.5" /> Grandine Live Pro
        </div>
        <h1 className="mt-3 text-3xl font-bold tracking-tight">Niente pubblicità, per sempre</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Un pagamento una tantum di <strong>€2,99</strong> per sbloccare l'esperienza senza banner pubblicitari e sostenere lo sviluppo dell'app.
        </p>

        <ul className="mt-8 space-y-3 text-sm">
          {features.map((f) => (
            <li key={f} className="flex items-start gap-2">
              <Check className="mt-0.5 h-4 w-4 flex-shrink-0 text-primary" />
              <span>{f}</span>
            </li>
          ))}
        </ul>

        <div className="mt-10 rounded-2xl border border-border bg-card p-5">
          {isAuthed === false ? (
            <>
              <Link
                to="/auth"
                className="block w-full rounded-xl bg-primary py-3 text-center text-sm font-medium text-primary-foreground hover:opacity-90"
              >
                Accedi per acquistare Pro
              </Link>
              <p className="mt-3 text-center text-xs text-muted-foreground">
                Devi accedere per collegare l'acquisto al tuo account.
              </p>
            </>
          ) : isAuthed === null || isLoading ? (
            <p className="text-sm text-muted-foreground">Caricamento stato…</p>
          ) : isPro ? (
            <div className="flex items-center gap-2 text-sm">
              <Check className="h-5 w-5 text-primary" />
              <span>Pro attivo. Grazie!</span>
            </div>
          ) : (
            <>
              <button
                className="w-full rounded-xl bg-primary py-3 text-sm font-medium text-primary-foreground hover:opacity-90 disabled:opacity-50"
                onClick={() => purchase.mutate()}
                disabled={purchase.isPending}
              >
                {purchase.isPending ? "Elaborazione…" : "Acquista Pro — €2,99"}
              </button>
              <p className="mt-3 text-center text-xs text-muted-foreground">
                Pagamento gestito da Google Play. Disponibile solo nell'app Android.
              </p>
            </>
          )}
        </div>
      </main>
    </div>
  );
}
